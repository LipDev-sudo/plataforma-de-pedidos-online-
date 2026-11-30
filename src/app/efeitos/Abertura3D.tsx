import { useEffect, useRef, useState, type ReactNode } from 'react';
import { deveAbrir } from './abertura';
import './abertura3d.css';

/** Uma cena 3D monta no canvas e devolve como parar (e liberar a memória da placa de vídeo). */
export type Cena<O> = (canvas: HTMLCanvasElement, opcoes: O) => { parar: () => void };

function temWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Abertura 3D em tela cheia (~5 s). O Three.js e a cena só são baixados quando a abertura
 * vai mesmo aparecer. Sem WebGL, ou se a cena falhar, mostra a abertura 2D (`reserva`).
 */
export function Abertura3D<O>({ carregar, opcoes, titulo, subtitulo, logo, reserva, duracao = 4200, tema = '' }: {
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
  const canvas = useRef<HTMLCanvasElement>(null);
  const opcoesRef = useRef(opcoes);
  const pararCena = useRef<(() => void) | undefined>(undefined);

  // Baixa a cena e começa; o relógio só corre depois que a cena está na tela.
  useEffect(() => {
    if (fase !== 'carregando' || !canvas.current) return;
    let parar: (() => void) | undefined;
    let vivo = true;
    carregar()
      .then((m) => {
        if (!vivo || !canvas.current) return;
        parar = m.default(canvas.current, opcoesRef.current).parar;
        setFase('on');
      })
      .catch(() => vivo && setFase('reserva'));
    return () => {
      vivo = false;
      // A cena continua até o fim da saída; quem para é o efeito abaixo.
      if (parar) pararCena.current = parar;
    };
  }, [fase, carregar]);
  useEffect(() => {
    if (fase !== 'on') return;
    const sair = window.setTimeout(() => setFase('saindo'), duracao);
    const pular = () => setFase('saindo');
    window.addEventListener('keydown', pular, { once: true });
    return () => { window.clearTimeout(sair); window.removeEventListener('keydown', pular); };
  }, [fase, duracao]);
  useEffect(() => {
    if (fase !== 'saindo') return;
    const fim = window.setTimeout(() => setFase('off'), 800);
    return () => window.clearTimeout(fim);
  }, [fase]);
  // Ao sair da tela, libera a cena 3D.
  useEffect(() => () => pararCena.current?.(), []);
  useEffect(() => { if (fase === 'off') pararCena.current?.(); }, [fase]);

  if (fase === 'off') return null;
  if (fase === 'reserva') return <>{reserva}</>;
  return (
    <div className={`abertura3d ${tema} ${fase === 'saindo' ? 'saindo' : ''} ${fase === 'on' || fase === 'saindo' ? 'rodando' : ''}`} aria-hidden="true" onClick={() => fase === 'on' && setFase('saindo')}>
      <canvas ref={canvas} />
      <div className="abertura3d-texto">
        {logo ? <img src={logo} alt="" /> : null}
        {subtitulo ? <p className="abertura3d-sub">{subtitulo}</p> : null}
        <p className="abertura3d-titulo">
          {titulo.split('').map((l, i) => <span key={i} style={{ animationDelay: `${1.2 + i * 0.045}s` }}>{l === ' ' ? ' ' : l}</span>)}
        </p>
      </div>
    </div>
  );
}
