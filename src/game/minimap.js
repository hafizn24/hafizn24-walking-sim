// North-up map. The ground is painted once per world, then dots are drawn over it.
export function createMinimap(canvas) {
  const ctx = canvas.getContext('2d');
  const base = document.createElement('canvas');
  base.width = base.height = canvas.width;
  let scale = 1;
  const at = (v) => canvas.width / 2 + v * scale;

  function setWorld(world) {
    const b = base.getContext('2d');
    scale = canvas.width / (world.bounds * 2);
    b.fillStyle = '#a9c98b';
    b.fillRect(0, 0, base.width, base.height);
    for (const [color, x, z, w, d] of world.map) {
      b.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
      b.fillRect(at(x - w / 2), at(z - d / 2), Math.max(2, w * scale), Math.max(2, d * scale));
    }
  }

  function draw(player, places, found) {
    ctx.drawImage(base, 0, 0);
    for (const p of places) {
      ctx.beginPath();
      ctx.arc(at(p.x), at(p.z), 7, 0, Math.PI * 2);
      ctx.fillStyle = found.has(p.name) ? '#fbfbf4' : '#c8403a';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1f3a5f';
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(at(player.x), at(player.z));
    ctx.rotate(Math.PI - player.yaw);
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(10, 11);
    ctx.lineTo(0, 6);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fillStyle = '#1f3a5f';
    ctx.strokeStyle = '#fbfbf4';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }
  return { setWorld, draw };
}
