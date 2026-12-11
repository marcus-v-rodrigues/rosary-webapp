import * as THREE from 'three';

/**
 * Gerador pseudo-aleatório determinístico de 32 bits (algoritmo Mulberry32).
 *
 * @param seed - Semente inteira inicial.
 * @returns Função geradora que produz floats uniformes no intervalo `[0, 1)`.
 *
 * @example
 * ```ts
 * const rand = mulberry32(42);
 * const sample = rand(); // Sempre retorna o mesmo valor para seed=42
 * ```
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const c = new THREE.Color(hex);
  return {
    r: Math.round(c.r * 255),
    g: Math.round(c.g * 255),
    b: Math.round(c.b * 255)
  };
}

/**
 * Parâmetros de customização visual dos materiais PBR de papel recortado.
 */
export interface CutoutMaterialOptions {
  /** Adiciona traços diagonais simulando hachura de lápis de cor / giz pastel. Padrão: `false`. */
  hatched?: boolean;
  /** Adiciona veios orgânicos verticais a lápis para imitar papel amadeirado. Padrão: `false`. */
  woodGrain?: boolean;
  /** Fator de repetição UV (`wrapS`/`wrapT`) da textura de papel. Padrão: `0.28`. */
  repeat?: number;
  /** Intensidade do relevo de fibras no `bumpMap`. Padrão: `0.032`. */
  bumpScale?: number;
  /** Rugosidade superficial PBR (valores altos geram papel fosco). Padrão: `0.92`. */
  roughness?: number;
  /** Cor hexadecimal de brilho interno para destacar a peça ativa. Padrão: `'#000000'`. */
  emissive?: string;
  /** Intensidade da emissão luminosa. Padrão: `0`. */
  emissiveIntensity?: number;
  /** Semente determinística para distribuição de manchas e microfibras. Padrão: `101`. */
  seed?: number;
}

/**
 * Interface do singleton gerador e cache de materiais PBR procedurais da cena 3D.
 */
export interface PaperMaterialFactory {
  /**
   * Obtém (ou cria em cache) o par `[faceMaterial, edgeMaterial]` para malhas `ExtrudeGeometry`,
   * simulando a face colorida e o miolo fibroso claro na borda cortada do papel cartão.
   */
  getCutoutMaterials: (
    hexColor: string,
    options?: CutoutMaterialOptions
  ) => [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial];
  /** Cria material difuso + relevo para grandes planos de fundo (UV `0..1`). */
  getBackdropMaterial: (
    hexColor: string,
    repeatX?: number,
    repeatY?: number
  ) => THREE.MeshStandardMaterial;
  /** Material metálico dourado envelhecido para os rebites "bailarina" de latão. */
  brassMaterial: THREE.MeshStandardMaterial;
  /** Material têxtil trançado para os cordões `TubeGeometry` do terço. */
  twineMaterial: THREE.MeshStandardMaterial;
  /** Conjunto de 6 materiais para o `BoxGeometry` da tabuleta `"INRI"` na Cruz. */
  inriBoxMaterials: THREE.MeshStandardMaterial[];
}

let singletonFactory: PaperMaterialFactory | null = null;

/**
 * Retorna (e cacheia) a fábrica de materiais PBR procedurais de papel artesanal.
 * Cada peça extrudada recebe `[faceMaterial, edgeMaterial]`, simulando o miolo claro
 * das fibras de papel cartão visíveis na borda recortada pela tesoura.
 */
