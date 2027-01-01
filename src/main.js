import * as THREE from 'three';
import { Soundscape } from './audio.js';
import { createAvatar } from './player.js';
import { clamp, damp } from './world/common.js';
import './style.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/600.css';
import '@fontsource/cormorant-garamond/300-italic.css';

// ---------- Globals ----------
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdfe8dc);
scene.fog = new THREE.Fog(0xdfe8dc, 40, 110);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);

// Lights
const hemi = new THREE.HemisphereLight(0xffffff, 0x6b8e6b, 0.7);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 1.1);
sun.position.set(30, 50, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 120;
sun.shadow.camera.left = -60;
sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60;
sun.shadow.camera.bottom = -60;
scene.add(sun);

// ---------- State ----------
const state = {
  mode: 'intro', // intro | playing | paused | minigame
  world: 'village',
  time: 0,
  player: { pos: new THREE.Vector3(0, 0, 0), vel: new THREE.Vector3(), yaw: 0, grounded: true, vy: 0, running: false },
  keys: {},
  joy: { x: 0, y: 0, active: false },
  cameraAngle: Math.PI, // azimuth around player
  cameraPitch: 0.35,
  dragging: false,
  lastDrag: null,
  found: 0,
  totalPlaces: 8,
  distance: 0,
  places: [],
  colliders: [],
  stations: [],
  bounds: 60,
  lastFootstep: 0,
  sound: new Soundscape(),
  worldGroup: null,
  avatar: null,
  animState: { speed: 0, running: false, grounded: true, vy: 0, turn: 0, time: 0, land: 0 },
  landTimer: 0,
};

// ---------- Avatar ----------
const avatarObj = createAvatar();
state.avatar = avatarObj;
scene.add(avatarObj.group);

// ---------- World builders ----------
function clearWorld() {
  if (state.worldGroup) {
    scene.remove(state.worldGroup);
    state.worldGroup.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
        else o.material.dispose();
      }
    });
  }
  state.worldGroup = new THREE.Group();
  scene.add(state.worldGroup);
  state.colliders = [];
  state.places = [];
  state.stations = [];
}

function addCollider(cx, cz, hw, hd, minY = 0, maxY = 3) {
  state.colliders.push({ cx, cz, hw, hd, minY, maxY });
}

function addPlace(name, x, z, radius = 4) {
  state.places.push({ name, pos: new THREE.Vector3(x, 0, z), radius, found: false });
}

function addStation(name, gameId, x, z, radius = 3) {
  state.stations.push({ name, gameId, pos: new THREE.Vector3(x, 0, z), radius });
}

function box(w, h, d, color, x, y, z, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: opts.roughness ?? 0.85, metalness: 0 }));
  m.position.set(x, y, z);
  if (opts.rotY) m.rotation.y = opts.rotY;
  m.castShadow = true;
  m.receiveShadow = true;
  state.worldGroup.add(m);
  return m;
}

function cyl(r, h, color, x, y, z, segs = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, segs), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  state.worldGroup.add(m);
  return m;
}

function tree(x, z, trunk = 0.25, height = 4, leafColor = 0x4a7a4a) {
  cyl(trunk, height, 0x6b4a2f, x, height / 2, z, 6);
  const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(height * 0.55, 1), new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.9, flatShading: true }));
  leaves.position.set(x, height + 0.5, z);
  leaves.castShadow = true;
  state.worldGroup.add(leaves);
}

