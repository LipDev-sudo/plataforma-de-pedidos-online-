// A abertura mora no index.html (aparece antes do JavaScript) e espera a página avisar que está pronta.
declare global {
  interface Window {
    aberturaPronta?: () => void;
  }
}

/** Avisa a abertura que a página está pronta. Na página inicial, espera a foto de capa chegar. */
export function avisarPronto(capa?: string) {
  const pronto = () => window.aberturaPronta?.();
  if (!capa) return pronto();
  const foto = new Image();
  foto.onload = foto.onerror = pronto;
  foto.src = capa;
}
