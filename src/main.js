import * as THREE from 'three';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/600.css';
import '@fontsource/cormorant-garamond/600.css';
import './style.css';
import { Soundscape } from './audio.js';
import { createAvatar } from './player.js';
import { clamp, damp } from './world/common.js';
import { buildVillage } from './world/village.js';
import { buildEstate } from './world/estate.js';
import { buildUsj } from './world/usj.js';
import { createSky } from './world/sky.js';
import { createInput } from './game/input.js';
import { createMinimap } from './game/minimap.js';
import { createMiniGames } from './game/minigames.js';

const $ = (id) => document.getElementById(id);
const BUILDERS = { village: buildVillage, estate: buildEstate, usj: buildUsj };
const STORE = 'kampung-melur';

const settings = { world: 'village', time: 'morning', sound: true };
try { Object.assign(settings, JSON.parse(localStorage.getItem(STORE))); } catch { /* storage is optional */ }
if (!BUILDERS[settings.world]) settings.world = 'village';
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(settings)); } catch { /* ignore */ } };

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  $('noWebgl').hidden = false;
  $('overlay').hidden = true;
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
const sky = createSky(scene);
const avatar = createAvatar();
scene.add(avatar.group);

const sound = new Soundscape();
sound.enabled = settings.sound;
const minimap = createMinimap($('minimap'));
const progress = { village: { found: new Set(), distance: 0 }, estate: { found: new Set(), distance: 0 }, usj: { found: new Set(), distance: 0 } };
const player = { x: 0, y: 0, z: 0, ground: 0, vx: 0, vz: 0, vy: 0, yaw: Math.PI, grounded: true };
const view = { azimuth: 0, pitch: 0.32, distance: 7 };
const anim = { speed: 0, running: false, grounded: true, vy: 0, turn: 0, time: 0, land: 0 };
const focus = new THREE.Vector3();
const wanted = new THREE.Vector3();

let mode = 'intro'; // intro | playing | paused | minigame
let world = null;
let runToggle = false;
let nearStation = null;
let stepTimer = 0;
let toastTimer = 0;
let time = 0;

const input = createInput({
  canvas: $('game'),
  joystick: $('joystick'),
  stick: $('stick'),
  onLook(dx, dy) {
    if (mode !== 'playing') return;
    view.azimuth -= dx * 0.006;
    view.pitch = clamp(view.pitch + dy * 0.004, 0.08, 1.1);
  },
  onZoom(amount) { view.distance = clamp(view.distance + amount, 4.5, 12); },
  onKey(e) {
    if (e.code === 'Escape') {
      if (mode === 'playing') setMode('paused');
      else if (mode === 'paused') setMode('playing');
      else if (mode === 'minigame') games.close();
    }
    if (mode !== 'playing') return;
    if (e.code === 'KeyE') play();
    if (e.code === 'Space') { e.preventDefault(); jump(); }
    if (e.code === 'KeyH') document.body.classList.toggle('hud-hidden');
  },
});
const games = createMiniGames({ overlay: $('miniOverlay'), onClose: () => setMode('playing') });

function loadWorld(name) {
  if (world?.name !== name) {
    if (world) { scene.remove(world.group); world.dispose(); }
    world = BUILDERS[name]();
    scene.add(world.group);
    sky.setLamps(world);
    minimap.setWorld(world);
  }
  spawn();
}

function spawn() {
  const [x, z] = world.spawn;
  Object.assign(player, { x, z, y: 0, ground: 0, vx: 0, vz: 0, vy: 0, yaw: Math.PI, grounded: true });
  Object.assign(view, { azimuth: 0, pitch: 0.32, distance: 7 });
  avatar.group.position.set(x, 0.04, z);
  avatar.group.rotation.y = player.yaw;
}

function setMode(next) {
  mode = next;
  document.body.dataset.state = next;
  input.reset();
  $('overlay').hidden = next !== 'intro' && next !== 'paused';
  $('introPanel').hidden = next !== 'intro';
  $('pausePanel').hidden = next !== 'paused';
  $('hud').hidden = next === 'intro';
  if (next === 'paused') {
    const p = progress[world.name];
    $('pauseFound').textContent = `${p.found.size} of ${world.places.length}`;
    $('pauseDistance').textContent = `${(p.distance / 1000).toFixed(2)} km`;
    $('resumeBtn').focus();
  }
}

