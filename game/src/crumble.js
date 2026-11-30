// The countdown and the cut. Every interval it removes the outermost annulus of
// the island and reports what fell, so the game can animate, sound and score it.
import { CONFIG } from './config.js';

export class Crumble {
  constructor(world, handlers) {
    this.world = world;
    this.handlers = handlers;
    this.reset();
  }

  reset() {
    this.timer = CONFIG.crumbleEvery;
    this.ring = CONFIG.islandRadius;
    this.count = 0;
    this.tooSmall = false;
  }

  get warning() {
    return this.timer <= CONFIG.warningSeconds;
  }

  get ringCutoff() {
    return this.ring - 1.05;
  }

  update(dt) {
    this.timer -= dt;
    if (this.timer > 0) return;

    this.timer += CONFIG.crumbleEvery;
    const removed = this.collapseRing();
    this.count += 1;
    if (this.handlers.onCrumble) this.handlers.onCrumble(removed, this.ring, this.count);

    if (this.ring < CONFIG.coreRadius) {
      this.tooSmall = true;
      if (this.handlers.onTooSmall) this.handlers.onTooSmall(this.ring);
    }

    if (removed.length === 0 && this.handlers.onEmpty) this.handlers.onEmpty(this.ring);
  }

  collapseRing() {
    const cutoff = this.ringCutoff;
    const removed = this.world.removeWhere((x, y, z) => Math.hypot(x, z) > cutoff);
    this.ring -= 1;
    return removed;
  }

  get secondsLeft() {
    return Math.max(0, this.timer);
  }
}
