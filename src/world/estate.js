import * as THREE from 'three';
import { World } from './base.js';
import { seeded } from './kit.js';
import { palm, tree, bush, grass, bench, lamp } from './props.js';

const STONE = 0xf1e9d8, TRIM = 0xfffaf0, ROOF = 0x9c4a3c, HEDGE = 0x2f6b45, GOLD = 0xd5a645;

function mansion(w) {
  const k = w.kit;
  k.box(0xc9bfa8, 0, 0.3, -27, 26, 0.6, 15);
  k.box(STONE, 0, 4.1, -28, 22, 7, 11);
  for (const x of [-14, 14]) {
    k.box(STONE, x, 3.3, -28, 6, 5.4, 12);
    k.cone(ROOF, x, 7.2, -28, 5, 2.4, 4, Math.PI / 4);
    for (const dx of [-1.4, 1.4]) for (const y of [2.1, 4.4]) {
      k.box(TRIM, x + dx, y, -21.96, 1.5, 1.7, 0.1);
      k.box(0x36566b, x + dx, y, -21.9, 1.15, 1.35, 0.06);
    }
  }
  k.box(TRIM, 0, 7.7, -27.5, 23, 0.4, 12.4);
  k.prism(ROOF, 0, 7.9, -28, 12.2, 3.2, 22.6, Math.PI / 2);
  for (const x of [-7, 7]) k.box(0xb96a52, x, 10.4, -29, 1, 2.2, 1);
  for (const x of [-8.8, -6.2, 6.2, 8.8]) for (const y of [2.5, 5.7]) {
    k.box(TRIM, x, y, -22.45, 1.6, 2, 0.12);
    k.box(0x36566b, x, y, -22.38, 1.25, 1.65, 0.06);
    k.box(TRIM, x, y, -22.33, 0.08, 1.65, 0.04);
    k.box(TRIM, x, y - 1.12, -22.3, 1.9, 0.18, 0.4);
  }
  // portico
  for (const x of [-4.5, -2.7, -0.9, 0.9, 2.7, 4.5]) {
    if (Math.abs(x) < 1) continue;
    k.cyl(TRIM, x, 3.7, -21, 0.34, 6.2, 10, 0.82);
    k.box(TRIM, x, 0.75, -21, 0.9, 0.3, 0.9);
    k.box(TRIM, x, 6.9, -21, 0.85, 0.25, 0.85);
    w.solid(x, -21, 0.35, 0.35, 9);
  }
  k.box(TRIM, 0, 7.35, -21.6, 11, 0.7, 2.6);
  k.prism(STONE, 0, 7.7, -21.6, 11, 2.4, 2.6);
  k.ball(GOLD, 0, 8.6, -20.25, 0.5, 0.5, 0.12, 1);
  k.box(0x6b3d2c, 0, 2.3, -22.45, 2.4, 3.4, 0.15);
  k.box(GOLD, 0.25, 2.2, -22.34, 0.12, 0.12, 0.1);
  for (let i = 0; i < 4; i++) k.box(0xd8cfba, 0, 0.52 - i * 0.14, -19.4 + i * 0.45, 7 + i * 0.6, 0.16, 0.5);
  for (const x of [-5, 5]) {
    k.cyl(0xa9623f, x, 0.5, -17.8, 0.5, 1, 8, 1.4);
    k.ball(HEDGE, x, 1.5, -17.8, 0.65);
  }
  w.solid(0, -28, 17, 6, 9);
  w.block(0, -28, 17, 6.6, 0, 11);
  w.map.push([STONE, 0, -28, 34, 12]);
}

// A 5×5 hedge maze carved with a fixed seed, so it is the same every visit.
function maze(w) {
  const N = 5, CELL = 3.8, T = 0.6, half = (N * CELL) / 2;
  const rand = seeded(5);
  const seen = new Set(['2,2']);
  const open = new Set();
  const stack = [[2, 2]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const next = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]
      .filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen.has(`${a},${b}`));
    if (!next.length) { stack.pop(); continue; }
    const n = next[Math.floor(rand() * next.length)];
    open.add([`${x},${y}`, `${n[0]},${n[1]}`].sort().join('|'));
    seen.add(`${n[0]},${n[1]}`);
    stack.push(n);
  }
  const wall = (x, z, wd, dp) => {
    w.kit.box(HEDGE, x, 0.95, z, wd, 1.9, dp);
    for (let t = -0.5; t <= 0.5; t += 0.2) {
      w.kit.ball(0x3a7a4d, x + (wd > dp ? t * wd : 0), 1.9, z + (dp > wd ? t * dp : 0), 0.34, 0.24, 0.34);
    }
    w.solid(x, z, wd / 2, dp / 2, 2.2);
    w.map.push([HEDGE, x, z, wd, dp]);
  };
  for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) {
    const along = -half + (j + 0.5) * CELL, line = -half + i * CELL;
    const edge = i === 0 || i === N;
    const gate = edge && j === 2; // entrances north and south
    if (!gate && (edge || !open.has([`${j},${i - 1}`, `${j},${i}`].sort().join('|')))) wall(along, line, CELL + T, T);
    if (edge || !open.has([`${i - 1},${j}`, `${i},${j}`].sort().join('|'))) wall(line, along, T, CELL + T);
  }
  w.kit.cyl(STONE, 0, 0.5, 0, 0.35, 1, 8);
  w.kit.ball(GOLD, 0, 1.25, 0, 0.3, 0.3, 0.3, 1);
  w.solid(0, 0, 0.35, 0.35);
}

