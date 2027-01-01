// World container: ground, collisions, places and lights that glow.
import * as THREE from 'three';
import { Kit } from './kit.js';

export class World {
  constructor(name, seed) {
    this.name = name;
    this.group = new THREE.Group();
    this.kit = new Kit(seed);
    this.flat = new Kit(seed + 1); // ground details that cast no shadow
    this.colliders = [];
    this.blockers = []; // stops the camera only (tree crowns, roofs)
    this.platforms = [];
    this.places = [];
    this.stations = [];
    this.lamps = [];
    this.animated = [];
    this.map = []; // [colour, x, z, width, depth]
    this.bounds = 55;
  }

  solid(cx, cz, hw, hd, height = 3) { this.colliders.push({ cx, cz, hw, hd, height }); }
  block(cx, cz, hw, hd, minY, maxY) { this.blockers.push({ cx, cz, hw, hd, minY, maxY }); }
  place(name, x, z, radius = 4) { this.places.push({ name, x, z, radius }); }
  station(name, game, x, z, radius = 3) { this.stations.push({ name, game, x, z, radius }); }

  /** A flat patch of ground colour that also shows on the minimap. */
  patch(color, x, z, w, d, y = 0.02) {
    this.flat.box(color, x, y - 0.05, z, w, 0.1, d);
    this.map.push([color, x, z, w, d]);
  }

  water(x, z, w, d, y = 0.06) {
    const geometry = new THREE.PlaneGeometry(w, d, Math.ceil(w / 2), Math.ceil(d / 2));
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: 0x3f93a6, roughness: 0.25, metalness: 0.15, flatShading: true, transparent: true, opacity: 0.9,
    }));
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    this.group.add(mesh);
    this.map.push([0x3f93a6, x, z, w, d]);
    const pos = geometry.attributes.position;
    this.animated.push((t) => {
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, Math.sin(pos.getX(i) * 0.9 + t * 1.3) * 0.025 + Math.cos(pos.getZ(i) * 1.4 + t) * 0.025);
      }
      pos.needsUpdate = true;
    });
  }

  heightAt(x, z) {
    let h = 0;
    for (const p of this.platforms) {
      if (Math.abs(x - p.cx) <= p.hw && Math.abs(z - p.cz) <= p.hd) h = Math.max(h, p.height(x, z));
    }
    return h;
  }

  finish() {
    this.group.add(this.kit.build(), this.flat.build({ cast: false }));
    // Floating markers over each mini game.
    const material = new THREE.MeshBasicMaterial({ color: 0xffc34d });
    for (const s of this.stations) {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), material);
      gem.position.set(s.x, 2.6, s.z);
      this.group.add(gem);
      this.animated.push((t) => { gem.rotation.y = t; gem.position.y = 2.6 + Math.sin(t * 2) * 0.15; });
    }
    return this;
  }

  dispose() {
    this.group.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  }
}
