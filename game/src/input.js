// Keyboard, mouse look and pointer lock. Input collects one-shot actions in a
// queue and keeps the held keys in a set; the game drains the queue each frame.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.actions = [];
    this.lookX = 0;
    this.lookY = 0;
    this.locked = false;
    this.onLockChange = null;

    window.addEventListener('keydown', (event) => {
      if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
      if (event.repeat) return;
      this.keys.add(event.code);
      if (event.code === 'KeyR') this.actions.push('restart');
      if (event.code === 'Digit1') this.actions.push('select0');
      if (event.code === 'Digit2') this.actions.push('select1');
      if (event.code === 'Digit3') this.actions.push('select2');
    });

    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.lookX = 0;
      this.lookY = 0;
    });

    canvas.addEventListener('mousedown', (event) => {
      if (!this.locked) return;
      if (event.button === 0) this.actions.push('break');
      if (event.button === 2) this.actions.push('place');
    });

    canvas.addEventListener('contextmenu', (event) => event.preventDefault());

    window.addEventListener('mousemove', (event) => {
      if (!this.locked) return;
      this.lookX += event.movementX;
      this.lookY += event.movementY;
    });

    window.addEventListener('wheel', (event) => {
      if (!this.locked) return;
      this.actions.push(event.deltaY > 0 ? 'nextBlock' : 'prevBlock');
    }, { passive: true });

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (!this.locked) this.keys.clear();
      if (this.onLockChange) this.onLockChange(this.locked);
    });

    this.canvas.addEventListener('click', () => {
      if (!this.locked && this.wantLock) this.requestLock();
    });
    this.wantLock = false;
  }

  requestLock() {
    this.wantLock = true;
    if (!this.canvas.requestPointerLock) return;
    const result = this.canvas.requestPointerLock();
    // Chrome rejects a lock requested right after the user escaped it; that is
    // harmless, the next click retries.
    if (result && typeof result.catch === 'function') result.catch(() => {});
  }

  releaseLock() {
    this.wantLock = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }

  clearActions() {
    this.actions.length = 0;
  }

  takeLook() {
    const look = { x: this.lookX, y: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return look;
  }

  get controls() {
    return {
      forward: this.keys.has('KeyW') || this.keys.has('ArrowUp'),
      back: this.keys.has('KeyS') || this.keys.has('ArrowDown'),
      left: this.keys.has('KeyA') || this.keys.has('ArrowLeft'),
      right: this.keys.has('KeyD') || this.keys.has('ArrowRight'),
      jump: this.keys.has('Space'),
      run: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
    };
  }
}
