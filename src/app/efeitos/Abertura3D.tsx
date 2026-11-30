import { useEffect, useRef, useState, type ReactNode } from 'react';
import { deveAbrir } from './abertura';
import type { Montada } from './montagem';
import './abertura3d.css';

/** Uma cena monta no canvas, avisa o progresso do carregamento e devolve como começar e parar. */
export type Cena<O> = (canvas: HTMLCanvasElement, opcoes: O, progresso: (p: number) => void) => Montada;

function temWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Abertura 3D em tela cheia (~5 s). Enquanto o Three.js e a cena carregam, mostra um contador
 * com o progresso real (nunca volta para trás). Sem WebGL, ou se a cena falhar, mostra a
 * abertura 2D (`reserva`). Se nada ficar pronto em 6 s, a abertura é pulada.
 */
export function Abertura3D<O>({ carregar, opcoes, titulo, subtitulo, logo, reserva, duracao = 4300, tema = '' }: {
  carregar: () => Promise<{ default: Cena<O> }>;
  opcoes: O;
  titulo: string;
  subtitulo?: string;
  logo?: string;
  reserva: ReactNode;
  duracao?: number;
  tema?: string;
}) {
  const [fase, setFase] = useState<'off' | 'carregando' | 'on' | 'saindo' | 'reserva'>(() =>
    deveAbrir() ? (temWebGL() ? 'carregando' : 'reserva') : 'off',
  );
  const [pct, setPct] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const opcoesRef = useRef(opcoes);
  const cena = useRef<Montada | null>(null);
  useEffect(() => { opcoesRef.current = opcoes; });

  // Carregamento: 0–40% código da cena, 40–90% texturas, 90–100% shaders compilados.
  useEffect(() => {
    if (fase !== 'carregando' || !canvas.current) return;
    let vivo = true, alvo = 6, mostrado = 0, quadro = 0, antes = performance.now();
    // Sobe pelo tempo (não por quadro): mesmo com a placa ocupada compilando, chega ao alvo.
    const subir = (agora: number) => {
      const dt = Math.min(0.1, (agora - antes) / 1000);
      antes = agora;
      mostrado = Math.min(alvo, mostrado + Math.max(70 * dt, (alvo - mostrado) * (1 - Math.exp(-dt * 7)))); // só sobe
      setPct(Math.round(mostrado));
      if (vivo && mostrado < 100) quadro = requestAnimationFrame(subir);
    };
    quadro = requestAnimationFrame(subir);
    const desistir = window.setTimeout(() => vivo && setFase('off'), 6000);
    carregar()
      .then(async (m) => {
        if (!vivo || !canvas.current) return;
        alvo = 40;
        const montada = m.default(canvas.current, opcoesRef.current, (p) => { alvo = Math.max(alvo, 40 + p * 50); });
        cena.current = montada;
        await montada.pronto;
        window.clearTimeout(desistir); // pronto: o limite de tempo não vale mais
        alvo = 100;
        // Espera o contador chegar a 100 e segura um instante antes de a cena começar.
        await new Promise<void>((r) => { const ver = () => (mostrado >= 100 ? window.setTimeout(r, 220) : requestAnimationFrame(ver)); ver(); });
        if (!vivo) return;
        montada.iniciar();
        setFase('on');
      })
      .catch(() => vivo && setFase('reserva'));
    return () => { vivo = false; cancelAnimationFrame(quadro); window.clearTimeout(desistir); };
  }, [fase, carregar]);

  useEffect(() => {
    if (fase !== 'on') return;
    const sair = window.setTimeout(() => setFase('saindo'), duracao);
    const pular = () => setFase('saindo');
    window.addEventListener('keydown', pular, { once: true });
    return () => { window.clearTimeout(sair); window.removeEventListener('keydown', pular); };
  }, [fase, duracao]);
  // Saída: a cortina sobe e a página "assenta" por baixo.
  useEffect(() => {
    if (fase !== 'saindo') return;
    document.documentElement.classList.add('a3-entrada');
    const fim = window.setTimeout(() => setFase('off'), 950);
    const limpa = window.setTimeout(() => document.documentElement.classList.remove('a3-entrada'), 2200);
    return () => { window.clearTimeout(fim); window.clearTimeout(limpa); };
  }, [fase]);
  useEffect(() => { if (fase === 'off') cena.current?.parar(); }, [fase]);
  useEffect(() => () => cena.current?.parar(), []);

  if (fase === 'off') return null;
  if (fase === 'reserva') return <>{reserva}</>;
  const rodando = fase === 'on' || fase === 'saindo';
  const pular = () => (fase === 'on' ? setFase('saindo') : setFase('off'));
  return (
    <div className={`abertura3d ${tema} ${rodando ? 'rodando' : ''} ${fase === 'saindo' ? 'saindo' : ''}`}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="a3-grao" aria-hidden="true" />
      <div className="a3-carregando" aria-live="polite">
        <p className="a3-marca">{titulo}</p>
        <p className="a3-contador"><span>{pct}</span>%</p>
        <div className="a3-barra" aria-hidden="true"><i style={{ transform: `scaleX(${pct / 100})` }} /></div>
      </div>
      <div className="abertura3d-texto" aria-hidden="true">
        {logo ? <img src={logo} alt="" /> : null}
        {subtitulo ? <p className="abertura3d-sub"><span>{subtitulo}</span></p> : null}
        <p className="abertura3d-titulo">
          {titulo.split('').map((l, i) => <span key={i} style={{ animationDelay: `${0.9 + i * 0.025}s` }}>{l === ' ' ? ' ' : l}</span>)}
        </p>
      </div>
      <button type="button" className="a3-pular" onClick={pular}>Pular</button>
    </div>
  );
}
