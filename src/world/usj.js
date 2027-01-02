// USJ 20, Subang Jaya: a dense terrace neighbourhood built from the map.
// Persiaran Kewajipan runs along the north, Jalan USJ 20/4 is the spine,
// the park and the school sit in the middle, and rows of terraces fill the blocks.
import * as THREE from 'three';
import { World } from './base.js';
import { palm, tree, bush, grass, bench, lamp } from './props.js';

const PITCH = 3.35;
const WALLS = [0xe8d9b8, 0xdcb98d, 0xcfdcc6, 0xe6c7ad, 0xc6d6dd, 0xf0e2c6, 0xd9c7a8];
const ROOFS = [0xb4503c, 0x34587a, 0x8a4a3a, 0x3f7466, 0x7a5a4a, 0x9c6b4e];
const ASPHALT = 0x8f8f88, PAVING = 0xd9d0bc, TRIM = 0xf2e6c9, DARK = 0x4d3424;
const GLASS = 0x36566b;
const GRILLE = 0x59636a, PORCH = 0.56;

/** Lettered board facing +z, turned by ry. The texture is freed with its material. */
function sign(w, text, x, y, z, width, height, ry = 0, bg = '#1f5c43', fg = '#fbf7ea') {
  const canvas = document.createElement('canvas');
  canvas.height = 64;
  canvas.width = Math.round((64 * width) / height);
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const paint = () => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = fg;
    ctx.font = '600 38px Manrope, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, 34, canvas.width - 20);
    texture.needsUpdate = true;
  };
  paint();
  document.fonts?.load('600 38px Manrope').then(paint, () => {}); // repaint once the web font arrives
  const material = new THREE.MeshBasicMaterial({ map: texture });
  material.addEventListener('dispose', () => texture.dispose());
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  w.group.add(mesh);
}

/** Two-sided street name plate on a post. */
function streetSign(w, name, x, z, px = x) {
  w.kit.cyl(GRILLE, px, 1.6, z, 0.05, 3.2, 6);
  w.kit.box(TRIM, x, 3.12, z, 2.16, 0.48, 0.05);
  sign(w, name, x, 3.12, z + 0.03, 2.08, 0.4);
  sign(w, name, x, 3.12, z - 0.03, 2.08, 0.4, Math.PI);
  w.solid(px, z, 0.08, 0.08);
}

/** A small car parked along an east-west street. */
function parked(w, x, z, color) {
  const k = w.kit;
  k.box(color, x, 0.46, z, 2.7, 0.44, 1.12);
  k.box(color, x - 0.15, 0.86, z, 1.45, 0.4, 1.04);
  k.box(GLASS, x - 0.15, 0.87, z, 1.3, 0.28, 1.07);
  for (const dx of [-0.85, 0.85]) for (const dz of [-0.53, 0.53]) k.cyl(0x24282b, x + dx, 0.25, z + dz, 0.25, 0.18, 8, 1, Math.PI / 2);
  w.solid(x, z, 1.35, 0.58, 1.2);
  w.map.push([color, x, z, 2.7, 1.12]);
}

/** Straight road strip. Axis-aligned roads also show on the minimap. */
function road(w, x1, z1, x2, z2, width, color = ASPHALT) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  w.flat.box(color, (x1 + x2) / 2, 0.02, (z1 + z2) / 2, len, 0.06, width, 0, -Math.atan2(dz, dx));
  if (Math.abs(dz) < 0.01) w.map.push([color, (x1 + x2) / 2, z1, len, width]);
  else if (Math.abs(dx) < 0.01) w.map.push([color, x1, (z1 + z2) / 2, width, len]);
  else {
    const steps = Math.ceil(len);
    for (let i = 0; i <= steps; i++) w.map.push([color, x1 + (dx * i) / steps, z1 + (dz * i) / steps, width * 0.8, width * 0.8]);
  }
}

/** One terrace house in local space. Front wall at z = 0, facing +z, body behind it. */
function house(k, lx, depth, h, wall, roof, n) {
  const zc = -depth / 2;
  k.box(PAVING, lx, 0.035, 0.3, 3.15, 0.07, 0.55); // driveway
  k.box(wall, lx, h / 2, zc, 3.3, h, depth); // body
  k.prism(roof, lx, h, zc, depth + 0.5, 1.0, 3.55, Math.PI / 2); // roof, ridge along the row
  k.box(0xbfb8a8, lx, 0.06, zc, 3.36, 0.12, depth + 0.08); // plinth
  // porch canopy on two posts
  k.box(TRIM, lx, 2.32, 0.28, 2.5, 0.1, 0.62);
  for (const px of [-1.15, 1.15]) k.box(0xbfb8a8, lx + px, 1.16, 0.5, 0.14, 2.32, 0.14);
  // sliding gate and gate pillar across the porch
  for (const y of [0.22, 0.98]) k.box(GRILLE, lx, y, 0.52, 2.2, 0.06, 0.05);
  for (let t = -0.96; t <= 0.97; t += 0.24) k.box(GRILLE, lx + t, 0.6, 0.52, 0.045, 0.82, 0.04);
  k.box(wall, lx - 1.48, 0.62, 0.48, 0.34, 1.24, 0.18);
  // door and windows
  k.box(0x6b4a36, lx, 1.05, 0.02, 0.9, 2.0, 0.08);
  k.box(TRIM, lx + 0.02, 2.12, 0.04, 0.98, 0.1, 0.07);
  for (const [wx, wy] of [[1.05, 1.25], [-0.95, 3.1], [0.95, 3.1]]) {
    k.box(TRIM, lx + wx, wy, 0.02, 0.95, 0.95, 0.07);
    k.box(GLASS, lx + wx, wy, 0.05, 0.74, 0.74, 0.05);
  }
  if (n % 4 === 0) k.box(0x8a8f96, lx + 0.55, h + 0.8, zc - depth * 0.2, 0.5, 0.35, 0.5); // air-con unit on the roof
}

