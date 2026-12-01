// A abertura mora no index.html (aparece antes do JavaScript) e espera a página avisar que está pronta.
declare global {
  interface Window {
    aberturaPronta?: (nome?: string) => void;
  }
}

/** Avisa a abertura que a página está pronta, depois que a foto principal chega (se houver). */
export function avisarPronto(nome: string, foto?: string) {
  const pronto = () => window.aberturaPronta?.(nome);
  if (!foto) return pronto();
  const img = new Image();
  img.onload = img.onerror = pronto;
  img.src = foto;
}
