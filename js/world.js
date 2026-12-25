// Ο τρισδιάστατος κόσμος: ένας τοίχος για κάθε βραδιά, πιάτα που σπάνε, κομμάτια που μένουν στο πάτωμα.
import * as THREE from 'three';
import { NIGHTS } from './data.js';
import { paintDealPlate, paintIntroPlate, paintGoldPlate, paintPlainPlate, paintTable, paintWord } from './paint.js';
import { plateGeometry, fracture } from './plate.js';
import { smashSound, tinkSound, clackSound } from './sound.js';

const GRAVITY = -24;
const FOV = 32;
const CELL = 0.32; // πλευρά κελιού στο πλέγμα που θυμάται πόσο ψηλά έφτασε ο σωρός
const UP = new THREE.Vector3(0, 1, 0);

const LANDSCAPE = [[-0.357, 0.61, 1.42], [-0.19, 0.4, 1.6], [0.005, 0.585, 1.72], [0.2, 0.4, 1.5], [0.36, 0.6, 1.46]];
const PORTRAIT = [[-0.25, 0.328, 1.22], [0.25, 0.352, 1.14], [0.01, 0.522, 1.32], [-0.26, 0.705, 1.16], [0.24, 0.715, 1.22]];

const rand = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Ματ μπογιά χωρίς γυαλάδα. Το 1.1 αντισταθμίζει τα φώτα ώστε ο τοίχος να βγαίνει στο χρώμα του data.js.
function matte(color) {
  const material = new THREE.MeshLambertMaterial({ color, toneMapped: false });
  material.color.multiplyScalar(1.1);
  return material;
}