function buildVillage() {
  clearWorld();
  state.bounds = 55;
  // Ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x7fa872, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  state.worldGroup.add(ground);
  // River
  const river = new THREE.Mesh(new THREE.PlaneGeometry(120, 14), new THREE.MeshStandardMaterial({ color: 0x4a7fb5, roughness: 0.4, metalness: 0.1 }));
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.02, -18);
  state.worldGroup.add(river);
  // Path
  const path = new THREE.Mesh(new THREE.PlaneGeometry(4, 100), new THREE.MeshStandardMaterial({ color: 0xc9b89a, roughness: 0.9 }));
  path.rotation.x = -Math.PI / 2;
  path.position.y = 0.01;
  state.worldGroup.add(path);

  // Houses
  const housePositions = [[-12, 8], [12, 6], [-18, -6], [16, -8], [-8, 20], [8, 22]];
  housePositions.forEach(([x, z]) => {
    box(6, 3.5, 5, 0xd9c9a8, x, 1.75, z);
    box(6.4, 0.3, 5.4, 0x8a4a3a, x, 3.65, z);
    // roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0x8a4a3a, roughness: 0.9 }));
    roof.position.set(x, 4.75, z);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    state.worldGroup.add(roof);
    addCollider(x, z, 3.4, 2.9);
  });

  // Trees
  const treeSpots = [[-25, 15], [-28, -10], [26, 12], [24, -14], [-6, -14], [6, -16], [-30, 25], [30, 25], [-20, 30], [20, 30]];
  treeSpots.forEach(([x, z]) => tree(x, z));

  // Benches
  [[-4, 12], [4, 12], [-4, -12], [4, -12]].forEach(([x, z]) => {
    box(1.6, 0.15, 0.5, 0x6b4a2f, x, 0.45, z);
    box(1.6, 0.6, 0.1, 0x6b4a2f, x, 0.75, z - 0.2);
    addCollider(x, z, 0.9, 0.35);
  });

  // Well
  cyl(1.2, 0.9, 0x9a8a7a, 0, 0.45, 16);
  addCollider(0, 16, 1.3, 1.3);

  // Places (8)
  addPlace('The Village Lane', 0, 0, 5);
  addPlace('River Bend', 0, -18, 6);
  addPlace('Paddy Field', -22, -4, 6);
  addPlace('Fruit Grove', 22, 4, 6);
  addPlace('The Old Well', 0, 16, 4);
  addPlace('Verandah', -4, 12, 4);
  addPlace('Bridge', 0, -30, 5);
  addPlace('Dusk Point', 28, 28, 5);

  // Bridge
  box(4, 0.3, 12, 0x8a7a6a, 0, 0.15, -30);

  // Stations (mini games)
  addStation('Fruit Catch', 0, 18, 10);
  addStation('Memory Match', 1, -18, 10);
  addStation('Count the Birds', 2, -10, -24);
}

function buildEstate() {
  clearWorld();
  state.bounds = 55;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x8fb88f, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  state.worldGroup.add(ground);
  // Pool
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshStandardMaterial({ color: 0x4a9fb5, roughness: 0.3, metalness: 0.2 }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.02, 14);
  state.worldGroup.add(pool);
  box(18, 0.4, 10, 0xc9c0b0, 0, 0.2, 14); // pool deck
  // Mansion
  box(18, 6, 12, 0xe8dcc8, 0, 3, -22);
  box(20, 0.6, 14, 0x8a4a3a, 0, 6.3, -22);
  // columns
  for (let i = -2; i <= 2; i++) box(0.6, 5.5, 0.6, 0xf0e8d8, i * 3.5, 2.75, -16);
  addCollider(0, -22, 9.5, 6.5);
  // Maze (simple walls)
  const mazeWalls = [
    [-10, 0, 0.3, 8, 0], [10, 0, 0.3, 8, 0],
    [0, -6, 8, 0.3, 0], [0, 6, 8, 0.3, 0],
    [-5, 2, 0.3, 4, 0], [5, -2, 0.3, 4, 0],
  ];
  mazeWalls.forEach(([x, z, w, d]) => { box(w, 2.2, d, 0x9a8a6a, x, 1.1, z); addCollider(x, z, w / 2 + 0.2, d / 2 + 0.2); });
  // Gardens
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    tree(Math.cos(a) * 22, Math.sin(a) * 22, 0.2, 3.5, 0x5a8a5a);
  }
  // Places
  addPlace('Mansion Steps', 0, -16, 5);
  addPlace('The Pool', 0, 14, 5);
  addPlace('Garden Maze', 0, 0, 5);
  addPlace('East Garden', 22, 0, 6);
  addPlace('West Garden', -22, 0, 6);
  addPlace('Fountain', 12, 22, 4);
  addPlace('Rose Walk', -12, 22, 4);
  addPlace('The Gate', 0, 38, 5);
  // Gate
  box(12, 3, 0.6, 0x6b4a2f, 0, 1.5, 38);
  addCollider(0, 38, 6.2, 0.4);
  // Stations
  addStation('Fruit Catch', 0, 10, 24);
  addStation('Memory Match', 1, -10, 24);
  addStation('Count the Birds', 2, 0, -8);
  // Fountain
  cyl(1.6, 0.6, 0x9a8a7a, 12, 0.3, 22);
}

