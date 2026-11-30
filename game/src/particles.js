// Falling voxel debris: a pool of small instanced cubes thrown out when a block
// is mined or a rim gives way, then pulled down by gravity and shrunk away.
const MAX = 420;
const GRAVITY = 15;

export class Debris {
  constructor(scene) {
    this.mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.14),
      new THREE.MeshLambertMaterial(),
      MAX,
    );
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);

    this.slots = new Array(MAX).fill(null);
    this.cursor = 0;
    this.dummy = new THREE.Object3D();
    this.tint = new THREE.Color();
    this.dirtyColor = false;

    for (let i = 0; i < MAX; i += 1) {
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.tint.setHex(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  burst(x, y, z, hex, count = 8, power = 1) {
    for (let i = 0; i < count; i += 1) {
      const slot = this.cursor;
      this.cursor = (this.cursor + 1) % MAX;
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.8 + Math.random() * 1.9) * power;
      this.slots[slot] = {
        x: x + (Math.random() - 0.5) * 0.55,
        y: y + (Math.random() - 0.5) * 0.55,
        z: z + (Math.random() - 0.5) * 0.55,
        vx: Math.cos(angle) * speed,
        vy: 1.2 + Math.random() * 2.6 * power,
        vz: Math.sin(angle) * speed,
        life: 0.55 + Math.random() * 0.65,
        max: 1.2,
        spin: (Math.random() - 0.5) * 9,
        rot: Math.random() * Math.PI,
        scale: 0.6 + Math.random() * 0.7,
      };
      this.mesh.setColorAt(slot, this.tint.setHex(hex));
      this.dirtyColor = true;
    }
  }

  update(dt) {
    let moved = false;
    for (let i = 0; i < MAX; i += 1) {
      const part = this.slots[i];
      if (!part) continue;
      moved = true;
      part.life -= dt;
      if (part.life <= 0) {
        this.slots[i] = null;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      part.vy -= GRAVITY * dt;
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      part.z += part.vz * dt;
      part.rot += part.spin * dt;

      const fade = Math.min(1, part.life / (part.max * 0.6));
      this.dummy.position.set(part.x, part.y, part.z);
      this.dummy.rotation.set(part.rot, part.rot * 0.7, part.rot * 0.4);
      this.dummy.scale.setScalar(part.scale * fade);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (moved) this.mesh.instanceMatrix.needsUpdate = true;
    if (this.dirtyColor) {
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
      this.dirtyColor = false;
    }
  }
}
