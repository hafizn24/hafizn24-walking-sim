// Sky dome, sun, clouds, birds and lamp glow for three times of day.
import * as THREE from 'three';

export const TIMES = {
  morning: { top: 0x8fc4e0, horizon: 0xfbe4c4, sun: 0xffe0b0, sunI: 1.9, hemi: 1.15, pos: [35, 28, 25], glow: 0 },
  noon: { top: 0x5fa8dc, horizon: 0xd6ecec, sun: 0xfff6e4, sunI: 2.2, hemi: 1.25, pos: [18, 55, 15], glow: 0 },
  dusk: { top: 0x3b4378, horizon: 0xf0a06a, sun: 0xff9a5c, sunI: 1.4, hemi: 0.8, pos: [-45, 16, 10], glow: 1 },
};

export function createSky(scene) {
  const uniforms = { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 20, 12), new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying vec3 p;
      void main(){ gl_FragColor = vec4(mix(horizon, top, smoothstep(0.0, 0.45, normalize(p).y)), 1.0);
      #include <colorspace_fragment>
      }`,
  }));
  scene.add(dome);
  scene.fog = new THREE.Fog(0xffffff, 55, 150);

  const hemi = new THREE.HemisphereLight(0xeaf6ff, 0x6d7f4e, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 160 });
  scene.add(hemi, sun, sun.target);

  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false });
  const puff = new THREE.IcosahedronGeometry(1, 0);
  const clouds = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const cloud = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const m = new THREE.Mesh(puff, cloudMat);
      m.position.set(j * 3.2 - 5, j === 1 || j === 2 ? 0.8 : 0, (j % 2) * 1.5);
      m.scale.set(3.4, 1.7 + (j % 2), 2.6);
      cloud.add(m);
    }
    const a = (i / 11) * Math.PI * 2;
    cloud.position.set(Math.cos(a) * 110, 34 + (i % 3) * 8, Math.sin(a) * 110);
    clouds.add(cloud);
  }
  scene.add(clouds);

  const birds = [];
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, 0.9, 0, -0.1, 0, 0, -0.2], 3));
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x2f3a4a, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const bird = new THREE.Group();
    const l = new THREE.Mesh(wing, birdMat), r = new THREE.Mesh(wing, birdMat);
    r.scale.x = -1;
    bird.add(l, r);
    scene.add(bird);
    birds.push({ bird, l, r, i });
  }

  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
  let glows = null;
  const flyGeo = new THREE.BufferGeometry();
  const flies = new Float32Array(80 * 3);
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flies, 3));
  const fireflies = new THREE.Points(flyGeo, new THREE.PointsMaterial({ color: 0xfff27a, size: 0.14 }));
  fireflies.frustumCulled = false;
  scene.add(fireflies);
  let current = TIMES.morning;

  function setTime(name) {
    current = TIMES[name] || TIMES.morning;
    uniforms.top.value.set(current.top);
    uniforms.horizon.value.set(current.horizon);
    scene.fog.color.set(current.horizon);
    sun.color.set(current.sun);
    sun.intensity = current.sunI;
    hemi.intensity = current.hemi;
    fireflies.visible = current.glow > 0;
    if (glows) glows.visible = current.glow > 0;
    cloudMat.color.set(current.glow ? 0xf6b99a : 0xffffff);
  }

  function setLamps(world) {
    glows = new THREE.Group();
    const geo = new THREE.IcosahedronGeometry(0.36, 2);
    for (const [x, y, z] of world.lamps) {
      const m = new THREE.Mesh(geo, glowMat);
      m.position.set(x, y, z);
      glows.add(m);
    }
    glows.visible = current.glow > 0;
    world.group.add(glows);
  }

  function update(t, focus, camera) {
    dome.position.copy(camera.position);
    // The shadow box follows the player, so shadows stay sharp.
    sun.target.position.copy(focus);
    sun.position.set(...current.pos).add(focus);
    clouds.rotation.y = t * 0.004;
    for (const { bird, l, r, i } of birds) {
      const a = t * 0.11 + i * 0.22;
      bird.position.set(Math.cos(a) * (28 + i), 17 + Math.sin(t + i) + i * 0.4, Math.sin(a) * (28 + i) - 8);
      bird.rotation.y = -a;
      l.rotation.z = Math.sin(t * 7 + i) * 0.6;
      r.rotation.z = -l.rotation.z;
    }
    if (fireflies.visible) {
      for (let i = 0; i < 80; i++) {
        flies[i * 3] = focus.x + Math.sin(i * 12.9 + t * 0.2) * 14;
        flies[i * 3 + 1] = 0.6 + Math.abs(Math.sin(i * 4.1 + t * 0.6)) * 1.8;
        flies[i * 3 + 2] = focus.z + Math.cos(i * 7.7 + t * 0.17) * 14;
      }
      flyGeo.attributes.position.needsUpdate = true;
    }
  }

  return { setTime, setLamps, update };
}
