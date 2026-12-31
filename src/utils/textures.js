import * as THREE from 'three';

function makeCanvas(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Warm wooden floorboards texture
export function createWoodFloorTexture() {
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const rowH = h / rows;
    const shades = ['#936642', '#825535', '#9c6e49', '#7d5232', '#8d603c'];
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = shades[r % shades.length];
      ctx.fillRect(0, r * rowH, w, rowH);
      // subtle wood grain lines
      for (let g = 0; g < 14; g++) {
        ctx.strokeStyle = `rgba(45, 24, 10, ${0.06 + (g % 3) * 0.03})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const y = r * rowH + (g / 14) * rowH;
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y + (g % 2 ? 3 : -3), w * 0.7, y - 2, w, y);
        ctx.stroke();
      }
      // plank seam
      ctx.fillStyle = 'rgba(38, 20, 8, 0.45)';
      ctx.fillRect(0, r * rowH, w, 2);
      const offset = (r % 2) * (w * 0.5) + 80;
      ctx.fillRect(offset % w, r * rowH, 2, rowH);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

// Soft cream parquet texture for 2027 room
export function createCreamFloorTexture() {
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e7dac6';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const rowH = h / rows;
    const shades = ['#e8dcc8', '#dfd0b8', '#ece1ce', '#e3d5bf'];
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = shades[r % shades.length];
      ctx.fillRect(0, r * rowH, w, rowH);
      ctx.fillStyle = 'rgba(140, 110, 75, 0.16)';
      ctx.fillRect(0, r * rowH, w, 2);
      const offset = (r % 2) * 200 + 60;
      ctx.fillRect(offset % w, r * rowH, 1.5, rowH);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

// Ornate red velvet carpet with gold trim
export function createCarpetTexture() {
  return makeCanvas(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7e1d2b';
    ctx.fillRect(0, 0, w, h);
    // inner gold border
    ctx.strokeStyle = '#d9b15c';
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 26, w - 52, h - 52);
    // subtle diamond pattern
    ctx.strokeStyle = 'rgba(217, 177, 92, 0.18)';
    ctx.lineWidth = 2;
    for (let y = 50; y < h - 40; y += 64) {
      ctx.beginPath();
      ctx.moveTo(w / 2, y - 22);
      ctx.lineTo(w / 2 + 44, y);
      ctx.lineTo(w / 2, y + 22);
      ctx.lineTo(w / 2 - 44, y);
      ctx.closePath();
      ctx.stroke();
    }
  });
}

// Sticky love note texture
export function createLoveNoteTexture(text, bgColor = '#fff4d6') {
  return makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
    // tape strip at top
    ctx.fillStyle = 'rgba(217, 177, 92, 0.45)';
    ctx.fillRect(w / 2 - 36, 8, 72, 22);
    ctx.strokeStyle = 'rgba(130, 95, 50, 0.15)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#3b2420';
    ctx.font = 'italic 600 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = text.split('\n');
    const lineH = 38;
    const startY = h / 2 - ((lines.length - 1) * lineH) / 2 + 8;
    lines.forEach((line, i) => ctx.fillText(line, w / 2, startY + i * lineH));
  });
}

// Hanging monthly calendar card
export function createCalendarTexture(month, year = '2026', highlightDay = 14) {
  return makeCanvas(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#fbf6ec';
    ctx.fillRect(0, 0, w, h);
    // navy header
    ctx.fillStyle = '#12264a';
    ctx.fillRect(0, 0, w, 78);
    // gold strip
    ctx.fillStyle = '#d9b15c';
    ctx.fillRect(0, 74, w, 6);

    ctx.fillStyle = '#f6e7be';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(month, w / 2, 42);
    ctx.fillStyle = '#c8d4e8';
    ctx.font = '600 16px sans-serif';
    ctx.fillText(year, w / 2, 65);

    // mini calendar dots/numbers
    ctx.fillStyle = '#334155';
    ctx.font = '600 18px sans-serif';
    let day = 1;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 6; c++) {
        if (day > 30) break;
        const x = 32 + c * 38;
        const y = 118 + r * 38;
        if (day === highlightDay) {
          ctx.fillStyle = '#c43b5a';
          ctx.beginPath();
          ctx.arc(x, y - 6, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff';
        } else {
          ctx.fillStyle = '#2d3748';
        }
        ctx.fillText(String(day), x, y);
        day++;
      }
    }
    // binding rings
    ctx.fillStyle = '#d9b15c';
    ctx.beginPath();
    ctx.arc(64, 14, 7, 0, Math.PI * 2);
    ctx.arc(w - 64, 14, 7, 0, Math.PI * 2);
    ctx.fill();
  });
}

// Blue door "Almost midnight" sign
export function createDoorSignTexture(label = 'Almost midnight') {
  return makeCanvas(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0e1f3d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e6c36c';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#f8e6b4';
    ctx.font = 'italic 700 48px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2);
  });
}

// Giant Roman-numeral clock face
export function createClockFaceTexture() {
  return makeCanvas(1024, 1024, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const r = w * 0.46;

    // deep ivory-to-gold radial dial
    const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    grad.addColorStop(0, '#fff9eb');
    grad.addColorStop(0.75, '#f2e4c4');
    grad.addColorStop(1, '#d8bf8a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // outer rings
    ctx.strokeStyle = '#12264a';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 12, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#b98f3a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 38, 0, Math.PI * 2);
    ctx.stroke();

    // minute ticks
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      const r1 = r - (isHour ? 74 : 56);
      const r2 = r - 40;
      ctx.strokeStyle = isHour ? '#12264a' : '#8b6e35';
      ctx.lineWidth = isHour ? 8 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }

    // Roman numerals
    const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#0f1f3d';
    ctx.font = 'bold 82px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    numerals.forEach((n, i) => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const nr = r - 135;
      ctx.fillText(n, cx + Math.cos(a) * nr, cy + Math.sin(a) * nr);
    });

    // subtle inner filigree circle
    ctx.strokeStyle = 'rgba(18, 38, 74, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
    ctx.stroke();

    // tiny heart emblem below center
    ctx.fillStyle = '#b63b52';
    ctx.font = '56px Georgia, serif';
    ctx.fillText('♥', cx, cy + 165);
  });
}

// Cake plaque label "Sham ♥ Khushi"
export function createCakeLabelTexture(text = 'Sham ♥ Khushi') {
  return makeCanvas(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#fff5e1';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#7e1d2b';
    ctx.font = 'italic 700 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  });
}

// Glowing text card for "2027" or banner captions in 3D space
export function createBannerTexture(line1, line2 = '', bg = 'transparent', color = '#ffe59c') {
  return makeCanvas(1024, 320, (ctx, w, h) => {
    if (bg === 'pill') {
      ctx.fillStyle = 'rgba(10, 22, 46, 0.82)';
      ctx.beginPath();
      ctx.roundRect(60, 18, w - 120, h - 36, 48);
      ctx.fill();
      ctx.strokeStyle = 'rgba(230, 190, 94, 0.78)';
      ctx.lineWidth = 6;
      ctx.stroke();
    } else if (bg === 'circle') {
      ctx.fillStyle = 'rgba(10, 22, 46, 0.78)';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 132, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(230, 190, 94, 0.8)';
      ctx.lineWidth = 6;
      ctx.stroke();
    } else if (bg !== 'transparent') {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255, 198, 92, 0.9)';
    ctx.shadowBlur = 28;
    ctx.fillStyle = color;
    ctx.font = line2 ? 'bold 142px Georgia, serif' : 'bold 172px Georgia, serif';
    ctx.fillText(line1, w / 2, line2 ? h * 0.42 : h * 0.52);
    if (line2) {
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#fff4d8';
      ctx.font = 'italic 600 46px Georgia, serif';
      ctx.fillText(line2, w / 2, h * 0.77);
    }
  });
}

// Soft radial glow sprite
export function createGlowTexture(color = '255, 224, 150') {
  return makeCanvas(128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grad.addColorStop(0, `rgba(${color}, 1)`);
    grad.addColorStop(0.35, `rgba(${color}, 0.5)`);
    grad.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

// Soft name tag texture
export function createNameTagTexture(name, accent = '#e6c36c') {
  return makeCanvas(256, 80, (ctx, w, h) => {
    // rounded pill
    const r = 34;
    ctx.fillStyle = 'rgba(13, 27, 54, 0.88)';
    ctx.beginPath();
    ctx.roundRect(8, 8, w - 16, h - 16, r);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#fff5dd';
    ctx.font = '600 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, w / 2, h / 2 + 2);
  });
}

// PBR rooftop stone tile texture (diffuse)
export function createRooftopTileTexture() {
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#252636';
    ctx.fillRect(0, 0, w, h);
    const cols = 4;
    const step = w / cols;
    const shades = ['#2c2d40', '#27293b', '#313247', '#292b3d'];
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = shades[(r * 3 + c) % shades.length];
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
        // subtle mineral grain speckles
        for (let s = 0; s < 16; s++) {
          ctx.fillStyle = `rgba(255, 240, 220, ${0.015 + (s % 4) * 0.01})`;
          ctx.fillRect(
            c * step + 6 + ((s * 37 + r * 19) % (step - 14)),
            r * step + 6 + ((s * 53 + c * 23) % (step - 14)),
            3,
            3
          );
        }
      }
    }
    // subtle grout lines
    ctx.strokeStyle = '#151621';
    ctx.lineWidth = 6;
    for (let i = 0; i <= cols; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * step);
      ctx.lineTo(w, i * step);
      ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

// PBR roughness map for rooftop tiles (slightly glossy centers, rougher seams)
export function createRooftopRoughnessTexture() {
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#cfcfcf';
    ctx.fillRect(0, 0, w, h);
    const cols = 4;
    const step = w / cols;
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < cols; c++) {
        const g = ctx.createRadialGradient(
          c * step + step * 0.5,
          r * step + step * 0.5,
          8,
          c * step + step * 0.5,
          r * step + step * 0.5,
          step * 0.65
        );
        g.addColorStop(0, '#5a5a5a'); // damp night sheen
        g.addColorStop(1, '#9c9c9c');
        ctx.fillStyle = g;
        ctx.fillRect(c * step + 4, r * step + 4, step - 8, step - 8);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

// Soft volumetric-style smoke billboard sprite
export function createSmokeTexture() {
  return makeCanvas(192, 192, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const puffs = [
      [0, 0, 74, 0.55],
      [-26, 12, 48, 0.35],
      [28, -10, 52, 0.32],
      [6, -24, 42, 0.28],
    ];
    puffs.forEach(([ox, oy, rad, alpha]) => {
      const g = ctx.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, rad);
      g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      g.addColorStop(0.5, `rgba(240, 225, 235, ${alpha * 0.45})`);
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  });
}

// Detailed moon surface texture with craters & maria
export function createMoonTexture() {
  return makeCanvas(512, 512, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w * 0.42, h * 0.38, 20, w / 2, h / 2, w * 0.52);
    grad.addColorStop(0, '#fffdf4');
    grad.addColorStop(0.55, '#f1e7cc');
    grad.addColorStop(1, '#cfc2a0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle dark lunar maria patches
    const maria = [
      [190, 175, 92, 66, 0.16],
      [295, 200, 74, 54, 0.14],
      [245, 315, 88, 60, 0.12],
      [155, 285, 58, 42, 0.11],
      [350, 290, 52, 46, 0.1],
    ];
    maria.forEach(([x, y, rx, ry, a]) => {
      ctx.fillStyle = `rgba(110, 102, 86, ${a})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Crisp crater rings with soft inner shadow + rim highlight
    const craters = [
      [160, 150, 24], [320, 145, 19], [220, 250, 32], [355, 255, 22],
      [140, 310, 18], [260, 360, 26], [310, 340, 15], [190, 390, 14],
      [280, 195, 12], [115, 220, 16], [395, 195, 14], [240, 120, 13],
      [185, 210, 11], [335, 310, 10], [205, 310, 13], [270, 275, 9],
    ];
    craters.forEach(([x, y, r]) => {
      ctx.fillStyle = 'rgba(130, 120, 98, 0.28)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 252, 238, 0.45)';
      ctx.lineWidth = Math.max(1.5, r * 0.12);
      ctx.beginPath();
      ctx.arc(x - r * 0.08, y - r * 0.08, r * 0.92, 0.2, Math.PI * 1.4);
      ctx.stroke();
      ctx.fillStyle = 'rgba(92, 84, 70, 0.22)';
      ctx.beginPath();
      ctx.arc(x + r * 0.14, y + r * 0.14, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    });
  });
}

// Crisp solid cream-gold serif message texture ("I love you / bachcha") with dark outline & soft glow
export function createSolidMessageTexture(line1 = 'I love you', line2 = 'bachcha') {
  return makeCanvas(1024, 420, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Soft golden ambient glow
    ctx.font = 'bold 124px Georgia, serif';
    ctx.shadowColor = 'rgba(255, 206, 98, 0.95)';
    ctx.shadowBlur = 32;
    ctx.strokeStyle = 'rgba(18, 12, 26, 0.95)';
    ctx.lineWidth = 18;
    ctx.lineJoin = 'round';
    ctx.strokeText(line1, w / 2, h * 0.34);
    ctx.strokeText(line2, w / 2, h * 0.72);

    // Cream-gold fill
    const g = ctx.createLinearGradient(0, h * 0.12, 0, h * 0.88);
    g.addColorStop(0, '#fff9e6');
    g.addColorStop(0.5, '#ffe39c');
    g.addColorStop(1, '#f0be59');
    ctx.fillStyle = g;
    ctx.shadowBlur = 18;
    ctx.fillText(line1, w / 2, h * 0.34);
    ctx.fillText(line2, w / 2, h * 0.72);
  });
}