export function getPaperMaterialFactory(): PaperMaterialFactory {
  if (singletonFactory) return singletonFactory;

  const bumpCanvas = buildPaperBumpCanvas(512, 901);
  const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
  bumpTexture.wrapS = THREE.RepeatWrapping;
  bumpTexture.wrapT = THREE.RepeatWrapping;
  bumpTexture.repeat.set(0.32, 0.32);

  const roughnessCanvas = buildPaperRoughnessCanvas(256, 902);
  const roughnessTexture = new THREE.CanvasTexture(roughnessCanvas);
  roughnessTexture.wrapS = THREE.RepeatWrapping;
  roughnessTexture.wrapT = THREE.RepeatWrapping;
  roughnessTexture.repeat.set(0.32, 0.32);

  const cache = new Map<string, [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial]>();

  function getCutoutMaterials(
    hexColor: string,
    options: CutoutMaterialOptions = {}
  ): [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial] {
    const {
      hatched = false,
      woodGrain = false,
      repeat = 0.28,
      bumpScale = 0.032,
      roughness = 0.92,
      emissive = '#000000',
      emissiveIntensity = 0,
      seed = 101
    } = options;

    const key = `${hexColor}|${hatched}|${woodGrain}|${repeat}|${roughness}|${emissive}|${emissiveIntensity}|${seed}`;
    const existing = cache.get(key);
    if (existing) return existing;

    const faceCanvas = buildPaperDiffuseCanvas(384, hexColor, {
      hatched,
      woodGrain,
      seed,
      mottleStrength: 1.0
    });
    const faceMap = new THREE.CanvasTexture(faceCanvas);
    faceMap.colorSpace = THREE.SRGBColorSpace;
    faceMap.wrapS = THREE.RepeatWrapping;
    faceMap.wrapT = THREE.RepeatWrapping;
    faceMap.repeat.set(repeat, repeat);

    const localBump = bumpTexture.clone();
    localBump.needsUpdate = true;
    localBump.repeat.set(repeat, repeat);

    const localRough = roughnessTexture.clone();
    localRough.needsUpdate = true;
    localRough.repeat.set(repeat, repeat);

    const faceMat = new THREE.MeshStandardMaterial({
      map: faceMap,
      bumpMap: localBump,
      bumpScale,
      roughnessMap: localRough,
      roughness,
      metalness: 0.0,
      emissive: new THREE.Color(emissive),
      emissiveIntensity
    });

    const edgeColor = new THREE.Color(hexColor).lerp(new THREE.Color('#f4ecdc'), 0.56);
    const edgeMat = new THREE.MeshStandardMaterial({
      color: edgeColor,
      bumpMap: localBump,
      bumpScale: bumpScale * 1.4,
      roughness: 0.96,
      metalness: 0.0
    });

    const pair: [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial] = [faceMat, edgeMat];
    cache.set(key, pair);
    return pair;
  }

  function getBackdropMaterial(
    hexColor: string,
    repeatX = 3.2,
    repeatY = 2.2
  ): THREE.MeshStandardMaterial {
    const faceCanvas = buildPaperDiffuseCanvas(512, hexColor, {
      hatched: false,
      woodGrain: false,
      seed: 777,
      mottleStrength: 1.35
    });
    const faceMap = new THREE.CanvasTexture(faceCanvas);
    faceMap.colorSpace = THREE.SRGBColorSpace;
    faceMap.wrapS = THREE.RepeatWrapping;
    faceMap.wrapT = THREE.RepeatWrapping;
    faceMap.repeat.set(repeatX, repeatY);

    const localBump = bumpTexture.clone();
    localBump.needsUpdate = true;
    localBump.repeat.set(repeatX * 1.15, repeatY * 1.15);

    return new THREE.MeshStandardMaterial({
      map: faceMap,
      bumpMap: localBump,
      bumpScale: 0.048,
      roughness: 0.95,
      metalness: 0.0
    });
  }

  const brassMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8b15a'),
    roughness: 0.32,
    metalness: 0.84
  });

  const twineCanvas = buildTwineCanvas(256);
  const twineMap = new THREE.CanvasTexture(twineCanvas);
  twineMap.colorSpace = THREE.SRGBColorSpace;
  twineMap.wrapS = THREE.RepeatWrapping;
  twineMap.wrapT = THREE.RepeatWrapping;
  twineMap.repeat.set(28, 1);

  const twineMaterial = new THREE.MeshStandardMaterial({
    map: twineMap,
    bumpMap: twineMap,
    bumpScale: 0.025,
    roughness: 0.92,
    metalness: 0.0
  });

  const inriTexture = buildInriTexture();
  const inriFaceMat = new THREE.MeshStandardMaterial({
    map: inriTexture,
    bumpMap: bumpTexture,
    bumpScale: 0.015,
    roughness: 0.92,
    metalness: 0.0
  });
  const inriEdgeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f7f0e2'),
    roughness: 0.96,
    metalness: 0.0
  });

  const inriBoxMaterials = [
    inriEdgeMat,
    inriEdgeMat,
    inriEdgeMat,
    inriEdgeMat,
    inriFaceMat,
    inriEdgeMat
  ];

  singletonFactory = {
    getCutoutMaterials,
    getBackdropMaterial,
    brassMaterial,
    twineMaterial,
    inriBoxMaterials
  };

  return singletonFactory;
}

interface DiffuseOpts {
  hatched: boolean;
  woodGrain: boolean;
  seed: number;
  mottleStrength: number;
}