function buildWorld(name) {
  state.world = name;
  clearWorld();
  if (name === 'estate') buildEstate(); else buildVillage();
  // spawn
  state.player.pos.set(0, 0, 6);
  state.player.vel.set(0, 0, 0);
  state.player.vy = 0;
  state.player.grounded = true;
  state.found = 0;
  state.distance = 0;
  state.places.forEach((p) => (p.found = false));
  updatePlaceCount();
  // zone name
  const zone = document.getElementById('zoneName');
  if (zone) zone.textContent = name === 'estate' ? 'Mansion Estate' : 'Kampung Melur';
  const title = document.getElementById('introTitle');
  // no-op
}

// ---------- Collisions ----------
function resolveCollisions(pos) {
  const r = 0.45;
  for (const c of state.colliders) {
    if (pos.y < c.minY || pos.y > c.maxY) continue; // only block lower body
    const dx = pos.x - c.cx;
    const dz = pos.z - c.cz;
    const ox = c.hw + r - Math.abs(dx);
    const oz = c.hd + r - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) pos.x += dx > 0 ? ox : -ox;
      else pos.z += dz > 0 ? oz : -oz;
    }
  }
}

// ---------- Input ----------
window.addEventListener('keydown', (e) => {
  state.keys[e.code] = true;
  if (e.key && e.key.length === 1) state.keys['Key' + e.key.toUpperCase()] = true;
  if (e.code === 'Escape' || e.key === 'Escape') {
    if (state.mode === 'playing') pauseGame();
    else if (state.mode === 'paused') resumeGame();
  }
  if (e.code === 'KeyE' && state.mode === 'playing') tryStation();
  if (e.code === 'Space' && state.mode === 'playing') jump();
});
window.addEventListener('keyup', (e) => {
  state.keys[e.code] = false;
  if (e.key && e.key.length === 1) state.keys['Key' + e.key.toUpperCase()] = false;
});

// Mouse drag to look
canvas.addEventListener('mousedown', (e) => { state.dragging = true; state.lastDrag = { x: e.clientX, y: e.clientY }; });
window.addEventListener('mouseup', () => { state.dragging = false; state.lastDrag = null; });
window.addEventListener('mousemove', (e) => {
  if (!state.dragging || !state.lastDrag) return;
  const dx = e.clientX - state.lastDrag.x;
  state.cameraAngle -= dx * 0.005;
  state.lastDrag = { x: e.clientX, y: e.clientY };
});
// touch drag
canvas.addEventListener('touchstart', (e) => {
  if (e.touches.length === 1) {
    state.dragging = true;
    state.lastDrag = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }
}, { passive: true });
canvas.addEventListener('touchmove', (e) => {
  if (state.dragging && e.touches.length === 1 && state.lastDrag) {
    const dx = e.touches[0].clientX - state.lastDrag.x;
    state.cameraAngle -= dx * 0.005;
    state.lastDrag = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }
}, { passive: true });
canvas.addEventListener('touchend', () => { state.dragging = false; state.lastDrag = null; });

// Joystick
const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');
let joyTouchId = null;
function joyStart(e) {
  const t = e.changedTouches ? e.changedTouches[0] : e;
  joyTouchId = t.identifier ?? null;
  state.joy.active = true;
  joyMove(e);
}
function joyMove(e) {
  const t = e.changedTouches ? [...e.changedTouches].find((x) => x.identifier === joyTouchId) || e.changedTouches[0] : e;
  const rect = joystick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = t.clientX - cx;
  let dy = t.clientY - cy;
  const max = rect.width / 2 - 8;
  const len = Math.hypot(dx, dy);
  if (len > max) { dx = dx * max / len; dy = dy * max / len; }
  stick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  state.joy.x = dx / max;
  state.joy.y = dy / max;
}
function joyEnd() {
  state.joy.active = false;
  state.joy.x = 0;
  state.joy.y = 0;
  stick.style.transform = 'translate(-50%, -50%)';
}
if (joystick) {
  joystick.addEventListener('touchstart', joyStart, { passive: true });
  joystick.addEventListener('touchmove', joyMove, { passive: true });
  joystick.addEventListener('touchend', joyEnd, { passive: true });
  joystick.addEventListener('mousedown', joyStart);
  window.addEventListener('mousemove', (e) => { if (state.joy.active) joyMove(e); });
  window.addEventListener('mouseup', () => { if (state.joy.active) joyEnd(); });
}

