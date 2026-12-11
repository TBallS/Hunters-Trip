import * as THREE from 'three';

const cache = {};

function makeCanvas(w, h, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function getTexture(key) {
  if (cache[key]) return cache[key];

  let tex = null;
  if (key === 'terrainDetail') {
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      const rand = makeRng(104729);
      ctx.fillStyle = '#ebebeb';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2200; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const v = 224 + Math.floor(rand() * 28);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 3);
      }
      ctx.strokeStyle = 'rgba(210,210,210,0.35)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 260; i++) {
        const x = 4 + rand() * (w - 8);
        const y = 8 + rand() * (h - 10);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 4, y - 5);
        ctx.stroke();
      }
    }, 36, 36, true);
  } else if (key === 'waterBump') {
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 8) {
        for (let x = 0; x < w; x += 16) {
          const v = 128 + Math.round(Math.sin((x / w) * Math.PI * 4 + (y / h) * Math.PI * 2) * 38 + Math.cos((y / h) * Math.PI * 6 - (x / w) * Math.PI * 2) * 28);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x, y, 16, 8);
        }
      }
    }, 10, 10, false);
  } else if (key === 'bark') {
    tex = makeCanvas(128, 256, (ctx, w, h) => {
      const rand = makeRng(22307);
      ctx.fillStyle = '#5c4028';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#422c19' : '#735336';
        ctx.fillRect(rand() * w, rand() * h, 3 + rand() * 5, 20 + rand() * 36);
      }
    }, 1, 1, true);
  } else if (key === 'logWood') {
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      const rand = makeRng(33199);
      ctx.fillStyle = '#7e512d';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        ctx.fillStyle = '#5c381c';
        ctx.fillRect(0, y, w, 4);
        ctx.fillStyle = '#926138';
        ctx.fillRect(0, y + 6, w, 8);
        ctx.fillStyle = 'rgba(40,22,10,0.22)';
        for (let i = 0; i < 6; i++) {
          ctx.fillRect(rand() * w, y + 10 + rand() * 14, 24, 2);
        }
      }
    }, 2, 2, true);
  } else if (key === 'helipad') {
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      const rand = makeRng(44927);
      ctx.fillStyle = '#575b5e';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(rand() * w, rand() * h, 4, 4);
      }
      ctx.strokeStyle = '#f2c138';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(128, 128, 96, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f2c138';
      ctx.fillRect(88, 72, 20, 112);
      ctx.fillRect(148, 72, 20, 112);
      ctx.fillRect(88, 118, 80, 20);
    }, 1, 1, true);
  } else if (key === 'walnutWood') {
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#5b3419';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 3) {
        ctx.strokeStyle = y % 9 === 0 ? 'rgba(32,16,6,0.45)' : 'rgba(130,78,38,0.32)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(85, y + Math.sin(y * 0.1) * 8, 170, y - Math.cos(y * 0.1) * 8, 256, y);
        ctx.stroke();
      }
    }, 1, 1, true);
  } else if (key === 'gunmetal') {
    tex = makeCanvas(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#363c44';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, y, w, 1);
      }
    }, 1, 1, true);
  } else if (key === 'boatCamo') {
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      const rand = makeRng(55331);
      ctx.fillStyle = '#3f522a';
      ctx.fillRect(0, 0, w, h);
      const blobs = ['#27351a', '#636e3b', '#4d3c23', '#78854c', '#1f2915'];
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = blobs[i % blobs.length];
        ctx.beginPath();
        ctx.ellipse(rand() * w, rand() * h, 18 + rand() * 24, 8 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(175,165,105,0.45)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 48; i++) {
        const x = rand() * w;
        const y = rand() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 8, y - 22);
        ctx.stroke();
      }
    }, 2, 1, true);
  } else if (key === 'crocScales') {
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      const rand = makeRng(81911);
      ctx.fillStyle = '#334224';
      ctx.fillRect(0, 0, w, h);
      // Organic mottled swamp-olive skin
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(34,46,22,0.45)' : i % 3 === 1 ? 'rgba(78,94,48,0.35)' : 'rgba(56,64,36,0.4)';
        ctx.beginPath();
        ctx.ellipse(rand() * w, rand() * h, 10 + rand() * 18, 8 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      // Osteoderm scale plates with rounded edges & subtle highlights
      for (let y = 0; y < h; y += 20) {
        const rowShift = ((y / 20) % 2) * 10;
        for (let x = -10; x < w + 10; x += 22) {
          const sx = x + rowShift + (rand() - 0.5) * 3;
          const sy = y + (rand() - 0.5) * 2;
          ctx.fillStyle = rand() > 0.45 ? '#2a381c' : '#3d4f29';
          ctx.beginPath();
          ctx.ellipse(sx + 9, sy + 9, 8.5, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(130,148,88,0.22)';
          ctx.beginPath();
          ctx.ellipse(sx + 8, sy + 7, 4.5, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }, 2, 2, true);
  } else if (key === 'bisonFur' || key === 'mooseFur' || key === 'bearFur' || key === 'dogFur' || key === 'wildebeestFur' || key === 'buffaloHide' || key === 'lionFur') {
    const pal = {
      bisonFur: ['#59361d', '#3b2110', '#784c2b'],
      mooseFur: ['#453020', '#2b1c12', '#614632'],
      bearFur: ['#282424', '#181515', '#3d3735'],
      dogFur: ['#d99941', '#c4832d', '#ecc06e'],
      wildebeestFur: ['#635547', '#42372e', '#7d6c5b'],
      buffaloHide: ['#2c292b', '#1c191b', '#423d40'],
      lionFur: ['#d4a65a', '#ba893e', '#e8c178']
    }[key];
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      const rand = makeRng(67891);
      ctx.fillStyle = pal[0];
      ctx.fillRect(0, 0, w, h);
      // Soft undercoat blotches
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = i % 2 === 0 ? pal[1] : pal[2];
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.ellipse(rand() * w, rand() * h, 14 + rand() * 20, 10 + rand() * 16, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.75;
      for (let i = 0; i < 1400; i++) {
        ctx.fillStyle = i % 2 === 0 ? pal[1] : pal[2];
        ctx.fillRect(rand() * w, rand() * h, key === 'wildebeestFur' ? 3 : 2, key === 'wildebeestFur' ? 16 : 10);
      }
      // Subtle brindled vertical stripes on wildebeest
      if (key === 'wildebeestFur') {
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#241e19';
        for (let x = 10; x < w; x += 26) {
          ctx.fillRect(x + (rand() - 0.5) * 4, 0, 5 + rand() * 4, h);
        }
      }
      ctx.globalAlpha = 1;
    }, 2, 2, true);
  } else if (key === 'tigerStripes') {
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      const rand = makeRng(99173);
      // Horizontal gradient: belly (x=0, w) -> orange flanks -> rich burnt-orange spine (x=w/2)
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0.0, '#f4ece1');
      grad.addColorStop(0.14, '#f0d8ba');
      grad.addColorStop(0.24, '#e5832c');
      grad.addColorStop(0.5, '#cc5d12');
      grad.addColorStop(0.76, '#e5832c');
      grad.addColorStop(0.86, '#f0d8ba');
      grad.addColorStop(1.0, '#f4ece1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Fine directional fur grain
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,210,150,0.22)' : 'rgba(120,45,8,0.18)';
        ctx.fillRect(rand() * w, rand() * h, 2, 9);
      }

      // Irregular, broken, tapered vertical stripes radiating from spine (x=w/2) toward flanks
      ctx.fillStyle = '#181310';
      let y = 16;
      while (y < h - 14) {
        const step = 14 + rand() * 14;
        [-1, 1].forEach((side) => {
          if (rand() < 0.12) return; // occasional asymmetry
          const startX = w * 0.5 + (rand() - 0.5) * 14;
          const reach = (0.22 + rand() * 0.14) * w;
          const endX = startX + side * reach;
          const thickness = 3.5 + rand() * 4.5;
          const bend = (rand() - 0.5) * 14;

          ctx.beginPath();
          ctx.moveTo(startX, y - thickness * 0.5);
          ctx.quadraticCurveTo(startX + side * reach * 0.55, y + bend, endX, y + bend * 0.6);
          ctx.quadraticCurveTo(startX + side * reach * 0.55, y + bend + thickness * 0.7, startX, y + thickness * 0.5);
          ctx.closePath();
          ctx.fill();

          // Occasional forked secondary stripe
          if (rand() > 0.55) {
            const fStart = startX + side * reach * 0.35;
            const fEnd = startX + side * (reach + 16);
            ctx.beginPath();
            ctx.moveTo(fStart, y + bend * 0.4);
            ctx.quadraticCurveTo((fStart + fEnd) * 0.5, y + bend + 8, fEnd, y + bend + 11);
            ctx.quadraticCurveTo((fStart + fEnd) * 0.5, y + bend + 11, fStart, y + bend * 0.4 + 3);
            ctx.closePath();
            ctx.fill();
          }
        });
        y += step;
      }
    }, 1, 1, true);
  } else if (key === 'tigerFur') {
    tex = makeCanvas(128, 128, (ctx, w, h) => {
      const rand = makeRng(99181);
      ctx.fillStyle = '#dc721e';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,195,120,0.28)' : 'rgba(135,52,10,0.24)';
        ctx.fillRect(rand() * w, rand() * h, 2, 7);
      }
    }, 1, 1, true);
  } else if (key === 'antlerBone') {
    tex = makeCanvas(128, 128, (ctx, w, h) => {
      const rand = makeRng(44119);
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#9c8665');
      grad.addColorStop(0.55, '#cbb996');
      grad.addColorStop(1, '#e6dcc5');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(90,72,48,0.18)' : 'rgba(255,248,230,0.16)';
        ctx.fillRect(rand() * w, rand() * h, 14 + rand() * 20, 2);
      }
    }, 1, 1, true);
  } else if (key === 'duckFeathers' || key === 'gooseFeathers') {
    const isGoose = key === 'gooseFeathers';
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      const rand = makeRng(isGoose ? 51203 : 51209);
      ctx.fillStyle = isGoose ? '#7a6652' : '#735b46';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 14) {
        for (let x = 0; x < w; x += 18) {
          const cx = x + ((y / 14) % 2) * 9;
          ctx.fillStyle = isGoose ? (rand() > 0.5 ? '#5e4c3b' : '#6b5744') : (rand() > 0.5 ? '#544232' : '#634f3d');
          ctx.beginPath();
          ctx.arc(cx, y, 8.5, 0, Math.PI);
          ctx.fill();
          ctx.strokeStyle = isGoose ? 'rgba(195,180,162,0.55)' : 'rgba(165,142,118,0.55)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
    }, 2, 2, true);
  }

  cache[key] = tex;
  return tex;
}
