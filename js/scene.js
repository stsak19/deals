// Η σκηνή της πρώτης οθόνης: ένα μαγαζί τη φορά, με slide ανάμεσά τους. Το φως ακολουθεί την ώρα που διαλέγει ο επισκέπτης.
// Εδώ είναι το στρωμένο τραπέζι του εστιατορίου, τα υπόλοιπα μαγαζιά είναι στο stages.js.
import * as THREE from 'three';

const FOV = 26;
export const MOVE = 1.1; // δευτερόλεπτα για να στρωθεί το νέο τραπέζι
const SLIDE = 1.2; // δευτερόλεπτα για να περάσει το ένα μαγαζί στο άλλο
const SPAN = 9; // απόσταση ανάμεσα σε δύο μαγαζιά
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

export const lathe = (points, segments = 64) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);

export function mesh(geometry, material, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = shadow;
  return m;
}

function outline(points) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  return shape;
}

// Διάταξη για κάθε παρέα. half: μισό μήκος και πλάτος, corner: 2 δίνει κύκλο και όσο μεγαλώνει ισιώνουν οι πλευρές.
// Οι θέσεις δίνονται ως [x, z, γωνία] πάνω στην άκρη του τραπεζιού. view: πόσο χώρο πιάνει στην οθόνη.
const round = (r, degrees) => degrees.map((d) => { const a = (d * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r, a]; });
const HALF_PI = Math.PI / 2;
const LAYOUTS = {
  2: { half: [1, 1], corner: 2, view: 3.7, seats: round(1, [0, 180]), candle: [-0.14, -0.44], vase: [0, 0], card: [0.06, 0.72] },
  3: { half: [1.12, 1.12], corner: 2, view: 4, seats: round(1.12, [22, 158, 270]), candle: [-0.28, -0.1], vase: [0.1, -0.12], card: [-0.02, 0.8] },
  4: { half: [1.26, 1.26], corner: 5, view: 4.5, seats: round(1.26, [0, 90, 180, 270]), candle: [-0.4, -0.12], vase: [0.12, -0.32], card: [0.04, 0.1] },
  5: { half: [1.52, 1.52], corner: 2, view: 5, seats: round(1.52, [69, 141, 213, 285, 357]), candle: [-0.5, -0.2], vase: [0.12, -0.42], card: [0.33, 0.2] },
  6: { half: [1.82, 1.06], corner: 8, view: 5.5, seats: [[1.82, 0, 0], [0.6, 1.06, HALF_PI], [-0.6, 1.06, HALF_PI], [-1.82, 0, Math.PI], [-0.6, -1.06, -HALF_PI], [0.6, -1.06, -HALF_PI]], candle: [-0.85, 0], vase: [-0.3, -0.05], card: [0.5, 0] },
  8: { half: [2.46, 1.06], corner: 10, view: 6.7, seats: [[2.46, 0, 0], [1.2, 1.06, HALF_PI], [0, 1.06, HALF_PI], [-1.2, 1.06, HALF_PI], [-2.46, 0, Math.PI], [-1.2, -1.06, -HALF_PI], [0, -1.06, -HALF_PI], [1.2, -1.06, -HALF_PI]], candle: [-1.05, 0], vase: [1, -0.04], card: [-0.12, 0] },
};

export const mix = THREE.MathUtils.lerp;
const AROUND = 320, RINGS = 30, SAMPLES = 720;

