// Tiny synthesized soundscape: soft breeze, occasional birds, footsteps.
export class Soundscape {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.started = false;
    this.nextChirp = 0;
    this._timer = null;
  }

  start() {
    if (this.started) {
      this.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.55 : 0;
      this.master.connect(this.ctx.destination);
      this.started = true;
      this._startBreeze();
      this._scheduleChirp();
    } catch (err) {
      this.ctx = null;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed') this.ctx.resume().catch(() => {});
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.linearRampToValueAtTime(on ? 0.55 : 0, now + 0.25);
    }
    if (on) this.resume();
  }

  _noiseBuffer(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  _startBreeze() {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(3);
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.4;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.035;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.014;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    lfo.start();
  }

  _scheduleChirp() {
    const delay = 1800 + Math.random() * 4200;
    this._timer = window.setTimeout(() => {
      if (this.ctx?.state === 'running' && this.enabled) this._chirp();
      this._scheduleChirp();
    }, delay);
  }

  _chirp() {
    try {
      const now = this.ctx.currentTime;
      const notes = 1 + Math.floor(Math.random() * 3);
      const base = 1900 + Math.random() * 1300;
      const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      if (pan) {
        pan.pan.value = Math.random() * 1.6 - 0.8;
        pan.connect(this.master);
      }
      for (let i = 0; i < notes; i++) {
        const t = now + i * (0.11 + Math.random() * 0.05);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base + Math.random() * 500, t);
        osc.frequency.exponentialRampToValueAtTime(base * (1.15 + Math.random() * 0.25), t + 0.07);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.035, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1 + Math.random() * 0.05);
        osc.connect(g);
        g.connect(pan || this.master);
        osc.start(t);
        osc.stop(t + 0.2);
      }
    } catch (err) {
      // Sound is optional.
    }
  }

  footstep(running = false) {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    try {
      if (!this._footstepBuffer) this._footstepBuffer = this._noiseBuffer(0.09);
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this._footstepBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = running ? 620 + Math.random() * 250 : 420 + Math.random() * 180;
      filter.Q.value = 0.9;
      const g = this.ctx.createGain();
      const level = running ? 0.07 : 0.045;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(level, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(now);
      src.stop(now + 0.12);
    } catch (err) {
      // Ignore audio errors.
    }
  }
}
