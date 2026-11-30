// Respingo de tinta no ponto do clique: uma mancha irregular e gotas que se espalham.
// Feito à mão (SVG + Web Animations), sem pacote. Não roda com "reduzir movimento".

const SVG = 'http://www.w3.org/2000/svg';
const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Mancha irregular: um círculo com o raio variando ponto a ponto, com curvas suaves. */
function mancha(raio: number, pontos = 11): string {
  const p = Array.from({ length: pontos }, (_, i) => {
    const a = (i / pontos) * Math.PI * 2;
    const r = raio * (0.72 + Math.random() * 0.45);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const meio = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = `M${meio(p[pontos - 1], p[0]).join(' ')}`;
  p.forEach((ponto, i) => {
    const m = meio(ponto, p[(i + 1) % pontos]);
    d += ` Q${ponto.join(' ')} ${m.join(' ')}`;
  });
  return `${d}Z`;
}

/** Respinga tinta da cor `cor` (aceita var(--x)) no ponto x, y da tela. */
export function respingar(x: number, y: number, cor: string, tamanho = 70) {
  if (semMovimento()) return;
  const camada = document.createElement('div');
  camada.setAttribute('aria-hidden', 'true');
  Object.assign(camada.style, {
    position: 'fixed', left: `${x - tamanho}px`, top: `${y - tamanho}px`, width: `${tamanho * 2}px`, height: `${tamanho * 2}px`,
    pointerEvents: 'none', zIndex: '9999', overflow: 'visible',
  });
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '-100 -100 200 200');
  Object.assign(svg.style, { width: '100%', height: '100%', overflow: 'visible', fill: cor });
  camada.append(svg);
  document.body.append(camada);

  const origem = { transformOrigin: '0px 0px', transformBox: 'view-box' };
  const centro = document.createElementNS(SVG, 'path');
  centro.setAttribute('d', mancha(48));
  Object.assign(centro.style, origem);
  svg.append(centro);
  const giro = Math.random() * 60 - 30;
  const animacoes = [centro.animate(
    [
      { transform: 'scale(0) rotate(0deg)', opacity: 0.95 },
      { transform: `scale(1.08) rotate(${giro}deg)`, opacity: 0.9, offset: 0.3 },
      { transform: `scale(1.2) rotate(${giro}deg)`, opacity: 0 },
    ],
    { duration: 750, easing: 'cubic-bezier(.2,.9,.25,1)' },
  )];

  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 45;
    const gota = document.createElementNS(SVG, 'circle');
    gota.setAttribute('r', String(3 + Math.random() * 7));
    Object.assign(gota.style, origem);
    svg.append(gota);
    animacoes.push(gota.animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 0.95 },
        { transform: `translate(${Math.cos(a) * dist}px, ${Math.sin(a) * dist}px) scale(.25)`, opacity: 0 },
      ],
      { duration: 520 + Math.random() * 260, delay: 20, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'backwards' },
    ));
  }
  Promise.all(animacoes.map((a) => a.finished)).finally(() => camada.remove());
}

/** Respingo a partir de um clique. Clique pelo teclado (sem coordenadas) sai do centro do botão. */
export function respingarNoClique(e: { clientX: number; clientY: number; currentTarget: EventTarget | null }, cor: string, tamanho?: number) {
  let { clientX: x, clientY: y } = e;
  if (!x && !y && e.currentTarget instanceof Element) {
    const r = e.currentTarget.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top + r.height / 2;
  }
  respingar(x, y, cor, tamanho);
}
