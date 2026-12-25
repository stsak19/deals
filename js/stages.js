// Οι σκηνές για φούρνο, καφετέρεια, ζαχαροπλαστείο και μυστήριο. Το εστιατόριο είναι στο scene.js.
// Κάθε σκηνή έχει group, card, look, glow, view(), setCount(n, now) και step(dt).
import * as THREE from 'three';
import { Cloth, lathe, makeCard, mesh, mix, MOVE, calm } from './scene.js';

const FLOOR = -1.75;
const paint = (color, roughness = 0.7, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.6, ...more });
const ease = (t) => t * t * (3 - 2 * t);
// Σταθερή ψευδοτυχαία τιμή, ώστε η σκηνή να βγαίνει ίδια κάθε φορά
const chance = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

function drawn(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function slab(width, depth, height, corner) {
  const [x, y] = [width / 2, depth / 2], s = new THREE.Shape();
  s.moveTo(-x + corner, -y).lineTo(x - corner, -y).quadraticCurveTo(x, -y, x, -y + corner).lineTo(x, y - corner).quadraticCurveTo(x, y, x - corner, y)
    .lineTo(-x + corner, y).quadraticCurveTo(-x, y, -x, y - corner).lineTo(-x, -y + corner).quadraticCurveTo(-x, -y, -x + corner, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: height, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 10 });
  return g.rotateX(-Math.PI / 2).translate(0, -height - 0.012, 0); // η πάνω επιφάνεια στο 0
}

// Κομμάτια που έρχονται, φεύγουν και αλλάζουν θέση όταν αλλάζει η ποσότητα
class Pieces {
  constructor(parent, create, place) {
    Object.assign(this, { parent, create, place, items: [] });
  }
  arrange(slots) {
    slots.forEach((slot, i) => {
      const item = this.items[i] ??= { object: this.create(i), slot, here: 0 };
      if (!item.object.parent) this.parent.add(item.object);
      item.from = item.here > 0 ? item.slot : slot;
      item.to = slot;
      item.start = item.here;
      item.end = 1;
    });
    for (const item of this.items.slice(slots.length)) Object.assign(item, { from: item.slot, to: item.slot, start: item.here, end: 0 });
  }
  step(k) {
    for (const item of this.items) {
      item.slot = item.from.map((v, i) => mix(v, item.to[i], k));
      item.here = mix(item.start, item.end, k);
      item.object.visible = item.here > 0.01;
      this.place(item.object, item.slot, item.here);
    }
  }
}

// Κοινή κίνηση: 0 έως 1 μέσα σε MOVE δευτερόλεπτα
class Stage {
  constructor(first, look, glow) {
    this.group = new THREE.Group();
    this.table = new THREE.Group();
    this.group.add(this.table);
    this.first = first;
    this.look = look;
    this.glow = new THREE.Vector3(...glow);
    this.card = makeCard();
    this.table.add(this.card.group);
  }
  setCount(n, now = false) {
    if (n === this.count) return;
    this.count = n;
    this.old = this.now ?? this.sizes(n);
    this.goal = this.sizes(n);
    this.arrange(n);
    this.t = now || calm.matches ? 1 : 0;
    this.step(0);
  }
  step(dt) {
    if (this.t === undefined) return;
    this.t = Math.min(1, this.t + dt / MOVE);
    const k = ease(this.t);
    this.now = Object.fromEntries(Object.keys(this.goal).map((name) => [name, mix(this.old[name], this.goal[name], k)]));
    this.pose(k);
    if (this.t === 1) this.t = undefined;
  }
  view() { return this.now.view; }
}

/* ---------- Ζυμάρια ---------- */

const CRUST = new THREE.Color('#a9591d'), GOLD = new THREE.Color('#d8923f'), CRUMB = new THREE.Color('#f3d9a6'), BURNT = new THREE.Color('#74360f');

function colored(geometry, colorAt) {
  const pos = geometry.attributes.position, colors = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    colorAt(c, i);
    c.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// Καρβέλι ή φραντζόλα. cut δίνει από 0 έως 1 πόσο βαθιά είναι η χαρακιά σε κάθε σημείο.
function loaf(rx, ry, rz, cut) {
  const g = new THREE.SphereGeometry(1, 96, 48), pos = g.attributes.position, marks = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const c = y > 0.15 ? cut(x, z) : 0;
    marks.push([c, y, x, z]);
    const lump = 1 + Math.sin(x * 7 + z * 5) * 0.012;
    pos.setXYZ(i, x * rx * lump, ry * 0.4 + (y > 0 ? y * ry : y * ry * 0.4) - c * ry * 0.13, z * rz * lump);
  }
  g.computeVertexNormals();
  return colored(g, (color, i) => {
    const [c, y, x, z] = marks[i];
    color.copy(GOLD).lerp(CRUST, THREE.MathUtils.smoothstep(y, -0.1, 0.75)).lerp(BURNT, Math.max(0, Math.sin(x * 9 + z * 13) * 0.16));
    color.lerp(CRUMB, c * 0.9);
  });
}

