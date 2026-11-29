// Funções do Cloudflare Pages (pasta functions/). Rodam só na versão hospedada no
// Cloudflare; a demonstração na Vercel não tem /api e o painel usa o navegador.

/** O mínimo do KV do Cloudflare que usamos (evita depender de @cloudflare/workers-types). */
export interface KV {
  get(chave: string, tipo: "text"): Promise<string | null>;
  getWithMetadata<M>(chave: string, tipo: "arrayBuffer"): Promise<{ value: ArrayBuffer | null; metadata: M | null }>;
  put(chave: string, valor: string | ArrayBuffer, opcoes?: { metadata?: unknown; expirationTtl?: number }): Promise<void>;
}

export interface Env {
  /** Namespace KV ligado no painel do Cloudflare com o nome CARDAPIO. */
  CARDAPIO: KV;
  /** Senha do painel do restaurante, definida como variável secreta no Cloudflare. */
  ADMIN_SENHA?: string;
}

export interface Contexto<P = Record<string, string>> {
  request: Request;
  env: Env;
  params: P;
}

/** Cabeçalhos de segurança das respostas da API (o arquivo _headers não vale aqui). */
export const SEGURANCA = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

export const json = (corpo: unknown, status = 200, extras: Record<string, string> = {}) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SEGURANCA, ...extras },
  });

/** Senha mínima do painel (NIST/OWASP: senhas longas valem mais que regras de caracteres). */
export const SENHA_MINIMA = 12;
const TENTATIVAS = 5;
const JANELA = 15 * 60; // segundos

const resumo = async (texto: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)));

/**
 * Confere "Authorization: Bearer <senha>" sem vazar tempo de comparação e bloqueia
 * o IP por 15 minutos depois de 5 senhas erradas (proteção contra força bruta).
 */
export async function autorizar(request: Request, env: Env): Promise<Response | null> {
  if (!env.ADMIN_SENHA) return json({ erro: "A senha do painel não foi configurada no servidor." }, 503);
  if (env.ADMIN_SENHA.length < SENHA_MINIMA) {
    return json({ erro: `A senha do painel precisa ter pelo menos ${SENHA_MINIMA} caracteres. Troque ADMIN_SENHA no Cloudflare.` }, 503);
  }
  const kv = env.CARDAPIO;
  const chave = `tentativas:${request.headers.get("CF-Connecting-IP") ?? "sem-ip"}`;
  const erradas = Number((await kv.get(chave, "text")) ?? 0);
  if (erradas >= TENTATIVAS) {
    return json({ erro: "Muitas tentativas com senha errada. Espere 15 minutos." }, 429, { "Retry-After": String(JANELA) });
  }
  const enviada = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const [a, b] = await Promise.all([resumo(enviada), resumo(env.ADMIN_SENHA)]);
  let diferenca = 0;
  for (let i = 0; i < a.length; i++) diferenca |= a[i] ^ b[i];
  if (diferenca === 0) return null;
  await kv.put(chave, String(erradas + 1), { expirationTtl: JANELA });
  return json({ erro: "Senha incorreta." }, 401);
}