export class World {
  // on: { smash(deal), open(deal), intro(), complete(night), bay(index) }
  constructor(canvas, startBay, on) {
    this.canvas = canvas;
    this.on = on;
    this.bay = startBay;
    this.small = Math.min(innerWidth, innerHeight) < 600;
    this.maxShards = this.small ? 170 : 300;
    this.texSize = this.small ? 512 : 1024;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.small ? 2 : 1.75));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.environment = this.makeStudio();
    this.scene.environmentIntensity = 0.55;
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 80);
    this.sun = new THREE.DirectionalLight('#fff4e4', 2.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(this.small ? 1024 : 2048);
    this.sun.shadow.radius = 5;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target, new THREE.AmbientLight('#ffffff', 0.55));

    this.unitPlate = plateGeometry(1);
    this.plainMaterials = [['wave', '#1238b8', '#ff5a36'], ['flower', '#d81560', '#ffb91a'], ['olive', '#0f6b3c', '#6d8f1e']]
      .map((args) => this.glaze(paintPlainPlate(512, ...args)));

    this.shards = [];
    this.flying = [];
    this.tweens = [];
    this.timers = [];
    this.pointer = new THREE.Vector2();
    this.ray = new THREE.Raycaster();
    this.held = null;
    this.speed = 1;
    this.shake = 0;
    this.awake = 2;
    this.look = new THREE.Vector2();

    this.bays = NIGHTS.map((night, index) => this.makeBay(night, index));
    this.edges = [-1, NIGHTS.length].map((index) => {
      const night = NIGHTS[(index + NIGHTS.length) % NIGHTS.length];
      const group = new THREE.Group();
      const room = this.makeRoom(night.wall);
      group.add(room);
      this.scene.add(group);
      return { index, group, room };
    });
    this.layout();
    this.camX = this.bay * this.spacing;
    this.ensurePlates(this.bay, false);
    this.makeIntro();
    this.bindPointer();

    this.last = performance.now();
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  makeStudio() {
    const room = new THREE.Scene();
    room.background = new THREE.Color('#8d8a86');
    const panel = (w, h, x, y, z, power) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);
      room.add(mesh);
    };
    panel(5, 7, -7, 6, 6, 7);
    panel(3, 8, 9, 2, 5, 3);
    panel(12, 3, 0, 9, 0, 3);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const texture = pmrem.fromScene(room, 0.03).texture;
    pmrem.dispose();
    return texture;
  }

  texture(canvas) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  glaze(canvas, extra = {}) {
    return new THREE.MeshStandardMaterial({ map: this.texture(canvas), vertexColors: true, roughness: 0.2, ...extra });
  }

  // Τοίχος και πάτωμα σε ένα κομμάτι, με καμπύλη στη γωνία όπως σε φωτογραφικό στούντιο
  makeRoom(color) {
    const profile = [[16, 0], [1.2, 0]];
    for (let i = 1; i <= 10; i++) {
      const a = (i / 10) * (Math.PI / 2);
      profile.push([1.2 - Math.sin(a) * 1.2, 1.2 - Math.cos(a) * 1.2]);
    }
    profile.push([0, 26]);
    const pos = [], index = [];
    for (const [z, y] of profile) pos.push(-0.5, y, z, 0.5, y, z);
    for (let i = 0; i < profile.length - 1; i++) {
      const k = i * 2;
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, matte(color));
    mesh.receiveShadow = true;
    return mesh;
  }

  makeBay(night, index) {
    const group = new THREE.Group();
    const room = this.makeRoom(night.wall);
    const word = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      Object.assign(matte('#ffffff'), { map: this.texture(paintWord(night.word, night.wordColor, 1024, 512)), transparent: true, depthWrite: false }),
    );
    word.position.z = 0.015;
    word.receiveShadow = true;
    word.renderOrder = 1;
    group.add(room, word);
    this.scene.add(group);
    return { night, index, group, room, word, slots: [], gold: null, pile: new Map(), complete: false };
  }

  layout() {
    const w = innerWidth, h = innerHeight;
    const aspect = w / h;
    this.portrait = aspect < 0.85;
    this.viewH = this.portrait ? Math.max(11.6, 6 / aspect) : Math.max(10, 11.6 / aspect);
    this.viewW = this.viewH * aspect;
    this.centerY = this.viewH * 0.335;
    this.dist = this.viewH / 2 / Math.tan((FOV * Math.PI) / 360);
    this.spacing = this.viewW * (this.portrait ? 0.97 : 0.95);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    const spots = this.portrait ? PORTRAIT : LANDSCAPE;
    const scale = Math.min(1.12, this.portrait ? this.viewW / 6 : this.viewW / 16.4, this.viewH / 9.5);
    this.spots = spots.map(([x, s, r]) => ({ x: x * this.viewW, y: this.centerY + (0.5 - s) * this.viewH, r: r * scale }));
    const top = this.centerY + (this.portrait ? 0.285 : 0.31) * this.viewH;
    for (const bay of [...this.bays, ...this.edges]) {
      bay.group.position.x = bay.index * this.spacing;
      bay.room.scale.x = this.spacing;
    }
    for (const bay of this.bays) {
      const low = 0.55;
      bay.word.scale.set(this.spacing * 0.955, top - low, 1);
      bay.word.position.y = (top + low) / 2;
      bay.slots.forEach((slot, i) => this.placeSlot(slot, this.spots[i]));
    }
    const s = this.sun.shadow.camera;
    s.left = -this.viewW * 0.62; s.right = this.viewW * 0.62;
    s.top = this.viewH * 0.72; s.bottom = -this.viewH * 0.5;
    s.near = 1; s.far = 50;
    s.updateProjectionMatrix();
    if (this.camX !== undefined) this.camX = this.bay * this.spacing;
    this.wake();
  }

  placeSlot(slot, spot) {
    slot.spot = spot;
    slot.table.position.set(spot.x, spot.y, slot.table.position.z);
    slot.table.userData.size = spot.r * 1.09;
    if (slot.open) slot.table.scale.setScalar(slot.table.userData.size);
    if (slot.plate && !slot.plate.free) {
      slot.plate.home.set(spot.x, spot.y, 0.16);
      slot.plate.r = spot.r;
      slot.plate.mesh.position.copy(slot.plate.home);
      slot.plate.mesh.scale.setScalar(spot.r);
    }
  }

  wake(seconds = 1.2) { this.awake = Math.max(this.awake, seconds); }

  after(seconds, fn) { this.timers.push({ t: seconds, fn }); this.wake(seconds + 1); }

  tween(seconds, step, done, delay = 0) {
    step(0);
    this.tweens.push({ t: -delay, seconds, step, done });
    this.wake(seconds + delay + 0.5);
  }

  makePlate(material, r, deal = null) {
    const mesh = new THREE.Mesh(this.unitPlate, material);
    mesh.scale.setScalar(r);
    mesh.castShadow = mesh.receiveShadow = true;
    const plate = { mesh, r, deal, home: new THREE.Vector3(), vel: new THREE.Vector3(), spin: new THREE.Vector3(), free: false, wobble: Math.random() * 6 };
    mesh.userData.plate = plate;
    return plate;
  }

  // Κρεμάει τα πιάτα μιας βραδιάς. Με animate έρχονται ένα ένα από την κάμερα και κολλάνε στον τοίχο.
  ensurePlates(index, animate = true) {
    const bay = this.bays[index];
    if (!bay) return;
    if (!bay.slots.length) {
      bay.slots = bay.night.deals.map((deal, i) => {
        const table = new THREE.Mesh(
          new THREE.PlaneGeometry(2, 2),
          new THREE.MeshStandardMaterial({ map: this.texture(paintTable(deal, this.texSize)), transparent: true, depthWrite: false, roughness: 1, envMapIntensity: 0.5 }),
        );
        table.receiveShadow = true;
        table.visible = false;
        table.position.z = 0.06 + i * 0.012;
        table.renderOrder = 2 + i;
        table.userData.deal = deal;
        bay.group.add(table);
        const slot = { deal, table, plate: null, open: false };
        table.userData.slot = slot;
        this.placeSlot(slot, this.spots[i]);
        if (deal.guest) this.showBooked(slot);
        else this.hang(bay, slot, i, animate);
        return slot;
      });
    }
  }

  hang(bay, slot, i, animate) {
    slot.material ??= this.glaze(paintDealPlate(slot.deal, this.texSize));
    const plate = this.makePlate(slot.material, slot.spot.r, slot.deal);
    plate.bay = bay;
    plate.slot = slot;
    slot.plate = plate;
    plate.tilt = rand(-0.16, 0.16);
    plate.home.set(slot.spot.x, slot.spot.y, 0.16);
    plate.mesh.position.copy(plate.home);
    plate.mesh.rotation.z = plate.tilt;
    bay.group.add(plate.mesh);
    if (animate) this.slap(plate, i * 0.11);
  }

  slap(plate, delay) {
    plate.arriving = true;
    const from = this.dist * 0.75;
    plate.mesh.visible = false;
    this.tween(calm.matches ? 0.01 : 0.42, (k) => {
      plate.mesh.visible = k > 0;
      plate.mesh.position.set(plate.home.x, plate.home.y + (1 - k) * 1.5, plate.home.z + (1 - k * k) * from);
      plate.mesh.rotation.set((1 - k) * 0.9, 0, plate.tilt + (1 - k) * 4);
    }, () => {
      plate.arriving = false;
      if (bayInView(this, plate.bay)) { clackSound(); this.shake = Math.max(this.shake, 0.05); }
    }, delay);
  }

  makeIntro() {
    const bay = this.bays[this.bay];
    for (const slot of bay.slots) slot.plate.mesh.visible = false;
    const r = Math.min(this.viewW * 0.43, this.viewH * 0.305);
    this.intro = this.makePlate(this.glaze(paintIntroPlate(this.small ? 1024 : 2048)), r);
    this.intro.bay = bay;
    this.intro.isIntro = true;
    this.intro.home.set(this.portrait ? 0 : this.viewW * 0.12, this.centerY - this.viewH * (this.portrait ? 0.03 : 0.012), 1.5);
    this.intro.tilt = -0.09;
    this.intro.mesh.position.copy(this.intro.home);
    this.intro.mesh.rotation.z = this.intro.tilt;
    bay.group.add(this.intro.mesh);
  }

  endIntro() {
    if (!this.intro) return;
    const { bay, mesh } = this.intro;
    this.intro = null;
    bay.group.remove(mesh);
    this.after(calm.matches ? 0 : 0.55, () => bay.slots.forEach((slot, i) => slot.plate && this.slap(slot.plate, i * 0.13)));
    this.on.intro();
    this.ensureNeighbours();
  }

  ensureNeighbours() {
    this.ensurePlates(this.bay, false);
    [1, -1].forEach((d, i) => this.after(0.9 + i * 0.5, () => this.ensurePlates(this.bay + d, false)));
  }

  goTo(index) {
    const next = THREE.MathUtils.clamp(index, 0, NIGHTS.length - 1);
    if (this.intro) this.endIntro();
    if (next !== this.bay) {
      this.bay = next;
      this.on.bay(next);
    }
    this.ensureNeighbours();
    this.wake(2);
  }

  // hit: σημείο πάνω στο πιάτο (-1..1), push: ταχύτητα που δίνει το χτύπημα
  smash(plate, hit, push, pieces = this.small ? 18 : 26) {
    if (plate.broken) return;
    plate.broken = true;
    const { mesh, bay, deal } = plate;
    mesh.updateMatrix();
    const q = mesh.quaternion.clone();
    const flying = this.flying.indexOf(plate);
    if (flying >= 0) this.flying.splice(flying, 1);
    const out = new THREE.Vector3();
    for (const { geometry, center, size } of fracture(plate.r, hit, pieces)) {
      const piece = new THREE.Mesh(geometry, mesh.material);
      piece.castShadow = piece.receiveShadow = true;
      piece.quaternion.copy(q);
      piece.position.copy(center).applyQuaternion(q).add(mesh.position);
      out.set(center.x / plate.r - hit[0], center.y / plate.r - hit[1], 0);
      const near = 1.5 - Math.min(1.2, out.length());
      out.normalize().multiplyScalar(rand(1.6, 4.2) * near * plate.r).applyQuaternion(q);
      const vel = out.clone().add(push).add(new THREE.Vector3(rand(-0.7, 0.7), rand(-0.2, 1.8), rand(0.6, 3.8) * near));
      bay.group.add(piece);
      this.shards.push({ mesh: piece, bay, size, vel, spin: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(rand(3, 11)), rest: false, life: 0 });
    }
    bay.group.remove(mesh);
    this.trimShards();

    const big = plate.isIntro || deal?.gold;
    smashSound(big ? 1.25 : plate.extra ? 0.6 : 1);
    if (!calm.matches) {
      this.shake = Math.max(this.shake, big ? 0.5 : plate.extra ? 0.1 : 0.24);
      if (!plate.extra) this.speed = big ? 0.08 : 0.16;
    }
    navigator.vibrate?.(big ? 40 : 15);
    this.on.smash(deal);

    if (plate.isIntro) this.endIntro();
    else if (deal?.gold) { bay.gold = null; bay.goldDone = true; this.after(0.9, () => this.on.open(deal)); }
    else if (plate.slot) this.reveal(bay, plate.slot);
    this.wake(3);
  }

  reveal(bay, slot) {
    slot.plate = null;
    slot.open = true;
    const { table } = slot;
    table.visible = true;
    const settle = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
    this.tween(calm.matches ? 0.01 : 0.5, (k) => {
      table.scale.setScalar(Math.max(0.001, settle(k)) * table.userData.size);
      table.rotation.z = (1 - k) * -1.2;
    });
    if (!bay.complete && bay.slots.every((s) => s.open)) {
      bay.complete = true;
      this.after(0.9, () => this.opa(bay));
    }
  }

  // Έσπασαν και τα πέντε: βρέχει πιάτα και κατεβαίνει το κρυφό τραπέζι.
  opa(bay) {
    this.on.complete(bay.night);
    const count = calm.matches ? 0 : this.small ? 14 : 24;
    for (let i = 0; i < count; i++) {
      this.after(0.2 + i * 0.2, () => {
        const plate = this.makePlate(this.plainMaterials[i % 3], rand(0.6, 0.95));
        plate.bay = bay;
        plate.extra = true;
        plate.mesh.position.set(rand(-0.46, 0.46) * this.viewW, this.centerY + this.viewH * 0.62, rand(1.2, 3.6));
        plate.mesh.rotation.set(rand(-1, 1), rand(-1, 1), rand(0, 6));
        plate.spin.set(rand(-4, 4), rand(-4, 4), rand(-3, 3));
        this.release(plate, new THREE.Vector3(rand(-1.5, 1.5), 0, 0));
      });
    }
    this.after(count * 0.2 + 0.6, () => this.dropGold(bay));
  }

  dropGold(bay) {
    if (bay.gold || bay.goldDone) return;
    const deal = bay.night.gold;
    const r = Math.min(this.viewW * 0.36, 2.35);
    const plate = this.makePlate(this.glaze(paintGoldPlate(deal, 1024), { metalness: 0.35, roughness: 0.24 }), r, deal);
    plate.bay = bay;
    plate.tilt = 0.06;
    plate.home.set(this.spots[2].x, this.centerY, 2);
    bay.gold = plate;
    bay.group.add(plate.mesh);
    plate.arriving = true;
    const drop = this.viewH * 0.75;
    this.tween(calm.matches ? 0.01 : 1.3, (k) => {
      const bounce = Math.exp(-5 * k) * Math.cos(11 * k) * (1 - k * k);
      plate.mesh.position.set(plate.home.x, plate.home.y + bounce * drop, plate.home.z);
      plate.mesh.rotation.set(0, (1 - k) * 7, plate.tilt);
    }, () => { plate.arriving = false; });
  }

  release(plate, velocity) {
    plate.free = true;
    plate.vel.copy(velocity);
    if (!plate.mesh.parent) plate.bay.group.add(plate.mesh);
    if (!this.flying.includes(plate)) this.flying.push(plate);
    this.wake(3);
  }

  trimShards() {
    while (this.shards.length > this.maxShards) {
      const i = Math.max(0, this.shards.findIndex((s) => s.rest));
      this.dropShard(this.shards[i]);
      this.shards.splice(i, 1);
    }
  }

  dropShard(shard) {
    shard.bay.group.remove(shard.mesh);
    shard.mesh.geometry.dispose();
    if (shard.key) shard.bay.pile.set(shard.key, (shard.bay.pile.get(shard.key) || 0) - shard.thick);
  }

  // Σαρώνει το πάτωμα και ξανακρεμάει τα πιάτα.
  sweep() {
    const bay = this.bays[this.bay];
    for (const shard of this.shards) {
      if (shard.bay !== bay) continue;
      shard.rest = false;
      shard.swept = true;
      shard.vel.set(rand(13, 20), rand(1, 4), rand(-1, 1));
      shard.spin.set(rand(-6, 6), rand(-6, 6), rand(-14, -6));
    }
    bay.pile.clear();
    tinkSound(9);
    if (bay.gold) { bay.group.remove(bay.gold.mesh); bay.gold = null; }
    bay.complete = false;
    bay.goldDone = false;
    bay.slots.forEach((slot, i) => {
      if (!slot.open || slot.booked) return;
      slot.open = false;
      this.after(0.5 + i * 0.1, () => {
        this.hang(bay, slot, 0, true);
        this.after(0.45, () => { if (!slot.open) slot.table.visible = false; });
      });
    });
    this.wake(3);
  }

  markBooked(deal) {
    for (const bay of this.bays) {
      const slot = bay.slots.find((s) => s.deal === deal);
      if (!slot) continue;
      this.showBooked(slot);
      if (slot.plate) { bay.group.remove(slot.plate.mesh); slot.plate.broken = true; this.reveal(bay, slot); }
    }
    this.wake();
  }

  showBooked(slot) {
    const { table, deal } = slot;
    slot.booked = slot.open = table.visible = true;
    table.scale.setScalar(table.userData.size);
    table.material.map.dispose();
    table.material.map = this.texture(paintTable(deal, this.texSize, true));
  }

  stateOf(index) {
    const bay = this.bays[index];
    return { broken: bay.slots.map((s) => s.open), gold: Boolean(bay.gold) };
  }

  hasMess() { return this.bays[this.bay].slots.some((s) => s.open && !s.booked) || this.shards.some((s) => s.bay === this.bays[this.bay]); }

  // Για το πληκτρολόγιο: σπάει το πιάτο ή ανοίγει το τραπέζι
  activate(i) {
    const bay = this.bays[this.bay];
    if (this.intro) { this.smash(this.intro, [0, 0], new THREE.Vector3(0, 0, 3)); return; }
    const slot = bay.slots[i];
    const plate = i === 5 ? bay.gold : slot?.plate;
    if (plate && !plate.arriving) this.smash(plate, [rand(-0.2, 0.2), rand(-0.2, 0.2)], new THREE.Vector3(0, 0, 1));
    else if (slot?.open) this.on.open(slot.deal);
  }

  // Θέσεις πιάτων σε pixel, για τα κουμπιά που πιάνει το πληκτρολόγιο
  screenSpots() {
    const px = innerHeight / this.viewH;
    const at = (x, y, r) => ({ x: innerWidth / 2 + x * px, y: innerHeight / 2 - (y - this.centerY) * px, r: r * px });
    if (this.intro) return [at(this.intro.home.x, this.intro.home.y, this.intro.r * 1.07)];
    return [...this.spots.map((s) => at(s.x, s.y, s.r * 1.05)), at(this.spots[2].x, this.centerY, Math.min(this.viewW * 0.36, 2.35) * 1.15)];
  }

  aim(event) {
    this.pointer.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
    this.ray.setFromCamera(this.pointer, this.camera);
  }

  pick() {
    const bay = this.bays[this.bay];
    const targets = this.intro ? [this.intro.mesh] : [
      ...(bay.gold ? [bay.gold.mesh] : []),
      ...this.flying.map((p) => p.mesh),
      ...bay.slots.map((s) => (s.plate ? s.plate.mesh : s.table)),
    ];
    const hit = this.ray.intersectObjects(targets, false)[0];
    if (!hit) return null;
    const plate = hit.object.userData.plate;
    if (plate) return plate.arriving || plate.broken ? null : { plate, local: hit.object.worldToLocal(hit.point.clone()) };
    if (Math.hypot(hit.uv.x - 0.5, hit.uv.y - 0.5) > 0.48) return null;
    return hit.object.userData.slot.open ? { slot: hit.object.userData.slot } : null;
  }

  // Σημείο κάτω από τον δείκτη, σε απόσταση z από τον τοίχο, στις συντεταγμένες της βραδιάς
  under(z, bay) {
    const { origin, direction } = this.ray.ray;
    const p = origin.clone().addScaledVector(direction, (z - origin.z) / direction.z);
    p.x -= bay.group.position.x;
    return p;
  }

  bindPointer() {
    const el = this.canvas;
    let press = null;
    el.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary) return;
      el.setPointerCapture(e.pointerId);
      this.aim(e);
      press = { x: e.clientX, y: e.clientY, target: this.pick(), cam: this.camX, moved: false, lastX: e.clientX, lastT: e.timeStamp, vx: 0 };
      this.wake();
    });
    el.addEventListener('pointermove', (e) => {
      this.look.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
      this.wake(0.8);
      this.aim(e);
      if (!press) {
        if (e.pointerType === 'mouse') el.style.cursor = this.pick() ? 'pointer' : 'grab';
        return;
      }
      if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 9) {
        press.moved = true;
        const plate = press.target?.plate;
        if (plate && !plate.broken) this.grab(plate);
        else press.panning = !this.intro;
      }
      if (press.panning) {
        const dt = Math.max(1, e.timeStamp - press.lastT);
        press.vx = press.vx * 0.6 + ((e.clientX - press.lastX) / dt) * 0.4;
        press.lastX = e.clientX; press.lastT = e.timeStamp;
        this.camX = press.cam - ((e.clientX - press.x) / innerHeight) * this.viewH;
        this.panning = true;
      }
    });
    const end = (e) => {
      if (!press) return;
      const p = press;
      press = null;
      this.panning = false;
      if (this.held) { this.throwHeld(); return; }
      if (p.panning) {
        const moved = p.x - e.clientX;
        const flick = Math.abs(p.vx) > 0.35 ? -Math.sign(p.vx) : 0;
        this.goTo(this.bay + (Math.abs(moved) > innerWidth * 0.25 ? Math.sign(moved) : Math.abs(moved) > 20 ? flick : 0));
        return;
      }
      if (e.type === 'pointercancel' || !p.target) return;
      const { plate, local, slot } = p.target;
      if (plate) this.smash(plate, [THREE.MathUtils.clamp(local.x, -0.95, 0.95), THREE.MathUtils.clamp(local.y, -0.95, 0.95)], new THREE.Vector3(0, 0, plate.isIntro ? 5 : 0.8).add(plate.vel));
      else if (slot?.open) this.on.open(slot.deal);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    let wheelLock = 0;
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(d) < 12 || e.timeStamp < wheelLock) return;
      wheelLock = e.timeStamp + 650;
      this.goTo(this.bay + Math.sign(d));
    }, { passive: false });
  }

  grab(plate) {
    const i = this.flying.indexOf(plate);
    if (i >= 0) this.flying.splice(i, 1);
    plate.free = true;
    plate.vel.set(0, 0, 0);
    this.held = plate;
    this.canvas.style.cursor = 'grabbing';
  }

  throwHeld() {
    const plate = this.held;
    this.held = null;
    this.canvas.style.cursor = '';
    const v = plate.vel.clone().clampLength(0, 26);
    v.z = v.y > 4 ? -v.y * 0.35 : Math.min(3, v.length() * 0.12);
    plate.spin.set(v.y * -0.25, v.x * 0.25, rand(-3, 3));
    this.release(plate, v);
  }

  frame(now) {
    const real = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    if (this.awake <= 0) return;
    this.awake -= real;
    this.step(real, now / 1000);
    this.renderer.render(this.scene, this.camera);
  }

  step(real, time) {
    this.speed += (1 - this.speed) * Math.min(1, real * 4.5);
    const dt = real * this.speed;

    // το αντίγραφο χρειάζεται γιατί τα callbacks προσθέτουν νέα στοιχεία
    for (const t of [...this.timers]) {
      t.t -= dt;
      if (t.t <= 0) { this.timers.splice(this.timers.indexOf(t), 1); t.fn(); }
    }
    for (const t of [...this.tweens]) {
      t.t += dt;
      if (t.t < 0) continue;
      const k = Math.min(1, t.t / t.seconds);
      t.step(k);
      if (k === 1) { this.tweens.splice(this.tweens.indexOf(t), 1); t.done?.(); }
    }

    this.stepHeld(real);
    this.stepPlates(dt, time);
    this.stepShards(dt);

    const targetX = this.bay * this.spacing;
    if (!this.panning) this.camX += (targetX - this.camX) * (1 - Math.exp(-real * 7));
    if (Math.abs(targetX - this.camX) > 0.01) this.wake(0.3);
    this.shake *= Math.exp(-real * 7);
    const sway = calm.matches ? 0 : 1;
    this.camera.position.set(
      this.camX + this.look.x * 0.35 * sway + rand(-1, 1) * this.shake,
      this.centerY + this.viewH * 0.09 - this.look.y * 0.2 * sway + rand(-1, 1) * this.shake,
      this.dist,
    );
    this.camera.lookAt(this.camX, this.centerY, 0);
    this.sun.position.set(this.camX - 6, this.centerY + 10, 13);
    this.sun.target.position.set(this.camX, this.centerY, 0);
  }

  stepHeld(real) {
    const plate = this.held;
    if (!plate) return;
    const goal = this.under(2.2, plate.bay);
    goal.z = 2.2;
    goal.y = Math.max(plate.r * 0.6, goal.y);
    const pos = plate.mesh.position;
    const before = pos.clone();
    pos.lerp(goal, 1 - Math.exp(-real * 22));
    const v = pos.clone().sub(before).divideScalar(Math.max(0.001, real));
    plate.vel.lerp(v, 0.35);
    plate.mesh.rotation.x += (THREE.MathUtils.clamp(-plate.vel.y * 0.05, -0.9, 0.9) - plate.mesh.rotation.x) * 0.2;
    plate.mesh.rotation.y += (THREE.MathUtils.clamp(plate.vel.x * 0.05, -0.9, 0.9) - plate.mesh.rotation.y) * 0.2;
    this.wake();
  }

  stepPlates(dt, time) {
    const { slots, gold } = this.bays[this.bay];
    const hanging = [this.intro, gold, ...slots.map((s) => s.plate)];
    for (const plate of hanging) {
      if (!plate || plate.free || plate.arriving || calm.matches) continue;
      // Τα πιάτα γέρνουν ελαφρά προς τον δείκτη
      const px = this.look.x * this.viewW * 0.5, py = this.centerY - this.look.y * this.viewH * 0.5;
      const dx = px - plate.home.x, dy = py - plate.home.y;
      const near = Math.exp(-(dx * dx + dy * dy) / (plate.r * plate.r * 3));
      const loose = plate.isIntro || plate === gold ? 2.2 : 1;
      plate.mesh.rotation.x += (-dy * 0.11 * near * loose - plate.mesh.rotation.x) * 0.14;
      plate.mesh.rotation.y += (dx * 0.11 * near * loose - plate.mesh.rotation.y) * 0.14;
      plate.mesh.rotation.z = plate.tilt + Math.sin(time * 5 + plate.wobble) * 0.035 * near;
      plate.mesh.position.z = plate.home.z + near * 0.2;
    }
    for (const plate of [...this.flying]) {
      plate.vel.y += GRAVITY * dt;
      const pos = plate.mesh.position;
      pos.addScaledVector(plate.vel, dt);
      turn(plate.mesh.quaternion, plate.spin, dt);
      const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(plate.mesh.quaternion);
      const reach = plate.r * Math.sqrt(Math.max(0.01, 1 - normal.y * normal.y));
      const floor = pos.y - reach < 0;
      const wall = pos.z < 0.25 && plate.vel.z < 0;
      if (floor || wall) {
        const contact = new THREE.Vector3(0, floor ? -1 : 0, floor ? 0 : -1).applyQuaternion(plate.mesh.quaternion.clone().invert());
        const hit = [contact.x * 0.8, contact.y * 0.8];
        const push = plate.vel.clone().multiplyScalar(0.4);
        if (floor) { push.y = Math.abs(push.y) * 0.45; pos.y = Math.max(pos.y, reach); } else push.z = Math.abs(push.z) * 0.6 + 1;
        this.smash(plate, hit, push, plate.extra ? 10 : undefined);
      }
      this.wake();
    }
  }

  stepShards(dt) {
    for (const shard of [...this.shards]) {
      if (shard.rest) continue;
      this.wake(0.6);
      const { mesh, vel, spin } = shard;
      const pos = mesh.position;
      shard.life += dt;
      vel.y += GRAVITY * dt;
      pos.addScaledVector(vel, dt);
      turn(mesh.quaternion, spin, dt);
      if (pos.z > this.dist * 0.93 || pos.y < -3 || (shard.swept && pos.x > this.spacing * 0.7)) {
        this.dropShard(shard);
        this.shards.splice(this.shards.indexOf(shard), 1);
        continue;
      }
      if (pos.z < 0.3) { pos.z = 0.3; vel.z = Math.abs(vel.z) * 0.4 + 0.3; }

      const key = `${Math.round(pos.x / CELL)},${Math.round(pos.z / CELL)}`;
      const pile = shard.bay.pile.get(key) || 0;
      // Κοντά στον τοίχο το πάτωμα ανεβαίνει σε καμπύλη
      const curve = pos.z < 1.2 ? 1.2 - Math.sqrt(1.44 - (1.2 - pos.z) ** 2) : 0;
      const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion);
      const lean = Math.sqrt(Math.max(0, 1 - normal.y * normal.y));
      const ground = pile + curve + 0.04 + shard.size * 0.55 * lean;
      if (pos.y > ground) continue;

      pos.y = Math.max(pos.y, Math.min(ground, pos.y + dt * 9 + 0.02));
      const speed = -vel.y;
      if (speed > 1.6) {
        tinkSound(speed);
        vel.y = speed * rand(0.18, 0.34);
        spin.multiplyScalar(0.6).add(new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2)));
      } else vel.y = 0;
      if (pos.z < 1.2) vel.z += 5 * dt;
      const drag = shard.swept ? Math.exp(-dt * 0.4) : Math.exp(-dt * 9);
      vel.x *= drag; vel.z *= drag;
      if (shard.swept) continue;
      spin.multiplyScalar(Math.exp(-dt * 10));

      // Ξαπλώνει το κομμάτι στην πιο κοντινή του όψη
      const flat = new THREE.Quaternion().setFromUnitVectors(normal, normal.y >= 0 ? UP : UP.clone().negate());
      mesh.quaternion.slerp(flat.multiply(mesh.quaternion), 1 - Math.exp(-dt * 13));
      if (lean < 0.12 && Math.hypot(vel.x, vel.z) < 0.35) {
        shard.rest = true;
        shard.key = key;
        shard.thick = Math.min(0.07, shard.size * 0.2);
        shard.bay.pile.set(key, Math.min(0.9, pile + shard.thick));
      }
    }
  }
}

const axis = new THREE.Vector3();
const delta = new THREE.Quaternion();
function turn(quaternion, spin, dt) {
  const angle = spin.length() * dt;
  if (angle < 1e-6) return;
  quaternion.premultiply(delta.setFromAxisAngle(axis.copy(spin).normalize(), angle));
}

function bayInView(world, bay) { return bay.index === world.bay; }
