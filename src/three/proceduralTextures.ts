import * as THREE from 'three';

export interface ProceduralTextureSet {
  windowDiffuse: THREE.CanvasTexture;
  windowEmissive: THREE.CanvasTexture;
  residentialEmissive: THREE.CanvasTexture;
  roadAsphalt: THREE.CanvasTexture;
  solarPanel: THREE.CanvasTexture;
  groundGrid: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  lightPool: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random helper
function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Commercial glass tower facade (diffuse + emissive)
  const [winCanvas, winCtx] = makeCanvas(256, 512);
  const [winEmCanvas, winEmCtx] = makeCanvas(256, 512);

  winCtx.fillStyle = '#0D1724';
  winCtx.fillRect(0, 0, 256, 512);
  winEmCtx.fillStyle = '#000000';
  winEmCtx.fillRect(0, 0, 256, 512);

  const cols = 16;
  const rows = 32;
  const cellW = 256 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    // Spandrel floor band
    winCtx.fillStyle = '#09111C';
    winCtx.fillRect(0, r * cellH, 256, 3);

    for (let c = 0; c < cols; c++) {
      const rnd = hash2d(c + 3, r + 7);
      const x = c * cellW + 2;
      const y = r * cellH + 4;
      const w = cellW - 4;
      const h = cellH - 6;

      // Subtle glass reflection variation
      const baseLum = 18 + Math.floor(rnd * 18);
      winCtx.fillStyle = `rgb(${baseLum}, ${baseLum + 14}, ${baseLum + 28})`;
      winCtx.fillRect(x, y, w, h);

      if (rnd > 0.24) {
        const isCyan = rnd > 0.66;
        const isWarm = rnd < 0.42;
        const alpha = 0.48 + rnd * 0.48;
        if (isCyan) {
          winEmCtx.fillStyle = `rgba(110, 232, 255, ${alpha.toFixed(2)})`;
        } else if (isWarm) {
          winEmCtx.fillStyle = `rgba(255, 214, 152, ${(alpha * 0.85).toFixed(2)})`;
        } else {
          winEmCtx.fillStyle = `rgba(215, 242, 255, ${(alpha * 0.82).toFixed(2)})`;
        }
        winEmCtx.fillRect(x, y, w, h);
      }
    }
  }

  // Subtle horizontal illuminated floor accent bands on commercial towers
  winEmCtx.fillStyle = 'rgba(87, 217, 255, 0.35)';
  winEmCtx.fillRect(0, 6 * cellH, 256, 3);
  winEmCtx.fillRect(0, 16 * cellH, 256, 3);
  winEmCtx.fillRect(0, 26 * cellH, 256, 3);

  // 2. Residential warm/cool window emissive
  const [resEmCanvas, resEmCtx] = makeCanvas(256, 512);
  resEmCtx.fillStyle = '#000000';
  resEmCtx.fillRect(0, 0, 256, 512);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rnd = hash2d(c * 2 + 11, r * 3 + 5);
      if (rnd > 0.28) {
        const x = c * cellW + 2;
        const y = r * cellH + 4;
        const w = cellW - 4;
        const h = cellH - 6;
        resEmCtx.fillStyle =
          rnd > 0.72
            ? 'rgba(169, 237, 255, 0.76)'
            : 'rgba(255, 206, 145, 0.88)';
        resEmCtx.fillRect(x, y, w, h);
      }
    }
  }

  // 3. Road asphalt texture with crisp dashed center line & bright shoulder edges
  const [roadCanvas, roadCtx] = makeCanvas(256, 256);
  roadCtx.fillStyle = '#1B2738';
  roadCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const rx = hash2d(i, 1) * 256;
    const ry = hash2d(i, 2) * 256;
    const shade = 26 + Math.floor(hash2d(i, 3) * 18);
    roadCtx.fillStyle = `rgb(${shade}, ${shade + 9}, ${shade + 20})`;
    roadCtx.fillRect(rx, ry, 2, 2);
  }
  // Crisp cyan road edge lines
  roadCtx.fillStyle = 'rgba(87, 217, 255, 0.78)';
  roadCtx.fillRect(6, 0, 5, 256);
  roadCtx.fillRect(245, 0, 5, 256);
  // Subtle inner lane guide lines
  roadCtx.fillStyle = 'rgba(169, 237, 255, 0.25)';
  roadCtx.fillRect(68, 0, 2, 256);
  roadCtx.fillRect(186, 0, 2, 256);
  // High-contrast dashed center line
  roadCtx.fillStyle = 'rgba(244, 248, 252, 0.78)';
  for (let y = 6; y < 256; y += 32) {
    roadCtx.fillRect(125, y, 6, 18);
  }

  // 4. Solar panel texture
  const [solarCanvas, solarCtx] = makeCanvas(256, 256);
  solarCtx.fillStyle = '#0A1A2F';
  solarCtx.fillRect(0, 0, 256, 256);
  solarCtx.strokeStyle = 'rgba(87, 217, 255, 0.35)';
  solarCtx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    solarCtx.beginPath();
    solarCtx.moveTo(i, 0);
    solarCtx.lineTo(i, 256);
    solarCtx.stroke();
    solarCtx.beginPath();
    solarCtx.moveTo(0, i);
    solarCtx.lineTo(256, i);
    solarCtx.stroke();
  }

  // 5. Urban ground grid texture
  const [gridCanvas, gridCtx] = makeCanvas(512, 512);
  gridCtx.fillStyle = '#09101C';
  gridCtx.fillRect(0, 0, 512, 512);
  gridCtx.strokeStyle = 'rgba(87, 217, 255, 0.11)';
  gridCtx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 64) {
    gridCtx.beginPath();
    gridCtx.moveTo(i, 0);
    gridCtx.lineTo(i, 512);
    gridCtx.stroke();
    gridCtx.beginPath();
    gridCtx.moveTo(0, i);
    gridCtx.lineTo(512, i);
    gridCtx.stroke();
  }
  gridCtx.strokeStyle = 'rgba(87, 217, 255, 0.22)';
  gridCtx.strokeRect(0.5, 0.5, 511, 511);

  // 6. Water subtle ripple texture
  const [waterCanvas, waterCtx] = makeCanvas(256, 256);
  waterCtx.fillStyle = '#8080FF';
  waterCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const v = Math.sin(x * 0.14 + y * 0.08) * 16 + Math.cos(y * 0.19) * 12;
      const r = Math.min(255, Math.max(0, 128 + v));
      const g = Math.min(255, Math.max(0, 128 + v * 0.6));
      waterCtx.fillStyle = `rgb(${Math.round(r)}, ${Math.round(g)}, 255)`;
      waterCtx.fillRect(x, y, 4, 4);
    }
  }

  // 7. Radial soft streetlamp / intersection light pool
  const [poolCanvas, poolCtx] = makeCanvas(128, 128);
  const grad = poolCtx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(169, 237, 255, 0.72)');
  grad.addColorStop(0.35, 'rgba(87, 217, 255, 0.28)');
  grad.addColorStop(1, 'rgba(87, 217, 255, 0)');
  poolCtx.fillStyle = grad;
  poolCtx.fillRect(0, 0, 128, 128);

  const windowDiffuse = finalizeTexture(winCanvas, 1, 2, aniso, true);
  const windowEmissive = finalizeTexture(winEmCanvas, 1, 2, aniso, true);
  const residentialEmissive = finalizeTexture(resEmCanvas, 1, 2, aniso, true);
  const roadAsphalt = finalizeTexture(roadCanvas, 1, 14, aniso, true);
  const solarPanel = finalizeTexture(solarCanvas, 2, 2, aniso, true);
  const groundGrid = finalizeTexture(gridCanvas, 42, 42, aniso, true);
  const waterNormal = finalizeTexture(waterCanvas, 14, 2, aniso, false);
  const lightPool = finalizeTexture(poolCanvas, 1, 1, aniso, true);

  return {
    windowDiffuse,
    windowEmissive,
    residentialEmissive,
    roadAsphalt,
    solarPanel,
    groundGrid,
    waterNormal,
    lightPool,
    dispose: () => {
      windowDiffuse.dispose();
      windowEmissive.dispose();
      residentialEmissive.dispose();
      roadAsphalt.dispose();
      solarPanel.dispose();
      groundGrid.dispose();
      waterNormal.dispose();
      lightPool.dispose();
    },
  };
}
