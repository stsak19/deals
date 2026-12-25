// Ζωγραφίζει σε canvas τα πιάτα, τα τραπέζια και τη μεγάλη λέξη του τοίχου.

const DISPLAY = '"Dela Gothic One", Impact, sans-serif';
const TAU = Math.PI * 2;

function makeCanvas(w, h = w) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')];
}

function disc(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}

function ring(c, r, width, color) {
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}

function leaf(c, x, y, length, angle, fill) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(length * 0.5, -length * 0.34, length, 0);
  c.quadraticCurveTo(length * 0.5, length * 0.34, 0, 0);
  c.fillStyle = fill;
  c.fill();
  c.restore();
}

// Κάθε σχέδιο ζωγραφίζεται γύρω από το (0,0), σε ύψος περίπου 110, και επαναλαμβάνεται στο χείλος.
const MOTIFS = {
  fish: { count: 9, draw(c, p) {
    c.fillStyle = p.accent;
    c.beginPath();
    c.moveTo(-112, 0); c.lineTo(-150, -40); c.quadraticCurveTo(-132, 0, -150, 40);
    c.closePath(); c.fill();
    c.beginPath();
    c.moveTo(-122, 0);
    c.bezierCurveTo(-60, -66, 50, -60, 108, 2);
    c.bezierCurveTo(50, 60, -60, 62, -122, 0);
    c.fillStyle = p.paint; c.fill();
    c.strokeStyle = p.glaze; c.lineWidth = 8; c.lineCap = 'round';
    for (const x of [-52, -20, 12]) {
      c.beginPath(); c.arc(x - 18, 0, 34, -0.75, 0.75); c.stroke();
    }
    disc(c, 68, -8, 12, p.glaze); disc(c, 70, -8, 5, p.paint);
  } },
  lemon: { count: 9, draw(c, p) {
    leaf(c, -52, -18, 86, -2.5, p.paint);
    leaf(c, -56, 6, 84, 2.6, p.paint);
    c.beginPath();
    c.moveTo(-62, 0);
    c.bezierCurveTo(-46, -62, 44, -66, 66, -14);
    c.quadraticCurveTo(92, -8, 92, 2);
    c.quadraticCurveTo(90, 12, 66, 16);
    c.bezierCurveTo(44, 66, -46, 62, -62, 0);
    c.fillStyle = p.accent; c.fill();
    c.strokeStyle = p.paint; c.lineWidth = 7; c.stroke();
    c.beginPath(); c.arc(4, 4, 40, -2.4, -1.2); c.strokeStyle = '#ffffff'; c.lineWidth = 9; c.lineCap = 'round'; c.stroke();
  } },
  tomato: { count: 11, draw(c, p) {
    c.beginPath(); c.ellipse(0, 6, 60, 50, 0, 0, TAU); c.fillStyle = p.accent; c.fill();
    c.beginPath(); c.arc(-4, 6, 38, 2.6, 3.7); c.strokeStyle = p.glaze; c.lineWidth = 8; c.lineCap = 'round'; c.stroke();
    for (let i = 0; i < 5; i++) leaf(c, 0, -34, 44, -Math.PI / 2 + (i - 2) * 1.05, p.paint);
  } },
  eye: { count: 12, draw(c, p) {
    disc(c, 0, 0, 56, p.paint);
    disc(c, 0, 0, 40, '#ffffff');
    disc(c, 0, 0, 27, '#5cc4ff');
    disc(c, 0, 0, 14, '#0a1a3a');
    disc(c, 112, 0, 13, p.accent);
  } },
  chili: { count: 9, draw(c, p) {
    c.beginPath();
    c.moveTo(-72, -28);
    c.bezierCurveTo(-60, 40, 40, 62, 112, -10);
    c.bezierCurveTo(50, 22, -10, 4, -30, -34);
    c.closePath(); c.fillStyle = p.accent; c.fill();
    c.beginPath(); c.ellipse(-52, -30, 26, 15, -0.1, 0, TAU); c.fillStyle = p.paint; c.fill();
    c.beginPath(); c.moveTo(-54, -34); c.quadraticCurveTo(-62, -56, -84, -56);
    c.strokeStyle = p.paint; c.lineWidth = 11; c.lineCap = 'round'; c.stroke();
  } },
  shrimp: { count: 8, draw(c, p) {
    c.lineCap = 'round';
    c.strokeStyle = p.paint; c.lineWidth = 6;
    for (const k of [0, 1]) {
      c.beginPath(); c.moveTo(-52, 22); c.quadraticCurveTo(-112, 6 - k * 26, -122, -48 + k * 34); c.stroke();
    }
    leaf(c, 44, 30, 58, 0.9, p.paint); leaf(c, 44, 30, 58, 1.8, p.paint);
    c.beginPath(); c.arc(0, 22, 46, Math.PI, Math.PI * 2.08);
    c.strokeStyle = p.accent; c.lineWidth = 48; c.stroke();
    c.lineCap = 'butt'; c.strokeStyle = p.glaze; c.lineWidth = 7;
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * (1.28 + i * 0.2);
      c.beginPath(); c.moveTo(Math.cos(a) * 24, 22 + Math.sin(a) * 24); c.lineTo(Math.cos(a + 0.12) * 71, 22 + Math.sin(a + 0.12) * 71); c.stroke();
    }
    disc(c, -52, 14, 7, p.paint);
  } },
  grape: { count: 9, draw(c, p) {
    leaf(c, -34, 0, 62, Math.PI - 0.6, '#2f8a4a'); leaf(c, -34, 0, 62, Math.PI + 0.6, '#2f8a4a');
    const rows = [3, 4, 3, 2, 1];
    rows.forEach((n, i) => {
      for (let j = 0; j < n; j++) disc(c, -26 + i * 27, (j - (n - 1) / 2) * 30, 17, (i + j) % 2 ? p.paint : p.accent);
    });
  } },
  olive: { count: 10, draw(c, p) {
    c.beginPath(); c.moveTo(-124, 10); c.quadraticCurveTo(0, -18, 124, 10);
    c.strokeStyle = p.paint; c.lineWidth = 8; c.stroke();
    for (let i = 0; i < 4; i++) {
      const x = -92 + i * 56;
      leaf(c, x, 0, 66, -0.75, p.paint);
      leaf(c, x, 0, 62, 0.8, p.accent);
    }
    c.beginPath(); c.ellipse(-8, 34, 15, 20, 0.2, 0, TAU); c.fillStyle = p.paint; c.fill();
  } },
  wave: { count: 12, draw(c, p) {
    c.lineCap = 'round'; c.strokeStyle = p.paint; c.lineWidth = 17;
    c.beginPath(); c.moveTo(-118, 44); c.quadraticCurveTo(-60, 46, -46, 2);
    c.arc(0, 0, 46, Math.PI, Math.PI * 2.55); c.stroke();
    c.beginPath(); c.moveTo(-30, 44); c.quadraticCurveTo(50, 52, 116, 44); c.stroke();
    disc(c, 2, 2, 13, p.accent);
  } },
  sun: { count: 24, draw(c, p, i) {
    c.beginPath(); c.moveTo(-56, 58); c.quadraticCurveTo(-8, 10, 0, -58); c.quadraticCurveTo(8, 10, 56, 58); c.closePath();
    c.fillStyle = i % 2 ? p.accent : p.paint; c.fill();
  } },
  flower: { count: 10, draw(c, p, i) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      c.beginPath(); c.ellipse(Math.cos(a) * 32, Math.sin(a) * 32, 27, 18, a, 0, TAU);
      c.fillStyle = i % 2 ? p.accent : p.paint; c.fill();
    }
    disc(c, 0, 0, 14, '#ffc21a');
    leaf(c, 112, 26, 56, -1.9, p.paint); leaf(c, 112, 26, 56, -1.1, p.paint);
  } },
  meander: { count: 18, draw(c, p) {
    c.strokeStyle = p.paint; c.lineWidth = 15; c.lineJoin = 'miter'; c.lineCap = 'butt';
    c.beginPath();
    c.moveTo(-78, 44); c.lineTo(-56, 44); c.lineTo(-56, -44); c.lineTo(48, -44); c.lineTo(48, 18);
    c.lineTo(-8, 18); c.lineTo(-8, -12); c.lineTo(20, -12); c.stroke();
    c.beginPath(); c.moveTo(-64, 44); c.lineTo(78, 44); c.stroke();
  } },
};