function croissant() {
  const U = 90, V = 22, points = [], shade = [], index = [];
  for (let i = 0; i <= U; i++) {
    const t = (i / U) * 2 - 1, a = t * 1.75, layer = (Math.abs(t) * 4.4 + 0.5) % 1;
    const r = (0.118 * (1 - Math.abs(t) ** 2.1) + 0.016) * (1.06 - layer * 0.2);
    for (let j = 0; j <= V; j++) {
      const b = (j / V) * Math.PI * 2, out = 0.17 + Math.cos(b) * r;
      points.push(Math.sin(a) * out, r * 0.78 + Math.sin(b) * r * 0.86, Math.cos(a) * out - 0.1);
      shade.push([layer, Math.sin(b)]);
      if (i < U && j < V) { const k = i * (V + 1) + j; index.push(k, k + V + 1, k + 1, k + 1, k + V + 1, k + V + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return colored(g, (color, i) => color.copy(GOLD).lerp(CRUST, Math.max(0, shade[i][1]) * 0.7).lerp(BURNT, THREE.MathUtils.smoothstep(shade[i][0], 0.72, 1) * 0.75));
}

const baked = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, envMapIntensity: 0.5, side: THREE.DoubleSide });

function koulouri(material, seed) {
  const group = new THREE.Group();
  group.add(mesh(new THREE.TorusGeometry(0.165, 0.052, 18, 64).rotateX(Math.PI / 2), material, 0, 0.05, 0));
  const seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5).scale(0.011, 0.005, 0.007), seed, 130), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3();
  for (let i = 0; i < 130; i++) {
    const a = chance(i) * Math.PI * 2, b = (chance(i + 400) - 0.5) * 2.5 + Math.PI / 2, out = 0.165 + Math.cos(b) * 0.053;
    n.set(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
    m.compose(new THREE.Vector3(Math.cos(a) * out, 0.05 + Math.sin(b) * 0.053, Math.sin(a) * out), q.setFromUnitVectors(up, n), new THREE.Vector3(1, 1, 1));
    seeds.setMatrixAt(i, m);
  }
  group.add(seeds);
  return group;
}

/* ---------- Φούρνος: ξύλινος πάγκος και δίσκος με όσα κομμάτια διαλέξει ---------- */

const TRAYS = { 4: [2, 2], 6: [3, 2], 8: [4, 2], 10: [5, 2], 12: [4, 3], 16: [4, 4] };

export class Bakery extends Stage {
  constructor() {
    super(4, -0.3, [0.9, 1.9, 1]);
    this.table.rotation.y = 0.36;
    const grain = drawn(512, 512, (c, w, h) => {
      c.fillStyle = '#b98351';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        c.strokeStyle = `rgba(${chance(i) > 0.5 ? '92,54,24' : '226,178,126'},${0.05 + chance(i + 9) * 0.14})`;
        c.lineWidth = 0.6 + chance(i + 5) * 2.2;
        const y = chance(i + 77) * h;
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(w * 0.3, y + (chance(i + 1) - 0.5) * 14, w * 0.7, y + (chance(i + 2) - 0.5) * 14, w, y);
        c.stroke();
      }
      c.fillStyle = 'rgba(60,32,12,.55)';
      for (const y of [0, 128, 256, 384]) c.fillRect(0, y, w, 2.5);
    });
    grain.repeat.set(0.5, 0.42);
    const oak = paint('#ffffff', 0.62, { map: grain }), dark = paint('#5b3317', 0.55), paper = paint('#fbf3e6', 0.95), straw = paint('#c0935a', 0.85), straw2 = paint('#a27440', 0.85);

    this.table.add(mesh(slab(4.3, 2.36, 0.12, 0.1), oak));
    for (const x of [-1.95, 1.95]) for (const z of [-0.98, 0.98]) this.table.add(mesh(new THREE.BoxGeometry(0.16, -FLOOR - 0.14, 0.16), oak, x, (FLOOR - 0.14) / 2, z));
    for (const z of [-0.98, 0.98]) this.table.add(mesh(new THREE.BoxGeometry(3.8, 0.16, 0.07), oak, 0, -0.24, z));

    this.board = mesh(slab(1, 1, 0.035, 0.05), dark, 0, 0.052, 0);
    this.sheet = mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), paper, 0, 0.056, 0);
    this.sheet.castShadow = false;
    this.table.add(this.board, this.sheet);

    const crust = baked(), ring = paint('#b9671f', 0.6), seed = paint('#f7e3b5', 0.7);
    const horn = croissant(), bun = loaf(0.2, 0.17, 0.2, (x, z) => Math.max(THREE.MathUtils.smoothstep(0.1 - Math.abs(x), 0, 0.09), THREE.MathUtils.smoothstep(0.1 - Math.abs(z), 0, 0.09)) * (Math.hypot(x, z) < 0.72 ? 1 : 0));
    const kinds = [() => mesh(horn, crust), () => koulouri(ring, seed), () => mesh(bun, crust)];
    this.pieces = new Pieces(this.table, (i) => { const g = new THREE.Group(); g.add(kinds[[0, 1, 2, 0, 2, 0, 1][i % 7]]()); g.children[0].scale.multiplyScalar(1.06); return g; }, (o, [x, z, turn], here) => {
      o.position.set(x, 0.058 + (1 - here) * 0.7, z);
      o.rotation.y = turn;
      o.scale.setScalar(Math.max(0.001, here));
    });

    // Καλάθι με φραντζόλες και ένα μεγάλο καρβέλι
    const basket = new THREE.Group();
    for (let i = 0; i < 11; i++) basket.add(mesh(new THREE.TorusGeometry(0.25 + i * 0.006, 0.026, 8, 48).rotateX(Math.PI / 2), i % 2 ? straw : straw2, 0, 0.026 + i * 0.044, 0));
    basket.add(mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.02, 32), straw2, 0, 0.02, 0));
    const stick = loaf(0.62, 0.088, 0.095, (x, z) => (Math.abs(((x * 3.2 + z * 0.55 + 10) % 1) - 0.5) < 0.13 && Math.abs(x) < 0.86 ? 0.9 : 0)).rotateZ(Math.PI / 2);
    [[-0.1, 0.02, 0.13, 0.05], [0.08, -0.09, -0.1, -0.12], [0.1, 0.1, -0.16, 0.1], [-0.04, -0.13, 0.05, -0.18]].forEach(([x, z, tiltZ, tiltX], i) => {
      const b = mesh(stick, crust, x, 0.66 + i * 0.03, z);
      b.rotation.set(tiltX, i * 1.7, tiltZ);
      basket.add(b);
    });
    basket.position.set(-1.72, 0, -0.62);
    const big = mesh(loaf(0.4, 0.26, 0.31, (x, z) => (Math.abs(((x * 1.9 + z * 0.35 + 10.5) % 1) - 0.5) < 0.1 && Math.abs(x) < 0.8 ? 1 : 0)), crust, 1.68, 0, -0.62);
    big.rotation.y = 0.5;
    this.table.add(basket, big);
    this.card.group.position.set(1.72, 0.004, 0.62);
    this.card.group.rotation.y = -this.table.rotation.y;
  }
  sizes(n) {
    const [across, deep] = TRAYS[n];
    return { width: across * 0.49 + 0.12, depth: deep * 0.47 + 0.12, view: 5.3 };
  }
  arrange(n) {
    const [across, deep] = TRAYS[n];
    this.pieces.arrange(Array.from({ length: n }, (_, i) => [((i % across) - (across - 1) / 2) * 0.49, (Math.floor(i / across) - (deep - 1) / 2) * 0.47, (chance(i + 3) - 0.5) * 1.3]));
  }
  pose(k) {
    this.board.scale.set(this.now.width, 1, this.now.depth);
    this.sheet.scale.set(this.now.width - 0.08, 1, this.now.depth - 0.08);
    this.pieces.step(k);
  }
}