/**
 * A row of terrace houses whose front wall sits on the line through (ox, oz),
 * turned by ry. Local +z is the front, so the street is on that side.
 */
function row(w, ox, oz, ry, count, depth, opts = {}) {
  const k = w.kit;
  const len = count * PITCH;
  const h = opts.h ?? 4.3;
  const cos = Math.cos(ry), sin = Math.sin(ry);
  const axis = Math.abs(sin) < 0.01;
  k.at(ox, oz, ry, () => {
    for (let i = 0; i < count; i++) {
      if (opts.skip?.has(i)) continue;
      const lx = (i - (count - 1) / 2) * PITCH;
      const wall = WALLS[Math.floor(k.rand() * WALLS.length)];
      const roof = ROOFS[Math.floor(k.rand() * ROOFS.length)];
      house(k, lx, depth, h, wall, roof, i);
      // Map footprint (roof colour) and, for turned rows, per-house collision.
      const lz = -depth / 2;
      const wx = ox + cos * lx + sin * lz, wz = oz - sin * lx + cos * lz;
      w.map.push([roof, wx, wz, 3.2, depth + 0.6]);
      if (!axis) {
        const cz = (PORCH - depth) / 2, half = (depth + PORCH) / 2;
        w.solid(ox + cos * lx + sin * cz, oz - sin * lx + cos * cz, Math.abs(cos) * 1.65 + Math.abs(sin) * half, Math.abs(sin) * 1.65 + Math.abs(cos) * half, 7);
        w.block(wx, wz, 2.1, 2.1, 0, h + 1.3);
      }
    }
  });
  if (axis) {
    const dir = Math.abs(ry) > 1 ? 1 : -1; // ry = 0: body extends to -z, ry = PI: body extends to +z
    const bz = oz + dir * depth / 2;
    w.solid(ox, bz - dir * PORCH / 2, len / 2, (depth + PORCH) / 2, 7);
    w.block(ox, bz, len / 2, depth / 2 + 0.3, 0, h + 1.3);
  }
}

/** Row along an east-west street. side 'N' = houses north of it, 'S' = houses south of it. */
function streetRow(w, zs, side, x, count, depth, opts = {}) {
  const ko = opts.ko ?? 2.4;
  row(w, x, zs + (side === 'N' ? -ko : ko), side === 'N' ? 0 : Math.PI, count, depth, opts);
}

/** Row along a slanted street from (ax, az) to (bx, bz). side +1 = right-hand side of the line. */
function slantRow(w, ax, az, bx, bz, side, count, depth, opts = {}) {
  const a = Math.atan2(bz - az, bx - ax);
  const mx = (ax + bx) / 2, mz = (az + bz) / 2;
  const om = opts.roadWidth ?? 2.8;
  const off = om / 2 + 0.35 + 0.55 + (opts.extra ?? 0);
  const ox = mx + Math.sin(a) * off * side, oz = mz - Math.cos(a) * off * side;
  row(w, ox, oz, (side > 0 ? Math.PI : 0) - a, count, depth, opts);
}

function playground(w, x, z) {
  const k = w.kit;
  w.patch(0xe2c98f, x, z, 9, 7, 0.03);
  // swing frame
  for (const dx of [-1.6, 1.6]) for (const dz of [-0.7, 0.7]) {
    k.cyl(0x4d7a6a, x - 1.4 + dx, 1.1, z - 0.6 + dz, 0.07, 2.3, 6);
    w.solid(x - 1.4 + dx, z - 0.6 + dz, 0.08, 0.08, 2.2);
  }
  k.box(0x4d7a6a, x - 1.4, 2.24, z - 0.6, 3.5, 0.12, 0.12, 0, 0, 0);
  for (const dx of [-0.8, 0.8]) for (const side of [-0.45, 0.45]) {
    k.box(0xbfb8a8, x - 1.4 + dx + side, 1.5, z - 0.6, 0.04, 1.4, 0.04, 0.07 * Math.sign(side), 0, 0);
    k.box(0xc8403a, x - 1.4 + dx, 0.78, z - 0.6, 0.62, 0.06, 0.36);
  }
  // slide
  k.box(0x4d7a6a, x + 1.8, 1.25, z - 0.4, 1.3, 0.14, 1.3);
  for (const dx of [-0.55, 0.55]) for (const dz of [-0.55, 0.55]) k.cyl(DARK, x + 1.8 + dx, 0.65, z - 0.4 + dz, 0.07, 1.3, 6);
  k.box(0xe8a93a, x + 1.8, 0.75, z + 0.62, 0.7, 0.08, 1.9, 0.62);
  for (let i = 0; i < 4; i++) k.box(0xbfb8a8, x + 0.85, 0.3 + i * 0.3, z - 0.4, 0.5, 0.06, 0.3);
  w.solid(x + 1.8, z - 0.4, 0.8, 0.8, 2.2);
  // see-saw
  k.box(0x34587a, x - 1.2, 0.52, z + 2.0, 2.6, 0.1, 0.32, 0, 0, 0.2);
  k.cyl(0x4d7a6a, x - 1.2, 0.3, z + 2.0, 0.16, 0.55, 6);
  w.solid(x - 1.2, z + 2.0, 1.3, 0.3, 1);
}