function ginghamRim(c, p) {
  const steps = 48;
  const radii = [370, 418, 466, 512];
  c.fillStyle = p.paint;
  for (let band = 0; band < 3; band++) {
    for (let i = 0; i < steps; i++) {
      c.globalAlpha = (i % 2 ? 0.5 : 0) + (band % 2 ? 0 : 0.5);
      const a = (i / steps) * TAU;
      c.beginPath();
      c.arc(0, 0, radii[band + 1], a, a + TAU / steps);
      c.arc(0, 0, radii[band], a + TAU / steps, a, true);
      c.fill();
    }
  }
  c.globalAlpha = 1;
}

function fitText(c, text, maxWidth, size) {
  c.font = `${size}px ${DISPLAY}`;
  const width = c.measureText(text).width;
  if (width > maxWidth) c.font = `${(size * maxWidth) / width}px ${DISPLAY}`;
}

function startPlate(size, p) {
  const [canvas, c] = makeCanvas(size);
  c.fillStyle = p.glaze;
  c.fillRect(0, 0, size, size);
  c.scale(size / 1024, size / 1024);
  c.translate(512, 512);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  return [canvas, c];
}

function paintRim(c, p) {
  if (p.rim === 'gingham') {
    ginghamRim(c, p);
  } else {
    const motif = MOTIFS[p.rim];
    for (let i = 0; i < motif.count; i++) {
      c.save();
      c.rotate((i / motif.count) * TAU + 0.12);
      c.translate(0, -432);
      c.scale(0.98, 0.98);
      motif.draw(c, p, i);
      c.restore();
    }
  }
  ring(c, 503, 16, p.paint);
  ring(c, 350, 9, p.paint);
  ring(c, 332, 4, p.accent);
}

