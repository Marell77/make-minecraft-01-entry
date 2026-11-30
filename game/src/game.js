// The conductor: builds a run, routes input to the player and the pickaxe,
// advances the crumble clock, refreshes the mesh and shows the right screen.
import { CONFIG } from './config.js';
import { BLOCKS, CRYSTAL } from './blocks.js';
import { VoxelWorld } from './world.js';
import { generateIsland, findSpawn } from './island.js';
import { growTrees, seedCrystals } from './scenery.js';
import { createView } from './view.js';
import { createIslandMesh, refreshIslandMesh } from './voxel-mesh.js';
import { Player } from './player.js';
import { Input } from './input.js';
import { Inventory, carriedTypeFor } from './inventory.js';
import { raycastVoxel } from './targeting.js';
import { Crumble } from './crumble.js';
import { Hud } from './hud.js';
import { Screens } from './screens.js';
import { Sfx } from './audio.js';
import { Debris } from './particles.js';
import { CrystalGlow } from './glow.js';

export class Game {
  constructor(canvas) {
    this.view = createView(canvas);
    this.state = 'title';
    this.shotMode = false;
    this.crystals = 0;
    this.blocksFreed = 0;
    this.crumbles = 0;
    this.titleAngle = 0.8;
    this.dirty = false;
    this.lastToast = 0;
    this.warningSecond = -1;

    this.hud = new Hud();
    this.sfx = new Sfx();
    this.debris = new Debris(this.view.scene);
    this.glow = new CrystalGlow(this.view.scene);
    this.screens = new Screens(
      () => this.start(true),
      () => this.resume(true),
      () => this.restart(),
    );

    this.input = new Input(canvas);
    this.input.onLockChange = (locked) => {
      if (!locked && this.state === 'playing' && !this.shotMode) this.pause();
    };

    this.inventory = new Inventory();
    this.player = new Player(null);
    this.buildTargetHighlight();
    this.prepareWorld();
    this.screens.setState('title');
  }

  prepareWorld() {
    this.world = new VoxelWorld();
    generateIsland(this.world);
    growTrees(this.world);
    this.crystalBlocks = seedCrystals(this.world);

    if (this.mesh) {
      this.view.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
    }
    this.mesh = createIslandMesh(this.world);
    this.view.scene.add(this.mesh);
    this.glow.refresh(this.world);

    this.spawn = findSpawn(this.world);
    this.player.world = this.world;
    this.player.spawnAt(this.spawn);
    this.player.yaw = 0.65;

    this.crumble = new Crumble(this.world, {
      onCrumble: (removed, ring, count) => this.handleCrumble(removed, ring, count),
      onTooSmall: () => this.endGame(false, 'The last of the island slipped into the clouds.', 'The island is gone'),
    });
    this.dirty = false;
  }