// Touch buttons
document.getElementById('jumpBtn')?.addEventListener('click', () => { if (state.mode === 'playing') jump(); });
document.getElementById('runBtn')?.addEventListener('click', (e) => {
  state.player.running = !state.player.running;
  e.currentTarget.setAttribute('aria-pressed', state.player.running);
});
document.getElementById('pauseBtn')?.addEventListener('click', () => {
  if (state.mode === 'playing') pauseGame();
  else if (state.mode === 'paused') resumeGame();
});

// ---------- Game flow ----------
function startGame() {
  state.sound.start();
  state.mode = 'playing';
  document.body.dataset.state = 'playing';
  document.getElementById('overlay').hidden = true;
  const hud = document.getElementById('hud');
  hud.hidden = false; hud.removeAttribute('aria-hidden');
  const touchUI = document.getElementById('touchUI');
  if (isTouch()) { touchUI.hidden = false; touchUI.removeAttribute('aria-hidden'); }
  buildWorld(state.world);
  state.cameraAngle = Math.PI;
}

function pauseGame() {
  state.mode = 'paused';
  document.getElementById('overlay').hidden = false;
  document.getElementById('introPanel').hidden = true;
  document.getElementById('pausePanel').hidden = false;
  // update stats
  document.getElementById('pauseFound').textContent = state.found;
  document.getElementById('pauseDistance').textContent = (state.distance / 1000).toFixed(2);
}

function resumeGame() {
  state.mode = 'playing';
  document.getElementById('overlay').hidden = true;
  document.getElementById('introPanel').hidden = false;
  document.getElementById('pausePanel').hidden = true;
}

function returnToIntro() {
  state.mode = 'intro';
  document.body.dataset.state = 'intro';
  document.getElementById('overlay').hidden = false;
  document.getElementById('introPanel').hidden = false;
  document.getElementById('pausePanel').hidden = true;
  const hud = document.getElementById('hud');
  hud.hidden = true; hud.setAttribute('aria-hidden', 'true');
  const touchUI = document.getElementById('touchUI');
  touchUI.hidden = true; touchUI.setAttribute('aria-hidden', 'true');
}

function isTouch() {
  return ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
}

function jump() {
  if (!state.player.grounded) return;
  state.player.vy = 6.2;
  state.player.grounded = false;
  state.landTimer = 0;
}

function tryStation() {
  const p = state.player.pos;
  for (const s of state.stations) {
    const d = Math.hypot(p.x - s.pos.x, p.z - s.pos.z);
    if (d < s.radius) { openMiniGame(s.gameId, s.name); return; }
  }
}