export function buildUsj() {
  const w = new World('usj', 41);
  w.bounds = 55;
  const k = w.kit, f = w.flat;

  // lawn under the whole neighbourhood
  f.box(0x8db56a, 0, -0.5, 0, 130, 1, 130);

  // ---------- streets ----------
  road(w, -55, -42.5, 55, -42.5, 8.5); // Persiaran Kewajipan
  for (let x = -51; x <= 51; x += 4) f.box(TRIM, x, 0.055, -42.5, 1.8, 0.02, 0.16);
  f.box(PAVING, 0, 0.05, -38.1, 110, 0.08, 0.35);
  f.box(PAVING, 0, 0.05, -46.9, 110, 0.08, 0.35);
  road(w, -29.3, -38.2, -29.3, -22.8, 2.6); // Jalan Damai
  road(w, -16, -35.2, 11, -27.5, 2.8); // Jalan USJ 20/8
  road(w, -16, -27.2, 10, -19.9, 2.8); // Jalan USJ 20/8a
  road(w, 11.5, -33.5, 32.5, -24.2, 2.8); // Jalan USJ 19/2
  // Jalan USJ 20/4: curves down from the north-east, then runs straight south
  const spine = [[11, -27.6], [9.6, -22], [6.4, -15], [2.8, -8], [0.2, -1.5], [-0.5, 3], [-0.5, 41.4]];
  for (let i = 0; i < spine.length - 1; i++) road(w, spine[i][0], spine[i][1], spine[i + 1][0], spine[i + 1][1], 3.0);
  // east-west streets: 20/6, 20/6a, 20/6c, 20/5 on the west; 20/6f..20/6k on the east
  for (const z of [3.6, 13.5, 30.15, 38.7]) road(w, -30.2, z, -0.5, z, 3.0);
  for (const z of [3.6, 13.05, 22.05, 30.6, 38.7]) road(w, -0.5, z, 33, z, 3.0);
  road(w, -30.2, 42.3, -12.5, 42.3, 2.8); // Jalan Aman
  road(w, -12.5, 44.55, 12, 44.55, 2.8); // Jalan USJ 22/2
  road(w, -18.9, 44.55, -18.9, 53, 2.4); // Jalan USJ 22/1a
  road(w, -30.2, 48.2, -10, 48.2, 2.6); // USJ 22/1
  road(w, 10, 2.2, 10.5, -2.8, 2.0, PAVING); // school drive

  // ---------- terrace rows: west of Jalan USJ 20/4 ----------
  const LX = -15.3, LCOUNT = 8;
  streetRow(w, 3.6, 'S', LX, LCOUNT, 2.55);
  streetRow(w, 13.5, 'N', LX, LCOUNT, 2.55);
  streetRow(w, 13.5, 'S', LX, LCOUNT, 2.6);
  row(w, LX, 19.6, Math.PI, LCOUNT, 2.6); // mid-block row facing north
  row(w, LX, 25.6, 0, LCOUNT, 2.6, { skip: new Set([4]) }); // faces south; unit 4 becomes NADI
  streetRow(w, 30.15, 'N', LX, LCOUNT, 2.25);
  streetRow(w, 30.15, 'S', LX, LCOUNT, 1.85);
  streetRow(w, 38.7, 'N', LX, LCOUNT, 1.85);
  streetRow(w, 42.3, 'S', -21.5, 5, 2.4); // on Jalan Aman
  streetRow(w, 48.2, 'S', -21.5, 5, 2.4);
  streetRow(w, 38.7, 'S', -7, 4, 2.4); // between 20/5 and 22/2

  // ---------- terrace rows: east of Jalan USJ 20/4 ----------
  const RX = 17, RCOUNT = 9;
  streetRow(w, 3.6, 'S', RX, RCOUNT, 2.325);
  streetRow(w, 13.05, 'N', RX, RCOUNT, 2.325);
  streetRow(w, 13.05, 'S', RX, RCOUNT, 2.1);
  streetRow(w, 22.05, 'N', RX, RCOUNT, 2.1);
  streetRow(w, 22.05, 'S', RX, RCOUNT, 1.875);
  streetRow(w, 30.6, 'N', RX, RCOUNT, 1.875);
  streetRow(w, 30.6, 'S', RX, RCOUNT, 1.65);
  streetRow(w, 38.7, 'N', RX, RCOUNT, 1.65);
  streetRow(w, 38.7, 'S', 21.5, 8, 2.5);
  streetRow(w, 44.55, 'S', 2.5, 3, 2.4);

  // ---------- terraces along the main road ----------
  row(w, 0, -47.65, 0, 29, 2.6, { h: 4.5 }); // north side, Jalan USJ 18/1c
  row(w, -42, -37.35, Math.PI, 7, 2.2); // south side, west end
  row(w, 42, -37.35, Math.PI, 8, 2.2); // south side, east end

  // ---------- slanted rows: 20/8, 20/8a, 19/2 and Jalan Damai ----------
  slantRow(w, -16, -35.2, 11, -27.5, -1, 7, 2.4, { h: 4.5 }); // north of 20/8
  slantRow(w, -16, -35.2, 11, -27.5, 1, 7, 1.6); // between 20/8 and 20/8a
  slantRow(w, -16, -27.2, 10, -19.9, -1, 7, 1.8);
  slantRow(w, -16, -27.2, 10, -19.9, 1, 7, 2.2);
  slantRow(w, 11.5, -33.5, 32.5, -24.2, 1, 5, 2.4);
  slantRow(w, 11.5, -33.5, 32.5, -24.2, -1, 5, 2.2, { h: 4.5 });
  slantRow(w, -29.3, -37.6, -29.3, -23.6, 1, 4, 2.2); // west side of Jalan Damai

  // ---------- USJ 20 Park ----------
  const park = { cx: -15.3, cz: -6.75, w: 28.8, d: 17.1 };
  w.patch(0x9cc27a, park.cx, park.cz, park.w, park.d, 0.025);
  // jogging loop
  const loop = [-27, -3, -13, 0]; // x0, x1, z0, z1
  w.patch(0xdccfae, (loop[0] + loop[1]) / 2, loop[2], loop[1] - loop[0], 1.0, 0.035);
  w.patch(0xdccfae, (loop[0] + loop[1]) / 2, loop[3], loop[1] - loop[0], 1.0, 0.035);
  w.patch(0xdccfae, loop[0], (loop[2] + loop[3]) / 2, 1.0, loop[3] - loop[2], 0.035);
  w.patch(0xdccfae, loop[1], (loop[2] + loop[3]) / 2, 1.0, loop[3] - loop[2], 0.035);
  // entrance paths
  w.patch(0xdccfae, -15.3, 1.9, 2.4, 1.8, 0.03);
  w.patch(0xdccfae, -1.6, -6.6, 1.8, 2.4, 0.03);
  // futsal court
  const court = { x: -7.65, z: -7.65, s: 8.1 };
  w.patch(0x6f9a86, court.x, court.z, court.s, court.s, 0.04);
  for (const s of [-1, 1]) {
    f.box(TRIM, court.x, 0.08, court.z + s * 1.6, court.s - 0.6, 0.02, 0.1);
    f.box(TRIM, court.x + s * (court.s / 2 - 0.35), 0.08, court.z, 0.1, 0.02, court.s - 0.6);
    // goals at the east and west ends
    k.box(TRIM, court.x + s * 2.9, 0.65, court.z - 0.9, 0.12, 1.3, 0.12);
    k.box(TRIM, court.x + s * 2.9, 0.65, court.z + 0.9, 0.12, 1.3, 0.12);
    k.box(TRIM, court.x + s * 2.9, 1.32, court.z, 0.12, 0.12, 1.95);
  }
  f.box(TRIM, court.x, 0.08, court.z, 0.1, 0.02, court.s - 0.6);
  f.cyl(TRIM, court.x, 0.08, court.z, 1.0, 0.02, 15);
  // low fence with a gate on the south side
  const half = court.s / 2;
  for (let i = -half; i <= half; i += half) {
    if (i === half) {
      for (const x of [court.x - half, court.x + half]) { k.box(0x5b6b6f, x, 0.9, court.z + i, 0.1, 1.8, 0.1); w.solid(x, court.z + i, 0.15, 0.15, 2); }
    }
  }
  for (const [fx, fz, fw, fd] of [
    [court.x, court.z - half, court.s, 0.08], [court.x, court.z + half, court.s, 0.08],
    [court.x - half, court.z, 0.08, court.s], [court.x + half, court.z, 0.08, court.s],
  ]) {
    // top rail only: the ball can still be seen, the player walks through the open gate
    k.box(0x5b6b6f, fx, 1.78, fz, fw + 0.05, 0.08, fd + 0.05);
    for (let t = -0.5; t < 0.5; t += 1 / 6) {
      if (fd < 0.1 && fz > court.z && Math.abs(t) < 0.1) continue; // gate gap
      const px = fx + (fw > fd ? t * fw : 0), pz = fz + (fd > fw ? t * fd : 0);
      k.cyl(0x5b6b6f, px, 0.9, pz, 0.05, 1.8, 5);
    }
  }
  w.solid(court.x, court.z - half, half, 0.03, 2);
  w.solid(court.x - half, court.z, 0.03, half, 2);
  w.solid(court.x + half, court.z, 0.03, half, 2);
  w.solid(court.x - half / 2 - 0.2, court.z + half, half / 2 - 0.2, 0.03, 2);
  w.solid(court.x + half / 2 + 0.2, court.z + half, half / 2 - 0.2, 0.03, 2);
  // playground to the west of the court
  playground(w, -21.5, -8.5);
  // park trees, palms and benches
  for (const [x, z] of [[-28, -14.2], [-24, -14.5], [-19.5, -14.4], [-9.5, -14.2], [-4.2, -14.4], [-2.1, -11.5], [-28.4, -1.5], [-24.5, 0.6], [-18, 0.7], [-9, 0.8], [-27, 0.9]]) {
    if (k.rand() > 0.45) { tree(k, x, z, 1.05); w.block(x, z, 1.5, 1.5, 2.2, 5.2); } else palm(k, x, z, 5.5);
    w.solid(x, z, 0.35, 0.35);
  }
  [[-25.5, -4.5, Math.PI / 2], [-14.5, -13.8, 0], [-14.5, 1.0, Math.PI], [-2.2, -5, -Math.PI / 2], [-16, -4.6, Math.PI]].forEach(([x, z, r]) => {
    bench(k, x, z, r); w.solid(x, z, Math.abs(Math.sin(r)) > 0.8 ? 0.3 : 0.85, Math.abs(Math.sin(r)) > 0.8 ? 0.85 : 0.3, 1);
  });
  for (const [x, z] of [[-4, -14.4], [-4, 0.8], [-27.5, -6.5]]) {
    w.lamps.push([x, lamp(k, x, z, 0x4d5a52), z]); w.solid(x, z, 0.1, 0.1);
  }

  // ---------- Sekolah Kebangsaan USJ 20 ----------
  w.patch(0xddd5c2, 19, -5.5, 17.5, 15, 0.03);
  w.patch(0xb7c4a2, 19, -0.4, 10, 3.2, 0.035); // assembly court
  // classroom block (two storeys, north)
  k.box(0xf1e9d8, 18.25, 3.4, -9.5, 11.5, 6.8, 3.6);
  k.prism(0x34587a, 18.25, 6.8, -9.5, 4.0, 1.6, 12.0, Math.PI / 2);
  for (let x = 13.5; x <= 23; x += 1.6) for (const y of [1.7, 4.9]) {
    k.box(TRIM, x, y, -7.68, 0.95, 1.25, 0.08);
    k.box(GLASS, x, y, -7.62, 0.72, 1.0, 0.05);
  }
  for (const x of [13.0, 23.5]) { k.box(0xb96a52, x, 8.0, -10.5, 0.7, 1.4, 0.7); }
  w.solid(18.25, -9.5, 5.75, 1.8, 8); w.block(18.25, -9.5, 6.2, 2.2, 0, 9);
  // single-storey block
  k.box(0xe8dcc0, 15.9, 1.9, -4.1, 7.2, 3.8, 3.0);
  k.prism(0xb4503c, 15.9, 3.8, -4.1, 3.3, 1.1, 7.6, Math.PI / 2);
  for (let x = 13.1; x <= 18.7; x += 1.4) { k.box(TRIM, x, 1.8, -2.58, 0.9, 1.2, 0.08); k.box(GLASS, x, 1.8, -2.53, 0.68, 0.95, 0.05); }
  w.solid(15.9, -4.1, 3.6, 1.5, 5); w.block(15.9, -4.1, 3.9, 1.8, 0, 5.5);
  // hall (dewan)
  k.box(0xf1e9d8, 24.2, 2.9, -5.2, 5.4, 5.8, 6.6);
  k.prism(0x3f7466, 24.2, 5.8, -5.2, 5.7, 1.8, 7.0);
  k.box(0x6b4a36, 22.4, 1.4, -1.88, 1.2, 2.6, 0.1);
  for (const x of [23.6, 25.4]) { k.box(TRIM, x, 3.9, -1.88, 1.0, 1.1, 0.08); k.box(GLASS, x, 3.9, -1.82, 0.75, 0.85, 0.05); }
  w.solid(24.2, -5.2, 2.7, 3.3, 7); w.block(24.2, -5.2, 3.1, 3.6, 0, 8);
  // canteen
  k.box(0xf0e2c6, 14.6, 1.4, -0.4, 4.2, 2.8, 2.6);
  k.box(0x8a4a3a, 14.6, 2.88, -0.4, 4.7, 0.16, 3.1);
  k.box(GLASS, 14.6, 1.4, 0.92, 3.0, 1.2, 0.08);
  w.solid(14.6, -0.4, 2.1, 1.3, 3.5); w.block(14.6, -0.4, 2.4, 1.6, 0, 3.8);
  // flag pole and flag
  k.cyl(0xd4d6d8, 20.6, 3.2, 0.2, 0.07, 6.4, 6);
  k.box(0xc8403a, 21.15, 5.85, 0.2, 1.1, 0.7, 0.04);
  k.box(0x2f4f8a, 21.15, 5.75, 0.225, 0.6, 0.4, 0.03);
  k.box(0xfbf7ea, 21.4, 5.4, 0.225, 0.6, 0.18, 0.03);
  w.solid(20.6, 0.2, 0.1, 0.1);
  // school gate on the west, with the name board over it
  for (const z of [-4.4, -1.2]) {
    k.box(0xe8dcc0, 10.5, 1.7, z, 0.7, 3.4, 0.7);
    w.solid(10.5, z, 0.35, 0.35, 3.5);
  }
  k.box(0x34587a, 10.5, 3.35, -2.8, 0.4, 0.7, 3.6);
  sign(w, 'SK USJ 20', 10.27, 3.35, -2.8, 3.1, 0.55, -Math.PI / 2, '#f2d15a', '#1f3a5f');
  // compound wall with gates on the west and south
  const wall = (x, z, wd, dp) => { k.box(0xe4d9c2, x, 0.5, z, wd, 1.0, dp); k.box(0xcdc2a8, x, 1.05, z, wd + 0.06, 0.1, dp + 0.06); w.solid(x, z, wd / 2, dp / 2, 1.3); };
  wall(19, -13, 17.5, 0.3);
  wall(27.75, -5.5, 0.3, 15);
  wall(10.5, -8.9, 0.3, 8.2);
  wall(10.5, 0.4, 0.3, 3.2);
  wall(14.3, 2.0, 7.9, 0.3);
  wall(23.9, 2.0, 7.9, 0.3);
  // gate for the south entrance too (gap x 18.2..20.0 is covered by the wall pieces; add pillars)
  for (const x of [10.5, 14.3, 27.75]) { k.box(0xd9cfb6, x, 0.75, 2.0, 0.5, 1.5, 0.5); }

  // ---------- R.A.M Food Corner ----------
  w.patch(0xdccfae, -25.2, -31.2, 10.5, 7.6, 0.03);
  const awnings = [0xe07b39, 0xc8403a, 0x3f7466, 0x34587a];
  [-28.2, -26.0, -23.8, -21.6].forEach((x, i) => {
    const z = -33.6;
    k.box(0xf2e6c9, x, 1.25, z, 2.1, 2.5, 1.9);
    k.box(0x6b4a36, x, 0.95, z + 0.98, 1.7, 0.1, 0.45); // counter
    k.box(0x4d3424, x, 0.5, z + 0.6, 1.9, 0.9, 0.5, 0.55); // front panel
    k.box(awnings[i], x, 2.62, z + 0.5, 2.5, 0.12, 3.0, 0.16);
    k.box(awnings[i], x, 2.95, z - 0.4, 2.2, 0.5, 0.1);
    k.box(0xfff3d6, x, 2.42, z + 1.86, 1.5, 0.28, 0.06); // menu board
    w.solid(x, z, 1.05, 0.95, 3);
  });
  // round tables and red stools
  for (const [x, z] of [[-27.4, -29.3], [-24.6, -29.3], [-22.0, -29.4], [-26.0, -27.6], [-23.3, -27.6]]) {
    k.cyl(0xf2e6c9, x, 0.78, z, 0.62, 0.08, 10);
    k.cyl(0x8a8f96, x, 0.4, z, 0.07, 0.8, 6);
    w.solid(x, z, 0.6, 0.6, 1);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.4;
      k.cyl(0xc8403a, x + Math.cos(a) * 0.95, 0.25, z + Math.sin(a) * 0.95, 0.2, 0.5, 6, 1.2);
    }
  }
  // big orange sign on two poles
  for (const x of [-30.2, -20.2]) {
    k.cyl(DARK, x, 2.2, -36.5, 0.09, 4.4, 6);
    w.solid(x, -36.5, 0.1, 0.1);
  }
  k.box(0xe07b39, -25.2, 4.2, -36.5, 10.6, 1.1, 0.22);
  k.box(0xfff3d6, -25.2, 4.2, -36.36, 9.0, 0.55, 0.08);
  sign(w, 'R.A.M FOOD CORNER', -25.2, 4.2, -36.3, 9.0, 0.7, 0, '#fff3d6', '#8a3b12');
  w.lamps.push([-29.6, lamp(k, -29.6, -27.4, 0x4d5a52), -27.4]);

  // ---------- NADI Bioelectric Therapy (a shop unit in a terrace row) ----------
  const nx = -13.625, nz = 25.6;
  k.box(0xa9c9d8, nx, 2.05, nz - 1.25, 3.3, 4.1, 2.5);
  k.box(0xfbf7ea, nx, 4.2, nz - 1.25, 3.55, 0.36, 2.8);
  k.box(0xf2d15a, nx, 3.45, nz + 0.05, 2.95, 0.62, 0.14);
  k.box(0x3d7ea6, nx, 2.72, nz + 0.45, 3.0, 0.1, 0.85, 0.2);
  k.box(GLASS, nx, 1.45, nz + 0.01, 2.6, 1.9, 0.08);
  k.box(0xf2d15a, nx, 1.45, nz + 0.06, 0.09, 1.9, 0.04);
  w.patch(PAVING, nx, nz + 0.32, 3.2, 0.55, 0.045);

  sign(w, 'NADI BIOELECTRIC THERAPY', nx, 3.45, nz + 0.13, 2.85, 0.5, 0, '#f2d15a', '#1f3a5f');

  // ---------- Silver Dove Tyre & Service Centre ----------
  const sx = 14.5, sz = -37.4;
  w.patch(PAVING, 14.5, -36.8, 12, 5.6, 0.03);
  k.box(0xe9edf0, sx, 2.0, sz - 0.9, 6.4, 4.0, 3.6);
  k.box(0x2f6b8a, sx, 4.1, sz - 0.9, 6.9, 0.3, 4.1);
  k.box(0x2f6b8a, sx, 3.45, sz + 0.92, 5.6, 0.6, 0.12);
  for (const dx of [-1.9, 0, 1.9]) {
    k.box(0x2b3a40, sx + dx, 1.45, sz + 0.92, 1.55, 2.3, 0.1);
    k.box(0xbfc7cc, sx + dx, 1.45, sz + 1.0, 1.7, 0.12, 0.06);
  }
  w.solid(sx, sz - 0.9, 3.2, 1.8, 5); w.block(sx, sz - 0.9, 3.6, 2.2, 0, 5.5);
  // tyre stacks
  for (const [tx, tz] of [[10.2, -35.1], [10.2, -35.9], [18.9, -35.2]]) {
    for (let j = 0; j < 4; j++) k.cyl(0x2e3338, tx, 0.16 + j * 0.3, tz, 0.42, 0.27, 10);
    k.cyl(0x8a8f96, tx, 1.48, tz, 0.2, 0.05, 10);
    w.solid(tx, tz, 0.38, 0.38);
  }
  // one car waiting for service outside
  parked(w, 15.6, -34.9, 0x5b8fb9);
  sign(w, 'SILVER DOVE TYRE & SERVICE', sx, 3.45, sz + 1.05, 5.5, 0.56, 0, '#2f6b8a');

  // ---------- USJ 23 Badminton Court ----------
  const bx = 18, bz = 51;
  w.patch(0xd8cfb8, bx, 48.8, 15, 7.5, 0.03);
  w.patch(0x86b56c, bx, 55.6, 16, 3, 0.02);
  k.box(0xe8dcc0, bx, 2.7, bz, 13, 5.4, 6.5);
  k.prism(0x3f7466, bx, 5.4, bz, 6.9, 1.7, 13.4, Math.PI / 2);
  k.box(0x34587a, bx, 4.4, bz - 3.3, 9.5, 0.9, 0.14);
  sign(w, 'USJ 23 BADMINTON COURT', bx, 4.4, bz - 3.39, 8.6, 0.72, Math.PI, '#34587a');
  for (const dx of [-4.4, 0, 4.4]) {
    k.box(0x2f6b8a, bx + dx, 1.6, bz - 3.28, 3.4, 3.0, 0.1);
    k.box(0xbfc7cc, bx + dx, 3.14, bz - 3.34, 3.8, 0.14, 0.2);
  }
  for (const dx of [-6.6, 6.6]) { k.box(TRIM, bx + dx, 2.7, bz - 3.3, 0.4, 5.4, 0.4); }
  w.solid(bx, bz, 6.5, 3.25, 7); w.block(bx, bz, 6.9, 3.7, 0, 8);
  for (let i = 0; i < 5; i++) f.box(TRIM, 7.6 + i * 1.2, 0.05, 46.6, 0.08, 0.02, 4.2);

  // ---------- lamps along the spine and the main road ----------
  for (const z of [-14, -6, 2, 10, 18, 26, 34, 41]) {
    for (const x of (z > 20 ? [-2.15] : [-2.15, 1.15])) {
      if (x > 0 && z < 20) continue;
      w.lamps.push([x, lamp(k, x, z, 0x4d5a52), z]); w.solid(x, z, 0.1, 0.1);
    }
  }
  for (let x = -48; x <= 48; x += 12) {
    for (const z of [-38.5, -46.5]) { w.lamps.push([x + 3, lamp(k, x + 3, z, 0x4d5a52), z]); w.solid(x + 3, z, 0.1, 0.1); }
  }
  for (const [x, z] of [[-20, 44.6], [-6.5, 4.2], [8, 15], [-10, 14.6]]) { w.lamps.push([x, lamp(k, x, z, 0x4d5a52), z]); w.solid(x, z, 0.1, 0.1); }

  // ---------- street names and parked cars ----------
  for (const [name, z] of [['20/6', 3.6], ['20/6a', 13.5], ['20/6c', 30.15], ['20/5', 38.7]]) streetSign(w, `Jalan USJ ${name}`, -3.4, z - 1.75, -2.35);
  for (const [name, z] of [['20/6f', 3.6], ['20/6g', 13.05], ['20/6h', 22.05], ['20/6j', 30.6], ['20/6k', 38.7]]) streetSign(w, `Jalan USJ ${name}`, 2.45, z - 1.75, 1.45);
  streetSign(w, 'Jalan USJ 20/4', -3.4, 1.7, -2.35);
  streetSign(w, 'Jalan Aman', -28, 40.6);
  streetSign(w, 'Jalan USJ 22/2', 7, 43);
  streetSign(w, 'Jalan Damai', -27, -23);
  streetSign(w, 'Jalan USJ 20/8', 13.2, -29.6);
  streetSign(w, 'Jalan USJ 20/8a', 12.4, -19.6);
  streetSign(w, 'Jalan USJ 19/2', 30, -22.4);
  streetSign(w, 'Persiaran Kewajipan', -8, -37.6);
  [[-24, 4.5], [-10, 2.65], [-17, 12.55], [-6, 14.45], [-22, 31.1], [-9, 37.75], [8, 2.65], [26, 4.5], [13, 14.0], [22, 21.1], [9, 31.55], [28, 29.65], [17, 37.75]]
    .forEach(([x, z], i) => parked(w, x, z, [0xd9534f, 0xf2efe6, 0x8a8f96, 0x5b8fb9, 0x2b3a40, 0xf2c14e][i % 6]));

  // ---------- cars moving along Persiaran Kewajipan ----------
  const carColors = [0xd9534f, 0xf2c14e, 0x5b8fb9, 0xf2efe6, 0x7fb0a8, 0x8a8f96];
  function car(color) {
    const g = new THREE.Group();
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true });
    const add = (geo, c, px, py, pz) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
    add(new THREE.BoxGeometry(1.7, 0.55, 3.7), color, 0, 0.52, 0);
    add(new THREE.BoxGeometry(1.5, 0.5, 2.0), color, 0, 1.02, -0.15);
    add(new THREE.BoxGeometry(1.52, 0.34, 1.8), 0x36566b, 0, 1.04, -0.15);
    for (const [wx, wz] of [[-0.82, 1.15], [0.82, 1.15], [-0.82, -1.15], [0.82, -1.15]]) {
      const wheel = add(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 8), 0x24282b, wx, 0.3, wz);
      wheel.rotation.z = Math.PI / 2;
    }
    add(new THREE.BoxGeometry(0.3, 0.14, 0.06), 0xffe9a8, -0.5, 0.56, 1.86);
    add(new THREE.BoxGeometry(0.3, 0.14, 0.06), 0xffe9a8, 0.5, 0.56, 1.86);
    add(new THREE.BoxGeometry(0.3, 0.12, 0.06), 0xc8403a, -0.5, 0.58, -1.86);
    add(new THREE.BoxGeometry(0.3, 0.12, 0.06), 0xc8403a, 0.5, 0.58, -1.86);
    w.group.add(g);
    return g;
  }
  // Eastbound traffic keeps to the north lane, westbound to the south lane.
  [0, 1, 2, 3, 4].forEach((i) => {
    const east = i % 2 === 0;
    const g = car(carColors[i]);
    const lane = east ? -44.5 : -40.5;
    const speed = 7 + (i % 3) * 1.6;
    const start = i * 28;
    g.rotation.y = east ? -Math.PI / 2 : Math.PI / 2;
    w.animated.push((t) => {
      const s = ((t * speed + start) % 130) - 65;
      g.position.set(east ? s : -s, 0.06, lane);
    });
  });

  // ---------- trees, hedges and grass ----------
  // street trees on the verges
  for (const [x, z] of [[-29.8, 5], [-29.8, 11], [-29.8, 19], [-29.8, 33], [32.7, 8], [32.7, 17], [32.7, 26], [32.7, 34], [-0.5, 5.5], [1.7, 9.5], [-2.4, 18], [1.6, 25], [-2.4, 32]]) {
    if (Math.abs(x) > 30 || (Math.abs(x + 0.5) < 0.1)) continue;
    palm(k, x, z, 5 + k.rand() * 1.5);
    w.solid(x, z, 0.3, 0.3);
  }
  // garden trees around the school and in the back lanes
  for (const [x, z] of [[29.5, -11], [29.5, -4], [29.8, 4.5], [29.8, 12], [29.8, 20], [29.8, 28.5], [29.8, 35.5], [-9.5, 21.6], [-22, 21.6], [7, 21.6], [24, 21.6], [-9, 29.4], [22, 29.8], [9.6, 29.8], [-22.5, 34.6], [6, 34.6]]) {
    tree(k, x, z, 1.1 + k.rand() * 0.3);
    w.solid(x, z, 0.4, 0.4); w.block(x, z, 1.6, 1.6, 2.2, 5.6);
  }
  // greenery behind the south rows and around the edges
  for (const [x, z] of [[20, 55.4], [14, 56], [25, 56], [-4, 51], [-8, 52], [-27, 52], [-32, 47], [-33, 40], [-33, 30], [-33, 20], [-33, 8], [-33, 0], [-33, -12], [-34, -22], [-34, -38], [36, 46], [36, 51], [40, 38], [37, 30], [36, 18], [36, 8], [37, -2], [36, -12], [35, -20], [42, -14], [48, -20], [50, -30], [-44, -22], [-48, -30], [-42, -34]]) {
    if (k.rand() > 0.35) palm(k, x, z, 6 + k.rand() * 2); else tree(k, x, z, 1.4);
    w.solid(x, z, 0.35, 0.35);
  }
  // little garden shrubs in front of some rows and grass tufts everywhere
  for (let i = 0; i < 340; i++) {
    const x = (k.rand() - 0.5) * 116, z = (k.rand() - 0.5) * 116;
    if (z > -40 && z < 42 && x > -31 && x < 33) continue; // built-up area
    if (i % 7 === 0) bush(k, x, z, i % 14 === 0 ? 0xd8486a : 0xf2d15a, 0.8);
    else grass(f, x, z);
  }
  for (const [x, z] of [[-29.9, -2.6], [-29.9, 2.4], [-29.9, 15.8], [32.8, 4.4], [32.8, 19.9], [32.8, 36.6], [-29.8, 36.9], [-29.8, 40.4]]) {
    bush(k, x, z, 0x3f7a45, 0.8);
  }
  // ring of trees and low hills beyond the played area
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2, r = 60 + k.rand() * 6;
    tree(k, Math.cos(a) * r, Math.sin(a) * r, 1.5 + k.rand() * 0.4);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    f.cone(i % 2 ? 0x527d5c : 0x628c68, Math.cos(a) * 96, 7, Math.sin(a) * 96, 26 + k.rand() * 10, 13 + k.rand() * 10, 7, a);
  }

  // ---------- places and mini games ----------
  w.place('R.A.M Food Corner', -25.2, -31.2, 5);
  w.place('USJ 20 Park', -15.3, -6.8, 11);
  w.place('Sekolah Kebangsaan USJ 20', 19, -4.5, 9);
  w.place('Silver Dove Tyre', 14.5, -36.8, 4);
  w.place('NADI Bioelectric Therapy', -13.6, 27.2, 2.8);
  w.place('Jalan Aman', -21.5, 42.3, 4);
  w.place('USJ 23 Badminton Court', 18, 47.2, 4.5);
  w.place('Jalan USJ 20/4', -0.5, 10, 4);
  w.station('Fruit Catch', 0, -21.5, -6.4, 3.5);
  w.station('Memory Match', 1, -24, -31.4, 3);
  w.station('Count the Birds', 2, 20, 1.2, 3);
  w.spawn = [-0.5, 2.5];
  w.area = 'USJ 20';
  return w.finish();
}
