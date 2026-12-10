import { WORLD_SIZE, HALF_WORLD, LANDMARKS, getTerrainHeight, getBiomeAt, getTrailFactor } from './world.js';

export function createFieldMap(canvas) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;

  // Pre-render static parchment terrain canvas once
  const terrainCanvas = document.createElement('canvas');
  terrainCanvas.width = size;
  terrainCanvas.height = size;
  const tctx = terrainCanvas.getContext('2d');
  const img = tctx.createImageData(size, size);
  const data = img.data;

  for (let py = 0; py < size; py++) {
    const wz = (py / size - 0.5) * WORLD_SIZE;
    for (let px = 0; px < size; px++) {
      const wx = (px / size - 0.5) * WORLD_SIZE;
      const h = getTerrainHeight(wx, wz);
      const biome = getBiomeAt(wx, wz);
      const trail = getTrailFactor(wx, wz);

      let r = 104, g = 148, b = 74; // forest
      if (h < -0.1) {
        if (biome === 'Swamp') {
          r = 58; g = 104; b = 72;
        } else {
          r = 56; g = 142; b = 188;
        }
      } else if (h > 14.5) {
        r = 126; g = 128; b = 120;
      } else if (biome === 'Swamp') {
        r = 88; g = 114; b = 62;
      } else if (biome === 'Plains') {
        r = 148; g = 172; b = 82;
      } else if (biome === 'Lodge') {
        r = 122; g = 158; b = 84;
      }

      if (trail > 0.12 && h > 0) {
        r = Math.round(r * (1 - trail) + 186 * trail);
        g = Math.round(g * (1 - trail) + 148 * trail);
        b = Math.round(b * (1 - trail) + 96 * trail);
      }

      // Contour lines every 3m above water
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

  // Subtle parchment vignette + grid lines
  tctx.strokeStyle = 'rgba(45, 32, 16, 0.14)';
  tctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const p = (size / 6) * i;
    tctx.beginPath();
    tctx.moveTo(p, 0); tctx.lineTo(p, size);
    tctx.moveTo(0, p); tctx.lineTo(size, p);
    tctx.stroke();
  }

  function toMap(wx, wz) {
    return {
      x: ((wx + HALF_WORLD) / WORLD_SIZE) * size,
      y: ((wz + HALF_WORLD) / WORLD_SIZE) * size
    };
  }

  function render(playerPos, playerYaw, atvPos, dogPos, animals) {
    ctx.drawImage(terrainCanvas, 0, 0);

    // Biome labels
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    const labels = [
      { text: 'BISON PLAINS', x: -102, z: 18, col: '#fff4cf' },
      { text: 'CRYSTAL LAKE', x: 10, z: 96, col: '#e3f7ff' },
      { text: 'CROC SWAMP', x: 138, z: 64, col: '#d8f5c4' },
      { text: 'PINE WOODS', x: -105, z: -125, col: '#e6f2d8' }
    ];
    for (const lb of labels) {
      const pt = toMap(lb.x, lb.z);
      ctx.fillStyle = 'rgba(20, 22, 14, 0.58)';
      ctx.fillText(lb.text, pt.x + 1, pt.y + 1);
      ctx.fillStyle = lb.col;
      ctx.fillText(lb.text, pt.x, pt.y);
    }

    // Downed / Harvestable Animal markers
    for (const a of animals) {
      if (a.state === 'downed' && !a.harvested && a.mesh.visible) {
        const pt = toMap(a.mesh.position.x, a.mesh.position.z);
        ctx.fillStyle = '#ffe047';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b240b';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Landmarks
    const lmList = [
      { key: 'lodge', icon: '🏠', name: 'Lodge' },
      { key: 'plains', icon: '🦬', name: 'Bison Plains' },
      { key: 'duckBlind', icon: '🦆', name: 'Duck Blind' },
      { key: 'swampStand', icon: '🐊', name: 'Swamp Stand' }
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

    // ATV icon
    const atvPt = toMap(atvPos.x, atvPos.z);
    ctx.fillStyle = '#e03e2f';
    ctx.beginPath();
    ctx.arc(atvPt.x, atvPt.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Dog icon
    const dogPt = toMap(dogPos.x, dogPos.z);
    ctx.fillStyle = '#f2a63d';
    ctx.beginPath();
    ctx.arc(dogPt.x, dogPt.y, 5, 0, Math.PI * 2);
    ctx.fill();

    // Player cone + dot
    const pPt = toMap(playerPos.x, playerPos.z);
    ctx.save();
    ctx.translate(pPt.x, pPt.y);
    // In Three.js forward for yaw: x = -sin(yaw), z = -cos(yaw)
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

  return { render };
}