// ---------- Movement update ----------
function updatePlayer(dt) {
  const pl = state.player;
  // input
  let ix = 0, iz = 0;
  if (state.keys['KeyW'] || state.keys['ArrowUp']) iz -= 1;
  if (state.keys['KeyS'] || state.keys['ArrowDown']) iz += 1;
  if (state.keys['KeyA'] || state.keys['ArrowLeft']) ix -= 1;
  if (state.keys['KeyD'] || state.keys['ArrowRight']) ix += 1;
  if (state.joy.active) {
    ix += state.joy.x;
    iz += state.joy.y;
  }
  const len = Math.hypot(ix, iz);
  if (len > 1) { ix /= len; iz /= len; }

  // running toggle via shift
  if (state.keys['ShiftLeft'] || state.keys['ShiftRight']) pl.running = true;
  else if (!state.joy.active) pl.running = false;

  const targetSpeed = pl.running ? 7.8 : 3.6;
  const moving = len > 0.15;
  // desired velocity in world space based on camera yaw
  const yaw = state.cameraAngle;
  const wx = ix * Math.cos(yaw) + iz * Math.sin(yaw);
  const wz = -ix * Math.sin(yaw) + iz * Math.cos(yaw);

  const accel = moving ? 18 : 12;
  pl.vel.x = damp(pl.vel.x, moving ? wx * targetSpeed : 0, accel, dt);
  pl.vel.z = damp(pl.vel.z, moving ? wz * targetSpeed : 0, accel, dt);

  // gravity
  if (!pl.grounded) {
    pl.vy -= 16 * dt;
  }
  pl.pos.y += pl.vy * dt;
  if (pl.pos.y <= 0) {
    if (!pl.grounded && pl.vy < -2) {
      state.landTimer = clamp((-pl.vy) / 8, 0, 1);
    }
    pl.pos.y = 0;
    pl.vy = 0;
    pl.grounded = true;
  }

  // horizontal move with collisions
  const prevX = pl.pos.x, prevZ = pl.pos.z;
  pl.pos.x += pl.vel.x * dt;
  resolveCollisions(pl.pos);
  pl.pos.z += pl.vel.z * dt;
  resolveCollisions(pl.pos);

  // bounds
  pl.pos.x = clamp(pl.pos.x, -state.bounds, state.bounds);
  pl.pos.z = clamp(pl.pos.z, -state.bounds, state.bounds);

  // distance
  const moved = Math.hypot(pl.pos.x - prevX, pl.pos.z - prevZ);
  state.distance += moved;

  // turn for avatar
  const speed = Math.hypot(pl.vel.x, pl.vel.z);
  let turn = 0;
  if (moving) turn = Math.atan2(pl.vel.x, pl.vel.z);
  // avatar yaw follows movement direction smoothly
  if (moving) {
    const targetYaw = Math.atan2(pl.vel.x, pl.vel.z);
    pl.yaw = dampAngle(pl.yaw, targetYaw, 10, dt);
  }

  // footstep sound
  state.lastFootstep -= dt;
  if (moving && pl.grounded && state.lastFootstep <= 0) {
    state.sound.footstep(pl.running);
    state.lastFootstep = pl.running ? 0.32 : 0.46;
  }

  // land timer decay
  state.landTimer = damp(state.landTimer, 0, 7, dt);

  // update avatar transform
  avatarObj.group.position.set(pl.pos.x, pl.pos.y + 0.04, pl.pos.z);
  avatarObj.group.rotation.y = pl.yaw;

  // anim state
  state.animState.speed = speed;
  state.animState.running = pl.running && speed > 0.6;
  state.animState.grounded = pl.grounded;
  state.animState.vy = pl.vy;
  state.animState.turn = 0;
  state.animState.time = state.time;
  state.animState.land = state.landTimer;
  avatarObj.update(dt, state.animState);

  // places
  for (const place of state.places) {
    if (place.found) continue;
    const d = Math.hypot(pl.pos.x - place.pos.x, pl.pos.z - place.pos.z);
    if (d < place.radius) {
      place.found = true;
      state.found++;
      showToast('New place', place.name, `${state.found} / ${state.totalPlaces}`);
      updatePlaceCount();
    }
  }

  // station prompt
  let nearStation = null;
  for (const s of state.stations) {
    const d = Math.hypot(pl.pos.x - s.pos.x, pl.pos.z - s.pos.z);
    if (d < s.radius) { nearStation = s; break; }
  }
  const prompt = document.getElementById('stationPrompt');
  if (nearStation) {
    prompt.hidden = false;
    document.getElementById('stationPromptName').textContent = nearStation.name;
    state._nearStation = nearStation;
  } else {
    prompt.hidden = true;
    state._nearStation = null;
  }
}

function dampAngle(a, b, lambda, dt) {
  // shortest path
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * (1 - Math.exp(-lambda * dt));
}

// ---------- Camera ----------
function updateCamera() {
  const pl = state.player.pos;
  const dist = 7;
  const pitch = state.cameraPitch;
  const az = state.cameraAngle;
  const x = pl.x + Math.sin(az) * Math.cos(pitch) * dist;
  const y = pl.y + 2.2 + Math.sin(pitch) * dist;
  const z = pl.z + Math.cos(az) * Math.cos(pitch) * dist;
  camera.position.lerp(new THREE.Vector3(x, y, z), 0.12);
  camera.lookAt(pl.x, pl.y + 1.3, pl.z);
}

// ---------- HUD / minimap ----------
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

