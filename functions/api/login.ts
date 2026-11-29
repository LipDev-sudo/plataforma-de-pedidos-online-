import { autorizar, type Contexto } from "./_comum.ts";

/** Só confere a senha, para o painel saber se pode abrir. */
export async function onRequestPost({ request, env }: Contexto): Promise<Response> {
  return (await autorizar(request, env)) ?? new Response(null, { status: 204 });
}
