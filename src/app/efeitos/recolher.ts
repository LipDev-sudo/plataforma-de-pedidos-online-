const semMovimento = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Recolhe o elemento (some e fecha o espaço) antes de ele sair da lista. */
export function recolher(el: Element | null | undefined): Promise<void> {
  if (!(el instanceof HTMLElement) || semMovimento()) return Promise.resolve();
  const altura = el.offsetHeight;
  return el
    .animate(
      [
        { height: `${altura}px`, opacity: 1, transform: "none" },
        { height: `${altura}px`, opacity: 0, transform: "translateX(-16px)", offset: 0.55 },
        { height: "0px", opacity: 0, transform: "translateX(-16px)", paddingTop: "0px", paddingBottom: "0px", marginTop: "0px", borderWidth: "0px" },
      ],
      { duration: 320, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "forwards" },
    )
    .finished.then(() => undefined)
    .catch(() => undefined);
}
