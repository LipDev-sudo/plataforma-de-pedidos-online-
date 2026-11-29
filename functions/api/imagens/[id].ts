import { type Contexto } from "../_comum.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Serve uma foto enviada pelo painel. O endereço nunca muda de conteúdo, então o navegador guarda por 1 ano. */
export async function onRequestGet({ env, params }: Contexto<{ id: string }>): Promise<Response> {
  if (!UUID.test(params.id)) return new Response("Não encontrada", { status: 404 });
  const { value, metadata } = await env.CARDAPIO.getWithMetadata<{ tipo: string }>(`img:${params.id}`, "arrayBuffer");
  if (!value) return new Response("Não encontrada", { status: 404 });
  return new Response(value, {
    headers: {
      "Content-Type": metadata?.tipo ?? "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
