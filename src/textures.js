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
      ctx.fillStyle = '#365227';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        for (let x = 0; x < w; x += 16) {
          ctx.fillStyle = (x + y) % 32 === 0 ? '#273c1b' : '#4a6b34';
          ctx.fillRect(x + 2, y + 2, 12, 12);
          ctx.fillStyle = 'rgba(165,190,110,0.22)';
          ctx.fillRect(x + 4, y + 4, 4, 4);
        }
      }
    }, 2, 2, true);
  } else if (key === 'bisonFur' || key === 'mooseFur' || key === 'bearFur' || key === 'dogFur' || key === 'wildebeestFur' || key === 'buffaloHide' || key === 'lionFur') {
    const pal = {
      bisonFur: ['#4d2e18', '#331d0e', '#694225'],
      mooseFur: ['#3b281a', '#26180f', '#523a28'],
      bearFur: ['#1f1c1c', '#121010', '#312c2b'],
      dogFur: ['#d6953e', '#c78732', '#e8b964'],
      wildebeestFur: ['#594b3e', '#3d332a', '#706050'],
      buffaloHide: ['#242224', '#161416', '#383436'],
      lionFur: ['#cfa055', '#b5843b', '#e3ba71']
    }[key];
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      const rand = makeRng(67891);
      ctx.fillStyle = pal[0];
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = i % 2 === 0 ? pal[1] : pal[2];
        ctx.fillRect(rand() * w, rand() * h, key === 'wildebeestFur' ? 3 : 2, key === 'wildebeestFur' ? 14 : 9);
      }
    }, 2, 2, true);
  } else if (key === 'tigerStripes') {
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#e37b22';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f29b38';
      for (let i = 0; i < 180; i++) {
        ctx.fillRect((i * 37) % w, (i * 59) % h, 10, 4);
      }
      ctx.fillStyle = '#181412';
      for (let x = 8; x < w; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.quadraticCurveTo(x + 9, 64, x - 3, 128);
        ctx.quadraticCurveTo(x + 7, 192, x + 2, 256);
        ctx.lineTo(x + 11, 256);
        ctx.quadraticCurveTo(x + 15, 192, x + 5, 128);
        ctx.quadraticCurveTo(x + 17, 64, x + 9, 0);
        ctx.closePath();
        ctx.fill();
      }
    }, 2, 1, true);
  } else if (key === 'duckFeathers' || key === 'gooseFeathers') {
    const isGoose = key === 'gooseFeathers';
    tex = makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = isGoose ? '#7a6550' : '#6c5643';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 14) {
        for (let x = 0; x < w; x += 18) {
          ctx.fillStyle = isGoose ? '#5d4a39' : '#4f3e2e';
          ctx.beginPath();
          ctx.arc(x + ((y / 14) % 2) * 9, y, 8, 0, Math.PI);
          ctx.fill();
          ctx.strokeStyle = isGoose ? '#b09d88' : '#8e7762';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }, 2, 2, true);
  }

  cache[key] = tex;
  return tex;
}
