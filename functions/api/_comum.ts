// Funções do Cloudflare Pages (pasta functions/). Rodam só na versão hospedada no
// Cloudflare; a demonstração na Vercel não tem /api e o painel usa o navegador.

/** O mínimo do KV do Cloudflare que usamos (evita depender de @cloudflare/workers-types). */
export interface KV {
  get(chave: string, tipo: "text"): Promise<string | null>;
  getWithMetadata<M>(chave: string, tipo: "arrayBuffer"): Promise<{ value: ArrayBuffer | null; metadata: M | null }>;
  put(chave: string, valor: string | ArrayBuffer, opcoes?: { metadata?: unknown }): Promise<void>;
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

export const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

const resumo = async (texto: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)));

/** Confere "Authorization: Bearer <senha>" sem vazar tempo de comparação. */
export async function autorizar(request: Request, env: Env): Promise<Response | null> {
  if (!env.ADMIN_SENHA) return json({ erro: "A senha do painel não foi configurada no servidor." }, 503);
  const enviada = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const [a, b] = await Promise.all([resumo(enviada), resumo(env.ADMIN_SENHA)]);
  let diferenca = 0;
  for (let i = 0; i < a.length; i++) diferenca |= a[i] ^ b[i];
  return diferenca === 0 ? null : json({ erro: "Senha incorreta." }, 401);
}
