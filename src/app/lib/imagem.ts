import type { Modo } from "../dados/CardapioContext";

const LIMITE_ORIGINAL = 15 * 1024 * 1024;

/** Reduz a foto no próprio navegador (lado maior em `maxLado` px) e converte para WebP. */
async function comprimir(arquivo: File, maxLado: number, qualidade: number): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo);
  const escala = Math.min(1, maxLado / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", qualidade));
  if (!blob) throw new Error("Não foi possível preparar a foto.");
  return blob;
}

const paraDataUrl = (blob: Blob) =>
  new Promise<string>((ok, erro) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(String(leitor.result));
    leitor.onerror = () => erro(new Error("Não foi possível ler a foto."));
    leitor.readAsDataURL(blob);
  });

/**
 * Prepara e guarda a foto. No servidor ela vai para /api/imagens; na demonstração
 * fica no próprio navegador, menor, para caber na sessão.
 */
export async function enviarImagem(arquivo: File, modo: Modo, senha: string): Promise<string> {
  if (!arquivo.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  if (arquivo.size > LIMITE_ORIGINAL) throw new Error("A foto passa de 15 MB. Escolha uma menor.");

  if (modo !== "servidor") {
    // data: só na demonstração; o servidor só aceita imagens enviadas por /api/imagens.
    return paraDataUrl(await comprimir(arquivo, 640, 0.72));
  }

  const blob = await comprimir(arquivo, 1400, 0.82);
  const resp = await fetch("/api/imagens", {
    method: "POST",
    headers: { "Content-Type": "image/webp", Authorization: `Bearer ${senha}` },
    body: blob,
  });
  if (resp.status === 401) throw new Error("Senha incorreta. Entre de novo no painel.");
  const corpo = (await resp.json().catch(() => ({}))) as { url?: string; erro?: string };
  if (!resp.ok || !corpo.url) throw new Error(corpo.erro ?? "Não foi possível enviar a foto.");
  return corpo.url;
}