function jump() {
  if (!player.grounded) return;
  player.vy = 6;
  player.grounded = false;
}

function play() {
  if (!nearStation) return;
  setMode('minigame');
  games.open(nearStation);
}

const RADIUS = 0.4;
function collide() {
  for (const c of world.colliders) {
    if (player.y > c.height) continue;
    const dx = player.x - c.cx, dz = player.z - c.cz;
    const ox = c.hw + RADIUS - Math.abs(dx), oz = c.hd + RADIUS - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) player.x += dx > 0 ? ox : -ox;
      else player.z += dz > 0 ? oz : -oz;
    }
  }
}

function showToast(name, count) {
  $('toastPlace').textContent = name;
  $('toastCount').textContent = count;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2600);
}

function updatePlayer(dt) {
  const { x: ix, y: iz } = input.axis();
  const moving = Math.hypot(ix, iz) > 0.12;
  const running = runToggle || input.shift();
  const target = running ? 7.4 : 3.6;
  const sin = Math.sin(view.azimuth), cos = Math.cos(view.azimuth);
  const accel = moving ? 14 : 12;
  player.vx = damp(player.vx, moving ? (ix * cos + iz * sin) * target : 0, accel, dt);
  player.vz = damp(player.vz, moving ? (-ix * sin + iz * cos) * target : 0, accel, dt);

  const fromX = player.x, fromZ = player.z;
  player.x = clamp(player.x + player.vx * dt, -world.bounds, world.bounds);
  collide();
  player.z = clamp(player.z + player.vz * dt, -world.bounds, world.bounds);
  collide();

  // height: follow decks and steps, with gravity for jumps
  const ground = world.heightAt(player.x, player.z);
  let land = 0;
  if (player.grounded) {
    player.y = damp(player.y, ground, 18, dt);
  } else {
    player.vy -= 16 * dt;
    player.y += player.vy * dt;
    if (player.y <= ground && player.vy < 0) {
      land = clamp(-player.vy / 8, 0, 1);
      Object.assign(player, { y: ground, vy: 0, grounded: true });
    }
  }

  const speed = Math.hypot(player.vx, player.vz);
  if (moving && speed > 0.1) {
    const heading = Math.atan2(player.vx, player.vz);
    const diff = Math.atan2(Math.sin(heading - player.yaw), Math.cos(heading - player.yaw));
    player.yaw += diff * (1 - Math.exp(-10 * dt));
    anim.turn = diff * 3;
  } else anim.turn = 0;

  stepTimer -= dt;
  if (moving && player.grounded && stepTimer <= 0) {
    sound.footstep(running);
    stepTimer = running ? 0.3 : 0.46;
  }

  Object.assign(anim, { speed, running: running && speed > 0.6, grounded: player.grounded, vy: player.vy, land });

  const p = progress[world.name];
  p.distance += Math.hypot(player.x - fromX, player.z - fromZ);
  let here = null;
  for (const place of world.places) {
    if (Math.hypot(player.x - place.x, player.z - place.z) >= place.radius) continue;
    here = place;
    if (!p.found.has(place.name)) {
      p.found.add(place.name);
      showToast(place.name, `${p.found.size} of ${world.places.length} places`);
    }
  }
  nearStation = world.stations.find((s) => Math.hypot(player.x - s.x, player.z - s.z) < s.radius) || null;

  $('stationPrompt').hidden = !nearStation;
  if (nearStation) $('stationPromptName').textContent = nearStation.name;
  $('areaName').textContent = world.area;
  $('zoneName').textContent = here?.name || 'Wandering';
  $('foundCount').textContent = `${p.found.size}/${world.places.length}`;
}

const inside = (b, x, y, z) => Math.abs(x - b.cx) < b.hw + 0.2 && Math.abs(z - b.cz) < b.hd + 0.2 && y > b.minY && y < b.maxY;

// Pull the camera in when a wall, roof or tree crown is in the way.
function cameraReach(tx, ty, tz, dx, dy, dz) {
  for (let d = 0.6; d <= view.distance; d += 0.25) {
    const x = tx + dx * d, y = ty + dy * d, z = tz + dz * d;
    const hit = world.blockers.some((b) => inside(b, x, y, z))
      || world.colliders.some((c) => c.height < 20 && c.hw + c.hd > 1 && inside({ ...c, minY: 0, maxY: c.height }, x, y, z));
    if (hit) return Math.max(2.2, d - 0.4);
  }
  return view.distance;
}