/* ---------- Καφετέρεια: μαρμάρινο τραπεζάκι, ένας καφές και μια καρέκλα για τον καθένα ---------- */

const SEATS = { 1: [205], 2: [180, 0], 3: [158, 22, 270], 4: [135, 45, 225, 315], 5: [141, 69, 213, 285, 357], 6: [150, 90, 30, 330, 270, 210] };

export class Cafe extends Stage {
  constructor() {
    super(1, -0.36, [0.2, 1.5, 0.5]);
    this.table.rotation.y = 0.4;
    const marble = paint('#ffffff', 0.16, { envMapIntensity: 0.8, map: drawn(1024, 1024, (c, w, h) => {
      c.fillStyle = '#f1efeb';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 34; i++) {
        c.strokeStyle = `rgba(96,104,104,${0.05 + chance(i) * 0.2})`;
        c.lineWidth = 0.8 + chance(i + 8) ** 3 * 12;
        c.filter = `blur(${(chance(i + 4) * 4).toFixed(1)}px)`;
        let x = chance(i + 20) * w * 1.4 - w * 0.2, y = -20;
        c.beginPath();
        c.moveTo(x, y);
        while (y < h) c.lineTo(x += (chance(i * 31 + y) - 0.38) * 90, y += 24 + chance(y + i) * 40);
        c.stroke();
      }
    }) });
    const iron = paint('#1c2321', 0.42, { metalness: 0.5 }), brass = paint('#c79a52', 0.28, { metalness: 1, envMapIntensity: 1 }), wood = paint('#7b4622', 0.45), cane = paint('#d6ab6c', 0.7);
    const china = paint('#ffffff', 0.18), steel = paint('#d9d4d0', 0.22, { metalness: 1 });
    this.glass = paint('#ffffff', 0.03, { transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.8 });

