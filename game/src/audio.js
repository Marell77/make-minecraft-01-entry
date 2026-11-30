// Every sound is synthesized with WebAudio: no files, no network. The context is
// only created after a real click or key press, which is what browsers require
// before a page may make noise.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
  }

  ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  unlock() {
    this.ensure();
  }

  tone({ freq, endFreq = freq, dur = 0.2, type = 'sine', gain = 0.12, when = 0, attack = 0.006 }) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  noise({ dur = 0.2, gain = 0.12, filter = 'lowpass', freq = 800, q = 0.9, when = 0 }) {
    const ctx = this.ensure();
    if (!ctx) return;
    if (!this.noiseBuffer) {
      const length = Math.floor(ctx.sampleRate * 0.6);
      this.noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    const t0 = ctx.currentTime + when;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const band = ctx.createBiquadFilter();
    band.type = filter;
    band.frequency.value = freq;
    band.Q.value = q;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    source.connect(band).connect(amp).connect(this.master);
    source.start(t0);
    source.stop(t0 + dur + 0.02);
  }

  breakBlock() {
    this.noise({ dur: 0.15, gain: 0.1, freq: 1100 });
    this.tone({ freq: 180, endFreq: 85, dur: 0.13, type: 'triangle', gain: 0.07 });
  }

  placeBlock() {
    this.noise({ dur: 0.055, gain: 0.06, filter: 'bandpass', freq: 950, q: 1.4 });
    this.tone({ freq: 300, endFreq: 430, dur: 0.06, type: 'square', gain: 0.035 });
  }

  crystal() {
    [659.25, 987.77, 1318.5].forEach((freq, i) => {
      this.tone({ freq, dur: 0.34, type: 'sine', gain: 0.075, when: i * 0.065 });
    });
  }

  crumble() {
    this.noise({ dur: 1.15, gain: 0.16, freq: 280 });
    this.tone({ freq: 110, endFreq: 42, dur: 1.0, type: 'sawtooth', gain: 0.07 });
  }

  tick() {
    this.tone({ freq: 1040, dur: 0.05, type: 'square', gain: 0.028 });
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.tone({ freq, dur: 0.5, type: 'triangle', gain: 0.085, when: i * 0.13 });
    });
  }

  lose() {
    this.tone({ freq: 220, endFreq: 74, dur: 1.1, type: 'sawtooth', gain: 0.07 });
    this.noise({ dur: 0.9, gain: 0.08, freq: 220 });
  }
}
