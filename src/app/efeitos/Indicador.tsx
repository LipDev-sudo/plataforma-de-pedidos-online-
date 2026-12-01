import { useLayoutEffect, useRef } from "react";

/**
 * Marca o item ativo de um menu ou de abas e desliza até o próximo quando a seleção muda.
 * Fica dentro do contêiner (que precisa de `relative`) e procura o ativo pelo seletor
 * `alvo` (ex.: `[aria-current="page"]`). A aparência vem de `className`.
 */
export function Indicador({ alvo, className = "" }: { alvo: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const pai = el?.parentElement;
    if (!el || !pai) return;
    const mover = () => {
      const ativo = pai.querySelector<HTMLElement>(alvo);
      if (!ativo) {
        el.style.opacity = "0";
        return;
      }
      el.style.opacity = "1";
      el.style.width = `${ativo.offsetWidth}px`;
      el.style.height = `${ativo.offsetHeight}px`;
      el.style.transform = `translate(${ativo.offsetLeft}px, ${ativo.offsetTop}px)`;
      // A primeira posição entra sem deslizar; daí em diante, desliza.
      requestAnimationFrame(() => el.classList.add("indicador-pronto"));
    };
    mover();
    const tamanho = new ResizeObserver(mover);
    tamanho.observe(pai);
    const selecao = new MutationObserver(mover);
    selecao.observe(pai, { attributes: true, subtree: true, attributeFilter: ["aria-current", "aria-pressed", "aria-selected"] });
    return () => {
      tamanho.disconnect();
      selecao.disconnect();
    };
  }, [alvo]);

  return <span ref={ref} aria-hidden="true" className={`indicador ${className}`} />;
}