// Safe portrait-friendly serif header ("Sham ♥ Khushi") with side margins so it never cuts off!
export function createFittedHeaderTexture(text = 'Sham ♥ Khushi') {
  return makeCanvas(1024, 240, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic bold 96px Georgia, serif';
    ctx.shadowColor = 'rgba(255, 210, 108, 0.95)';
    ctx.shadowBlur = 24;
    ctx.strokeStyle = 'rgba(12, 20, 42, 0.85)';
    ctx.lineWidth = 12;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, w / 2, h / 2 + 4);
    ctx.fillStyle = '#fff0bd';
    ctx.fillText(text, w / 2, h / 2 + 4);
  });
}

// Sample 3-line firework text ("I love / you / bachcha") into evenly distributed 3D spark points
export function sampleFireworkTextPoints(lines = ['I love', 'you', 'bachcha'], maxPoints = 460) {
  const w = 520;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 92px Georgia, serif';

  const lineY = [82, 182, 282];
  lines.slice(0, 3).forEach((line, i) => {
    ctx.fillText(line, w / 2, lineY[i]);
  });

  const data = ctx.getImageData(0, 0, w, h).data;
  const hits = [];
  const step = 4;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const idx = (y * w + x) * 4;
      if (data[idx] > 140) {
        hits.push({
          x: (x - w / 2) / 56, // world width ~8.5 units, cleanly fits portrait phone!
          y: (h / 2 - y) / 56, // world height ~6.0 units
          line: y < 130 ? 0 : y < 230 ? 1 : 2,
        });
      }
    }
  }

  // Deterministic subsample up to maxPoints for smooth mobile framerate
  const stride = Math.max(1, hits.length / maxPoints);
  const out = [];
  for (let i = 0; i < maxPoints && Math.floor(i * stride) < hits.length; i++) {
    const p = hits[Math.floor(i * stride)];
    // Pink & gold alternating firework palette per line
    const color =
      p.line === 1
        ? i % 2 === 0 ? '#ffd873' : '#ff77a9'
        : p.line === 0
        ? i % 3 === 0 ? '#ffe18c' : '#ff5e92'
        : i % 3 === 0 ? '#ff699e' : '#ffdb7d';
    out.push({ x: p.x, y: p.y, z: (Math.sin(i * 1.7) * 0.12), color });
  }
  return out;
}
