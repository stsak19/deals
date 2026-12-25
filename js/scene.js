// Το στρωμένο τραπέζι της πρώτης οθόνης. Το φως ακολουθεί την ώρα που διαλέγει ο επισκέπτης.
import * as THREE from 'three';

const FOV = 26;
const WIDTH = 3.7; // πόσες μονάδες της σκηνής χωράνε στον χώρο που της δίνει η σελίδα
const WINE = '#431021';
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const lathe = (points, segments = 64) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);

function mesh(geometry, material, x = 0, y = 0, z = 0, shadow = true) {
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

// Τραπεζομάντηλο: επίπεδο πάνω, με πτυχές που ανοίγουν όσο κατεβαίνει
function clothGeometry() {
  const around = 220, rings = 34;
  const pos = [], index = [];
  for (let i = 0; i <= rings; i++) {
    const v = i / rings;
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2;
      let r, y;
      if (v < 0.35) { r = v / 0.35; y = 0; } else {
        const d = (v - 0.35) / 0.65;
        const fold = Math.sin(a * 13 + Math.sin(a * 3) * 1.4) * 0.6 + Math.sin(a * 7 + 1) * 0.4;
        r = 1 + Math.sin(Math.min(1, d * 9) * Math.PI / 2) * 0.03 + d * 0.07 + fold * 0.075 * d ** 0.8;
        y = -(1 - Math.cos(Math.min(1, d * 9) * Math.PI / 2)) * 0.03 - d * 1.05;
      }
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      if (i < rings && j < around) {
        const k = i * (around + 1) + j;
        index.push(k, k + 1, k + around + 1, k + 1, k + around + 2, k + around + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export class TableScene {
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
    this.evening = this.eveningGoal = 0.3;

    this.buildRoom();
    this.buildTable();
    this.buildLights();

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
    this.scene.background = new THREE.Color(WINE);
    this.scene.fog = new THREE.Fog(WINE, 12, 26);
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
    table.add(mesh(clothGeometry(), linen));

    const seat = lathe([[0, -0.05], [0.42, -0.05], [0.46, -0.02], [0.46, 0.03], [0.42, 0.07], [0, 0.085]]);
    const back = new THREE.TorusGeometry(0.47, 0.035, 12, 48, Math.PI * 1.1).rotateX(Math.PI / 2).rotateY(-Math.PI * 0.55 + Math.PI / 2);
    const pad = new THREE.CylinderGeometry(0.49, 0.47, 0.34, 48, 1, true, Math.PI * 0.12, Math.PI * 0.76);
    const leg = new THREE.CylinderGeometry(0.026, 0.018, 0.9, 12);
    const padMaterial = leather.clone();
    padMaterial.side = THREE.DoubleSide;

    for (const side of [1, -1]) {
      const place = new THREE.Group();
      place.rotation.y = side > 0 ? 0 : Math.PI;
      const setting = new THREE.Group();
      setting.position.set(0.6, 0.004, 0);
      setting.rotation.y = Math.PI / 2;
      setting.add(mesh(plate, china), mesh(small, china, 0, 0.022, 0));
      const cloth = mesh(new THREE.BoxGeometry(0.13, 0.022, 0.36), napkin, 0, 0.062, 0);
      cloth.rotation.y = 0.32;
      setting.add(cloth, mesh(fork, steel, -0.43, 0.004, 0), mesh(knife, steel, 0.43, 0.004, 0));
      place.add(setting);
      place.add(mesh(stem, glass, 0.3, 0.002, -0.5, false), mesh(pour, wine, 0.3, 0.002, -0.5));

      const chair = new THREE.Group();
      chair.position.set(1.56, -0.72, 0);
      chair.add(mesh(seat, leather), mesh(back, wood, 0, 0.74, 0), mesh(pad, padMaterial, 0, 0.55, 0));
      for (const [x, z] of [[0.3, 0.3], [0.3, -0.3], [-0.3, 0.3], [-0.3, -0.3]]) chair.add(mesh(leg, wood, x, -0.5, z));
      for (const z of [0.44, -0.44]) chair.add(mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 12), wood, 0.12, 0.38, z));
      place.add(chair);
      table.add(place);
    }

    const candle = new THREE.Group();
    candle.position.set(-0.14, 0.004, -0.44);
    candle.add(mesh(lathe([[0, 0], [0.11, 0], [0.115, 0.012], [0.05, 0.02], [0.034, 0.05], [0.034, 0.08], [0, 0.08]]), steel));
    candle.add(mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.42, 24), new THREE.MeshStandardMaterial({ color: '#fff4e6', roughness: 0.6, emissive: '#ff9a4a', emissiveIntensity: 0.12 }), 0, 0.28, 0));
    this.flame = mesh(lathe([[0, 0], [0.013, 0.014], [0.016, 0.032], [0.009, 0.066], [0, 0.098]], 20), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc27a').multiplyScalar(2.4) }), 0, 0.505, 0, false);
    this.candleLight = new THREE.PointLight('#ff9d4d', 1, 9, 1.7);
    this.candleLight.position.set(0, 0.66, 0);
    candle.add(this.flame, this.candleLight);
    table.add(candle);

    // Κλαδί ελιάς σε μικρό βάζο
    const vase = new THREE.Group();
    vase.position.set(0, 0.004, 0);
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
    this.scene.add(table);

    this.card = document.createElement('canvas');
    this.card.width = 768;
    this.card.height = 440;
    this.cardTexture = new THREE.CanvasTexture(this.card);
    this.cardTexture.colorSpace = THREE.SRGBColorSpace;
    this.cardTexture.anisotropy = 8;
    const paper = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.6 });
    const printed = paper.clone();
    printed.map = this.cardTexture;
    const tent = new THREE.Group();
    tent.position.set(0.4, 0.004, 0.6);
    const sheet = new THREE.PlaneGeometry(0.56, 0.32);
    const front = mesh(sheet, printed, 0, 0.143, 0.071), rear = mesh(sheet, paper, 0, 0.143, -0.071);
    front.rotation.x = -0.46;
    rear.rotation.x = 0.46;
    tent.add(front, rear);
    this.scene.add(tent);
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
    frame.position.copy(this.sun.position).multiplyScalar(0.62);
    frame.lookAt(0, 0, 0);
    this.scene.add(frame);
  }

  setCard(time) {
    const c = this.card.getContext('2d');
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 768, 440);
    c.fillStyle = '#4a0f22';
    c.textAlign = 'center';
    c.font = '600 210px Commissioner, sans-serif';
    c.fillText(time, 384, 242);
    c.font = '500 74px Commissioner, sans-serif';
    c.fillText('τραπέζι για δύο', 384, 354);
    this.cardTexture.needsUpdate = true;
    this.dirty = true;
  }

  // 0 είναι η αρχή της βραδιάς, 1 το τέλος
  setEvening(value) { this.eveningGoal = value; this.dirty = true; }

  layout() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    const box = this.spot.getBoundingClientRect(), base = this.canvas.getBoundingClientRect();
    const size = Math.min(box.width, box.height * 1.28);
    this.distance = (h * WIDTH) / (2 * Math.tan((FOV * Math.PI) / 360) * size);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.setViewOffset(w, h, w / 2 - (box.left - base.left + box.width / 2), h / 2 - (box.top - base.top + box.height / 2), w, h);
    this.scene.fog.near = this.distance + 2;
    this.scene.fog.far = this.distance + 15;
    this.dirty = true;
  }

  frame(time) {
    if (!this.visible || (calm.matches && !this.dirty)) return;
    this.dirty = false;
    const ease = calm.matches ? 1 : 0.06;
    this.evening += (this.eveningGoal - this.evening) * ease;
    if (!calm.matches) this.turn.lerp(this.look, 0.04);
    this.light(this.evening, calm.matches ? 0 : time);

    const yaw = this.turn.x * 0.1, pitch = 0.66 + this.turn.y * 0.04;
    this.camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(this.distance);
    this.camera.position.y -= 0.22;
    this.camera.lookAt(0, -0.22, 0);
    this.renderer.render(this.scene, this.camera);
  }

  light(k, time) {
    const flicker = 1 + Math.sin(time * 9) * 0.03 + Math.sin(time * 23.7) * 0.02;
    this.sun.color.set('#ffc48a').lerp(new THREE.Color('#7f9be0'), THREE.MathUtils.smoothstep(k, 0.25, 0.9));
    this.sun.intensity = THREE.MathUtils.lerp(4.6, 0.9, THREE.MathUtils.smoothstep(k, 0, 0.8));
    this.ambient.intensity = THREE.MathUtils.lerp(1.1, 0.42, k);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.55, 0.26, k);
    this.fill.intensity = THREE.MathUtils.lerp(0.9, 0.55, k);
    this.candleLight.intensity = THREE.MathUtils.lerp(0.5, 3.4, k) * flicker;
    this.flame.scale.set(1, flicker * 1.05, 1);
    this.flame.rotation.z = Math.sin(time * 3.1) * 0.05;
  }
}
