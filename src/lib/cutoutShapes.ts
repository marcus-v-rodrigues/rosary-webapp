import * as THREE from 'three';
import { mulberry32 } from './paperTextures';

/**
 * Cria um `THREE.Shape` circular ou oval com leve irregularidade orgânica de recorte manual à tesoura.
 *
 * @param radius - Raio base do círculo em unidades do mundo 3D.
 * @param segments - Número de subdivisões angulares do contorno (padrão: `32`).
 * @param seed - Semente determinística para a variação orgânica (padrão: `1`).
 * @param wobble - Amplitude relativa da imperfeição manual na borda (padrão: `0.045`).
 * @param aspectY - Proporção vertical para gerar elipses/ovais (padrão: `1.0`).
 * @returns Instância fechada de `THREE.Shape` pronta para extrusão.
 */
export function createHandCutCircleShape(
  radius: number,
  segments = 32,
  seed = 1,
  wobble = 0.045,
  aspectY = 1.0
): THREE.Shape {
  const rand = mulberry32(seed);
  const phase1 = rand() * Math.PI * 2;
  const phase2 = rand() * Math.PI * 2;
  const shape = new THREE.Shape();

  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    const organic =
      1 +
      Math.sin(t * 3 + phase1) * wobble * 0.65 +
      Math.cos(t * 5 + phase2) * wobble * 0.35 +
      (rand() - 0.5) * wobble * 0.35;
    const x = Math.cos(t) * radius * organic;
    const y = Math.sin(t) * radius * aspectY * organic;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * Cria um `THREE.Shape` em formato de flor/roseta ondulada (usado nas contas Pai-Nosso, Entremeio e arbustos).
 *
 * @param outerRadius - Raio externo máximo das pétalas.
 * @param petals - Quantidade de ondas/pétalas ao redor do perímetro (padrão: `8`).
 * @param depthRatio - Profundidade relativa dos vales entre pétalas, de `0` a `1` (padrão: `0.14`).
 * @param seed - Semente determinística de micro-imperfeição (padrão: `1`).
 * @param aspectY - Escala vertical para molduras ovais como o Entremeio (padrão: `1.0`).
 * @returns Instância fechada de `THREE.Shape`.
 */
export function createScallopedShape(
  outerRadius: number,
  petals = 8,
  depthRatio = 0.14,
  seed = 1,
  aspectY = 1.0
): THREE.Shape {
  const rand = mulberry32(seed);
  const steps = petals * 10;
  const shape = new THREE.Shape();
  const phase = rand() * Math.PI;

  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const wave = Math.abs(Math.sin((t * petals) / 2));
    const jitter = 1 + Math.sin(t * 3 + phase) * 0.025 + (rand() - 0.5) * 0.015;
    const r = outerRadius * (1 - depthRatio + depthRatio * wave) * jitter;
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r * aspectY;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * Cria um `THREE.Shape` de estrela ou resplendor recortado em papel (halo ativo, estrelas e selos).
 *
 * @param outerRadius - Raio das pontas externas da estrela.
 * @param innerRadius - Raio dos vértices internos entre as pontas.
 * @param points - Número de pontas da estrela (padrão: `12`).
 * @param seed - Semente determinística para assimetria artesanal das pontas (padrão: `7`).
 * @returns Instância fechada de `THREE.Shape`.
 */
export function createStarburstShape(
  outerRadius: number,
  innerRadius: number,
  points = 12,
  seed = 7
): THREE.Shape {
  const rand = mulberry32(seed);
  const shape = new THREE.Shape();
  const total = points * 2;

  for (let i = 0; i <= total; i++) {
    const t = (i / total) * Math.PI * 2 - Math.PI / 2;
    const isOuter = i % 2 === 0;
    const baseR = isOuter ? outerRadius : innerRadius;
    const jitter = 1 + (rand() - 0.5) * 0.07;
    const r = baseR * jitter;
    const x = Math.cos(t) * r;
    const y = Math.sin(t) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * Monograma "M" mariano recortado para o centro do Entremeio.
 */
export function createMarianMShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.15, -0.14);
  s.lineTo(-0.12, 0.11);
  s.lineTo(-0.06, 0.11);
  s.lineTo(0.0, -0.02);
  s.lineTo(0.06, 0.11);
  s.lineTo(0.12, 0.11);
  s.lineTo(0.15, -0.14);
  s.lineTo(0.095, -0.14);
  s.lineTo(0.075, 0.01);
  s.lineTo(0.015, -0.10);
  s.lineTo(-0.015, -0.10);
  s.lineTo(-0.075, 0.01);
  s.lineTo(-0.095, -0.14);
  s.closePath();
  return s;
}

/** Posição vertical local (`Y`) do cruzamento da Cruz Latina tradicional. */
export const CROSS_CENTER_Y = 0.30;

/**
 * Contorno da Cruz Latina tradicional artesanal com o cruzamento deslocado para cima
 * (ponta superior do mesmo comprimento dos braços laterais e haste inferior mais longa).
 */
export function createCrossShape(
  halfW: number,
  halfH: number,
  topLen: number,
  bottomLen: number,
  armLen: number,
  flare = 0.02,
  centerY = CROSS_CENTER_Y
): THREE.Shape {
  const cy = centerY;
  const s = new THREE.Shape();
  s.moveTo(-(halfW + flare), cy + topLen);
  s.lineTo(halfW + flare, cy + topLen);
  s.lineTo(halfW, cy + halfH);
  s.lineTo(armLen, cy + halfH + flare);
  s.lineTo(armLen, cy - (halfH + flare));
  s.lineTo(halfW, cy - halfH);
  s.lineTo(halfW + flare, cy - bottomLen);
  s.lineTo(-(halfW + flare), cy - bottomLen);
  s.lineTo(-halfW, cy - halfH);
  s.lineTo(-armLen, cy - (halfH + flare));
  s.lineTo(-armLen, cy + halfH + flare);
  s.lineTo(-halfW, cy + halfH);
  s.closePath();
  return s;
}

export function createRollingHillShape(
  xMin: number,
  xMax: number,
  yBottom: number,
  yTop: number,
  seed: number,
  amp = 0.9
): THREE.Shape {
  const rand = mulberry32(seed);
  const shape = new THREE.Shape();
  shape.moveTo(xMin, yBottom);
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = xMin + (xMax - xMin) * t;
    const y =
      yTop +
      Math.sin(t * Math.PI * 3 + seed) * amp +
      Math.cos(t * Math.PI * 7 + seed * 0.5) * (amp * 0.35) +
      (rand() - 0.5) * 0.08;
    shape.lineTo(x, y);
  }
  shape.lineTo(xMax, yBottom);
  shape.closePath();
  return shape;
}

export function createPaperPineShape(scale = 1, seed = 1): THREE.Shape {
  const rand = mulberry32(seed);
  const s = new THREE.Shape();
  const w = (v: number) => v * scale * (1 + (rand() - 0.5) * 0.06);
  const h = (v: number) => v * scale;

  s.moveTo(-w(0.18), 0);
  s.lineTo(-w(0.18), h(0.7));
  s.lineTo(-w(1.35), h(0.75));
  s.lineTo(-w(0.65), h(1.75));
  s.lineTo(-w(1.08), h(1.82));
  s.lineTo(-w(0.48), h(2.85));
  s.lineTo(-w(0.75), h(2.92));
  s.lineTo(0, h(4.15));
  s.lineTo(w(0.75), h(2.92));
  s.lineTo(w(0.48), h(2.85));
  s.lineTo(w(1.08), h(1.82));
  s.lineTo(w(0.65), h(1.75));
  s.lineTo(w(1.35), h(0.75));
  s.lineTo(w(0.18), h(0.7));
  s.lineTo(w(0.18), 0);
  s.closePath();
  return s;
}

export function createLeafShape(len: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(len * 0.45, 0.34, len, 0.02);
  s.quadraticCurveTo(len * 0.48, -0.32, 0, 0);
  return s;
}

/**
 * Extruda um `THREE.Shape` 2D como uma folha fina de papel cartão com chanfro suave nas bordas.
 *
 * @remarks
 * Lembre-se de chamar `geometry.dispose()` na desmontagem do componente React para liberar memória WebGL.
 *
 * @param shape - Contorno 2D fechado a ser extrudado.
 * @param depth - Espessura da folha de papel no eixo `Z` (padrão: `0.042`).
 * @param bevel - Espessura do chanfro que capta luz rasante nas quinas (padrão: `0.0045`).
 * @returns Geometria `THREE.ExtrudeGeometry` com grupos de material `[0: faces, 1: bordas]`.
 */
export function createExtrudedPaperGeometry(
  shape: THREE.Shape,
  depth = 0.042,
  bevel = 0.0045
): THREE.ExtrudeGeometry {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 1,
    curveSegments: 14
  });
}

/**
 * Cria a geometria de calota metálica de um rebite "bailarina" de latão (*brass brad*).
 *
 * @param radius - Raio da cabeça do rebite (padrão: `0.05`).
 * @returns `THREE.BufferGeometry` orientada com o domo voltado para `+Z`.
 */
export function createBrassBradGeometry(radius = 0.05): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(radius, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
  geom.scale(1, 0.52, 1);
  geom.rotateX(Math.PI / 2);
  return geom;
}