function updateCamera(dt) {
  if (mode === 'intro') { // slow orbit behind the menu
    const a = time * 0.05;
    const cz = world.name === 'village' ? 2 : 0;
    camera.position.set(Math.sin(a) * 30, 14, cz + Math.cos(a) * 30);
    focus.set(0, 1, cz);
    camera.lookAt(focus);
    return;
  }
  const tx = player.x, ty = player.y + 1.5, tz = player.z;
  const dx = Math.sin(view.azimuth) * Math.cos(view.pitch), dy = Math.sin(view.pitch), dz = Math.cos(view.azimuth) * Math.cos(view.pitch);
  const reach = cameraReach(tx, ty, tz, dx, dy, dz);
  wanted.set(tx + dx * reach, ty + dy * reach + 0.4, tz + dz * reach);
  camera.position.lerp(wanted, 1 - Math.exp(-10 * dt));
  focus.set(tx, player.y, tz);
  camera.lookAt(tx, ty, tz);
}

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (mode !== 'paused') time += dt;
  if (mode === 'playing') {
    updatePlayer(dt);
    minimap.draw(player, world.places, progress[world.name].found);
  } else {
    Object.assign(anim, { speed: 0, running: false, land: 0, turn: 0 });
  }
  anim.time = time;
  avatar.update(dt, anim);
  avatar.group.position.set(player.x, player.y + 0.04, player.z);
  avatar.group.rotation.y = player.yaw;
  for (const animate of world.animated) animate(time);
  updateCamera(dt);
  sky.update(time, focus, camera);
  renderer.render(scene, camera);
});

// ---------- UI ----------
function select(group, value) {
  for (const button of document.querySelectorAll(`[data-${group}]`)) {
    button.setAttribute('aria-pressed', String(button.dataset[group] === value));
  }
}
for (const button of document.querySelectorAll('[data-world]')) {
  button.addEventListener('click', () => {
    settings.world = button.dataset.world;
    select('world', settings.world);
    loadWorld(settings.world);
    save();
  });
}
for (const button of document.querySelectorAll('[data-time]')) {
  button.addEventListener('click', () => {
    settings.time = button.dataset.time;
    select('time', settings.time);
    sky.setTime(settings.time);
    save();
  });
}

$('startBtn').addEventListener('click', () => {
  sound.start();
  loadWorld(settings.world);
  setMode('playing');
  camera.position.set(player.x, 4, player.z + 8);
});
$('resumeBtn').addEventListener('click', () => setMode('playing'));
$('pauseBtn').addEventListener('click', () => setMode('paused'));
$('changePlaceBtn').addEventListener('click', () => setMode('intro'));
$('stationPrompt').addEventListener('click', play);
$('jumpBtn').addEventListener('pointerdown', () => { if (mode === 'playing') jump(); });
$('runBtn').addEventListener('click', () => {
  runToggle = !runToggle;
  $('runBtn').setAttribute('aria-pressed', String(runToggle));
});
$('hudBtn').addEventListener('click', () => document.body.classList.toggle('hud-hidden'));

function showSound() {
  $('soundToggle').setAttribute('aria-pressed', String(settings.sound));
  $('soundToggle').textContent = settings.sound ? 'Sound on' : 'Sound off';
}
$('soundToggle').addEventListener('click', () => {
  settings.sound = !settings.sound;
  sound.setEnabled(settings.sound);
  showSound();
  save();
});

$('fullscreenBtn').addEventListener('click', async () => {
  try {
    await document.documentElement.requestFullscreen();
    await screen.orientation?.lock?.('landscape');
  } catch { /* not supported everywhere */ }
});

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const touch = navigator.maxTouchPoints > 0;
  document.body.classList.toggle('touch', touch);
  $('rotateGate').hidden = !(touch && h > w);
  if (touch && h > w && mode === 'playing') setMode('paused');
}
window.addEventListener('resize', resize);

let wakeLock = null;
const keepAwake = async () => { try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { wakeLock = null; } };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    sound.suspend();
    if (mode === 'playing') setMode('paused');
  } else {
    sound.resume();
    keepAwake();
  }
});
$('startBtn').addEventListener('click', keepAwake);

select('world', settings.world);
select('time', settings.time);
sky.setTime(settings.time);
showSound();
loadWorld(settings.world);
setMode('intro');
resize();
