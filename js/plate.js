// Γεωμετρία πιάτου και θραύση: το πιάτο κόβεται σε κομμάτια Voronoi γύρω από το σημείο που χτυπήθηκε.
import * as THREE from 'three';

const THICK = 0.05;
const BISCUIT = [0.93, 0.8, 0.66];
const WHITE = [1, 1, 1];

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// Ύψος της πάνω επιφάνειας σε ακτίνα r (0..1)
const height = (r) => 0.13 * smooth(0.6, 0.76, r) + 0.09 * Math.max(0, r - 0.66);
const slope = (r) => (height(r + 0.004) - height(r - 0.004)) / 0.008;

class Builder {
  constructor(scale) { this.s = scale; this.pos = []; this.nor = []; this.uv = []; this.col = []; }

  // Σημείο στην πάνω (face=1) ή κάτω (face=-1) επιφάνεια
  surface(x, y, face) {
    const r = Math.hypot(x, y);
    const d = slope(r);
    const inv = 1 / Math.hypot(d, 1);
    const k = r > 1e-5 ? (-d * inv) / r : 0;
    this.pos.push(x * this.s, y * this.s, (height(r) - (face < 0 ? THICK : 0)) * this.s);
    this.nor.push(x * k * face, y * k * face, inv * face);
    if (face > 0) this.uv.push(0.5 + x * 0.5, 0.5 + y * 0.5);
    else this.uv.push(0.004, 0.004);
    this.col.push(...WHITE);
  }

  tri(a, b, c, face) {
    this.surface(a[0], a[1], face);
    if (face > 0) { this.surface(b[0], b[1], face); this.surface(c[0], c[1], face); }
    else { this.surface(c[0], c[1], face); this.surface(b[0], b[1], face); }
  }

  // Μοιράζει το τρίγωνο ώστε να ακολουθεί την καμπύλη του πιάτου
  split(a, b, c, level) {
    if (!level) { this.tri(a, b, c, 1); this.tri(a, b, c, -1); return; }
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    this.split(a, ab, ca, level - 1);
    this.split(ab, b, bc, level - 1);
    this.split(ca, bc, c, level - 1);
    this.split(ab, bc, ca, level - 1);
  }

  wall(a, b, color, steps) {
    const nx = b[1] - a[1], ny = a[0] - b[0];
    const len = Math.hypot(nx, ny) || 1;
    for (let i = 0; i < steps; i++) {
      const p = [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps];
      const q = [a[0] + ((b[0] - a[0]) * (i + 1)) / steps, a[1] + ((b[1] - a[1]) * (i + 1)) / steps];
      const hp = height(Math.hypot(...p)), hq = height(Math.hypot(...q));
      const quad = [[p, hp - THICK], [q, hq - THICK], [q, hq], [p, hp - THICK], [q, hq], [p, hp]];
      for (const [v, z] of quad) {
        this.pos.push(v[0] * this.s, v[1] * this.s, z * this.s);
        this.nor.push(nx / len, ny / len, 0);
        this.uv.push(0.004, 0.004);
        this.col.push(...color);
      }
    }
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }
}

const EDGE = 56;
const circle = Array.from({ length: EDGE }, (_, i) => [Math.cos((i / EDGE) * Math.PI * 2), Math.sin((i / EDGE) * Math.PI * 2)]);

export function plateGeometry(radius) {
  const b = new Builder(radius);
  const rings = [0, 0.3, 0.58, 0.64, 0.68, 0.72, 0.78, 0.9, 1];
  for (let k = 1; k < rings.length; k++) {
    for (let i = 0; i < EDGE; i++) {
      const u = circle[i], v = circle[(i + 1) % EDGE];
      const r0 = rings[k - 1], r1 = rings[k];
      const A = [u[0] * r0, u[1] * r0], B = [u[0] * r1, u[1] * r1], C = [v[0] * r1, v[1] * r1], D = [v[0] * r0, v[1] * r0];
      b.split(A, B, C, 0);
      if (r0) b.split(A, C, D, 0);
    }
  }
  for (let i = 0; i < EDGE; i++) b.wall(circle[i], circle[(i + 1) % EDGE], WHITE, 1);
  return b.build();
}

// Κρατά το μέρος του κυρτού πολυγώνου που είναι πιο κοντά στο a παρά στο b
function clip(poly, a, b) {
  const nx = b[0] - a[0], ny = b[1] - a[1];
  const d = (nx * (a[0] + b[0]) + ny * (a[1] + b[1])) / 2;
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const dp = p[0] * nx + p[1] * ny - d, dq = q[0] * nx + q[1] * ny - d;
    if (dp <= 0) out.push(p);
    if (dp < 0 !== dq < 0) {
      const t = dp / (dp - dq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

// hit: σημείο χτυπήματος σε συντεταγμένες πιάτου (-1..1). Επιστρέφει κομμάτια με δικό τους κέντρο.
export function fracture(radius, hit, count) {
  const seeds = [];
  while (seeds.length < count) {
    const near = seeds.length < count * 0.55;
    const a = Math.random() * Math.PI * 2;
    const r = near ? 0.08 + Math.random() ** 1.6 * 0.6 : Math.sqrt(Math.random());
    const x = (near ? hit[0] : 0) + Math.cos(a) * r, y = (near ? hit[1] : 0) + Math.sin(a) * r;
    if (x * x + y * y < 0.98) seeds.push([x, y]);
  }
  const pieces = [];
  seeds.forEach((seed, i) => {
    let poly = circle;
    for (let j = 0; j < seeds.length && poly.length > 2; j++) if (j !== i) poly = clip(poly, seed, seeds[j]);
    if (poly.length < 3) return;
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
    const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    const size = Math.max(...poly.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
    if (size < 0.03) return;
    const b = new Builder(radius);
    const level = size > 0.42 ? 3 : size > 0.2 ? 2 : 1;
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k], q = poly[(k + 1) % poly.length];
      const rim = Math.hypot(...p) > 0.995 && Math.hypot(...q) > 0.995;
      b.split([cx, cy], p, q, level);
      b.wall(p, q, rim ? WHITE : BISCUIT, rim ? 1 : 4);
    }
    const center = new THREE.Vector3(cx, cy, height(Math.hypot(cx, cy)) - THICK / 2).multiplyScalar(radius);
    const geometry = b.build();
    geometry.translate(-center.x, -center.y, -center.z);
    pieces.push({ geometry, center, size: size * radius });
  });
  return pieces;
}
