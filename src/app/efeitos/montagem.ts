import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/** O que a abertura recebe de cada cena. */
export interface Montada {
  /** Resolve quando texturas carregaram e os shaders foram compilados (sem engasgo no 1º quadro). */
  pronto: Promise<void>;
  /** Começa o relógio da cena. */
  iniciar: () => void;
  parar: () => void;
}

/** Celular, poucos núcleos ou pouca memória: menos pixels, menos partículas, sem brilho. */
export function qualidadeDoAparelho(): 'baixa' | 'alta' {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const toque = window.matchMedia('(pointer: coarse)').matches;
  const fraco = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
  return toque || fraco || window.innerWidth < 820 ? 'baixa' : 'alta';
}

/**
 * Base comum das cenas: renderizador, câmera, brilho (só em aparelho forte), carregamento com
 * progresso real, aquecimento dos shaders, queda automática de resolução se os quadros pesarem.
 */
export function montarBase(canvas: HTMLCanvasElement, fundo: string, opcoes: { progresso?: (p: number) => void; brilho?: { forca: number; limiar: number; raio?: number } } = {}) {
  const qualidade = qualidadeDoAparelho();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: qualidade === 'alta', powerPreference: 'high-performance' });
  let pixels = Math.min(window.devicePixelRatio, qualidade === 'alta' ? 1.75 : 1.25);
  renderer.setPixelRatio(pixels);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(fundo);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);

  let composer: EffectComposer | null = null;
  if (qualidade === 'alta' && opcoes.brilho) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(cena, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), opcoes.brilho.forca, opcoes.brilho.raio ?? 0.5, opcoes.brilho.limiar));
    composer.addPass(new OutputPass());
  }
  const desenhar = () => (composer ? composer.render() : renderer.render(cena, camera));

  const ajustar = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w < h ? 68 : 50; // celular em pé: campo de visão maior para a cena caber
    camera.updateProjectionMatrix();
  };
  ajustar();
  window.addEventListener('resize', ajustar);

  // Texturas passam por este gerente: o contador da abertura mostra o progresso real.
  const gerente = new THREE.LoadingManager();
  let carregando = false;
  gerente.onStart = () => { carregando = true; };
  gerente.onProgress = (_url, feitos, total) => opcoes.progresso?.(feitos / total);

  let quadro: (t: number, dt: number) => void = () => {};
  let id = 0, ultimo = 0, inicio = 0, parado = false, medidos = 0, soma = 0;
  const laco = (agora: number) => {
    if (parado) return;
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    // Nos primeiros 40 quadros, se a média ficar abaixo de ~40 fps, baixa a resolução.
    if (medidos < 40) {
      soma += dt;
      if (++medidos === 40 && soma / 40 > 1 / 40 && pixels > 0.8) {
        pixels = Math.max(0.75, pixels - 0.5);
        renderer.setPixelRatio(pixels);
        ajustar();
      }
    }
    quadro((agora - inicio) / 1000, dt);
    desenhar();
    id = requestAnimationFrame(laco);
  };

  /** Registra a função de cada quadro (t = segundos desde iniciar). */
  const comecar = (q: (t: number, dt: number) => void) => { quadro = q; };

  /** Espera as texturas e compila os shaders desenhando o quadro inicial (fica escondido até iniciar). */
  const preparar = () => new Promise<void>((resolver) => {
    let feito = false;
    const fim = () => {
      if (feito) return;
      feito = true;
      quadro(0, 0);
      renderer.compile(cena, camera);
      desenhar();
      resolver();
    };
    if (!carregando) fim();
    else {
      gerente.onLoad = fim;
      window.setTimeout(fim, 5000); // textura travada não segura a abertura
    }
  });

  const iniciar = () => {
    ultimo = inicio = performance.now();
    id = requestAnimationFrame(laco);
  };
  const parar = () => {
    if (parado) return;
    parado = true;
    cancelAnimationFrame(id);
    window.removeEventListener('resize', ajustar);
    cena.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((mat) => { (mat as THREE.MeshStandardMaterial).map?.dispose(); mat.dispose(); });
    });
    composer?.dispose();
    renderer.dispose();
  };
  return { renderer, cena, camera, gerente, qualidade, comecar, preparar, iniciar, parar };
}

/** Curva cúbica de Bézier como no CSS (resolve x por Newton-Raphson). */
export function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const x = (s: number) => ((ax * s + bx) * s + cx) * s;
  return (p: number) => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    let s = p;
    for (let i = 0; i < 6; i++) {
      const d = (3 * ax * s + 2 * bx) * s + cx;
      if (Math.abs(d) < 1e-6) break;
      s -= (x(s) - p) / d;
    }
    return ((ay * s + by) * s + cy) * s;
  };
}

/** Curvas do Material 3: entrada (emphasized decelerate) e saída (emphasized accelerate). */
export const desacelerar = bezier(0.05, 0.7, 0.1, 1);
export const acelerar = bezier(0.3, 0, 0.8, 0.15);
export const suave = bezier(0.2, 0, 0, 1);
/** Pouso com sobrepasso (passa um pouco e volta), para impactos. */
export const pousar = (x: number) => { const c = 1.7, c3 = c + 1; return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const entre = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