function updateHUD() {
  document.getElementById('foundCount').textContent = `${state.found} / ${state.totalPlaces}`;
  const pace = document.getElementById('paceLabel');
  const speed = Math.hypot(state.player.vel.x, state.player.vel.z);
  if (speed < 0.2) pace.textContent = 'Still';
  else if (state.player.running) pace.textContent = 'Running';
  else pace.textContent = 'Walking';
  document.getElementById('distance').textContent = (state.distance / 1000).toFixed(2) + ' km';
  // zone name already set
}

function updatePlaceCount() {
  const el = document.getElementById('placeCount');
  if (el) el.textContent = `${state.totalPlaces} places`;
}

let toastTimer = null;
function showToast(kicker, place, count) {
  const toast = document.getElementById('toast');
  document.getElementById('toastKicker').textContent = kicker;
  document.getElementById('toastPlace').textContent = place;
  document.getElementById('toastCount').textContent = count;
  toast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function drawMinimap() {
  if (!minimapCtx) return;
  const c = minimapCanvas;
  const ctx = minimapCtx;
  ctx.clearRect(0, 0, c.width, c.height);
  const scale = c.width / (state.bounds * 2);
  const cx = c.width / 2, cy = c.height / 2;
  // bg
  ctx.fillStyle = '#e8f0e4';
  ctx.fillRect(0, 0, c.width, c.height);
  // places
  for (const place of state.places) {
    const px = cx + place.pos.x * scale;
    const py = cy + place.pos.z * scale;
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fillStyle = place.found ? '#2f655d' : '#b9533f';
    ctx.fill();
  }
  // player
  const pl = state.player.pos;
  const px = cx + pl.x * scale;
  const py = cy + pl.z * scale;
  ctx.beginPath();
  ctx.arc(px, py, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#2a3a2e';
  ctx.fill();
  // direction
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + Math.sin(state.player.yaw) * 10, py + Math.cos(state.player.yaw) * 10);
  ctx.strokeStyle = '#2a3a2e';
  ctx.lineWidth = 2;
  ctx.stroke();
}

// ---------- Mini games ----------
const miniOverlay = document.getElementById('miniOverlay');
const miniStage = document.getElementById('miniStage');
let currentGameCleanup = null;

function openMiniGame(gameId, name) {
  state.mode = 'minigame';
  state.sound.resume();
  miniOverlay.hidden = false;
  document.getElementById('miniKicker').textContent = 'Mini game';
  document.getElementById('miniTitle').textContent = name;
  document.getElementById('miniDesc').textContent = gameDesc(gameId);
  document.getElementById('miniMsg').textContent = '';
  document.getElementById('miniActionBtn').hidden = true;
  miniStage.innerHTML = '';
  if (currentGameCleanup) { currentGameCleanup(); currentGameCleanup = null; }
  const cleanup = gameFactories[gameId](miniStage);
  currentGameCleanup = cleanup;
}

function closeMiniGame() {
  if (currentGameCleanup) { currentGameCleanup(); currentGameCleanup = null; }
  miniOverlay.hidden = true;
  miniStage.innerHTML = '';
  state.mode = 'playing';
}

document.getElementById('miniClose').addEventListener('click', closeMiniGame);

function gameDesc(id) {
  return ['Catch 5 falling fruits. Miss 3 and you lose.',
          'Match all pairs. Win within 12 moves.',
          'Count the birds you see.'][id] || '';
}

const gameFactories = [
  // 0: Fruit catch
  (stage) => {
    let caught = 0, missed = 0, running = true;
    const info = document.createElement('div');
    info.style.cssText = 'display:flex;justify-content:space-between;margin-bottom:8px;font-size:13px;';
    info.innerHTML = '<span>Caught: <b id="fc">0</b>/5</span><span>Missed: <b id="fm">0</b>/3</span><span>Time: <b id="ft">15</b>s</span>';
    stage.appendChild(info);
    const area = document.createElement('div');
    area.style.cssText = 'position:relative;width:100%;height:260px;background:linear-gradient(180deg,#dfe8dc,#a8c8a0);border-radius:12px;overflow:hidden;cursor:crosshair;';
    stage.appendChild(area);

    let timeLeft = 15;
    const timer = setInterval(() => {
      if (!running) return;
      timeLeft -= 1;
      const t = document.getElementById('ft');
      if (t) t.textContent = timeLeft;
      if (timeLeft <= 0) { running = false; endGame(caught >= 5 ? 'win' : 'lose'); }
    }, 1000);

    function spawnFruit() {
      if (!running) return;
      const f = document.createElement('div');
      f.textContent = '🍎';
      f.style.cssText = 'position:absolute;font-size:28px;left:' + (Math.random() * 85 + 5) + '%;top:-30px;user-select:none;';
      area.appendChild(f);
      let y = -30;
      const speed = 2 + Math.random() * 2;
      const iv = setInterval(() => {
        if (!running) { clearInterval(iv); f.remove(); return; }
        y += speed;
        f.style.top = y + 'px';
        if (y > 270) {
          clearInterval(iv);
          f.remove();
          missed++;
          const m = document.getElementById('fm');
          if (m) m.textContent = missed;
          if (missed >= 3) { running = false; endGame('lose'); }
        }
      }, 40);
      f.addEventListener('click', () => {
        if (!running) return;
        caught++;
        const c = document.getElementById('fc');
        if (c) c.textContent = caught;
        f.remove();
        clearInterval(iv);
        if (caught >= 5) { running = false; endGame('win'); }
      });
    }
    const spawner = setInterval(() => { if (running) spawnFruit(); }, 900);
    spawnFruit();

    const actionBtn = document.getElementById('miniActionBtn');
    function endGame(result) {
      clearInterval(spawner);
      clearInterval(timer);
      const msg = document.getElementById('miniMsg');
      if (result === 'win') msg.textContent = 'You win! Caught 5 fruits.';
      else msg.textContent = missed >= 3 ? 'Too many missed. Try again.' : 'Time up. Try again.';
      actionBtn.hidden = false;
      actionBtn.textContent = 'Replay';
      actionBtn.onclick = () => { closeMiniGame(); openMiniGame(0, 'Fruit Catch'); };
    }

    return () => { running = false; clearInterval(spawner); clearInterval(timer); };
  },
  // 1: Memory match
  (stage) => {
    const symbols = ['🌸', '🌸', '🍂', '🍂', '🐦', '🐦', '🌙', '🌙'];
    // shuffle
    const cards = symbols.slice().sort(() => Math.random() - 0.5);
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px;';
    stage.appendChild(grid);
    let flipped = [], matched = 0, moves = 0, lock = false;
    const info = document.createElement('div');
    info.style.cssText = 'margin-bottom:8px;font-size:13px;';
    info.innerHTML = 'Moves: <b id="mm">0</b>/12';
    stage.insertBefore(info, grid);

    cards.forEach((sym, i) => {
      const card = document.createElement('button');
      card.style.cssText = 'height:60px;font-size:26px;border:1px solid #c9b89a;border-radius:10px;background:#fff;cursor:pointer;';
      card.textContent = '';
      card.dataset.sym = sym;
      card.dataset.idx = i;
      card.addEventListener('click', () => {
        if (lock || card.classList.contains('matched') || flipped.includes(card)) return;
        card.textContent = sym;
        flipped.push(card);
        if (flipped.length === 2) {
          moves++;
          const m = document.getElementById('mm');
          if (m) m.textContent = moves;
          lock = true;
          setTimeout(() => {
            if (flipped[0].dataset.sym === flipped[1].dataset.sym) {
              flipped.forEach((c) => { c.classList.add('matched'); c.style.background = '#dfe8dc'; });
              matched += 2;
              if (matched === cards.length) endGame('win');
            } else {
              flipped.forEach((c) => { c.textContent = ''; });
            }
            flipped = [];
            lock = false;
            if (moves >= 12 && matched < cards.length) endGame('lose');
          }, 600);
        }
      });
      grid.appendChild(card);
    });

    const actionBtn = document.getElementById('miniActionBtn');
    function endGame(result) {
      const msg = document.getElementById('miniMsg');
      if (result === 'win') msg.textContent = 'You win! All pairs matched.';
      else msg.textContent = 'Out of moves. Try again.';
      actionBtn.hidden = false;
      actionBtn.textContent = 'Replay';
      actionBtn.onclick = () => { closeMiniGame(); openMiniGame(1, 'Memory Match'); };
    }
    return () => {};
  },
  // 2: Count the birds
  (stage) => {
    const area = document.createElement('div');
    area.style.cssText = 'position:relative;width:100%;height:200px;background:linear-gradient(180deg,#dfe8dc,#a8c8a0);border-radius:12px;overflow:hidden;margin-bottom:10px;';
    stage.appendChild(area);
    const count = 3 + Math.floor(Math.random() * 5);
    for (let i = 0; i < count; i++) {
      const b = document.createElement('div');
      b.textContent = '🐦';
      b.style.cssText = `position:absolute;font-size:24px;left:${Math.random()*85+5}%;top:${Math.random()*70+10}%;`;
      area.appendChild(b);
    }
    const q = document.createElement('div');
    q.style.cssText = 'margin:10px 0;font-size:14px;';
    q.textContent = 'How many birds did you see?';
    stage.appendChild(q);
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.style.cssText = 'padding:8px;border-radius:8px;border:1px solid #c9b89a;width:80px;';
    stage.appendChild(input);
    const btn = document.createElement('button');
    btn.className = 'btn-primary';
    btn.textContent = 'Check';
    btn.style.marginLeft = '8px';
    stage.appendChild(btn);
    btn.addEventListener('click', () => {
      const val = parseInt(input.value, 10);
      const msg = document.getElementById('miniMsg');
      const actionBtn = document.getElementById('miniActionBtn');
      if (val === count) {
        msg.textContent = `Correct! There were ${count} birds.`;
      } else {
        msg.textContent = `Not quite. There were ${count} birds.`;
      }
      actionBtn.hidden = false;
      actionBtn.textContent = 'Replay';
      actionBtn.onclick = () => { closeMiniGame(); openMiniGame(2, 'Count the Birds'); };
    });
    return () => {};
  },
];

// ---------- Station prompt click ----------
document.getElementById('stationPrompt').addEventListener('click', () => {
  if (state._nearStation) tryStation();
});

// ---------- Intro world pick ----------
document.querySelectorAll('.world-card').forEach((card) => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.world-card').forEach((c) => { c.classList.remove('is-selected'); c.setAttribute('aria-pressed', 'false'); });
    card.classList.add('is-selected');
    card.setAttribute('aria-pressed', 'true');
    state.world = card.dataset.world;
  });
});