export function paintDealPlate(deal, size) {
  const [canvas, c] = startPlate(size, deal);
  paintRim(c, deal);
  c.fillStyle = deal.paint;
  fitText(c, deal.label, 440, 92);
  c.fillText(deal.label, 0, -128);
  fitText(c, `€${deal.old}`, 560, 262);
  c.fillText(`€${deal.old}`, 0, 48);
  return canvas;
}

export function paintIntroPlate(size) {
  const p = { rim: 'fish', glaze: '#fdfcf7', paint: '#1238b8', accent: '#ff4a2a' };
  const [canvas, c] = startPlate(size, p);
  paintRim(c, p);
  c.fillStyle = p.paint;
  fitText(c, 'ΣΠΑΣΕ', 540, 220);
  c.fillText('ΣΠΑΣΕ', 0, -66);
  c.fillStyle = p.accent;
  fitText(c, 'ΜΕ', 330, 220);
  c.fillText('ΜΕ', 0, 118);
  return canvas;
}

export function paintGoldPlate(deal, size) {
  const p = { rim: 'sun', glaze: '#ffc93a', paint: '#7a3300', accent: '#fff3c4' };
  const [canvas, c] = startPlate(size, p);
  paintRim(c, p);
  c.fillStyle = p.paint;
  fitText(c, deal.label, 500, 150);
  c.fillText(deal.label, 0, -74);
  fitText(c, 'ΤΡΑΠΕΖΙ', 500, 150);
  c.fillText('ΤΡΑΠΕΖΙ', 0, 66);
  return canvas;
}

export function paintPlainPlate(size, rim, paint, accent) {
  const p = { rim, glaze: '#fdfcf7', paint, accent };
  const [canvas, c] = startPlate(size, p);
  paintRim(c, p);
  return canvas;
}

// Το στρωμένο τραπέζι που μένει στον τοίχο όταν σπάσει το πιάτο.
export function paintTable(deal, size, booked = false) {
  const [canvas, c] = makeCanvas(size);
  const color = deal.night.wall;
  c.scale(size / 1024, size / 1024);
  c.translate(512, 512);
  c.fillStyle = deal.night.ink;
  for (const side of [-1, 1]) {
    c.beginPath(); c.roundRect(side * 446 - 58, -150, 116, 300, 56); c.fill();
  }
  c.save();
  c.beginPath(); c.arc(0, 0, 424, 0, TAU); c.clip();
  c.fillStyle = '#ffffff'; c.fillRect(-512, -512, 1024, 1024);
  c.fillStyle = color; c.globalAlpha = 0.5;
  for (let i = -10; i < 10; i += 2) {
    c.fillRect(i * 53, -512, 53, 1024);
    c.fillRect(-512, i * 53, 1024, 53);
  }
  c.restore();
  c.globalAlpha = 1;
  disc(c, 0, 0, 338, '#ffffff');
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#14110f';
  if (booked) {
    fitText(c, 'ΔΙΚΟ', 480, 200); c.fillText('ΔΙΚΟ', 0, -84);
    fitText(c, 'ΣΟΥ', 480, 200); c.fillText('ΣΟΥ', 0, 98);
    return canvas;
  }
  fitText(c, deal.time, 360, 104);
  c.fillText(deal.time, 0, -186);
  fitText(c, `€${deal.now}`, 560, 270);
  c.fillText(`€${deal.now}`, 0, -4);
  c.font = `84px ${DISPLAY}`;
  c.globalAlpha = 0.78;
  c.fillText(`€${deal.old}`, 0, 184);
  c.globalAlpha = 1;
  const w = c.measureText(`€${deal.old}`).width / 2 + 16;
  c.beginPath(); c.moveTo(-w, 198); c.lineTo(w, 168);
  c.strokeStyle = '#d81e06'; c.lineWidth = 11; c.lineCap = 'round'; c.stroke();
  return canvas;
}

// Η λέξη τεντώνεται ώστε να γεμίζει όλο τον τοίχο πίσω από τα πιάτα.
export function paintWord(text, color, w, h) {
  const [canvas, c] = makeCanvas(w, h);
  c.font = `400px ${DISPLAY}`;
  const m = c.measureText(text);
  const left = m.actualBoundingBoxLeft;
  const width = left + m.actualBoundingBoxRight;
  const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  c.scale(w / width, h / height);
  c.fillStyle = color;
  c.fillText(text, left, m.actualBoundingBoxAscent);
  return canvas;
}