// Τραπεζομάντηλο: επίπεδο πάνω, με πτυχές που ανοίγουν όσο κατεβαίνει. Ξαναϋπολογίζεται όσο αλλάζει το τραπέζι.
export class Cloth {
  constructor() {
    const index = [];
    for (let i = 0; i < RINGS; i++) {
      for (let j = 0; j < AROUND; j++) {
        const k = i * (AROUND + 1) + j;
        index.push(k, k + 1, k + AROUND + 1, k + 1, k + AROUND + 2, k + AROUND + 1);
      }
    }
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RINGS + 1) * (AROUND + 1) * 3), 3));
    this.geometry.setIndex(index);
  }

  // Σημεία της άκρης σε ίσες αποστάσεις, με την κατεύθυνση προς τα έξω
  edge([a, b], corner) {
    const raw = [], length = [0];
    for (let i = 0; i <= SAMPLES; i++) {
      const t = (i / SAMPLES) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const r = (Math.abs(c / a) ** corner + Math.abs(s / b) ** corner) ** (-1 / corner);
      raw.push([c * r, s * r]);
      if (i) length.push(length[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    }
    const total = length[SAMPLES], points = [];
    for (let j = 0, i = 1; j <= AROUND; j++) {
      const want = (j / AROUND) * total;
      while (i < SAMPLES && length[i] < want) i++;
      const p = raw[i - 1], q = raw[i];
      const t = (want - length[i - 1]) / (length[i] - length[i - 1]);
      const dx = q[0] - p[0], dz = q[1] - p[1], d = Math.hypot(dx, dz);
      points.push([p[0] + dx * t, p[1] + dz * t, dz / d, -dx / d]);
    }
    return points;
  }

  // folds: πόσες πτυχές είχε και πόσες θα έχει, blend: πού βρισκόμαστε ανάμεσα
  shape(half, corner, folds, blend) {
    const points = this.edge(half, corner);
    const wave = (a, n) => Math.sin(a * n + Math.sin(a * 3) * 1.4) * 0.6 + Math.sin(a * Math.round(n * 0.55) + 1) * 0.4;
    const fold = points.map((_, j) => {
      const a = (j / AROUND) * Math.PI * 2;
      return mix(wave(a, folds[0]), wave(a, folds[1]), blend);
    });
    const pos = this.geometry.attributes.position;
    for (let i = 0, k = 0; i <= RINGS; i++) {
      const v = i / RINGS;
      const top = Math.min(1, v / 0.3), d = Math.max(0, (v - 0.3) / 0.7);
      const bend = (Math.min(1, d * 9) * Math.PI) / 2;
      const y = -(1 - Math.cos(bend)) * 0.03 - d * 1.05;
      for (let j = 0; j <= AROUND; j++, k++) {
        const [x, z, nx, nz] = points[j];
        const out = Math.sin(bend) * 0.03 + d * 0.07 + fold[j] * 0.075 * d ** 0.8;
        pos.setXYZ(k, x * top + nx * out, y, z * top + nz * out);
      }
    }
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}

const foldsFor = ({ half: [a, b] }) => Math.round((a + b) * 6.5);

// Το φως μέσα στη μέρα: μεσημέρι, απόγευμα, χρυσή ώρα, σούρουπο, νύχτα. from είναι η θέση του ήλιου (ή του φεγγαριού).
const DAYLIGHT = [
  { hour: 7, color: '#ffb58c', sun: 3.6, ambient: 0.95, room: 0.5, fill: 0.85, candle: 0.9, from: [6.4, 5.4, -3.4] },
  { hour: 9, color: '#ffdcb0', sun: 5, ambient: 1.4, room: 0.68, fill: 1, candle: 0.1, from: [4.6, 7, -3.6] },
  { hour: 12, color: '#fff6e8', sun: 5.4, ambient: 1.9, room: 0.85, fill: 1.15, candle: 0, from: [-3.2, 8.4, -2.6] },
  { hour: 15, color: '#ffe8c4', sun: 5.2, ambient: 1.5, room: 0.7, fill: 1, candle: 0.1, from: [-5.2, 7.4, -2.6] },
  { hour: 18, color: '#ffbd7d', sun: 4.8, ambient: 1.1, room: 0.55, fill: 0.9, candle: 0.5, from: [-6.5, 6.4, -2.2] },
  { hour: 19.5, color: '#ff8e6a', sun: 3.2, ambient: 0.85, room: 0.42, fill: 0.75, candle: 1.5, from: [-7, 5.7, -2.2] },
  { hour: 21, color: '#8a94dc', sun: 1.4, ambient: 0.6, room: 0.32, fill: 0.62, candle: 2.7, from: [-6.5, 6.4, -2.2] },
  { hour: 23, color: '#6f8fe6', sun: 0.8, ambient: 0.36, room: 0.22, fill: 0.5, candle: 3.8, from: [-4.6, 7.4, -3.2] },
].map((key) => ({ ...key, color: new THREE.Color(key.color), from: new THREE.Vector3(...key.from) }));

// Χρώμα δωματίου για κάθε μαγαζί: βάθος και πάτωμα. Τα αντίστοιχα χρώματα της σελίδας είναι στο style.css.
const ROOMS = [['#431021', '#6e2238'], ['#3a2113', '#6f4527'], ['#12342c', '#235e4e'], ['#1a2a49', '#33507f'], ['#251733', '#4b3166']].map((pair) => pair.map((c) => new THREE.Color(c)));

const INKS = ['#4a0f22', '#4a2708', '#0f3a2f', '#1c2f55', '#33204a'];

// Καρτελάκι με την ώρα και την επιλογή
export function makeCard() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 440;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const paper = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.6 });
  const printed = paper.clone();
  printed.map = map;
  const group = new THREE.Group(), sheet = new THREE.PlaneGeometry(0.56, 0.32);
  const front = mesh(sheet, printed, 0, 0.143, 0.071), rear = mesh(sheet, paper, 0, 0.143, -0.071);
  front.rotation.x = -0.46;
  rear.rotation.x = 0.46;
  group.add(front, rear);
  const write = (time, label, ink) => {
    const c = canvas.getContext('2d');
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 768, 440);
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.font = '600 210px Commissioner, sans-serif';
    c.fillText(time, 384, 242);
    c.font = '500 74px Commissioner, sans-serif';
    c.fillText(label, 384, 354);
    map.needsUpdate = true;
  };
  return { group, write };
}