document.getElementById('startBtn').addEventListener('click', startGame);

document.getElementById('resumeBtn').addEventListener('click', resumeGame);
document.getElementById('freeBtn').addEventListener('click', () => {
  // toggle drag hint
  const h = document.getElementById('dragHint');
  h.hidden = !h.hidden;
});
document.getElementById('changePlaceBtn').addEventListener('click', () => {
  returnToIntro();
});

// Sound toggle
const soundToggle = document.getElementById('soundToggle');
soundToggle.addEventListener('click', () => {
  state.sound.setEnabled(!state.sound.enabled);
  soundToggle.setAttribute('aria-pressed', state.sound.enabled);
  document.getElementById('soundLabel').textContent = state.sound.enabled ? 'Sound' : 'Muted';
});

// Rotate gate
const rotateBtn = document.getElementById('rotateBtn');
rotateBtn?.addEventListener('click', async () => {
  try { await document.documentElement.requestFullscreen(); } catch (e) {}
});

function checkRotate() {
  const gate = document.getElementById('rotateGate');
  if (!gate) return;
  const portrait = window.innerHeight > window.innerWidth;
  const touch = isTouch();
  gate.hidden = !(touch && portrait);
}
window.addEventListener('resize', checkRotate);
checkRotate();

// ---------- Main loop ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;

  if (state.mode === 'playing') {
    updatePlayer(dt);
    updateCamera();
    updateHUD();
    drawMinimap();
    state.sound.resume();
  } else if (state.mode === 'paused') {
    // keep camera
    updateCamera();
  } else if (state.mode === 'minigame') {
    updateCamera();
  }

  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(loop);

// ---------- Page visibility / audio ----------
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    state.sound.suspend();
  } else {
    state.sound.resume();
  }
});
window.addEventListener('blur', () => { state.sound.resume(); });

// ---------- Wake lock (optional) ----------
let wakeLock = null;
async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
  } catch (e) {}
}
requestWakeLock();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) requestWakeLock();
});

// ---------- Fullscreen handling for rotate ----------
// no-op extra

// ---------- Init default world selection ----------
state.world = 'village';
