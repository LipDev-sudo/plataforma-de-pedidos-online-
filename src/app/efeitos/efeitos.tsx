import { useEffect, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import './efeitos.css';

// Antes do primeiro desenho da tela: sem JavaScript, nada fica escondido.
if (typeof document !== 'undefined') document.documentElement.classList.add('efeitos');

const semMovimento = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Mostra cada elemento com `data-revelar` quando ele entra na tela, inclusive os que aparecem depois. */
export function useRevelarAoRolar() {
  useEffect(() => {
    const visto = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('visivel');
          visto.unobserve(e.target);
        }
      }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    const observar = (raiz: ParentNode) => raiz.querySelectorAll('[data-revelar]:not(.visivel)').forEach((el) => visto.observe(el));
    observar(document);
    const novos = new MutationObserver(() => observar(document));
    novos.observe(document.body, { childList: true, subtree: true });
    return () => { visto.disconnect(); novos.disconnect(); };
  }, []);
}

/** Atraso em cascata para itens de uma lista: style={atraso(i)}. */
export const atraso = (i: number) => ({ '--i': i }) as CSSProperties;

/** Título que surge palavra por palavra. O texto continua inteiro para leitores de tela. */
export function Palavras({ texto }: { texto: string }) {
  return (
    <span className="palavras">
      {texto.split(/\s+/).filter(Boolean).map((p, i, todas) => (
        <span key={`${p}-${i}`} style={atraso(i)}>{p}{i < todas.length - 1 ? ' ' : ''}</span>
      ))}
    </span>
  );
}

/** Faixa que rola sem parar (pausa ao passar o mouse). Decorativa: o conteúdo já está na página. */
export function Faixa({ itens, className = '', duracao = 45 }: { itens: ReactNode[]; className?: string; duracao?: number }) {
  const lista = (copia: number) => itens.map((item, i) => <span key={`${copia}-${i}`} className="flex shrink-0 items-center">{item}</span>);
  return (
    <div className={`faixa ${className}`} aria-hidden="true">
      <div className="faixa-trilho" style={{ '--duracao': `${duracao}s` } as CSSProperties}>
        {lista(0)}
        {lista(1)}
      </div>
    </div>
  );
}

/** Inclinação 3D com luz seguindo o ponteiro. Só com mouse e sem "reduzir movimento". */
export const inclinar = {
  onPointerMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse' || semMovimento()) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.dataset.ativo = '';
    el.style.setProperty('--ry', `${(x - 0.5) * 8}deg`);
    el.style.setProperty('--rx', `${(0.5 - y) * 8}deg`);
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
  },
  onPointerLeave(e: PointerEvent<HTMLElement>) {
    const el = e.currentTarget;
    delete el.dataset.ativo;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  },
};
