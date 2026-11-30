// Soft additive halos around every Sun Crystal, so the things worth collecting
// can be spotted across the island and read as light rather than paint.
import { CRYSTAL } from './blocks.js';

const SIZE = 1.7;

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 240, 195, 1)');
  gradient.addColorStop(0.32, 'rgba(255, 196, 96, 0.6)');
  gradient.addColorStop(1, 'rgba(255, 150, 40, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export class CrystalGlow {
  constructor(scene) {
    this.group = new THREE.Group();
    this.material = new THREE.SpriteMaterial({
      map: glowTexture(),
      color: 0xffce86,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(this.group);
    this.time = 0;
  }

  refresh(world) {
    this.group.clear();
    world.forEach((x, y, z, id) => {
      if (id !== CRYSTAL) return;
      // A buried crystal stays dark until it is dug out; an exposed one lifts its
      // halo just above the block so the block itself does not occlude it.
      if (world.get(x, y + 1, z) !== 0) return;
      const sprite = new THREE.Sprite(this.material);
      sprite.position.set(x + 0.5, y + 1.18, z + 0.5);
      sprite.scale.setScalar(SIZE);
      sprite.userData.phase = (x * 0.7 + z * 1.3) % (Math.PI * 2);
      this.group.add(sprite);
    });
  }

  update(dt) {
    this.time += dt;
    for (const sprite of this.group.children) {
      const pulse = 0.9 + Math.sin(this.time * 2.2 + sprite.userData.phase) * 0.12;
      sprite.scale.setScalar(SIZE * pulse);
    }
  }
}
