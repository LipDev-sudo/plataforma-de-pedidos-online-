import * as THREE from 'three';

/** Base comum das cenas: renderizador, câmera, ajuste de tamanho, laço de quadros e limpeza. */
export function montarBase(canvas: HTMLCanvasElement, fundo: string) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(fundo);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  const ajustar = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Em tela de celular (em pé), abre o campo de visão para a cena caber.
    camera.fov = w < h ? 68 : 50;
    camera.updateProjectionMatrix();
  };
  ajustar();
  window.addEventListener('resize', ajustar);
  let id = 0, ultimo = 0, inicio = 0, parado = false;
  let quadro: (t: number, dt: number) => void = () => {};
  const laco = (agora: number) => {
    if (parado) return;
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    quadro((agora - inicio) / 1000, dt);
    renderer.render(cena, camera);
    id = requestAnimationFrame(laco);
  };
  /** Começa o laço de quadros depois que a cena está montada. */
  const comecar = (q: (t: number, dt: number) => void) => {
    quadro = q;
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
    renderer.dispose();
  };
  return { renderer, cena, camera, comecar, parar };
}

/** Curvas de tempo. */
export const entre = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const suave = (x: number) => x * x * (3 - 2 * x);
export const saida = (x: number) => 1 - Math.pow(1 - x, 3);
export const entrada = (x: number) => x * x * x;