    this.top = new THREE.Group();
    this.top.add(mesh(new THREE.CylinderGeometry(1, 1, 0.05, 96), marble, 0, -0.025, 0), mesh(new THREE.CylinderGeometry(1.012, 1.012, 0.036, 96, 1, true), brass, 0, -0.03, 0));
    this.foot = mesh(lathe([[0, 0], [0.46, 0], [0.47, 0.03], [0.3, 0.07], [0.09, 0.13], [0.055, 0.24], [0.05, 1.42], [0.09, 1.5], [0.2, 1.66], [0.22, 1.7], [0, 1.7]]), iron, 0, FLOOR, 0);
    this.table.add(this.top, this.foot);

    const cup = lathe([[0, 0.012], [0.062, 0.012], [0.07, 0], [0.076, 0.014], [0.112, 0.05], [0.142, 0.115], [0.148, 0.165], [0.141, 0.168], [0.134, 0.115], [0.1, 0.05], [0, 0.03]]);
    const ear = new THREE.TorusGeometry(0.048, 0.013, 10, 24, Math.PI * 1.25).rotateZ(-Math.PI * 0.62);
    const saucer = lathe([[0, 0.008], [0.1, 0.008], [0.11, 0], [0.21, 0.028], [0.235, 0.036], [0.232, 0.044], [0.2, 0.038], [0.1, 0.018], [0, 0.018]], 80);
    const spoon = new THREE.CapsuleGeometry(0.008, 0.2, 4, 8).rotateX(Math.PI / 2), bowl = new THREE.SphereGeometry(0.026, 16, 10).scale(1, 0.35, 1.5);
    const foam = paint('#ffffff', 0.55, { map: drawn(256, 256, (c, w) => {
      const g = c.createRadialGradient(128, 128, 30, 128, 128, 128);
      g.addColorStop(0, '#c98d52'); g.addColorStop(0.75, '#a9672f'); g.addColorStop(1, '#6d3a16');
      c.fillStyle = g;
      c.fillRect(0, 0, w, w);
      c.fillStyle = '#fbeeda';
      for (const [y, s] of [[104, 1], [122, 0.78], [140, 0.55]]) {
        c.beginPath();
        c.moveTo(128, y + 66 * s);
        c.bezierCurveTo(128 - 96 * s, y, 128 - 52 * s, y - 62 * s, 128, y - 18 * s);
        c.bezierCurveTo(128 + 52 * s, y - 62 * s, 128 + 96 * s, y, 128, y + 66 * s);
        c.fill();
        c.fillStyle = c.fillStyle === '#fbeeda' ? '#b87a41' : '#fbeeda';
      }
    }) });
    const tall = lathe([[0, 0], [0.085, 0], [0.09, 0.01], [0.118, 0.44], [0.112, 0.44], [0.084, 0.02], [0, 0.02]]);
    const brew = lathe([[0, 0.022], [0.083, 0.022], [0.101, 0.3], [0, 0.3]]), cream = lathe([[0, 0.3], [0.101, 0.3], [0.108, 0.395], [0.07, 0.412], [0, 0.415]]);
    const coffee = paint('#3a1b0c', 0.12), milk = paint('#f0dcbd', 0.8), straw = new THREE.CylinderGeometry(0.009, 0.009, 0.56, 10);

    const hot = () => {
      const g = new THREE.Group(), s = mesh(spoon, steel, 0.03, 0.05, 0.17);
      s.rotation.y = 1.35;
      const b = mesh(bowl, steel, 0.14, 0.05, 0.145);
      b.rotation.y = 1.35;
      g.add(mesh(saucer, china), mesh(cup, china, 0, 0.018, 0), mesh(ear, china, 0.152, 0.115, 0), mesh(new THREE.CircleGeometry(0.139, 48).rotateX(-Math.PI / 2), foam, 0, 0.162, 0), s, b);
      return g;
    };
    const cold = () => {
      const g = new THREE.Group(), s = mesh(straw, iron, 0.03, 0.33, -0.02);
      s.rotation.z = -0.16;
      g.add(mesh(tall, this.glass, 0, 0, 0, false), mesh(brew, coffee), mesh(cream, milk), s);
      return g;
    };

