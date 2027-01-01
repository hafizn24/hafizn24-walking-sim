// Low-poly building kit. Static props are baked into one vertex-coloured mesh
// to keep draw calls low on phones.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const m4 = new THREE.Matrix4();
const quat = new THREE.Quaternion();
const euler = new THREE.Euler();
const vec = new THREE.Vector3();
const scl = new THREE.Vector3();
const col = new THREE.Color();

const cache = new Map();
const cached = (key, make) => cache.get(key) || cache.set(key, make()).get(key);

const unitBox = () => cached('box', () => new THREE.BoxGeometry(1, 1, 1));
const cylinder = (top, bottom, seg) => cached(`c${top},${bottom},${seg}`, () => new THREE.CylinderGeometry(top, bottom, 1, seg));
const ico = (detail) => cached(`i${detail}`, () => new THREE.IcosahedronGeometry(1, detail));

/** Gable roof / pediment: unit width (x), height (y) and depth (z), ridge along z. */
function prismGeometry() {
  const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0, 1, 0.5];
  const d = [-0.5, 0, -0.5], e = [0.5, 0, -0.5], f = [0, 1, -0.5];
  const tris = [a, b, c, e, d, f, a, c, f, a, f, d, b, e, f, b, f, c, a, d, e, a, e, b];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
  g.computeVertexNormals();
  return g;
}

export class Kit {
  constructor(seed = 7) {
    this.parts = [];
    this.rand = seeded(seed);
    this.origin = new THREE.Matrix4();
  }

  /** Build props in local space around (x, z), turned by ry. */
  at(x, z, ry, build, y = 0) {
    const previous = this.origin.clone();
    const local = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    this.origin.multiply(local);
    build();
    this.origin.copy(previous);
  }

  add(geometry, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.deleteAttribute('uv');
    quat.setFromEuler(euler.set(rx, ry, rz, 'YXZ'));
    m4.compose(vec.set(x, y, z), quat, scl.set(sx, sy, sz));
    g.applyMatrix4(m4).applyMatrix4(this.origin);
    // A touch of per-part variation stops large areas looking flat.
    col.set(color).multiplyScalar(0.95 + this.rand() * 0.1);
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) col.toArray(colors, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.parts.push(g);
  }

  box(color, x, y, z, w, h, d, rx, ry, rz) { this.add(unitBox(), color, x, y, z, w, h, d, rx, ry, rz); }
  cyl(color, x, y, z, r, h, seg = 7, taper = 1, rx, ry, rz) { this.add(cylinder(taper, 1, seg), color, x, y, z, r, h, r, rx, ry, rz); }
  cone(color, x, y, z, r, h, seg = 7, ry = 0) { this.add(cylinder(0, 1, seg), color, x, y, z, r, h, r, 0, ry, 0); }
  ball(color, x, y, z, rx, ry = rx, rz = rx, detail = 0) { this.add(ico(detail), color, x, y, z, rx, ry, rz, 0, this.rand() * 3, 0); }
  prism(color, x, y, z, w, h, d, ry = 0) {
    this.add(cached('prism', prismGeometry), color, x, y, z, w, h, d, 0, ry, 0);
  }

  build({ cast = true } = {}) {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
    const mesh = new THREE.Mesh(mergeGeometries(this.parts), material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return mesh;
  }
}
