// Shared plants and furniture. Each takes the kit first, so placement code reads plainly.
const LEAF = [0x3f7a45, 0x4e8c4a, 0x2f6b45, 0x63994f];
const pick = (k, list) => list[Math.floor(k.rand() * list.length)];

export function palm(k, x, z, height = 6) {
  k.at(x, z, k.rand() * Math.PI * 2, () => {
    const lean = 0.5 + k.rand() * 0.7;
    const segments = 7;
    for (let i = 0; i < segments; i++) {
      const t = i / segments;
      k.cyl(i % 2 ? 0x8a6a48 : 0x7b5c3e, lean * t * t, (height / segments) * (i + 0.5), 0,
        0.24 - t * 0.09, height / segments + 0.08, 6, 0.85, 0, 0, (-2 * lean * t) / height);
    }
    const top = height + 0.05;
    for (let f = 0; f < 8; f++) {
      k.at(lean, 0, (f / 8) * Math.PI * 2 + k.rand() * 0.3, () => {
        const green = pick(k, LEAF);
        k.box(green, 0, top + 0.2, 0.55, 0.62, 0.05, 1.15, -0.35);
        k.box(green, 0, top + 0.18, 1.55, 0.52, 0.05, 1.05, 0.2);
        k.box(green, 0, top - 0.24, 2.4, 0.28, 0.04, 0.85, 0.72);
      });
    }
    for (let n = 0; n < 4; n++) k.ball(0x7a8b3a, lean + Math.cos(n * 1.7) * 0.25, top - 0.25, Math.sin(n * 1.7) * 0.25, 0.2);
  });
}

export function banana(k, x, z) {
  k.at(x, z, k.rand() * 6, () => {
    k.cyl(0x8aa35a, 0, 0.8, 0, 0.16, 1.6, 6, 0.7);
    for (let i = 0; i < 6; i++) {
      k.at(0, 0, i * 1.05, () => {
        k.box(pick(k, [0x6fa64a, 0x85b552]), 0, 1.85, 0.45, 0.6, 0.04, 0.9, -0.55);
        k.box(0x6fa64a, 0, 1.9, 1.15, 0.45, 0.04, 0.6, 0.45);
      });
    }
    k.ball(0xd9b43b, 0.22, 1.35, 0.1, 0.14, 0.26, 0.14);
  });
}

export function tree(k, x, z, size = 1, fruit = null) {
  k.at(x, z, k.rand() * 6, () => {
    k.cyl(0x73523a, 0, 1.1 * size, 0, 0.28 * size, 2.2 * size, 6, 0.65);
    k.cyl(0x73523a, 0.35 * size, 2 * size, 0, 0.1 * size, 1.3 * size, 5, 0.7, 0, 0, -0.7);
    const leaf = pick(k, LEAF);
    const blobs = [[0, 3, 0, 1.6], [1.1, 2.7, 0.3, 1.05], [-1, 2.8, -0.2, 1.15], [0.1, 2.6, 1, 0.95], [0, 3.9, -0.2, 1]];
    blobs.forEach(([bx, by, bz, r], i) => k.ball(i % 2 ? leaf : pick(k, LEAF), bx * size, by * size, bz * size, r * size, r * size * 0.82, r * size));
    if (fruit) {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        k.ball(fruit, Math.cos(a) * 1.5 * size, (2.4 + (i % 4) * 0.4) * size, Math.sin(a) * 1.3 * size, 0.17 * size);
      }
    }
  });
}

export function bush(k, x, z, flower = null, size = 1) {
  k.ball(pick(k, LEAF), x, 0.35 * size, z, 0.6 * size, 0.48 * size, 0.6 * size);
  k.ball(pick(k, LEAF), x + 0.4 * size, 0.26 * size, z + 0.15 * size, 0.38 * size);
  if (flower) {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.9 + x;
      k.ball(flower, x + Math.cos(a) * 0.42 * size, (0.55 + (i % 2) * 0.17) * size, z + Math.sin(a) * 0.42 * size, 0.11 * size);
    }
  }
}

export function grass(k, x, z, color = 0x6f9f55) {
  for (let i = 0; i < 3; i++) {
    k.cone(color, x + (i - 1) * 0.13, 0.17, z + (i % 2) * 0.1, 0.07, 0.3 + k.rand() * 0.18, 3, k.rand() * 3);
  }
}

export function rock(k, x, z, size = 0.5) {
  k.ball(0x9a978b, x, size * 0.4, z, size, size * 0.65, size * 0.85);
}

export function bench(k, x, z, ry = 0, wood = 0x8b5e3c) {
  k.at(x, z, ry, () => {
    for (const dz of [-0.17, 0.02, 0.21]) k.box(wood, 0, 0.5, dz, 1.8, 0.08, 0.16);
    for (const y of [0.76, 0.98]) k.box(wood, 0, y, -0.32, 1.8, 0.15, 0.07, -0.12);
    for (const dx of [-0.75, 0.75]) {
      k.box(0x4d3424, dx, 0.25, 0, 0.1, 0.5, 0.46);
      k.box(0x4d3424, dx, 0.72, -0.31, 0.1, 0.65, 0.08, -0.12);
    }
  });
}

/** Lamp post. Returns the lamp height so a glow can be attached. */
export function lamp(k, x, z, metal = 0x4d3424) {
  k.cyl(metal, x, 0.95, z, 0.07, 1.9, 6);
  k.box(0xffe2a0, x, 2.04, z, 0.24, 0.28, 0.24);
  k.cone(metal, x, 2.3, z, 0.26, 0.22, 4, Math.PI / 4);
  return 2.04;
}