    const seat = lathe([[0, -0.03], [0.4, -0.03], [0.425, -0.005], [0.42, 0.03], [0.38, 0.042], [0, 0.03]]), weave = new THREE.CircleGeometry(0.34, 48).rotateX(-Math.PI / 2);
    const bend = (half, height, x) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x, 0, -half], [x + 0.05, height * 0.55, -half * 1.08], [x + 0.13, height * 0.93, -half * 0.72], [x + 0.15, height, 0], [x + 0.13, height * 0.93, half * 0.72], [x + 0.05, height * 0.55, half * 1.08], [x, 0, half]].map((p) => new THREE.Vector3(...p))), 60, 0.022, 10);
    const outer = bend(0.32, 0.98, 0.27), inner = bend(0.17, 0.74, 0.33);
    const chair = () => {
      const g = new THREE.Group();
      g.add(mesh(seat, wood), mesh(weave, cane, 0, 0.044, 0), mesh(outer, wood), mesh(inner, wood), mesh(new THREE.TorusGeometry(0.3, 0.014, 8, 40).rotateX(Math.PI / 2), wood, 0, -0.52, 0));
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const l = mesh(new THREE.CylinderGeometry(0.025, 0.017, 1.02, 12), wood, x * 0.27, -0.52, z * 0.27);
        l.rotation.set(z * -0.08, 0, x * 0.08);
        g.add(l);
      }
      return g;
    };
    this.places = new Pieces(this.table, (i) => {
      const g = new THREE.Group();
      g.userData = { drink: i % 3 === 1 ? cold() : hot(), chair: chair() };
      g.add(g.userData.drink, g.userData.chair);
      return g;
    }, (o, [x, z, angle], here) => {
      const { drink, chair: c } = o.userData, set = THREE.MathUtils.smoothstep(here, 0.45, 1);
      o.position.set(x, 0.002, z);
      o.rotation.y = -angle;
      c.position.set(0.44 + (1 - here) * 1.8, -0.7, 0);
      c.scale.setScalar(Math.min(1, 0.001 + here * 1.6));
      drink.position.set(-0.32, (1 - set) * 0.5, 0);
      drink.rotation.y = angle + 0.7;
      drink.scale.setScalar(Math.max(0.001, set) * 1.12);
    });

    // Ένα κρουασάν στη μέση
    this.treat = new THREE.Group();
    const bite = mesh(croissant(), baked(), 0, 0.03, 0.02);
    bite.rotation.y = 0.5;
    this.treat.add(mesh(saucer.clone().scale(1.3, 1, 1.3), china), bite);
    this.table.add(this.treat);
    this.card.group.rotation.y = -this.table.rotation.y;
  }
  sizes(n) {
    return { radius: { 1: 0.84, 2: 0.92, 3: 1.06, 4: 1.2, 5: 1.36, 6: 1.5 }[n], view: { 1: 3.6, 2: 3.8, 3: 4.1, 4: 4.5, 5: 4.8, 6: 5.1 }[n], cardX: n === 1 ? 0.32 : 0.05, cardZ: n < 3 ? 0.42 : 0.3, treatZ: n < 3 ? -0.36 : -0.3 };
  }
  arrange(n) {
    const { radius } = this.goal;
    this.places.arrange(SEATS[n].map((degrees) => { const a = (degrees * Math.PI) / 180; return [Math.cos(a) * radius, Math.sin(a) * radius, a]; }));
  }
  pose(k) {
    this.top.scale.set(this.now.radius, 1, this.now.radius);
    this.foot.scale.set(0.7 + this.now.radius * 0.3, 1, 0.7 + this.now.radius * 0.3);
    this.card.group.position.set(this.now.cardX, 0.002, this.now.cardZ);
    this.card.group.scale.setScalar(0.62 + this.now.radius * 0.26);
    this.treat.position.set(0.02, 0.002, this.now.treatZ);
    this.places.step(k);
  }
}

/* ---------- Ζαχαροπλαστείο: τούρτα που ψηλώνει, με μία φράουλα για κάθε άτομο ---------- */

const TIER = 0.36, STAND = 0.44;
const CAKES = { 4: [0.52, 0, 0], 6: [0.62, 0, 0], 8: [0.76, 0, 0], 10: [0.84, 0.46, 0], 12: [0.94, 0.54, 0], 16: [1.06, 0.7, 0.36] };