  buildTargetHighlight() {
    this.highlight = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.004, 1.004, 1.004),
      new THREE.MeshBasicMaterial({ color: 0xffe2a1, transparent: true, opacity: 0.14, depthWrite: false }),
    );
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006)),
      new THREE.LineBasicMaterial({ color: 0xffe6b0, transparent: true, opacity: 0.9 }),
    );
    this.highlight.add(box, edges);
    this.highlight.visible = false;
    this.view.scene.add(this.highlight);
  }

  start(lockPointer = true) {
    this.sfx.unlock();
    this.prepareWorld();
    this.crystals = 0;
    this.blocksFreed = 0;
    this.crumbles = 0;
    this.inventory = new Inventory();
    this.hud.reset();
    this.hud.setInventory(this.inventory);
    this.hud.setRing(this.crumble.ring);
    this.state = 'playing';
    this.screens.setState('playing');
    this.player.applyCamera(this.view.camera);
    if (lockPointer) this.input.requestLock();
    else this.input.releaseLock();
    this.hud.toast('Gather 12 sun crystals. The rim will not wait.', 3.4);
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.screens.setState('paused');
    this.input.releaseLock();
  }

  resume(lockPointer = true) {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.screens.setState('playing');
    if (lockPointer) this.input.requestLock();
  }

  endGame(win, reason, title = 'You fell') {
    if (this.state !== 'playing') return;
    this.state = 'over';
    this.input.releaseLock();
    this.input.clearActions();
    this.hud.setDanger(false);
    this.highlight.visible = false;
    if (win) this.sfx.win();
    else this.sfx.lose();
    this.screens.showEnd({
      win,
      reason,
      crystals: this.crystals,
      crumbles: this.crumbles,
      title,
    });
  }

  restart() {
    this.start(true);
  }

  update(dt) {
    this.debris.update(dt);
    this.glow.update(dt);
    this.hud.update(dt);

    if (this.state === 'title') {
      this.updateTitleCamera(dt);
      return;
    }

    if (this.state === 'playing') {
      const look = this.input.takeLook();
      this.player.look(look.x, look.y);
      this.player.update(dt, this.input.controls, this.world);
      this.crumble.update(dt);
      this.updateTarget();

      for (const action of this.input.actions) this.handleAction(action);
      this.input.clearActions();

      if (this.state !== 'playing') return;

      this.player.applyCamera(this.view.camera);
      this.syncHud();
      if (this.state === 'playing') this.tickWarning();
      this.checkFall();
      if (this.dirty) this.rebuildMesh();
    }
  }

  updateTitleCamera(dt) {
    this.titleAngle += dt * 0.075;
    const camera = this.view.camera;
    camera.position.set(
      Math.cos(this.titleAngle) * 37,
      19 + Math.sin(this.titleAngle * 0.7) * 1.6,
      Math.sin(this.titleAngle) * 37,
    );
    camera.lookAt(0, 0.5, 0);
    this.view.sun.intensity = 1.02;
    this.highlight.visible = false;
  }

  updateTarget() {
    const camera = this.view.camera;
    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);
    this.hit = raycastVoxel(this.world, camera.position, direction, CONFIG.reach);
    if (!this.hit) {
      this.highlight.visible = false;
      return;
    }
    this.highlight.position.set(this.hit.x + 0.5, this.hit.y + 0.5, this.hit.z + 0.5);
    this.highlight.visible = true;
  }

  handleAction(action) {
    if (action === 'break') this.breakTarget();
    else if (action === 'place') this.placeBlock();
    else if (action === 'select0') this.inventory.select(0);
    else if (action === 'select1') this.inventory.select(1);
    else if (action === 'select2') this.inventory.select(2);
    else if (action === 'nextBlock') this.inventory.cycle(1);
    else if (action === 'prevBlock') this.inventory.cycle(-1);
    else if (action === 'restart' && this.state === 'over') this.restart();
    this.hud.setInventory(this.inventory);
  }

  breakTarget() {
    const hit = this.hit;
    if (!hit) return;
    const id = this.world.get(hit.x, hit.y, hit.z);
    if (!id) return;

    if (id === CRYSTAL) {
      this.crystals += 1;
      this.sfx.crystal();
      this.debris.burst(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, 0xffd77e, 18, 1.7);
      this.hud.toast(`Sun Crystal ${this.crystals} / ${CONFIG.crystalsNeeded}`);
      if (this.crystals >= CONFIG.crystalsNeeded) {
        this.world.set(hit.x, hit.y, hit.z, 0);
        this.dirty = true;
        this.rebuildMesh();
        this.endGame(true, 'You pulled twelve suns from a falling island. The dusk is yours.');
        return;
      }
    } else {
      const carried = carriedTypeFor(id);
      if (carried) {
        this.inventory.add(carried);
        if (this.crystals === 0 && this.blocksFreed === 0) {
          this.hud.toast('Mined blocks can be placed again with right click.');
        }
      }
      this.sfx.breakBlock();
      this.debris.burst(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, BLOCKS[id].side, 10, 1);
    }

    this.world.set(hit.x, hit.y, hit.z, 0);
    this.blocksFreed += 1;
    this.dirty = true;
    this.hud.setInventory(this.inventory);
  }

  placeBlock() {
    const hit = this.hit;
    if (!hit) return;
    const x = hit.x + hit.face.x;
    const y = hit.y + hit.face.y;
    const z = hit.z + hit.face.z;

    if (this.world.get(x, y, z) !== 0) return;
    if (this.player.intersectsBox(x, y, z, x + 1, y + 1, z + 1)) return;

    const type = this.inventory.selectedType;
    if (!this.inventory.take(type)) {
      this.hud.toast(`No ${type} blocks left — mine some first.`);
      return;
    }
    this.world.set(x, y, z, this.inventory.selectedBlock);
    this.dirty = true;
    this.sfx.placeBlock();
    this.hud.setInventory(this.inventory);
  }

  handleCrumble(removed, ring, count) {
    this.crumbles = count;
    this.blocksFreed += removed.length;
    this.dirty = true;
    this.hud.setRing(ring);
    this.hud.toast(`The rim gives way — island ring ${ring}`, 2.6);
    this.sfx.crumble();

    const stride = Math.max(1, Math.floor(removed.length / 70));
    for (let i = 0; i < removed.length; i += stride) {
      const block = removed[i];
      this.debris.burst(block.x + 0.5, block.y + 0.5, block.z + 0.5, BLOCKS[block.id]?.side ?? 0x8d9ac0, 2, 1.1);
    }

    const lostCrystals = removed.filter((block) => block.id === CRYSTAL).length;
    if (lostCrystals > 0) {
      this.hud.toast('A sun crystal fell into the dusk with the rim.', 3);
    }
    this.rebuildMesh();
  }

  checkFall() {
    if (this.player.position.y < CONFIG.player.fallLimit) {
      this.endGame(false, 'You stepped past the last edge and the sky took you.');
    }
  }

  // One soft click per second during the final warning, then silence again.
  tickWarning() {
    if (!this.crumble.warning) {
      this.warningSecond = -1;
      return;
    }
    const second = Math.ceil(this.crumble.secondsLeft);
    if (second !== this.warningSecond) {
      this.warningSecond = second;
      if (second > 0) this.sfx.tick();
    }
  }

  syncHud() {
    this.hud.setCrystals(this.crystals);
    this.hud.setCountdown(this.crumble.secondsLeft);
    this.hud.setRing(this.crumble.ring);
    this.hud.setBroken(this.blocksFreed);
    this.hud.setDanger(this.crumble.warning);
  }

  rebuildMesh() {
    refreshIslandMesh(this.mesh, this.world);
    this.glow.refresh(this.world);
    this.dirty = false;
  }

  // Seed a scene for a screenshot: the same game code, only advanced by hand.
  stage(shot) {
    this.shotMode = true;
    if (shot === 'title') return;

    this.start(false);
    this.hud.toastEl.classList.remove('show');

    if (shot === 'play') {
      this.crumble.timer = 23.7;
      this.player.yaw = 0.35;
      this.player.pitch = -0.16;
      this.player.applyCamera(this.view.camera);
    } else if (shot === 'crumble') {
      this.placeNearRim(11.5, 0.5);
      this.player.yaw = -Math.PI / 2 + 0.08;
      this.player.pitch = -0.3;
      this.player.applyCamera(this.view.camera);
      this.crumble.timer = 0.05;
    } else if (shot === 'build') {
      this.buildShowcase();
    } else if (shot === 'lose') {
      this.endGame(false, 'You stepped past the last edge and the sky took you.');
    } else if (shot === 'win') {
      this.crystals = CONFIG.crystalsNeeded;
      this.endGame(true, 'You pulled twelve suns from a falling island. The dusk is yours.');
    } else if (shot === 'empty') {
      this.endGame(false, 'The last of the island slipped into the clouds.');
    }
    this.hud.setCrystals(this.crystals);
    this.hud.setCountdown(this.crumble.secondsLeft);
    this.hud.setInventory(this.inventory);
  }

  placeNearRim(x, z) {
    const startX = Math.round(x);
    const startZ = Math.round(z);
    for (let i = 0; i < 9; i += 1) {
      const top = this.world.topY(startX - i, startZ);
      if (top !== null) {
        this.player.position.set(startX - i + 0.5, top + 1.001, startZ + 0.5);
        return;
      }
    }
  }

  buildShowcase() {
    // A dusk-wood deck with a cloud-stone arch, a few steps ahead of the player.
    const bx = Math.round(this.player.position.x);
    const by = Math.round(this.player.position.y);
    const bz = Math.round(this.player.position.z);
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dz = -7; dz <= -5; dz += 1) this.world.set(bx + dx, by, bz + dz, 3);
    }
    for (let i = 1; i <= 2; i += 1) {
      this.world.set(bx - 1, by + i, bz - 7, 2);
      this.world.set(bx + 1, by + i, bz - 7, 2);
    }
    for (let dx = -1; dx <= 1; dx += 1) this.world.set(bx + dx, by + 2, bz - 7, 3);
    this.crystals = 3;
    this.inventory.counts.wood = 6;
    this.inventory.counts.stone = 6;
    this.player.yaw = 0.02;
    this.player.pitch = -0.22;
    this.player.applyCamera(this.view.camera);
    this.rebuildMesh();
  }
}