function buildPaperDiffuseCanvas(size: number, hexColor: string, opts: DiffuseOpts): HTMLCanvasElement {
  const { hatched, woodGrain, seed, mottleStrength } = opts;
  const rand = mulberry32(seed);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rgb = hexToRgb(hexColor);

  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, size, size);

  // Manchas suaves de polpa e tingimento artesanal
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = (0.08 + rand() * 0.22) * size;
    const bright = rand() > 0.45;
    const alpha = (0.025 + rand() * 0.035) * mottleStrength;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tint = bright ? '255, 250, 238' : '15, 18, 28';
    grad.addColorStop(0, `rgba(${tint}, ${alpha})`);
    grad.addColorStop(1, `rgba(${tint}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Granulação de papel
  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (rand() - 0.5) * 18;
    data[i] = Math.max(0, Math.min(255, data[i] + n));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n));
  }
  ctx.putImageData(imgData, 0, 0);

  // Microfibras de papel algodão
  ctx.lineCap = 'round';
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 14;
    const ang = rand() * Math.PI * 2;
    const isLight = rand() > 0.42;
    ctx.strokeStyle = isLight
      ? `rgba(${Math.min(255, rgb.r + 48)}, ${Math.min(255, rgb.g + 44)}, ${Math.min(255, rgb.b + 36)}, ${0.08 + rand() * 0.14})`
      : `rgba(${Math.max(0, rgb.r - 45)}, ${Math.max(0, rgb.g - 45)}, ${Math.max(0, rgb.b - 42)}, ${0.06 + rand() * 0.12})`;
    ctx.lineWidth = 0.6 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(ang + 0.4) * len * 0.5,
      y + Math.sin(ang + 0.4) * len * 0.5,
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len
    );
    ctx.stroke();
  }

  // Pontinhos de polpa
  for (let i = 0; i < 260; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.4 + rand() * 1.2;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 248, 232, 0.14)' : 'rgba(20, 16, 12, 0.11)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hachuras estilo lápis de cor / giz pastel sobre o papel
  if (hatched) {
    ctx.save();
    for (let i = 0; i < 190; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 35 + rand() * 110;
      const angle = -0.58 + (rand() - 0.5) * 0.18;
      ctx.strokeStyle =
        rand() > 0.35
          ? `rgba(${Math.max(0, rgb.r - 48)}, ${Math.max(0, rgb.g - 56)}, ${Math.max(0, rgb.b - 35)}, ${0.09 + rand() * 0.12})`
          : `rgba(255, 250, 224, ${0.1 + rand() * 0.14})`;
      ctx.lineWidth = 1.2 + rand() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(angle) * len * 0.5, y - Math.sin(angle) * len * 0.5);
      ctx.lineTo(x + Math.cos(angle) * len * 0.5, y + Math.sin(angle) * len * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Veios sutis desenhados a lápis para o papel amadeirado da Cruz
  if (woodGrain) {
    ctx.save();
    for (let i = 0; i < 95; i++) {
      const x = rand() * size;
      ctx.strokeStyle =
        rand() > 0.5
          ? `rgba(${Math.max(0, rgb.r - 36)}, ${Math.max(0, rgb.g - 30)}, ${Math.max(0, rgb.b - 24)}, 0.13)`
          : 'rgba(255, 238, 210, 0.08)';
      ctx.lineWidth = 1 + rand() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(
        x + (rand() - 0.5) * 26,
        size * 0.33,
        x + (rand() - 0.5) * 26,
        size * 0.66,
        x + (rand() - 0.5) * 14,
        size
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  return canvas;
}

function buildPaperBumpCanvas(size: number, seed: number): HTMLCanvasElement {
  const rand = mulberry32(seed);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = (0.04 + rand() * 0.15) * size;
    const v = Math.floor(110 + rand() * 36);
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${v},${v},${v},0.35)`);
    grad.addColorStop(1, `rgba(${v},${v},${v},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.max(0, Math.min(255, data[i] + (rand() - 0.5) * 44));
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
  }
  ctx.putImageData(imgData, 0, 0);

  ctx.lineCap = 'round';
  for (let i = 0; i < 500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 12;
    const ang = rand() * Math.PI * 2;
    const v = rand() > 0.5 ? 195 : 70;
    ctx.strokeStyle = `rgba(${v},${v},${v},0.22)`;
    ctx.lineWidth = 0.7 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  return canvas;
}

function buildPaperRoughnessCanvas(size: number, seed: number): HTMLCanvasElement {
  const rand = mulberry32(seed);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.floor(218 + rand() * 32);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function buildTwineCanvas(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c8b38c';
  ctx.fillRect(0, 0, size, size);

  for (let i = -size; i < size * 2; i += 14) {
    ctx.strokeStyle = 'rgba(118, 92, 56, 0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size * 0.6, size);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 238, 214, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(i + 5, 0);
    ctx.lineTo(i + 5 + size * 0.6, size);
    ctx.stroke();
  }

  return canvas;
}

function buildInriTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2e5ca';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = 'rgba(130, 88, 52, 0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 112);

  ctx.fillStyle = '#57331e';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('INRI', 128, 67);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