export class Patisserie extends Stage {
  constructor() {
    super(4, 0.12, [0.7, 2.1, 1.3]);
    const linen = paint('#f3e9e6', 0.95, { side: THREE.DoubleSide }), china = paint('#ffffff', 0.18), steel = paint('#d8b26a', 0.25, { metalness: 1, envMapIntensity: 1 });
    const cream = paint('#fbf1e2', 0.7), sauce = paint('#3d1a10', 0.2, { side: THREE.DoubleSide }), red = paint('#c3162a', 0.28), green = paint('#5d8a3c', 0.7, { side: THREE.DoubleSide });
    const cloth = new Cloth();
    cloth.shape([1.62, 1.62], 2, [21, 21], 1);
    this.table.add(mesh(cloth.geometry, linen));

    this.stand = mesh(lathe([[0, 0], [0.34, 0], [0.35, 0.02], [0.2, 0.06], [0.07, 0.13], [0.06, 0.26], [0.12, 0.36], [0.5, 0.4], [1.13, 0.405], [1.16, 0.38], [1.18, 0.38], [1.18, 0.43], [1.13, 0.44], [0, 0.44]], 96), china);
    this.table.add(this.stand);

    const body = lathe([[0, 0], [0.985, 0], [1, 0.012], [1, TIER - 0.03], [0.985, TIER - 0.008], [0.96, TIER], [0, TIER]], 96);
    const drip = this.drip();
    this.tiers = [0, 1, 2].map(() => {
      const g = new THREE.Group();
      g.add(mesh(body, cream), mesh(drip, sauce));
      this.table.add(g);
      return g;
    });

    const swirl = lathe([[0, 0], [0.095, 0], [0.105, 0.02], [0.085, 0.04], [0.088, 0.055], [0.06, 0.075], [0.062, 0.088], [0.03, 0.105], [0, 0.125]], 28);
    const berry = lathe([[0, 0], [0.02, 0.004], [0.052, 0.05], [0.07, 0.1], [0.062, 0.135], [0.03, 0.152], [0, 0.152]], 28);
    const strawberry = () => {
      const g = new THREE.Group(), b = new THREE.Group();
      b.add(mesh(berry, red));
      b.rotation.x = Math.PI; // η μύτη κοιτάζει πάνω
      b.position.y = 0.225;
      g.add(mesh(swirl, cream), b);
      return g;
    };
    this.berries = new Pieces(this.table, strawberry, (o, [x, z, y, size], here) => {
      o.position.set(x, y + (1 - here) * 0.6, z);
      o.scale.setScalar(Math.max(0.001, here) * size);
    });
    this.crown = new THREE.Group();
    const blue = paint('#27345f', 0.5);
    [[0, 0.055, 0], [0.1, 0.05, 0.03], [-0.05, 0.05, 0.09], [-0.06, 0.05, -0.08], [0.05, 0.05, -0.08], [0.02, 0.13, 0.01]].forEach(([x, y, z]) => this.crown.add(mesh(new THREE.SphereGeometry(0.056, 24, 16), blue, x, y, z)));
    for (const turn of [0.4, 2.6, 4.4]) {
      const l = mesh(new THREE.SphereGeometry(1, 16, 8).scale(0.09, 0.008, 0.042), green, Math.cos(turn) * 0.15, 0.03, Math.sin(turn) * 0.15);
      l.rotation.set(0, -turn, 0.3);
      this.crown.add(l);
    }
    this.table.add(this.crown);

    // Πιατάκια και μακαρόν δίπλα στην τούρτα
    const plate = lathe([[0, 0.006], [0.15, 0.006], [0.16, 0], [0.26, 0.026], [0.265, 0.034], [0.25, 0.034], [0.15, 0.016], [0, 0.016]], 72), pile = new THREE.Group();
    for (let i = 0; i < 5; i++) pile.add(mesh(plate, china, 0, i * 0.022, 0));
    const fork = mesh(new THREE.CapsuleGeometry(0.01, 0.34, 4, 8).rotateZ(Math.PI / 2).scale(1, 0.6, 1), steel, 0, 0.125, 0);
    fork.rotation.y = 0.6;
    pile.add(fork);
    pile.position.set(-1.12, 0.004, 0.86);
    const shell = lathe([[0, 0], [0.094, 0], [0.1, 0.004], [0.098, 0.014], [0.085, 0.036], [0.05, 0.053], [0, 0.055]], 40), tones = ['#e9a9b4', '#cfe0b4', '#f1d49a', '#c9b2dc'].map((c) => paint(c, 0.75));
    const sweets = new THREE.Group();
    [[-0.13, 0, 0.02, 0], [0.1, 0, 0.1, 1], [0.06, 0, -0.13, 2], [0, 0.125, 0, 3]].forEach(([x, y, z, tone]) => {
      const top = mesh(shell, tones[tone], x, y + 0.092, z), low = mesh(shell, tones[tone], x, y + 0.062, z);
      low.rotation.x = Math.PI;
      sweets.add(top, low, mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.034, 32), cream, x, y + 0.077, z));
    });
    sweets.add(mesh(plate.clone().scale(1.05, 1, 1.05), china));
    sweets.position.set(1.24, 0.004, 0.62);
    this.table.add(pile, sweets);
    this.card.group.position.set(0.08, 0.004, 1.34);
    this.card.group.scale.setScalar(0.92);
  }
  // Γλάσο που στάζει στα πλάγια
  drip() {
    const N = 240, rows = [[0, 0], [0.5, 0], [0.955, 0], [0.99, -0.004], [1.012, -0.028]], points = [], index = [];
    const length = (a) => 0.05 + 0.15 * Math.max(0, Math.sin(a * 11 + Math.sin(a * 3) * 1.8)) ** 1.5 * (0.55 + 0.45 * Math.sin(a * 5 + 1));
    const all = [...rows, 0.4, 0.75, 0.95, 1];
    all.forEach((row, i) => {
      for (let j = 0; j <= N; j++) {
        const a = (j / N) * Math.PI * 2;
        const [r, y] = Array.isArray(row) ? row : [row === 1 ? 1.001 : row > 0.9 ? 1.016 : 1.018, -0.028 - row * length(a)];
        points.push(Math.cos(a) * r, TIER + 0.006 + y, Math.sin(a) * r);
        if (i < all.length - 1 && j < N) { const k = i * (N + 1) + j; index.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }
  sizes(n) {
    const [a, b, c] = CAKES[n];
    return { a, b, c, view: 4.5, top: STAND + TIER * (1 + (b > 0) + (c > 0)), plate: Math.min(1, (a + 0.16) / 1.16) };
  }
  arrange(n) {
    const [a, b] = CAKES[n], ring = b ? (a + b) / 2 + 0.01 : a - 0.15, size = Math.min(1, (ring * Math.PI * 2) / n / 0.225);
    this.berries.arrange(Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2 + 0.3; return [Math.cos(t) * ring, Math.sin(t) * ring, STAND + TIER, size]; }));
  }
  pose(k) {
    const radii = [this.now.a, this.now.b, this.now.c];
    let y = STAND;
    this.tiers.forEach((tier, i) => {
      const r = radii[i], tall = i ? Math.min(1, r / 0.3) : 1;
      tier.visible = r > 0.01;
      tier.position.y = y;
      tier.scale.set(r, tall, r);
      if (r > 0.01) y += TIER * tall;
    });
    this.crown.position.y = y + 0.006;
    this.stand.scale.set(this.now.plate, 1, this.now.plate);
    this.berries.step(k);
  }
}

/* ---------- Μυστήριο: κάτι κρυμμένο κάτω από ύφασμα, που παίρνει το σχήμα του μαγαζιού που λείπει ---------- */

// Τι υπάρχει κάτω από το ύφασμα. post: [x, z, ακτίνα, ύψος], block: [x, z, μισό πλάτος, μισό βάθος, ύψος, στροφή]
const HIDDEN = {
  other: { post: [[0, 0, 0.3, 0.82]], block: [] },
  bar: { post: [[-0.36, -0.08, 0.05, 1.32], [-0.36, -0.08, 0.15, 0.86], [0.12, 0.2, 0.17, 0.66], [0.5, -0.12, 0.2, 0.8]], block: [] },
  hair: { post: [[0, -0.3, 0.13, 1.38]], block: [[0, -0.3, 0.3, 0.05, 1.12, 0], [0, 0.08, 0.36, 0.3, 0.56, 0], [-0.42, 0.06, 0.03, 0.2, 0.76, 0], [0.42, 0.06, 0.03, 0.2, 0.76, 0]] },
  flowers: { post: [[0, 0, 0.12, 1.24], [0.3, 0.1, 0.1, 1.02], [-0.3, 0.12, 0.1, 1.06], [0.16, -0.3, 0.1, 1.08], [-0.2, -0.28, 0.1, 1.0], [0.02, 0.36, 0.1, 0.9]], block: [] },
  books: { post: [], block: [[-0.18, 0, 0.42, 0.3, 0.5, 0.15], [-0.2, 0, 0.34, 0.25, 0.84, -0.2], [0.56, 0.08, 0.1, 0.27, 0.98, 0.1]] },
  gym: { post: [], block: [[-0.52, 0, 0.13, 0.34, 0.78, 0], [0.52, 0, 0.13, 0.34, 0.78, 0], [0, 0, 0.45, 0.04, 0.44, 0]] },
};

const DRAPE = 190, REACH = 1.24;

export class Mystery extends Stage {
  constructor() {
    super('other', 0.12, [0.5, 2.2, 1.5]);
    this.table.rotation.y = 0.32;
    const drum = paint('#5b4185', 0.55), gold = paint('#d9ac5c', 0.24, { metalness: 1, envMapIntensity: 1.1 });
    const velvet = new THREE.MeshPhysicalMaterial({ color: '#8d6bbd', roughness: 0.72, envMapIntensity: 0.5, side: THREE.DoubleSide, sheen: 0.8, sheenRoughness: 0.45, sheenColor: new THREE.Color('#d8c0f5') });
    this.table.add(mesh(lathe([[0, FLOOR], [1.62, FLOOR], [1.62, FLOOR + 0.12], [1.46, FLOOR + 0.2], [1.42, -0.2], [1.5, -0.1], [1.5, 0], [0, 0]], 120), drum));
    for (const [r, y] of [[1.5, -0.05], [1.49, FLOOR + 0.17]]) this.table.add(mesh(new THREE.TorusGeometry(r, 0.022, 12, 140).rotateX(Math.PI / 2), gold, 0, y, 0));

    this.drape = new THREE.BufferGeometry();
    const index = [], count = (DRAPE + 1) ** 2;
    this.flat = [];
    for (let i = 0; i <= DRAPE; i++) for (let j = 0; j <= DRAPE; j++) {
      // Τετράγωνο πλέγμα που στρογγυλεύει στις άκρες
      const u = (i / DRAPE) * 2 - 1, v = (j / DRAPE) * 2 - 1, a = Math.atan2(v, u), edge = REACH * (1 + Math.sin(a * 5 + 0.6) * 0.035 + Math.sin(a * 9) * 0.02);
      this.flat.push([u * Math.sqrt(1 - (v * v) / 2) * edge, v * Math.sqrt(1 - (u * u) / 2) * edge]);
      if (i < DRAPE && j < DRAPE) { const k = i * (DRAPE + 1) + j; index.push(k, k + 1, k + DRAPE + 1, k + 1, k + DRAPE + 2, k + DRAPE + 1); }
    }
    this.drape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this.drape.setIndex(index);
    this.table.add(mesh(this.drape, velvet));
    this.shapes = {};

    // Χρυσό ερωτηματικό που αιωρείται
    const curve = new THREE.CatmullRomCurve3([[-0.15, 0.42], [-0.13, 0.55], [0, 0.62], [0.14, 0.54], [0.14, 0.4], [0.03, 0.29], [0, 0.2], [0, 0.14]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
    this.mark = new THREE.Group();
    this.mark.add(mesh(new THREE.TubeGeometry(curve, 90, 0.043, 18), gold), mesh(new THREE.SphereGeometry(0.056, 28, 20), gold, 0, 0, 0));
    for (const [x, y] of [[-0.15, 0.42], [0, 0.14]]) this.mark.add(mesh(new THREE.SphereGeometry(0.043, 18, 12), gold, x, y, 0));
    this.table.add(this.mark);
    this.card.group.position.set(0.42, 0.004, 1.26);
    this.card.group.rotation.y = -this.table.rotation.y;
    this.card.group.scale.setScalar(0.92);
    this.time = 0;
  }
  // Ύψος του υφάσματος σε κάθε σημείο: τεντώνεται από την κορυφή προς τα κάτω και κάνει πτυχές στις πλαγιές
  heights(kind) {
    return this.shapes[kind] ??= Float32Array.from(this.flat, ([x, z]) => {
      const { post, block } = HIDDEN[kind];
      let top = 0;
      const join = (h) => { const k = 0.09, m = Math.max(0, k - Math.abs(top - h)) / k; top = Math.max(top, h) + m * m * k * 0.25; };
      const fall = (d, h) => join(h * Math.exp(-(Math.hypot(d, 0.035) - 0.035) * 5.2) - 0.02);
      for (const [px, pz, r, h] of post) {
        const d = Math.hypot(x - px, z - pz), a = Math.atan2(z - pz, x - px);
        fall(Math.max(0, d - r) * (1 + Math.sin(a * 8 + px * 9) * 0.17 * Math.min(1, d * 4)), h - Math.min(d, r) ** 2 * 0.6);
      }
      for (const [bx, bz, w, deep, h, turn] of block) {
        const c = Math.cos(turn), s = Math.sin(turn), u = (x - bx) * c + (z - bz) * s, v = (z - bz) * c - (x - bx) * s;
        const out = Math.hypot(Math.max(0, Math.abs(u) - w), Math.max(0, Math.abs(v) - deep));
        fall(out * (1 + Math.sin(Math.atan2(v, u) * 10 + bx * 5) * 0.16), h);
      }
      const a = Math.atan2(z, x), r = Math.hypot(x, z), low = Math.max(0, 1 - top / 0.3);
      const ripple = (Math.sin(a * 13 + Math.sin(a * 4) * 1.6) * 0.5 + 0.5) * 0.05 * low * THREE.MathUtils.smoothstep(r, 0.45, 1.1);
      return 0.012 + Math.max(0, top) + ripple;
    });
  }
  sizes(kind) {
    return { view: 4.7, mark: { other: 1.06, bar: 1.52, hair: 1.6, flowers: 1.44, books: 1.2, gym: 1.02 }[kind], size: kind === 'other' ? 1.25 : 0.92 };
  }
  arrange(kind) {
    this.before = this.after ? Float32Array.from(this.drape.attributes.position.array.filter((_, i) => i % 3 === 1)) : this.heights(kind);
    this.after = this.heights(kind);
  }
  pose(k) {
    const pos = this.drape.attributes.position, lift = Math.sin(k * Math.PI) * 0.1; // το ύφασμα φουσκώνει λίγο την ώρα που αλλάζει
    this.flat.forEach(([x, z], i) => { const h = mix(this.before[i], this.after[i], k); pos.setXYZ(i, x, h + lift * Math.min(1, h * 2.5), z); });
    pos.needsUpdate = true;
    this.drape.computeVertexNormals();
    this.float();
  }
  float() {
    this.mark.position.y = this.now.mark + 0.1 + Math.sin(this.time * 1.3) * 0.035;
    this.mark.rotation.y = -this.table.rotation.y + Math.sin(this.time * 0.8) * 0.35;
    this.mark.scale.setScalar(this.now.size);
  }
  step(dt) {
    if (!calm.matches) this.time += dt;
    super.step(dt);
    if (this.now) this.float();
  }
}
