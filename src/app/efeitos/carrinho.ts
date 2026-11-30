// A foto do prato voa em arco até o ícone do carrinho (o que estiver visível: barra de baixo
// no celular, menu no computador) e o ícone dá um pulo ao receber.

const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function voarAteCarrinho(origem: Element | null | undefined): Promise<void> {
  if (semMovimento() || !(origem instanceof HTMLImageElement)) return Promise.resolve();
  const alvo = [...document.querySelectorAll<HTMLElement>('[data-carrinho]')].find((el) => el.getBoundingClientRect().width > 0);
  if (!alvo) return Promise.resolve();
  const de = origem.getBoundingClientRect();
  const para = alvo.getBoundingClientRect();
  const lado = Math.min(96, de.width, de.height);
  const foto = document.createElement('img');
  foto.src = origem.currentSrc || origem.src;
  foto.alt = '';
  foto.setAttribute('aria-hidden', 'true');
  Object.assign(foto.style, {
    position: 'fixed', left: `${de.left + de.width / 2 - lado / 2}px`, top: `${de.top + de.height / 2 - lado / 2}px`,
    width: `${lado}px`, height: `${lado}px`, objectFit: 'cover', borderRadius: '50%', zIndex: '9998',
    pointerEvents: 'none', boxShadow: '0 12px 32px rgb(0 0 0 / .45)',
  });
  document.body.append(foto);
  const dx = para.left + para.width / 2 - (de.left + de.width / 2);
  const dy = para.top + para.height / 2 - (de.top + de.height / 2);
  const subida = Math.min(160, Math.abs(dx) * 0.3 + 60);
  return foto
    .animate(
      [
        { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - subida}px) scale(.75) rotate(-12deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(8deg)`, opacity: 0.5 },
      ],
      { duration: 720, easing: 'cubic-bezier(.45,0,.2,1)' },
    )
    .finished.then(() => {
      foto.remove();
      alvo.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(.95)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
    })
    .catch(() => foto.remove());
}
