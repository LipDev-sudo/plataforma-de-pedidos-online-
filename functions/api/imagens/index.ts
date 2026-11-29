import { autorizar, json, type Contexto } from "../_comum.ts";

const TIPOS: Record<string, (b: Uint8Array) => boolean> = {
  "image/webp": (b) => String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/png": (b) => b[0] === 0x89 && String.fromCharCode(...b.slice(1, 4)) === "PNG",
};
const LIMITE = 2 * 1024 * 1024; // o painel comprime antes; 2 MB é folga

/** Recebe uma foto do painel e guarda no KV. Devolve o endereço para usar no cardápio. */
export async function onRequestPost({ request, env }: Contexto): Promise<Response> {
  const negado = await autorizar(request, env);
  if (negado) return negado;
  const tipo = (request.headers.get("Content-Type") ?? "").split(";")[0].trim();
  const confere = TIPOS[tipo];
  if (!confere) return json({ erro: "Envie uma foto em WebP, JPEG ou PNG." }, 415);
  const dados = await request.arrayBuffer();
  if (dados.byteLength > LIMITE) return json({ erro: "A foto passou de 2 MB." }, 413);
  if (!confere(new Uint8Array(dados))) return json({ erro: "O arquivo não parece ser uma imagem válida." }, 415);
  const id = crypto.randomUUID();
  await env.CARDAPIO.put(`img:${id}`, dados, { metadata: { tipo } });
  return json({ url: `/api/imagens/${id}` }, 201);
}