export class ShopScene {
  // canvas γεμίζει το hero, spot είναι ο χώρος όπου πρέπει να κάθεται το τραπέζι
  constructor(canvas, spot) {
    this.canvas = canvas;
    this.spot = spot;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.environment = this.studio();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
    this.look = new THREE.Vector2();
    this.turn = new THREE.Vector2();
    this.hour = this.hourGoal = 19;

    this.buildRoom();
    this.buildTable();
    this.buildLights();
    this.places = [];
    this.setParty(2, true);
    this.stages = [{
      group: this.restaurant, card: this.card, look: -0.22, glow: new THREE.Vector3(),
      view: () => this.state.view, setCount: (n, now) => this.setParty(n, now), step: (dt) => this.stepMove(dt),
    }];
    this.shop = 0;
    this.slide = null;

    this.visible = true;
    new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; }).observe(canvas);
    new ResizeObserver(() => this.layout()).observe(canvas);
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') this.look.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    });
    this.layout();
    this.renderer.setAnimationLoop((now) => this.frame(now / 1000));
  }

  studio() {
    const room = new THREE.Scene();
    room.background = new THREE.Color('#1c0b10');
    const panel = (w, h, x, y, z, color, power) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    panel(4, 6, -7, 4, -2, '#ffe2c4', 7);
    panel(8, 2, 2, 8, 2, '#ffffff', 2);
    panel(2, 6, 8, 2, 3, '#ffd0c0', 1.5);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const texture = pmrem.fromScene(room, 0.03).texture;
    pmrem.dispose();
    return texture;
  }

  buildRoom() {
    this.scene.background = ROOMS[0][0].clone();
    this.scene.fog = new THREE.Fog('#431021', 12, 26);
    const floor = mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#6e2238', roughness: 0.9, envMapIntensity: 0.3, dithering: true }), 0, -1.75, 0);
    floor.rotation.x = -Math.PI / 2;
    floor.castShadow = false;
    this.floor = floor;
    this.scene.add(floor);
  }

  buildTable() {
    const china = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.18 });
    const linen = new THREE.MeshStandardMaterial({ color: '#f4eeee', roughness: 0.95, envMapIntensity: 0.5, side: THREE.DoubleSide });
    const napkin = new THREE.MeshStandardMaterial({ color: '#6d1a33', roughness: 0.95, envMapIntensity: 0.5 });
    const steel = new THREE.MeshStandardMaterial({ color: '#d9d4d0', roughness: 0.22, metalness: 1 });
    const glass = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.03, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.8 });
    const wine = new THREE.MeshStandardMaterial({ color: '#5c0718', roughness: 0.08 });
    const wood = new THREE.MeshStandardMaterial({ color: '#4d2417', roughness: 0.5 });
    const leather = new THREE.MeshStandardMaterial({ color: '#8c2f47', roughness: 0.6 });
    const leaf = new THREE.MeshStandardMaterial({ color: '#62734a', roughness: 0.7 });

    const plate = lathe([[0, 0.01], [0.2, 0.01], [0.225, 0.016], [0.25, 0.034], [0.345, 0.048], [0.35, 0.052], [0.343, 0.058], [0.25, 0.046], [0.222, 0.028], [0.2, 0.022], [0, 0.022]], 96);
    const small = plate.clone().scale(0.62, 0.8, 0.62);
    const stem = lathe([[0, 0.004], [0.105, 0.004], [0.107, 0.01], [0.03, 0.02], [0.011, 0.05], [0.01, 0.23], [0.03, 0.26], [0.09, 0.31], [0.112, 0.38], [0.1, 0.47], [0.08, 0.53]]);
    const pour = lathe([[0, 0.262], [0.03, 0.265], [0.087, 0.314], [0.107, 0.37], [0.107, 0.376], [0, 0.376]]);
    const flat = { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 };
    const fork = new THREE.ExtrudeGeometry(outline([[-0.012, -0.28], [0.012, -0.28], [0.008, 0.06], [0.03, 0.12], [0.03, 0.27], [0.022, 0.27], [0.018, 0.16], [0.012, 0.16], [0.009, 0.27], [0.002, 0.27], [-0.002, 0.16], [-0.008, 0.16], [-0.011, 0.27], [-0.019, 0.27], [-0.02, 0.16], [-0.024, 0.16], [-0.026, 0.27], [-0.033, 0.27], [-0.032, 0.12], [-0.008, 0.06]]), flat);
    const knife = new THREE.ExtrudeGeometry(outline([[-0.013, -0.28], [0.013, -0.28], [0.01, 0.0], [0.024, 0.03], [0.024, 0.2], [0.006, 0.28], [-0.008, 0.28], [-0.01, 0.0]]), flat);
    for (const g of [fork, knife]) g.rotateX(-Math.PI / 2);

    const table = new THREE.Group();
    table.rotation.y = 0.5;
    this.cloth = new Cloth();
    table.add(mesh(this.cloth.geometry, linen));

    const seat = lathe([[0, -0.05], [0.42, -0.05], [0.46, -0.02], [0.46, 0.03], [0.42, 0.07], [0, 0.085]]);
    const back = new THREE.TorusGeometry(0.47, 0.035, 12, 48, Math.PI * 1.1).rotateX(Math.PI / 2).rotateY(-Math.PI * 0.55 + Math.PI / 2);
    const pad = new THREE.CylinderGeometry(0.49, 0.47, 0.34, 48, 1, true, Math.PI * 0.12, Math.PI * 0.76);
    const leg = new THREE.CylinderGeometry(0.026, 0.018, 0.9, 12);
    const padMaterial = leather.clone();
    padMaterial.side = THREE.DoubleSide;

    // Μία θέση: σερβίτσιο και καρέκλα, με αρχή την άκρη του τραπεζιού
    this.makePlace = () => {
      const group = new THREE.Group(), setting = new THREE.Group(), chair = new THREE.Group();
      const dishes = new THREE.Group();
      dishes.position.x = -0.4;
      dishes.rotation.y = HALF_PI;
      const cloth = mesh(new THREE.BoxGeometry(0.13, 0.022, 0.36), napkin, 0, 0.062, 0);
      cloth.rotation.y = 0.32;
      dishes.add(mesh(plate, china), mesh(small, china, 0, 0.022, 0), cloth, mesh(fork, steel, -0.43, 0.004, 0), mesh(knife, steel, 0.43, 0.004, 0));
      setting.add(dishes, mesh(stem, glass, -0.74, 0.002, -0.31, false), mesh(pour, wine, -0.74, 0.002, -0.31));
      chair.add(mesh(seat, leather), mesh(back, wood, 0, 0.74, 0), mesh(pad, padMaterial, 0, 0.55, 0));
      for (const [x, z] of [[0.3, 0.3], [0.3, -0.3], [-0.3, 0.3], [-0.3, -0.3]]) chair.add(mesh(leg, wood, x, -0.5, z));
      for (const z of [0.44, -0.44]) chair.add(mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 12), wood, 0.12, 0.38, z));
      group.add(setting, chair);
      table.add(group);
      return { group, setting, chair, x: 0, z: 0, angle: 0, here: 0 };
    };

    const candle = new THREE.Group();
    candle.add(mesh(lathe([[0, 0], [0.11, 0], [0.115, 0.012], [0.05, 0.02], [0.034, 0.05], [0.034, 0.08], [0, 0.08]]), steel));
    candle.add(mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.42, 24), new THREE.MeshStandardMaterial({ color: '#fff4e6', roughness: 0.6, emissive: '#ff9a4a', emissiveIntensity: 0.12 }), 0, 0.28, 0));
    this.flame = mesh(lathe([[0, 0], [0.013, 0.014], [0.016, 0.032], [0.009, 0.066], [0, 0.098]], 20), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc27a').multiplyScalar(2.4) }), 0, 0.505, 0, false);
    this.candleLight = new THREE.PointLight('#ff9d4d', 1, 9, 1.7);
    this.candleLight.position.set(0, 0.66, 0);
    candle.add(this.flame);
    this.scene.add(this.candleLight);
    table.add(candle);

    // Κλαδί ελιάς σε μικρό βάζο
    const vase = new THREE.Group();
    vase.add(mesh(lathe([[0, 0], [0.055, 0], [0.075, 0.05], [0.07, 0.11], [0.03, 0.17], [0.035, 0.2]]), china));
    const blade = new THREE.SphereGeometry(1, 12, 8).scale(0.017, 0.004, 0.062);
    [[0.35, 0.2, 0.5], [-0.4, -0.1, 0.42], [0.05, -0.4, 0.55]].forEach(([dx, dz, h]) => {
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.16, 0), new THREE.Vector3(dx * 0.2, 0.16 + h * 0.6, dz * 0.2), new THREE.Vector3(dx, 0.16 + h * 0.8, dz));
      vase.add(mesh(new THREE.TubeGeometry(curve, 16, 0.005, 6), wood));
      for (let i = 3; i < 13; i++) {
        const p = curve.getPoint(i / 12), t = curve.getTangent(i / 12);
        const l = mesh(blade, leaf);
        l.lookAt(t.clone().add(new THREE.Vector3(Math.sin(i * 2.4), 0.25, Math.cos(i * 2.4)).multiplyScalar(0.9)));
        l.position.copy(p).add(new THREE.Vector3(0, 0, 0.05).applyQuaternion(l.quaternion));
        vase.add(l);
      }
    });
    table.add(vase);
    this.table = table;
    this.restaurant = new THREE.Group();
    this.restaurant.add(table);
    this.scene.add(this.restaurant);

    this.card = makeCard();
    this.card.group.rotation.y = -table.rotation.y; // κοιτάζει πάντα την κάμερα
    table.add(this.card.group);
    this.candle = candle;
    this.props = { candle, vase, card: this.card.group };
  }

  buildLights() {
    this.ambient = new THREE.HemisphereLight('#ffe9dc', '#4a1525', 1);
    this.sun = new THREE.DirectionalLight('#ffffff', 1);
    this.sun.position.set(-6.5, 6.4, -2.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(3072);
    this.sun.shadow.radius = 4;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.045;
    Object.assign(this.sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 32 });
    // Απαλό φως από τη μεριά της κάμερας, για να διαβάζεται η κάρτα
    this.fill = new THREE.DirectionalLight('#ffe6da', 0.9);
    this.fill.position.set(1.5, 3, 7);
    this.scene.add(this.ambient, this.sun, this.fill);

    // Πλαίσιο παραθύρου που φαίνεται μόνο από τη σκιά του
    const frame = new THREE.Group();
    const bar = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const add = (w, h, x, y) => { const m = mesh(new THREE.BoxGeometry(w, h, 0.05), bar, x, y, 0); m.receiveShadow = false; frame.add(m); };
    for (const x of [-0.75, 0.75]) add(0.09, 8, x, 0);
    for (const y of [-1, 1]) add(8, 0.09, 0, y);
    for (const x of [-11.7, 11.7]) add(20, 44, x, 0);
    for (const y of [-12.2, 12.2]) add(44, 20, 0, y);
    this.frameShadow = frame;
    this.scene.add(frame);
  }

  // Αλλάζει το τραπέζι: όσοι κάθονται πάνε στην πιο κοντινή νέα θέση, οι υπόλοιπες καρέκλες έρχονται ή φεύγουν.
  setParty(people, now = false) {
    if (people === this.people) return;
    this.people = people;
    const goal = LAYOUTS[people];
    const free = [...goal.seats];
    for (const place of this.places) {
      place.from = { x: place.x, z: place.z, angle: place.angle, here: place.here };
      place.to = null;
    }
    const seated = this.places.filter((p) => p.here > 0);
    while (seated.length && free.length) {
      let best = null;
      for (const place of seated) for (const seat of free) {
        const d = Math.hypot(place.x - seat[0], place.z - seat[1]);
        if (!best || d < best.d) best = { d, place, seat };
      }
      const [x, z, angle] = best.seat;
      const swing = Math.atan2(Math.sin(angle - best.place.angle), Math.cos(angle - best.place.angle));
      best.place.to = { x, z, angle: best.place.angle + swing, here: 1 };
      seated.splice(seated.indexOf(best.place), 1);
      free.splice(free.indexOf(best.seat), 1);
    }
    for (const place of seated) place.to = { ...place.from, here: 0 };
    for (const [x, z, angle] of free) {
      let place = this.places.find((p) => p.here === 0 && !p.to);
      if (!place) this.places.push(place = this.makePlace());
      place.from = { x, z, angle, here: 0 };
      place.to = { x, z, angle, here: 1 };
    }
    const start = this.state ?? { half: goal.half, corner: goal.corner, view: goal.view, folds: foldsFor(goal), candle: goal.candle, vase: goal.vase, card: goal.card };
    this.move = { t: now || calm.matches ? 1 : 0, start: { ...start }, goal: { ...goal, folds: foldsFor(goal) } };
    this.stepMove(0);
    this.dirty = true;
  }

  stepMove(dt) {
    if (!this.move) return;
    const { start, goal } = this.move;
    this.move.t = Math.min(1, this.move.t + dt / MOVE);
    const t = this.move.t, k = t * t * (3 - 2 * t);
    const pair = (a, b) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
    this.state = {
      half: pair(start.half, goal.half), corner: mix(start.corner, goal.corner, k), view: mix(start.view, goal.view, k),
      candle: pair(start.candle, goal.candle), vase: pair(start.vase, goal.vase), card: pair(start.card, goal.card),
      folds: k > 0.5 ? goal.folds : start.folds,
    };
    this.cloth.shape(this.state.half, this.state.corner, [start.folds, goal.folds], k);
    for (const [name, prop] of Object.entries(this.props)) prop.position.set(this.state[name][0], 0.004, this.state[name][1]);
    this.props.card.scale.setScalar(1 + (this.state.view / 3.7 - 1) * 0.75);

    for (const place of this.places) {
      if (!place.to) { place.group.visible = false; continue; }
      const { from, to } = place;
      place.x = mix(from.x, to.x, k);
      place.z = mix(from.z, to.z, k);
      place.angle = mix(from.angle, to.angle, k);
      place.here = mix(from.here, to.here, k);
      const { group, setting, chair, here } = place;
      group.visible = here > 0.01;
      group.position.set(place.x, 0.004, place.z);
      group.rotation.y = -place.angle;
      // Η καρέκλα γλιστράει από έξω και το σερβίτσιο κατεβαίνει στο τέλος
      const set = THREE.MathUtils.smoothstep(here, 0.45, 1);
      chair.position.set(0.56 + (1 - here) * 1.8, -0.72, 0);
      chair.scale.setScalar(Math.min(1, 0.001 + here * 1.6));
      setting.position.y = (1 - set) * 0.5;
      setting.scale.setScalar(Math.max(0.001, set));
    }
    if (t === 1) this.move = null;
  }

  // Η ώρα της ημέρας, από 7 έως 23. Το φως περνάει από όλες τις ενδιάμεσες ώρες.
  setHour(hour) { this.hourGoal = hour; this.dirty = true; }

  // Τα υπόλοιπα μαγαζιά χτίζονται αφού φανεί το πρώτο
  addStages(kinds) {
    for (const Kind of kinds) {
      const stage = new Kind();
      stage.setCount(stage.first, true);
      stage.group.visible = false;
      this.scene.add(stage.group);
      this.stages.push(stage);
    }
    this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
  }

  setCount(n, now) { this.stages[this.goalShop ?? this.shop]?.setCount(n, now); this.dirty = true; }

  setCard(time, label) {
    this.stages[this.goalShop ?? this.shop]?.card.write(time, label, INKS[this.goalShop ?? this.shop]);
    this.dirty = true;
  }

  // side: 1 όταν το νέο μαγαζί έρχεται από δεξιά, -1 από αριστερά. Πριν χτιστεί η σκηνή του απλώς περιμένει.
  setShop(index, side = 1) {
    this.goalShop = index;
    this.side = side;
    this.dirty = true;
  }

  stepSlide(dt) {
    if (!this.slide && this.stages[this.goalShop] && this.goalShop !== this.shop) this.slide = { from: this.shop, to: this.goalShop, side: this.side, t: calm.matches ? 1 : 0 };
    const slide = this.slide;
    if (slide) {
      // Αν ζητηθεί άλλο μαγαζί στη μέση, το τωρινό πέρασμα τελειώνει πιο γρήγορα
      slide.t = Math.min(1, slide.t + (dt / SLIDE) * (this.goalShop === slide.to ? 1 : 3));
      if (slide.t === 1) { this.shop = slide.to; this.slide = null; if (this.goalShop !== this.shop) this.dirty = true; }
    }
    const { from, to, side, t } = this.slide ?? { from: this.shop, to: this.shop, side: 1, t: 1 };
    const k = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    this.stages.forEach((stage, i) => { stage.group.visible = i === from || i === to; });
    this.stages[from].group.position.x = -side * k * SPAN;
    this.stages[to].group.position.x = side * (1 - k) * SPAN;
    const a = this.stages[from], b = this.stages[to];
    this.candle.getWorldPosition(this.stages[0].glow).y = 0.66;
    this.stages[0].glow.x -= this.restaurant.position.x;
    this.candleLight.position.lerpVectors(a.glow, b.glow, k);
    this.view = mix(a.view(), b.view(), k);
    this.lookY = mix(a.look, b.look, k);
    this.scene.background.lerpColors(ROOMS[from][0], ROOMS[to][0], k);
    this.scene.fog.color.copy(this.scene.background);
    this.floor.material.color.lerpColors(ROOMS[from][1], ROOMS[to][1], k);
    this.frameView();
  }

  layout() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    const box = this.spot.getBoundingClientRect(), base = this.canvas.getBoundingClientRect();
    this.zoom = h / (2 * Math.tan((FOV * Math.PI) / 360) * Math.min(box.width, box.height * 1.28));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.setViewOffset(w, h, w / 2 - (box.left - base.left + box.width / 2), h / 2 - (box.top - base.top + box.height / 2), w, h);
    this.stepSlide(0);
    this.dirty = true;
    if (this.last !== undefined) this.draw(); // το νέο μέγεθος αδειάζει τον καμβά, οπότε ζωγραφίζουμε αμέσως
  }

  // Η κάμερα απομακρύνεται όσο χρειάζεται για να χωράει το τραπέζι
  frameView() {
    if (!this.zoom) return;
    this.distance = this.zoom * this.view;
    this.scene.fog.near = this.distance + 2;
    this.scene.fog.far = this.distance + 15;
  }

  frame(time) {
    if (!this.visible) { this.last = time; return; }
    if (calm.matches && !this.dirty) return;
    this.dirty = false;
    const dt = Math.min(0.05, time - (this.last ?? time));
    this.stepSlide(dt);
    for (const stage of this.stages) if (stage.group.visible) stage.step(dt);
    this.last = time;
    this.hour += (this.hourGoal - this.hour) * (calm.matches ? 1 : 0.045);
    if (!calm.matches) this.turn.lerp(this.look, 0.04);
    this.light(this.hour, calm.matches ? 0 : time);
    this.draw();
  }

  draw() {
    const yaw = this.turn.x * 0.1, pitch = 0.66 + this.turn.y * 0.04;
    this.camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(this.distance);
    this.camera.position.y += this.lookY;
    this.camera.lookAt(0, this.lookY, 0);
    this.renderer.render(this.scene, this.camera);
  }

  light(hour, time) {
    let i = 1;
    while (i < DAYLIGHT.length - 1 && DAYLIGHT[i].hour < hour) i++;
    const a = DAYLIGHT[i - 1], b = DAYLIGHT[i];
    const k = THREE.MathUtils.smoothstep(hour, a.hour, b.hour);
    const flicker = 1 + Math.sin(time * 9) * 0.03 + Math.sin(time * 23.7) * 0.02;
    this.sun.color.lerpColors(a.color, b.color, k);
    this.sun.intensity = mix(a.sun, b.sun, k);
    this.sun.position.lerpVectors(a.from, b.from, k).setLength(9.4);
    this.frameShadow.position.copy(this.sun.position).multiplyScalar(0.62);
    this.frameShadow.lookAt(0, 0, 0);
    this.ambient.intensity = mix(a.ambient, b.ambient, k);
    this.scene.environmentIntensity = mix(a.room, b.room, k);
    this.fill.intensity = mix(a.fill, b.fill, k);
    this.candleLight.intensity = mix(a.candle, b.candle, k) * flicker;
    this.flame.scale.set(1, flicker * 1.05, 1);
    this.flame.rotation.z = Math.sin(time * 3.1) * 0.05;
  }
}
