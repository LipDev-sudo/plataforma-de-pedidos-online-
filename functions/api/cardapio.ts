import { validarDados } from "../../src/app/dados/regras.ts";
import { autorizar, json, type Contexto } from "./_comum.ts";

const CHAVE = "cardapio";
const LIMITE = 1024 * 1024; // 1 MB de JSON: sobra para centenas de itens

/** Cardápio salvo pelo painel. 404 = ainda não salvo: o site usa o cardápio inicial. */
export async function onRequestGet({ env }: Contexto): Promise<Response> {
  const salvo = await env.CARDAPIO.get(CHAVE, "text");
  if (!salvo) return json({ vazio: true }, 404);
  return new Response(salvo, { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function onRequestPut({ request, env }: Contexto): Promise<Response> {
  const negado = await autorizar(request, env);
  if (negado) return negado;
  const corpo = await request.text();
  if (corpo.length > LIMITE) return json({ erro: "Cardápio grande demais." }, 413);
  let entrada: unknown;
  try {
    entrada = JSON.parse(corpo);
  } catch {
    return json({ erro: "Formato inválido." }, 400);
  }
  const r = validarDados(entrada); // no servidor nunca aceita fotos data:
  if (!r.ok) return json({ erro: r.erro }, 422);
  await env.CARDAPIO.put(CHAVE, JSON.stringify(r.dados));
  return json({ ok: true });
}
