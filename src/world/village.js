import * as THREE from 'three';
import { World } from './base.js';
import { palm, banana, tree, bush, grass, rock, bench, lamp } from './props.js';

const WOOD = 0x9a6a43, DARK = 0x5b3d2a, CREAM = 0xf2e6c9;

// A stilted kampung house facing +z before rotation.
function house(w, x, z, ry, wall, roof) {
  const k = w.kit;
  k.at(x, z, ry, () => {
    for (const px of [-2.7, -0.9, 0.9, 2.7]) for (const pz of [-1.9, 0, 1.9, 3.4]) {
      k.box(DARK, px, 0.5, pz, 0.22, 1, 0.22);
      k.box(0x9a978b, px, 0.06, pz, 0.42, 0.14, 0.42);
    }
    k.box(WOOD, 0, 1.06, 0.6, 6.2, 0.18, 6.2); // floor
    k.box(wall, 0, 2.45, -0.35, 5.8, 2.6, 4.1);
    for (let i = -5; i <= 5; i++) k.box(DARK, i * 0.56, 2.45, 1.73, 0.04, 2.6, 0.03);
    // door and shuttered windows
    k.box(DARK, 0, 2.1, 1.76, 1.1, 1.9, 0.08);
    for (const wx of [-1.95, 1.95]) {
      k.box(CREAM, wx, 2.5, 1.76, 1.15, 1.15, 0.08);
      k.box(0x2d4a55, wx, 2.5, 1.81, 0.9, 0.9, 0.04);
      k.box(roof, wx - 0.72, 2.5, 1.9, 0.4, 1.05, 0.07, 0, -0.5);
      k.box(roof, wx + 0.72, 2.5, 1.9, 0.4, 1.05, 0.07, 0, 0.5);
    }
    // main roof, carved gable trim and finials
    k.prism(roof, 0, 3.72, -0.35, 5.4, 2.1, 6.9, Math.PI / 2);
    k.box(CREAM, 0, 3.74, 2.35, 6.9, 0.14, 0.1);
    for (let i = -11; i <= 11; i++) k.cone(CREAM, i * 0.3, 3.58, 2.38, 0.11, -0.2, 4);
    for (const sx of [-3.45, 3.45]) k.cone(CREAM, sx, 5.95, -0.35, 0.09, 0.55, 4);
    // porch with lean-to roof, rail and stairs
    k.box(roof, 0, 3.4, 2.9, 6.5, 0.1, 1.9, 0.3);
    for (const px of [-2.9, -1, 1, 2.9]) k.box(DARK, px, 2.15, 3.55, 0.14, 2.05, 0.14);
    for (const side of [-1.95, 1.95]) {
      k.box(CREAM, side, 1.85, 3.55, 1.9, 0.09, 0.09);
      for (let i = -3; i <= 3; i++) k.box(CREAM, side + i * 0.26, 1.5, 3.55, 0.06, 0.7, 0.06);
    }
    for (let i = 0; i < 4; i++) k.box(WOOD, 0, 0.92 - i * 0.24, 3.9 + i * 0.3, 1.6, 0.14, 0.34);
    // clay water jar and potted plant
    k.ball(0xa9623f, 1.6, 0.4, 4.4, 0.4, 0.45, 0.4, 1);
    k.cyl(0xa9623f, -1.6, 0.18, 4.4, 0.25, 0.36, 7, 1.3);
    k.ball(0x4e8c4a, -1.6, 0.55, 4.4, 0.32);
  });
  const turned = Math.abs(Math.sin(ry)) > 0.5;
  const cx = x + Math.sin(ry) * 0.9, cz = z + Math.cos(ry) * 0.9;
  w.solid(cx, cz, turned ? 3.4 : 3.2, turned ? 3.2 : 3.4, 5);
  w.block(cx, cz, 3.6, 3.6, 0, 6);
  w.map.push([roof, cx, cz, 6.4, 6.4]);
}

function chicken(w, x, z, phase) {
  const g = new THREE.Group();
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true });
  const add = (geo, c, px, py, pz) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
  add(new THREE.IcosahedronGeometry(0.22, 0), 0xf0e4cc, 0, 0.28, 0).scale.set(0.9, 0.9, 1.25);
  const head = add(new THREE.IcosahedronGeometry(0.11, 0), 0xf0e4cc, 0, 0.5, 0.26);
  add(new THREE.BoxGeometry(0.04, 0.09, 0.1), 0xc8403a, 0, 0.61, 0.26);
  add(new THREE.ConeGeometry(0.045, 0.11, 4), 0xe8a93a, 0, 0.49, 0.39).rotation.x = Math.PI / 2;
  add(new THREE.ConeGeometry(0.12, 0.3, 4), 0x8a5a36, 0, 0.45, -0.28).rotation.x = -0.7;
  w.group.add(g);
  w.animated.push((t) => {
    const a = t * 0.25 + phase;
    g.position.set(x + Math.sin(a) * 1.6, 0, z + Math.cos(a * 1.3) * 1.2);
    g.rotation.y = Math.atan2(Math.cos(a) * 1.6, -Math.sin(a * 1.3) * 1.56);
    head.position.y = 0.5 - Math.max(0, Math.sin(t * 5 + phase * 3)) * 0.18;
  });
}

