import { WORLD_SIZE, HALF_WORLD, LANDMARKS, getTerrainHeight, getBiomeAt, getTrailFactor, getActiveMapConfig } from './world.js';

export function createFieldMap(canvas) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;

  const terrainCanvas = document.createElement('canvas');
  terrainCanvas.width = size;
  terrainCanvas.height = size;
  const tctx = terrainCanvas.getContext('2d');

  function rebuildTerrain() {
    const cfg = getActiveMapConfig();
    const bNames = cfg.biomes;
    const isSafari = cfg.id === 'safari';
    const isCanada = cfg.id === 'canada';
    const img = tctx.createImageData(size, size);
    const data = img.data;

    for (let py = 0; py < size; py++) {
      const wz = (py / size - 0.5) * WORLD_SIZE;
      for (let px = 0; px < size; px++) {
        const wx = (px / size - 0.5) * WORLD_SIZE;
        const h = getTerrainHeight(wx, wz);
        const biome = getBiomeAt(wx, wz);
        const trail = getTrailFactor(wx, wz);

        let r = isSafari ? 156 : isCanada ? 64 : 104;
        let g = isSafari ? 132 : isCanada ? 108 : 148;
        let b = isSafari ? 66 : isCanada ? 64 : 74;

        if (h < -0.1) {
          if (biome === bNames.swamp) {
            r = 58; g = 104; b = 72;
          } else {
            r = 50; g = 136; b = 184;
          }
        } else if (isCanada && h > 19) {
          r = 232; g = 240; b = 246;
        } else if (h > 14.5) {
          r = 126; g = 128; b = 120;
        } else if (biome === bNames.swamp) {
          r = 84; g = 112; b = 60;
        } else if (biome === bNames.plains) {
          r = isSafari ? 202 : 146;
          g = isSafari ? 166 : 170;
          b = isSafari ? 82 : 82;
        } else if (biome === bNames.lodge) {
          r = isSafari ? 176 : 118;
          g = isSafari ? 148 : 154;
          b = isSafari ? 74 : 82;
        }

        if (trail > 0.12 && h > 0) {
          const tr = isSafari ? 176 : 186;
          const tg = isSafari ? 104 : 148;
          const tb = isSafari ? 64 : 96;
          r = Math.round(r * (1 - trail) + tr * trail);
          g = Math.round(g * (1 - trail) + tg * trail);
          b = Math.round(b * (1 - trail) + tb * trail);
        }

        if (h > 0.2 && Math.abs((h % 3) - 1.5) < 0.08) {
          r -= 14; g -= 14; b -= 12;
        }

        const idx = (py * size + px) * 4;
        data[idx] = Math.max(0, Math.min(255, r));
        data[idx + 1] = Math.max(0, Math.min(255, g));
        data[idx + 2] = Math.max(0, Math.min(255, b));
        data[idx + 3] = 255;
      }
    }
    tctx.putImageData(img, 0, 0);

    tctx.strokeStyle = 'rgba(45, 32, 16, 0.14)';
    tctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const p = (size / 6) * i;
      tctx.beginPath();
      tctx.moveTo(p, 0); tctx.lineTo(p, size);
      tctx.moveTo(0, p); tctx.lineTo(size, p);
      tctx.stroke();
    }
  }
  rebuildTerrain();

  function toMap(wx, wz) {
    return {
      x: ((wx + HALF_WORLD) / WORLD_SIZE) * size,
      y: ((wz + HALF_WORLD) / WORLD_SIZE) * size
    };
  }

  function render(playerPos, playerYaw, atvPos, dogPos, animals, boats = [], heliPos = null) {
    const cfg = getActiveMapConfig();
    const bNames = cfg.biomes;
    ctx.drawImage(terrainCanvas, 0, 0);

    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    const labels = [
      { text: bNames.plains.toUpperCase(), x: -102, z: 18, col: '#fff4cf' },
      { text: bNames.lake.toUpperCase(), x: 10, z: 96, col: '#e3f7ff' },
      { text: bNames.swamp.toUpperCase(), x: 138, z: 64, col: '#d8f5c4' },
      { text: bNames.forest.toUpperCase(), x: -105, z: -125, col: '#e6f2d8' }
    ];
    for (const lb of labels) {
      const pt = toMap(lb.x, lb.z);
      ctx.fillStyle = 'rgba(20, 22, 14, 0.6)';
      ctx.fillText(lb.text, pt.x + 1, pt.y + 1);
      ctx.fillStyle = lb.col;
      ctx.fillText(lb.text, pt.x, pt.y);
    }

    for (const a of animals) {
      if (a.state === 'downed' && !a.harvested && a.mesh.visible) {
        const pt = toMap(a.mesh.position.x, a.mesh.position.z);
        ctx.fillStyle = '#ffe047';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b240b';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    const lmList = [
      { key: 'lodge', icon: '🏠' },
      { key: 'plains', icon: cfg.id === 'safari' ? '🦁' : '🦬' },
      { key: 'duckBlind', icon: '🦆' },
      { key: 'swampStand', icon: cfg.id === 'canada' ? '🦌' : '🐊' }
    ];
    for (const lm of lmList) {
      const dataLm = LANDMARKS[lm.key];
      const pt = toMap(dataLm.x, dataLm.z);
      ctx.fillStyle = 'rgba(34, 24, 14, 0.84)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f2c15a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '13px sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(lm.icon, pt.x, pt.y + 0.5);
    }

    // Camo Boats
    for (const bt of boats) {
      const pt = toMap(bt.pos.x, bt.pos.z);
      ctx.fillStyle = '#4e7036';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Helicopter
    if (heliPos) {
      const hPt = toMap(heliPos.x, heliPos.z);
      ctx.fillStyle = '#f2c138';
      ctx.beginPath();
      ctx.arc(hPt.x, hPt.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1f261e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // ATV icon
    const atvPt = toMap(atvPos.x, atvPos.z);
    ctx.fillStyle = '#e03e2f';
    ctx.beginPath();
    ctx.arc(atvPt.x, atvPt.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Dog icon
    const dogPt = toMap(dogPos.x, dogPos.z);
    ctx.fillStyle = '#f2a63d';
    ctx.beginPath();
    ctx.arc(dogPt.x, dogPt.y, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // Player cone + dot
    const pPt = toMap(playerPos.x, playerPos.z);
    ctx.save();
    ctx.translate(pPt.x, pPt.y);
    const dirAngle = Math.atan2(-Math.cos(playerYaw), -Math.sin(playerYaw));
    ctx.fillStyle = 'rgba(255, 242, 130, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 26, dirAngle - 0.42, dirAngle + 0.42);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d8cff';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return { render, rebuildTerrain };
}
