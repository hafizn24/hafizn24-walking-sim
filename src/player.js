import * as THREE from 'three';
import { clamp, damp } from './world/common.js';

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0, ...opts });
}

function part(parent, w, h, d, material, x, y, z, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

function ball(parent, radius, material, x, y, z, sx = 1, sy = 1, sz = 1, detail = 1) {
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, detail), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  parent.add(mesh);
  return mesh;
}

export function createAvatar() {
  const M = {
    skin: mat(0xe4ab84, { roughness: 0.82 }),
    skinShade: mat(0xc98f6c, { roughness: 0.85 }),
    jacket: mat(0xd39a3a, { roughness: 0.9 }),
    jacketDark: mat(0xb67f2d, { roughness: 0.9 }),
    shirt: mat(0xf4ead7, { roughness: 0.95 }),
    pants: mat(0x2f4158, { roughness: 0.92 }),
    pantsLight: mat(0x3b506b, { roughness: 0.92 }),
    boots: mat(0x6d4a33, { roughness: 0.9 }),
    sole: mat(0x3a2a21, { roughness: 0.95 }),
    hair: mat(0x4a2d22, { roughness: 0.95, flatShading: true }),
    hat: mat(0xe9d4a4, { roughness: 0.92, flatShading: true }),
    hatShade: mat(0xd4b983, { roughness: 0.92 }),
    ribbon: mat(0x2f655d, { roughness: 0.85 }),
    pack: mat(0xd8c09a, { roughness: 0.92 }),
    packDark: mat(0xb59a72, { roughness: 0.92 }),
    belt: mat(0x4b3428, { roughness: 0.9 }),
    red: mat(0xb9533f, { roughness: 0.9 }),
    lens: mat(0x2b3a40, { roughness: 0.35, metalness: 0.3 }),
  };

  const group = new THREE.Group();
  group.name = 'Explorer';
  group.scale.setScalar(0.9);

  const body = new THREE.Group();
  group.add(body);

  // ---- Legs --------------------------------------------------------------
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, 0.96, 0);
    body.add(hip);
    part(hip, 0.2, 0.44, 0.25, M.pants, 0, -0.215, 0);
    part(hip, 0.06, 0.2, 0.26, M.pantsLight, side * 0.075, -0.23, 0);
    const knee = new THREE.Group();
    knee.position.set(0, -0.43, 0);
    hip.add(knee);
    part(knee, 0.175, 0.4, 0.21, M.pants, 0, -0.2, 0);
    part(knee, 0.19, 0.1, 0.23, M.boots, 0, -0.37, 0.005);
    part(knee, 0.2, 0.16, 0.32, M.boots, 0, -0.43, 0.055);
    part(knee, 0.215, 0.045, 0.34, M.sole, 0, -0.515, 0.06);
    // Toe cap highlight
    part(knee, 0.17, 0.08, 0.05, M.packDark, 0, -0.44, 0.21);
    return { hip, knee };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // ---- Torso -------------------------------------------------------------
  part(body, 0.56, 0.56, 0.32, M.jacket, 0, 1.32, 0);
  part(body, 0.44, 0.2, 0.33, M.jacketDark, 0, 1.14, 0);
  part(body, 0.58, 0.085, 0.35, M.belt, 0, 1.035, 0);
  part(body, 0.1, 0.09, 0.05, mat(0xd7a547, { roughness: 0.4, metalness: 0.5 }), 0, 1.035, 0.175);
  // Shirt front
  part(body, 0.17, 0.44, 0.035, M.shirt, 0, 1.34, 0.168);
  // Lapels
  part(body, 0.1, 0.26, 0.035, M.shirt, -0.125, 1.49, 0.175, 0, 0, 0.3);
  part(body, 0.1, 0.26, 0.035, M.jacketDark, 0.125, 1.49, 0.175, 0, 0, -0.3);
  // Pockets
  part(body, 0.13, 0.1, 0.03, M.jacketDark, -0.17, 1.19, 0.168);
  part(body, 0.13, 0.1, 0.03, M.jacketDark, 0.17, 1.19, 0.168);
  // Shoulder shoulder pads
  ball(body, 0.12, M.jacket, -0.33, 1.53, 0, 1.05, 0.85, 1.05, 0);
  ball(body, 0.12, M.jacket, 0.33, 1.53, 0, 1.05, 0.85, 1.05, 0);

  // Backpack
  part(body, 0.43, 0.46, 0.2, M.pack, 0, 1.34, -0.25);
  part(body, 0.45, 0.15, 0.05, M.packDark, 0, 1.47, -0.355);
  part(body, 0.3, 0.17, 0.06, M.packDark, 0, 1.25, -0.36);
  part(body, 0.06, 0.5, 0.045, M.packDark, -0.205, 1.37, 0.17);
  part(body, 0.06, 0.5, 0.045, M.packDark, 0.205, 1.37, 0.17);
  part(body, 0.05, 0.075, 0.04, mat(0xd7a547, { roughness: 0.4, metalness: 0.5 }), -0.205, 1.2, 0.195);
  part(body, 0.05, 0.075, 0.04, mat(0xd7a547, { roughness: 0.4, metalness: 0.5 }), 0.205, 1.2, 0.195);
  // Rolled map and bedroll on the pack
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.4, 8), M.red);
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0.02, 1.635, -0.25);
  body.add(roll);
  part(body, 0.05, 0.08, 0.25, M.packDark, -0.14, 1.6, -0.25);
  part(body, 0.05, 0.08, 0.25, M.packDark, 0.16, 1.6, -0.25);

  // Camera on a neck strap
  part(body, 0.035, 0.24, 0.035, M.belt, -0.09, 1.53, 0.185, 0, 0, 0.16);
  part(body, 0.035, 0.24, 0.035, M.belt, 0.09, 1.53, 0.185, 0, 0, -0.16);
  part(body, 0.2, 0.13, 0.09, M.lens, 0, 1.38, 0.21);
  part(body, 0.13, 0.09, 0.05, M.packDark, 0, 1.4, 0.235);

  // ---- Arms --------------------------------------------------------------
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.37, 1.5, 0);
    shoulder.rotation.z = side * 0.1;
    body.add(shoulder);
    part(shoulder, 0.155, 0.33, 0.185, M.jacket, 0, -0.16, 0);
    part(shoulder, 0.165, 0.065, 0.195, M.jacketDark, 0, -0.33, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.33, 0);
    shoulder.add(elbow);
    part(elbow, 0.135, 0.27, 0.16, M.jacket, 0, -0.135, 0);
    part(elbow, 0.145, 0.07, 0.17, M.shirt, 0, -0.27, 0);
    ball(elbow, 0.078, M.skin, 0, -0.335, 0.012, 0.95, 1.08, 0.95, 1);
    return { shoulder, elbow };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // ---- Head --------------------------------------------------------------
  const head = new THREE.Group();
  head.position.set(0, 1.6, 0);
  body.add(head);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.13, 8), M.skinShade);
  neck.position.set(0, 0.045, 0);
  head.add(neck);
  ball(head, 0.205, M.skin, 0, 0.22, 0.015, 0.95, 1.04, 0.96, 1);
  // Ears
  ball(head, 0.045, M.skinShade, -0.196, 0.21, 0.0, 0.6, 1, 0.8, 0);
  ball(head, 0.045, M.skinShade, 0.196, 0.21, 0.0, 0.6, 1, 0.8, 0);
  // Hair cap and fringe
  ball(head, 0.218, M.hair, 0, 0.275, -0.03, 0.98, 0.82, 1.0, 1);
  part(head, 0.25, 0.075, 0.08, M.hair, 0.0, 0.305, 0.165, 0.2, 0, 0);
  part(head, 0.08, 0.12, 0.08, M.hair, -0.15, 0.245, 0.115, 0, 0, 0.25);
  // Sideburn tufts
  ball(head, 0.06, M.hair, -0.185, 0.2, 0.02, 0.5, 0.9, 0.8, 0);
  ball(head, 0.06, M.hair, 0.185, 0.2, 0.02, 0.5, 0.9, 0.8, 0);
  // Eyes and brows
  ball(head, 0.026, mat(0x2a2220, { roughness: 0.4 }), -0.075, 0.235, 0.2, 1, 1.15, 0.6, 0);
  ball(head, 0.026, mat(0x2a2220, { roughness: 0.4 }), 0.075, 0.235, 0.2, 1, 1.15, 0.6, 0);
  part(head, 0.065, 0.018, 0.025, M.hair, -0.075, 0.28, 0.2, 0, 0, -0.1);
  part(head, 0.065, 0.018, 0.025, M.hair, 0.075, 0.28, 0.2, 0, 0, 0.1);
  // Nose and smile
  ball(head, 0.035, M.skinShade, 0, 0.2, 0.218, 0.9, 1.0, 1.15, 0);
  part(head, 0.075, 0.016, 0.018, mat(0x9c5d4d, { roughness: 0.8 }), 0, 0.145, 0.2, 0, 0, 0);
  // Cheek blush
  ball(head, 0.038, mat(0xd98c7a, { roughness: 0.9 }), -0.125, 0.175, 0.175, 1.1, 0.65, 0.35, 0);
  ball(head, 0.038, mat(0xd98c7a, { roughness: 0.9 }), 0.125, 0.175, 0.175, 1.1, 0.65, 0.35, 0);

  // Straw hat
  const hat = new THREE.Group();
  hat.position.set(0, 0, 0);
  head.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.395, 0.035, 14), M.hat);
  brim.position.set(0, 0.375, -0.005);
  brim.rotation.x = -0.06;
  hat.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.25, 0.175, 12), M.hat);
  crown.position.set(0, 0.465, -0.008);
  crown.rotation.x = -0.06;
  hat.add(crown);
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.257, 0.262, 0.055, 12), M.ribbon);
  ribbon.position.set(0, 0.415, -0.003);
  ribbon.rotation.x = -0.06;
  hat.add(ribbon);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.215, 0.03, 12), M.hatShade);
  top.position.set(0, 0.557, -0.01);
  top.rotation.x = -0.06;
  hat.add(top);
  // A small hat pin (flower)
  ball(hat, 0.045, mat(0xf2ead6, { roughness: 0.85 }), 0.215, 0.44, 0.09, 1, 1, 0.55, 0);
  ball(hat, 0.025, mat(0xd9a441, { roughness: 0.5, metalness: 0.3 }), 0.222, 0.443, 0.115, 1, 1, 0.6, 0);

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // ---- Animation ---------------------------------------------------------
  const anim = { phase: 0, move: 0, run: 0, air: 0, land: 0, turn: 0 };
  function update(dt, state) {
    const speed = state.speed || 0;
    const running = state.running && speed > 0.6;
    const moving = speed > 0.15;
    const grounded = state.grounded !== false;
    const vy = state.vy || 0;
    anim.move = damp(anim.move, moving ? 1 : 0, 10, dt);
    anim.run = damp(anim.run, running ? 1 : 0, 8, dt);
    anim.air = damp(anim.air, grounded ? 0 : 1, 14, dt);
    anim.land = damp(anim.land, 0, 7, dt);
    if ((state.land || 0) > anim.land) anim.land = Math.min(1, state.land);
    anim.turn = damp(anim.turn, clamp((state.turn || 0) / 4.5, -1, 1), 8, dt);
    if (moving) {
      const rate = (running ? 13.2 : 9.2) * clamp(speed / (running ? 7.8 : 3.6), 0.42, 1.12);
      anim.phase += dt * rate;
    }
    const p = anim.phase;
    const m = anim.move;
    const r = anim.run;
    const a = anim.air;
    const land = anim.land;

    // ---- Legs: bent-knee walk, longer stride at a run ----
    const amp = (0.58 + r * 0.5) * m;
    let hL = -Math.sin(p) * amp;
    let hR = Math.sin(p) * amp;
    const kneeBase = 0.08 + r * 0.4;
    let kL = (kneeBase + Math.max(0, Math.cos(p)) * (0.55 + r * 0.8)) * m;
    let kR = (kneeBase + Math.max(0, Math.cos(p + Math.PI)) * (0.55 + r * 0.8)) * m;

    // ---- Air: tuck on the way up, reach for the ground on the way down ----
    const rise = clamp(vy / 4.5, -1, 1);
    const aUp = Math.max(0, rise);
    const aDown = Math.max(0, -rise);
    hL = hL * (1 - a) + (-0.72 * aUp - 0.18 * aDown) * a;
    hR = hR * (1 - a) + (0.46 * aUp + 0.34 * aDown) * a;
    kL = kL * (1 - a) + (1.15 * aUp + 0.38 * aDown) * a;
    kR = kR * (1 - a) + (0.52 * aUp + 0.26 * aDown) * a;

    // ---- Landing crouch ----
    hL -= 0.52 * land;
    hR -= 0.52 * land;
    kL += 1.05 * land;
    kR += 1.05 * land;
    legL.hip.rotation.x = hL;
    legR.hip.rotation.x = hR;
    legL.hip.position.y = legR.hip.position.y = 0.96 + 0.13 * land;
    legL.knee.rotation.x = kL;
    legR.knee.rotation.x = kR;
    legL.hip.rotation.z = 0.04 + r * 0.02 + land * 0.13;
    legR.hip.rotation.z = -(0.04 + r * 0.02 + land * 0.13);

    // ---- Arms: big swing, bent elbows, lifted in the air ----
    const armAmp = (0.46 + r * 0.78) * m;
    let armLX = Math.sin(p) * armAmp;
    let armRX = -Math.sin(p) * armAmp;
    armLX = armLX * (1 - a) + (-0.95 * aUp - 0.55 * aDown) * a;
    armRX = armRX * (1 - a) + (-0.95 * aUp - 0.42 * aDown) * a;
    const time = state.time || 0;
    const idle = (1 - m) * Math.sin(time * 1.6) * 0.03;
    armL.shoulder.rotation.x = armLX + idle - land * 0.3;
    armR.shoulder.rotation.x = armRX - idle * 0.8 - land * 0.3;
    armL.shoulder.rotation.z = 0.1 + r * 0.08 + a * 0.55 + land * 0.1;
    armR.shoulder.rotation.z = -(0.1 + r * 0.08 + a * 0.55 + land * 0.1);
    const elbow = (0.22 + r * 1.0) * m;
    const elbowAir = a * 0.5;
    armL.elbow.rotation.x = -elbow - Math.max(0, Math.sin(p)) * 0.26 * m * (1 - a) - elbowAir - land * 0.4;
    armR.elbow.rotation.x = -elbow - Math.max(0, -Math.sin(p)) * 0.26 * m * (1 - a) - elbowAir - land * 0.4;

    // ---- Body: bob, lean, torso twist and turn lean ----
    const bob = Math.abs(Math.sin(p)) * (0.035 + r * 0.055) * m * (1 - a);
    const breathe = (1 - m) * Math.sin(time * 1.7) * 0.008;
    body.position.y = bob + breathe + a * 0.03 - land * 0.13;
    body.position.z = 0;
    body.rotation.x = (0.03 + r * 0.12) * m + a * 0.02 + land * 0.17;
    body.rotation.y = Math.sin(p) * (0.08 + r * 0.12) * m * (1 - a) + anim.turn * 0.16;
    body.rotation.z = Math.sin(p) * 0.02 * m * (1 - a) - anim.turn * 0.14;

    // ---- Head: counter-lean and look around when idle ----
    head.rotation.x = -body.rotation.x * 0.7 + Math.sin(p * 2) * 0.018 * m - land * 0.06;
    head.rotation.y = (1 - m) * Math.sin(time * 0.5) * 0.16 - anim.turn * 0.22 - body.rotation.y * 0.6;
    head.rotation.z = -body.rotation.z * 0.6;
  }

  return { group, update };
}