export function buildVillage() {
  const w = new World('village', 11);
  const k = w.kit, f = w.flat;

  // ground, lane and paths
  f.box(0x79a85c, 0, -0.5, 34.5, 130, 1, 91); // south bank, z -11..80
  f.box(0x6f9f55, 0, -0.5, -52.5, 130, 1, 55); // north bank, z -80..-25
  f.box(0x6d5a43, 0, -1.1, -18, 130, 0.6, 14); // river bed
  w.patch(0xcfb58a, 0, 22, 3.6, 66);
  w.patch(0xcfb58a, 0, -35, 3.6, 20);
  w.patch(0xcfb58a, 14, 14, 26, 2.2, 0.025);
  w.patch(0xcfb58a, -13, 4, 24, 2, 0.025);
  w.patch(0xcfb58a, 13, -34, 26, 2, 0.025);
  w.water(0, -18, 130, 14, -0.12);

  // banks: reeds, stones and lily pads
  for (let x = -54; x <= 54; x += 2.4) {
    if (Math.abs(x) < 4 || Math.abs(x - 14) < 2.5) continue;
    for (const z of [-11.2, -24.8]) {
      grass(k, x + k.rand(), z, 0x8aa84a);
      if (k.rand() > 0.6) rock(f, x + 1.2, z + (z > -18 ? -0.4 : 0.4), 0.25 + k.rand() * 0.35);
    }
    if (k.rand() > 0.7) {
      const z = -14 - k.rand() * 8;
      f.cyl(0x4f8f4a, x, -0.06, z, 0.55, 0.05, 7);
      if (k.rand() > 0.5) f.ball(0xf29bb2, x, 0.08, z, 0.18);
    }
  }
  // solid river with a gap for the bridge
  w.solid(-32.2, -18, 30, 6.8, 99);
  w.solid(32.2, -18, 30, 6.8, 99);

  // arched timber bridge
  const deck = (z) => 0.9 * Math.min(1, Math.max(0, (11 - Math.abs(z + 18)) / 4.5));
  w.platforms.push({ cx: 0, cz: -18, hw: 2.2, hd: 11, height: (_, z) => deck(z) });
  for (let z = -28.7; z <= -7.2; z += 0.55) {
    const slope = Math.atan((deck(z + 0.2) - deck(z - 0.2)) / 0.4);
    k.box(z % 1.1 < -0.55 ? WOOD : 0x8a5c39, 0, deck(z) - 0.07, z, 4.2, 0.14, 0.5, -slope);
  }
  for (const x of [-2.15, 2.15]) {
    for (let z = -28; z <= -8; z += 2) {
      k.box(DARK, x, deck(z) + 0.45, z, 0.17, 1, 0.17);
      if (z < -8) k.box(WOOD, x, (deck(z) + deck(z + 2)) / 2 + 0.88, z + 1, 0.12, 0.12, 2.05, Math.atan((deck(z) - deck(z + 2)) / 2));
      if (Math.abs(z + 18) < 7) k.cyl(DARK, x, -0.2, z, 0.18, 1.8, 6);
    }
    w.solid(x * 1.08, -18, 0.1, 7.4, 99);
  }
  w.map.push([WOOD, 0, -18, 4.2, 22]);

  // jetty and sampan
  for (let z = -15.5; z <= -10.5; z += 0.5) k.box(WOOD, 14, 0.06, z, 2.4, 0.1, 0.45);
  for (const [x, z] of [[12.9, -15.4], [15.1, -15.4], [12.9, -12], [15.1, -12]]) k.cyl(DARK, x, 0, z, 0.14, 1.2, 6);
  k.at(17.4, -15, 0.25, () => {
    k.box(0x2f6b8a, 0, 0.08, 0, 1.4, 0.38, 3.2);
    k.box(CREAM, 0, 0.3, 0, 1.52, 0.07, 3.3);
    k.box(DARK, 0, 0.31, 0, 1.15, 0.08, 2.9);
    for (const s of [-1, 1]) k.prism(0x2f6b8a, 0, -0.1, s * 2.05, 1.4, 0.45, 0.9);
    k.box(WOOD, 0, 0.42, 0.2, 1.2, 0.08, 0.35);
    k.box(WOOD, 0.4, 0.46, -0.5, 0.08, 0.06, 2.4, 0, 0.5);
  });

  // houses facing the lane
  const walls = [0xd9a86c, 0x7fb0a8, 0xe5cf98, 0xa8bd8a];
  const roofs = [0xb4503c, 0x34587a, 0x8a4a3a, 0x3f7466];
  [[-11, 14], [11, 25], [-11, 30], [11, 3], [-18, -3], [12, 40]].forEach(([x, z], i) => {
    house(w, x, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, walls[i % 4], roofs[i % 4]);
  });

  // old well with a little roof
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    k.box(i % 2 ? 0x9a978b : 0x87847a, Math.cos(a) * 1.05, 0.42, 19 + Math.sin(a) * 1.05, 0.34, 0.85, 0.74, 0, -a);
  }
  k.cyl(0x2d5560, 0, 0.5, 19, 0.9, 0.1, 10);
  for (const x of [-1.15, 1.15]) k.box(DARK, x, 1.4, 19, 0.14, 2.8, 0.14);
  k.prism(0xb4503c, 0, 2.75, 19, 3, 0.85, 1.9);
  k.cyl(WOOD, 0, 2.35, 19, 0.09, 2.3, 6, 1, 0, 0, Math.PI / 2);
  k.cyl(0x8a5c39, 0, 1.55, 19, 0.22, 0.35, 7, 1.25);
  w.solid(0, 19, 1.35, 1.35);

  // paddy field: flooded plots, bunds, rice and a scarecrow
  for (let px = 0; px < 3; px++) for (let pz = 0; pz < 3; pz++) {
    const x = -43 + px * 8, z = -6 + pz * 8;
    w.patch(0x8a8a52, x, z, 7.2, 7.2, 0.03);
    for (let i = -3; i <= 3; i += 0.75) for (let j = -3; j <= 3; j += 0.75) {
      f.cone(pz === 1 ? 0xd9c25a : 0x9cc84e, x + i + k.rand() * 0.2, 0.28, z + j, 0.16, 0.5 + k.rand() * 0.2, 3, k.rand() * 3);
    }
  }
  k.at(-31, 6, 0.6, () => {
    k.box(DARK, 0, 1, 0, 0.12, 2, 0.12);
    k.box(DARK, 0, 1.5, 0, 1.6, 0.1, 0.1);
    k.box(0xc8403a, 0, 1.35, 0, 0.6, 0.75, 0.3);
    k.ball(0xe8d2a0, 0, 1.98, 0, 0.26);
    k.cone(0xc9a255, 0, 2.28, 0, 0.52, 0.34, 9);
  });

  // fruit grove: rambutan, mango and banana
  [[23, -2, 0xc8403a], [31, -3, 0xe8a93a], [36, 5, 0xc8403a], [23, 8, 0xe8a93a], [31, 20, 0xc8403a], [38, 15, 0xe8a93a]].forEach(([x, z, c]) => {
    tree(k, x, z, 1.05, c);
    w.solid(x, z, 0.35, 0.35);
    w.block(x, z, 1.6, 1.6, 2, 5);
  });
  [[20, 2], [28, 11], [37, -1], [19, 20], [25, 24]].forEach(([x, z]) => { banana(k, x, z); w.solid(x, z, 0.25, 0.25); });
  for (let i = 0; i < 5; i++) k.cyl(0xb58a52, 27 + (i % 3) * 0.75, 0.25, 4 + Math.floor(i / 3) * 0.7, 0.32, 0.5, 8, 1.3);

  // wakaf (rest pavilions) at the memory game and Dusk Point
  for (const [x, z, roof] of [[-6.5, 40, 0x3f7466], [27, -38, 0xb4503c]]) {
    k.box(WOOD, x, 0.45, z, 3.4, 0.14, 3.4);
    for (const dx of [-1.5, 1.5]) for (const dz of [-1.5, 1.5]) {
      k.box(DARK, x + dx, 1.45, z + dz, 0.18, 2.9, 0.18);
      w.solid(x + dx, z + dz, 0.12, 0.12);
    }
    k.cone(roof, x, 3.5, z, 3.2, 1.4, 4, Math.PI / 4);
    k.cone(CREAM, x, 4.45, z, 0.12, 0.6, 4);
    w.platforms.push({ cx: x, cz: z, hw: 1.7, hd: 1.7, height: () => 0.52 });
    w.block(x, z, 2.4, 2.4, 2.8, 4.5);
  }

  // benches, lamps, fences, washing line, kite
  [[-3, 9, Math.PI / 2], [3, 32, -Math.PI / 2], [-4, -8.6, Math.PI], [8, -9, Math.PI], [23, -42, 0.7]].forEach(([x, z, r]) => {
    bench(k, x, z, r);
    const turned = Math.abs(Math.sin(r)) > 0.8;
    w.solid(x, z, turned ? 0.3 : 0.85, turned ? 0.85 : 0.3, 1);
  });
  [[2.6, 2], [-2.6, 15], [2.6, 27], [-2.6, 36], [-2.9, -6], [2.9, -30], [16, -9.5]].forEach(([x, z]) => {
    w.lamps.push([x, lamp(k, x, z), z]);
    w.solid(x, z, 0.1, 0.1);
  });
  // hibiscus along the lane, low enough to step through
  for (let z = -6; z <= 46; z += 3.4) {
    if (Math.abs(z - 14) < 3 || Math.abs(z - 4) < 3) continue;
    for (const x of [-4.4, 4.4]) bush(k, x, z + k.rand(), k.rand() > 0.4 ? 0xc8403a : 0xf2d15a, 0.65);
  }
  for (const x of [15, 20]) { k.box(DARK, x, 1, 31, 0.12, 2, 0.12); w.solid(x, 31, 0.1, 0.1); }
  k.box(0x4d3424, 17.5, 1.95, 31, 5, 0.04, 0.04);
  [0xc8403a, 0x34587a, 0xe8a93a, 0xf2e6c9].forEach((c, i) => k.box(c, 15.9 + i * 1.1, 1.45, 31, 0.75, 0.95, 0.04));
  const wau = new THREE.Group();
  [[0xc8403a, 2, 1.2], [0xe8a93a, 1.2, 0.8]].forEach(([c, s, h], i) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(1), new THREE.MeshStandardMaterial({ color: c, flatShading: true }));
    m.scale.set(s, h, 0.08);
    m.position.y = i * -1.5;
    wau.add(m);
  });
  w.group.add(wau);
  w.animated.push((t) => { wau.position.set(-26 + Math.sin(t * 0.3) * 3, 17 + Math.sin(t * 0.8), -6); wau.rotation.z = Math.sin(t * 0.7) * 0.18; });
  chicken(w, -6, 22, 0);
  chicken(w, 7, 12, 2.4);
  chicken(w, 6, 33, 4.1);

  // palms, shade trees, undergrowth
  [[-7, -8.5], [7, -8], [-24, -9], [25, -9.5], [41, -8], [-42, -9], [-7, -28], [20, -28], [-19, 21], [19, 33], [-20, 38], [6, 47], [-6, 49], [40, 27]]
    .forEach(([x, z]) => { palm(k, x, z, 5 + k.rand() * 2); w.solid(x, z, 0.3, 0.3); });
  [[-27, 27], [-36, 34], [30, 36], [22, 46], [-23, 47], [-14, -40], [12, -45], [-30, -36], [38, -36], [-42, -44], [44, 8], [46, -30]]
    .forEach(([x, z]) => { tree(k, x, z, 1.25); w.solid(x, z, 0.4, 0.4); w.block(x, z, 2, 2, 2.2, 6); });
  for (let i = 0; i < 520; i++) {
    const x = (k.rand() - 0.5) * 110, z = (k.rand() - 0.5) * 110;
    if (Math.abs(x) < 5 || (z > -26 && z < -10) || (x < -18 && z > -11 && z < 15) || Math.abs(z - 14) < 2) continue;
    if (i % 11 === 0) bush(k, x, z, i % 22 === 0 ? 0xc8403a : null);
    else grass(f, x, z);
  }
  // jungle ring and hills frame the horizon
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2, r = 61 + k.rand() * 7;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > -27 && z < -9) continue;
    if (i % 3) tree(k, x, z, 1.5 + k.rand()); else palm(k, x, z, 8);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    f.cone(i % 2 ? 0x527d5c : 0x628c68, Math.cos(a) * 95, 7, Math.sin(a) * 95, 24 + k.rand() * 10, 14 + k.rand() * 12, 7, a);
  }

  w.place('The Village Lane', 0, 6, 5);
  w.place('River Bend', 14, -9, 5);
  w.place('Paddy Field', -30, 4, 10);
  w.place('Fruit Grove', 28, 6, 8);
  w.place('The Old Well', 0, 19, 4);
  w.place('Verandah', -5, 14, 3.5);
  w.place('The Bridge', 0, -18, 4);
  w.place('Dusk Point', 27, -38, 6);
  w.station('Fruit Catch', 0, 25, 14);
  w.station('Memory Match', 1, -6.5, 40);
  w.station('Count the Birds', 2, -8, -31);
  w.spawn = [0, 9];
  w.area = 'Kampung Melur';
  return w.finish();
}
