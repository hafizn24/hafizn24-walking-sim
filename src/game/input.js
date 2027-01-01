// Pointer-based controls. Each finger is tracked by its own id, so walking and
// looking work at the same time.
export function createInput({ canvas, joystick, stick, onLook, onZoom, onKey }) {
  const keys = new Set();
  const joy = { x: 0, y: 0, id: null };
  const looks = new Map();

  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (!e.repeat) onKey(e);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function moveStick(e) {
    const r = joystick.getBoundingClientRect();
    const max = r.width / 2 - 14;
    let dx = e.clientX - r.left - r.width / 2;
    let dy = e.clientY - r.top - r.height / 2;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx *= max / len; dy *= max / len; }
    joy.x = dx / max;
    joy.y = dy / max;
    stick.style.transform = `translate(${dx}px, ${dy}px)`;
  }
  function releaseStick() {
    joy.id = null;
    joy.x = joy.y = 0;
    stick.style.transform = '';
  }
  joystick.addEventListener('pointerdown', (e) => {
    joy.id = e.pointerId;
    joystick.setPointerCapture(e.pointerId);
    moveStick(e);
  });
  joystick.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) moveStick(e); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    joystick.addEventListener(type, (e) => { if (e.pointerId === joy.id) releaseStick(); });
  }

  canvas.addEventListener('pointerdown', (e) => {
    looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const last = looks.get(e.pointerId);
    if (!last) return;
    if (looks.size === 2) { // pinch moves the camera in and out
      const other = [...looks].find(([id]) => id !== e.pointerId)[1];
      onZoom((Math.hypot(last.x - other.x, last.y - other.y) - Math.hypot(e.clientX - other.x, e.clientY - other.y)) * 0.03);
    } else {
      onLook(e.clientX - last.x, e.clientY - last.y);
    }
    looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (e) => looks.delete(e.pointerId));
  }
  canvas.addEventListener('wheel', (e) => { onZoom(e.deltaY * 0.005); e.preventDefault(); }, { passive: false });

  function reset() {
    keys.clear();
    looks.clear();
    releaseStick();
  }
  window.addEventListener('blur', reset);

  /** Movement intent: x is right, y is backwards. */
  function axis() {
    const held = (...codes) => (codes.some((c) => keys.has(c)) ? 1 : 0);
    let x = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') + joy.x;
    let y = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp') + joy.y;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  return { axis, reset, shift: () => keys.has('ShiftLeft') || keys.has('ShiftRight') };
}
