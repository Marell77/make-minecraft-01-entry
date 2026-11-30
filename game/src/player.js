// The walker: gravity, jumping and axis-by-axis AABB collision against voxels.
// The camera sits at eye height and follows the player's yaw and pitch.
import { CONFIG } from './config.js';

export class Player {
  constructor(world) {
    this.world = world;
    this.position = new THREE.Vector3(0.5, 3, 0.5);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = -0.08;
    this.onGround = false;
    this.halfWidth = CONFIG.player.halfWidth;
    this.height = CONFIG.player.height;
    this.eyeHeight = CONFIG.player.eyeHeight;
    this.bob = 0;
  }

  spawnAt(spawn) {
    this.position.set(spawn.x, spawn.y, spawn.z);
    this.velocity.set(0, 0, 0);
    this.onGround = true;
    this.bob = 0;
  }

  look(moveX, moveY, sensitivity = 0.0022) {
    this.yaw -= moveX * sensitivity;
    this.pitch -= moveY * sensitivity;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
  }

  collides(world, position) {
    const eps = 1e-3;
    const minX = Math.floor(position.x - this.halfWidth + eps);
    const maxX = Math.floor(position.x + this.halfWidth - eps);
    const minY = Math.floor(position.y + eps);
    const maxY = Math.floor(position.y + this.height - eps);
    const minZ = Math.floor(position.z - this.halfWidth + eps);
    const maxZ = Math.floor(position.z + this.halfWidth - eps);

    for (let x = minX; x <= maxX; x += 1) {
      for (let y = minY; y <= maxY; y += 1) {
        for (let z = minZ; z <= maxZ; z += 1) {
          if (world.isSolid(x, y, z)) return true;
        }
      }
    }
    return false;
  }

  intersectsBox(minX, minY, minZ, maxX, maxY, maxZ) {
    const eps = 1e-4;
    return (
      this.position.x + this.halfWidth - eps > minX
      && this.position.x - this.halfWidth + eps < maxX
      && this.position.y + this.height - eps > minY
      && this.position.y + eps < maxY
      && this.position.z + this.halfWidth - eps > minZ
      && this.position.z - this.halfWidth + eps < maxZ
    );
  }

  update(dt, controls, world) {
    const speed = controls.run ? CONFIG.player.runSpeed : CONFIG.player.walkSpeed;
    const forward = (controls.forward ? 1 : 0) - (controls.back ? 1 : 0);
    const strafe = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);

    let wishX = 0;
    let wishZ = 0;
    if (forward !== 0 || strafe !== 0) {
      const sin = Math.sin(this.yaw);
      const cos = Math.cos(this.yaw);
      wishX = -sin * forward + cos * strafe;
      wishZ = -cos * forward - sin * strafe;
      const length = Math.hypot(wishX, wishZ) || 1;
      wishX /= length;
      wishZ /= length;
    }

    this.velocity.x = wishX * speed;
    this.velocity.z = wishZ * speed;
    this.velocity.y = Math.max(-42, this.velocity.y - CONFIG.player.gravity * dt);

    if (controls.jump && this.onGround) {
      this.velocity.y = CONFIG.player.jumpSpeed;
      this.onGround = false;
    }

    this.moveAxis(world, 'x', this.velocity.x * dt);
    this.moveAxis(world, 'z', this.velocity.z * dt);

    const wasFalling = this.velocity.y <= 0;
    this.onGround = false;
    this.moveAxis(world, 'y', this.velocity.y * dt);
    if (this.velocity.y < 0 && this.onGround === false) {
      // moveAxis sets onGround when a downward step is blocked; nothing else to do.
    }
    if (this.onGround && wasFalling) this.velocity.y = 0;

    if (this.onGround && (forward !== 0 || strafe !== 0)) this.bob += dt * (controls.run ? 12 : 8);
    else this.bob += dt * 2;
  }

  moveAxis(world, axis, amount) {
    if (amount === 0) return;
    const original = this.position[axis];
    this.position[axis] += amount;

    if (this.collides(world, this.position)) {
      // Walking into a one-block ledge should not stop the player: lift the body
      // onto the step when there is headroom for it.
      if (axis !== 'y' && this.onGround) {
        const raised = this.position.y + CONFIG.player.stepHeight;
        if (!this.collides(world, { x: this.position.x, y: raised, z: this.position.z })) {
          this.position.y = raised;
          this.velocity.y = 0;
          return;
        }
      }
      this.position[axis] = original;
      if (axis === 'y') {
        if (amount < 0) this.onGround = true;
        this.velocity.y = 0;
      } else {
        this.velocity[axis] = 0;
      }
    }
  }

  applyCamera(camera) {
    const bobAmount = Math.sin(this.bob) * 0.035;
    camera.position.set(
      this.position.x,
      this.position.y + this.eyeHeight + bobAmount,
      this.position.z,
    );
    camera.rotation.order = 'YXZ';
    camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