export function buildEstate() {
  const w = new World('estate', 23);
  const k = w.kit, f = w.flat;
  f.box(0x86b56c, 0, -0.5, 0, 130, 1, 130);
  for (let x = -54; x < 54; x += 8) f.box(0x8fbc74, x + 2, -0.045, 0, 4, 0.1, 110); // mown stripes
  w.patch(0xdccfae, 0, 32, 5, 14);
  w.patch(0xdccfae, 0, 12.5, 30, 3);
  w.patch(0xdccfae, 0, -14, 30, 5);
  for (const x of [-13.5, 13.5]) w.patch(0xdccfae, x, 5, 3, 40, 0.025);
  w.patch(0xdccfae, 0, 26.5, 40, 2.6, 0.03);

  mansion(w);
  maze(w);

  // pool: tiled water inside a stone rim
  w.patch(0xe6dcc6, 0, 19.5, 18, 10, 0.04);
  f.box(0x2b7f97, 0, 0.05, 19.5, 14, 0.06, 6.4);
  w.water(0, 19.5, 14, 6.4, 0.16);
  for (const z of [16.1, 22.9]) k.box(TRIM, 0, 0.14, z, 14.8, 0.28, 0.4);
  for (const x of [-7.2, 7.2]) k.box(TRIM, x, 0.14, 19.5, 0.4, 0.28, 6.4);
  w.solid(0, 19.5, 7.3, 3.5, 99);
  for (const [x, c] of [[-9.6, 0xc8403a], [9.6, 0x34587a]]) {
    for (const z of [18, 21.4]) {
      k.box(TRIM, x, 0.35, z, 0.9, 0.14, 1.9);
      k.box(c, x, 0.7, z - 0.8, 0.85, 0.12, 0.8, -0.9);
    }
    k.cyl(DARKPOLE, x, 1.3, 19.7, 0.06, 2.6, 6);
    k.cone(c, x, 2.75, 19.7, 1.7, 0.6, 8);
    w.solid(x, 19.7, 0.6, 2.9, 1);
  }

  // tiered fountain
  const fx = 19, fz = 26.5;
  k.cyl(STONE, fx, 0.3, fz, 2.4, 0.6, 12);
  k.cyl(0x3f93a6, fx, 0.62, fz, 2.1, 0.06, 12);
  k.cyl(TRIM, fx, 1.2, fz, 0.3, 1.3, 8);
  k.cyl(STONE, fx, 1.9, fz, 1.1, 0.25, 10, 1.3);
  k.cyl(TRIM, fx, 2.4, fz, 0.18, 0.8, 8);
  k.cyl(STONE, fx, 2.85, fz, 0.55, 0.18, 10, 1.3);
  w.solid(fx, fz, 2.3, 2.3);
  const drops = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: 0xd8f4fa }), 48);
  drops.frustumCulled = false;
  w.group.add(drops);
  const m = new THREE.Matrix4();
  w.animated.push((t) => {
    for (let i = 0; i < 48; i++) {
      const p = (t * 0.8 + i / 48 * 5) % 1, a = i * 2.4;
      m.makeTranslation(fx + Math.cos(a) * p * 1.2, 2.95 + p * 1.6 - p * p * 3.4, fz + Math.sin(a) * p * 1.2);
      drops.setMatrixAt(i, m);
    }
    drops.instanceMatrix.needsUpdate = true;
  });

  // rose walk arches
  for (let x = -23; x <= -15; x += 2.6) {
    for (const z of [24.8, 28.2]) { k.box(TRIM, x, 1.3, z, 0.16, 2.6, 0.16); w.solid(x, z, 0.12, 0.12); bush(k, x, z + (z < 26 ? -0.5 : 0.5), 0xd8486a); }
    k.box(TRIM, x, 2.65, 26.5, 0.16, 0.16, 3.6);
    for (let i = 0; i < 9; i++) k.ball(i % 3 ? HEDGE : 0xd8486a, x + k.rand() * 0.5, 2.8, 25 + i * 0.38, 0.24);
  }

  // east gazebo
  const gx = 24, gz = 0;
  k.cyl(STONE, gx, 0.15, gz, 3.4, 0.3, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, x = gx + Math.cos(a) * 3, z = gz + Math.sin(a) * 3;
    k.cyl(TRIM, x, 1.8, z, 0.14, 3, 8);
    w.solid(x, z, 0.15, 0.15);
  }
  k.cyl(TRIM, gx, 3.4, gz, 3.5, 0.3, 8);
  k.cone(0x3f7466, gx, 4.4, gz, 3.6, 1.8, 8);
  k.ball(GOLD, gx, 5.45, gz, 0.25);
  w.platforms.push({ cx: gx, cz: gz, hw: 2.3, hd: 2.3, height: () => 0.3 });
  w.block(gx, gz, 2.8, 2.8, 3.2, 5.5);

  // west topiary garden
  for (const [x, z, s] of [[-21, -5, 1], [-27, -5, 1.2], [-21, 5, 1.2], [-27, 5, 1], [-31, 0, 1.4]]) {
    k.box(0xa9623f, x, 0.35, z, 0.9, 0.7, 0.9);
    k.cyl(0x73523a, x, 1.1, z, 0.1, 0.9, 5);
    k.ball(HEDGE, x, 1.9 * s, z, 0.75 * s, 0.75 * s, 0.75 * s, 1);
    k.ball(HEDGE, x, 2.85 * s, z, 0.42 * s, 0.42 * s, 0.42 * s, 1);
    w.solid(x, z, 0.5, 0.5);
  }

  // iron gate and perimeter wall
  for (const x of [-3.4, 3.4]) {
    k.box(STONE, x, 1.9, 41, 1.2, 3.8, 1.2);
    k.ball(GOLD, x, 4.2, 41, 0.42, 0.42, 0.42, 1);
  }
  for (let x = -2.6; x <= 2.6; x += 0.4) {
    k.box(0x2b3a40, x, 1.5, 41, 0.09, 3 - Math.abs(x) * 0.2, 0.09);
    k.cone(GOLD, x, 3.1 - Math.abs(x) * 0.1, 41, 0.09, 0.22, 4);
  }
  for (const y of [0.5, 2.3]) k.box(0x2b3a40, 0, y, 41, 5.6, 0.1, 0.1);
  for (const x of [-22, 22]) { k.box(STONE, x, 0.8, 41, 36, 1.6, 0.6); k.box(ROOF, x, 1.7, 41, 36.2, 0.22, 0.8); }
  w.solid(0, 41, 40, 0.6, 99);
  w.map.push([STONE, 0, 41, 80, 1]);

  [[-8, 35], [8, 35], [-16, -14], [16, -14]].forEach(([x, z]) => { palm(k, x, z, 6.5); w.solid(x, z, 0.3, 0.3); });
  [[-3.4, 30], [3.4, 30], [-3.4, 36], [3.4, 36], [-9, 14], [9, 14], [-9, -12], [9, -12]].forEach(([x, z]) => {
    w.lamps.push([x, lamp(k, x, z, 0x2b3a40), z]);
    w.solid(x, z, 0.1, 0.1);
  });
  [[-6, 11, 0], [6, 11, 0], [18, 6, -2.2], [-18, 0, 1.57]].forEach(([x, z, r]) => {
    bench(k, x, z, r, 0xe8ddc4);
    const turned = Math.abs(Math.sin(r)) > 0.8;
    w.solid(x, z, turned ? 0.35 : 0.9, turned ? 0.9 : 0.35, 1);
  });
  // clipped cypress avenue and flower beds
  for (let z = -8; z <= 8; z += 4) for (const x of [-17, 17]) {
    k.cone(HEDGE, x, 1.9, z, 0.65, 3.6, 7);
    w.solid(x, z, 0.35, 0.35);
  }
  for (let x = -11; x <= 11; x += 1.4) if (Math.abs(x) > 4) bush(k, x, -17.5, x % 2.8 ? 0xd8486a : 0xf2d15a, 0.8);
  for (let i = 0; i < 380; i++) {
    const x = (k.rand() - 0.5) * 100, z = (k.rand() - 0.5) * 100;
    if (Math.abs(x) < 35 && Math.abs(z) < 33) continue;
    if (i % 5 === 0) bush(k, x, z, i % 10 === 0 ? 0xf2d15a : null); else grass(f, x, z);
  }
  for (let i = 0; i < 80; i++) {
    const a = (i / 80) * Math.PI * 2, r = 58 + k.rand() * 8;
    tree(k, Math.cos(a) * r, Math.sin(a) * r, 1.4 + k.rand());
  }
  for (const [x, z] of [[-34, 20], [-40, -16], [36, 22], [38, -18], [-30, 34], [30, 34]]) {
    tree(k, x, z, 1.4); w.solid(x, z, 0.45, 0.45); w.block(x, z, 2.2, 2.2, 2.4, 6.5);
  }

  w.place('Mansion Steps', 0, -15, 5);
  w.place('The Pool', 0, 13, 4);
  w.place('Garden Maze', 0, 0, 2.6);
  w.place('East Garden', 24, 0, 5);
  w.place('West Garden', -24, 0, 6);
  w.place('The Fountain', 15, 26.5, 4);
  w.place('Rose Walk', -19, 26.5, 4);
  w.place('The Gate', 0, 38, 4);
  w.station('Fruit Catch', 0, 28, 14);
  w.station('Memory Match', 1, 24, 0, 2.5);
  w.station('Count the Birds', 2, -18, -13);
  w.spawn = [0, 34];
  w.area = 'Mansion Estate';
  return w.finish();
}

const DARKPOLE = 0x5b4636;
