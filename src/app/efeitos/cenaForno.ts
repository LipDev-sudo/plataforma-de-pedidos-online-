import * as THREE from 'three';
import { acelerar, desacelerar, entre, montarBase, pousar } from './montagem';

/**
 * Abertura do cardápio: a câmera entra pela boca de um forno a lenha (abóbada de tijolos),
 * o fogo tremula no fundo, as brasas sobem e a pizza sai do forno girando até encher a tela.
 */
export default function cenaForno(canvas: HTMLCanvasElement, opcoes: { cor: string }, progresso: (p: number) => void) {
  const base = montarBase(canvas, '#070403', { progresso, brilho: { forca: 0.85, limiar: 0.6, raio: 0.55 } });
  const { cena } = base;
  cena.fog = new THREE.Fog('#070403', 7, 20);

  // Luzes: fogo laranja no fundo, brilho quente perto da câmera e uma luz ambiente baixa.
  const fogo = new THREE.PointLight('#ff7a2a', 40, 14, 1.6);
  fogo.position.set(0, 0.2, -6.2);
  cena.add(fogo, new THREE.AmbientLight('#ffb38a', 0.25));
  const frente = new THREE.PointLight('#ffd2a6', 18, 12, 1.5);
  frente.position.set(0, 1.5, 2);
  cena.add(frente);
  // Luz quente presa à câmera: ilumina a fachada e a pizza quando ela chega perto.
  const lanterna = new THREE.PointLight('#fff0d8', 9, 9, 1.4);
  lanterna.position.set(0, 0.6, 0.5);
  base.camera.add(lanterna);
  cena.add(base.camera);

  // Abóbada: arcos de tijolos ficando mais estreitos no fundo.
  const arcos = 15, porArco = 24;
  const tijolos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.52, 0.26, 0.48), new THREE.MeshStandardMaterial({ roughness: 0.92 }), arcos * porArco);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), um = new THREE.Vector3(1, 1, 1), cor = new THREE.Color();
  let k = 0;
  for (let a = 0; a < arcos; a++) {
    const raio = 2.6 - Math.max(0, a - 9) * 0.32;
    for (let i = 0; i < porArco; i++) {
      const ang = Math.PI * (i / (porArco - 1)) + (a % 2 ? 0.06 : 0);
      p.set(Math.cos(ang) * raio, Math.sin(ang) * raio - 0.6, -a * 0.5);
      q.setFromEuler(new THREE.Euler(0, 0, ang - Math.PI / 2));
      m.compose(p, q, um);
      tijolos.setMatrixAt(k, m);
      tijolos.setColorAt(k, cor.setHSL(0.04 + Math.random() * 0.02, 0.5, 0.2 + Math.random() * 0.12));
      k++;
    }
  }
  cena.add(tijolos);

  // Lastro do forno e brasas acesas no chão.
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 8), new THREE.MeshStandardMaterial({ color: '#2a1810', roughness: 1 }));
  chao.rotation.x = -Math.PI / 2;
  chao.position.set(0, -0.6, -3.4);
  cena.add(chao);

  // Fachada do forno: parede com a boca em arco, por onde a câmera entra.
  const parede = new THREE.Shape();
  parede.moveTo(-9, -4); parede.lineTo(9, -4); parede.lineTo(9, 6); parede.lineTo(-9, 6); parede.lineTo(-9, -4);
  const boca = new THREE.Path();
  boca.moveTo(-2.35, -0.6); boca.lineTo(-2.35, -0.6); boca.absarc(0, -0.6, 2.35, Math.PI, 0, true); boca.lineTo(2.35, -0.6); boca.lineTo(-2.35, -0.6);
  parede.holes.push(boca);
  const fachada = new THREE.Mesh(new THREE.ExtrudeGeometry(parede, { depth: 0.7, bevelEnabled: false, curveSegments: 40 }), new THREE.MeshStandardMaterial({ color: '#4a2a1a', roughness: 0.95 }));
  fachada.position.z = 0.35;
  cena.add(fachada);
  // Aro de tijolos claros contornando a boca.
  const aro = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.16, 10, 60, Math.PI), new THREE.MeshStandardMaterial({ color: '#b5653a', roughness: 0.8, emissive: '#ff5a1a', emissiveIntensity: 0.18 }));
  aro.position.set(0, -0.6, 1.08);
  cena.add(aro);
  const lenha = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const tora = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 8), new THREE.MeshStandardMaterial({ color: '#3a2214', emissive: '#ff4d0a', emissiveIntensity: 0.25 + Math.random() * 0.4 }));
    tora.rotation.set(Math.PI / 2, 0, (i - 2) * 0.4);
    tora.position.set((i - 2) * 0.32, -0.5, -6.6 + Math.random() * 0.3);
    lenha.add(tora);
  }
  cena.add(lenha);

  // Brasas (partículas que brilham e somam luz).
  const n = base.qualidade === "alta" ? 360 : 150;
  const posicoes = new Float32Array(n * 3);
  const velocidades = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    posicoes.set([(Math.random() - 0.5) * 3, Math.random() * 2.8 - 0.5, -2 - Math.random() * 5], i * 3);
    velocidades[i] = 0.4 + Math.random() * 0.9;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(posicoes, 3));
  const brasas = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffae4a', size: 0.05, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  cena.add(brasas);

  // Pizza: massa, molho, queijo, manjericão e uma calabresa na cor da marca.
  const pizza = new THREE.Group();
  const massa = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.9, 0.12, 48), new THREE.MeshStandardMaterial({ color: '#d39a52', roughness: 0.8 }));
  const borda = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.08, 12, 48), new THREE.MeshStandardMaterial({ color: '#b97934', roughness: 0.85 }));
  borda.rotation.x = Math.PI / 2;
  borda.position.y = 0.07;
  const molho = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.13, 48), new THREE.MeshStandardMaterial({ color: '#b3301c', roughness: 0.6 }));
  pizza.add(massa, borda, molho);
  const queijo = new THREE.MeshStandardMaterial({ color: '#f5e6c4', roughness: 0.5 });
  for (let i = 0; i < 11; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 0.62;
    const pedaco = new THREE.Mesh(new THREE.SphereGeometry(0.11 + Math.random() * 0.06, 14, 10), queijo);
    pedaco.scale.set(1, 0.28, 1);
    pedaco.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r);
    pizza.add(pedaco);
  }
  const folha = new THREE.MeshStandardMaterial({ color: '#2f7d40', roughness: 0.6 });
  const marca = new THREE.MeshStandardMaterial({ color: opcoes.cor, roughness: 0.55 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3, r = 0.25 + (i % 3) * 0.17;
    const item = new THREE.Mesh(i % 2 ? new THREE.SphereGeometry(0.07, 10, 8) : new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16), i % 2 ? folha : marca);
    if (i % 2) item.scale.set(1.4, 0.3, 0.8);
    item.position.set(Math.cos(a) * r, 0.1, Math.sin(a) * r);
    pizza.add(item);
  }
  cena.add(pizza);

  base.comecar((t, dt) => {
    const { camera } = base;
    // Câmera: de fora do forno até a boca (0–2,6 s), balançando de leve.
    const ida = desacelerar(entre(t, 0, 2.9));
    camera.position.set(Math.sin(t * 0.8) * 0.15, 0.35 + Math.sin(t * 1.3) * 0.04, 10 - ida * 6.2);
    camera.lookAt(0, -0.1, -6);

    // Fogo tremulando.
    fogo.intensity = 38 + Math.sin(t * 17) * 5 + Math.sin(t * 7.3) * 7 + Math.random() * 4;

    // Brasas subindo e voltando para baixo quando saem do forno.
    const pos = brasas.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + velocidades[i] * dt;
      let x = pos.getX(i) + Math.sin(t * 2 + i) * dt * 0.15;
      if (y > 2.4) { y = -0.5; x = (Math.random() - 0.5) * 3; }
      pos.setXY(i, x, y);
    }
    pos.needsUpdate = true;

    // Pizza: parada no fundo do forno, depois vem girando até cobrir a tela (2,4–4,3 s).
    const voo = entre(t, 2.4, 4.3);
    const v = acelerar(voo);
    pizza.position.set(0, -0.45 + desacelerar(voo) * 0.75, -5.6 + v * (camera.position.z - 5.6 + 0.7));
    pizza.rotation.x = 0.15 + pousar(voo) * 1.25;
    pizza.rotation.z = t * 0.6 + v * 2.5;
    pizza.scale.setScalar(1 + v * 0.6);
  });

  return { pronto: base.preparar(), iniciar: base.iniciar, parar: base.parar };
}
