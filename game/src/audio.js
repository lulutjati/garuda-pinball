// Garuda Pinball — the sound.
//
// Every sound is synthesised with Web Audio: gongs from inharmonic
// partials, plucks from a square blip, the Eruption from a lowpassed
// noise sweep under a low gong, and a quiet pentatonic line that
// wanders underneath it all. No audio files, no network.

const PARTIALS = [1, 1.48, 2.09, 2.94];
const PENTA = [262, 294, 330, 392, 440, 523, 587, 659];

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicOn = false;
  }

  // The context is created on the first user gesture (Enter), so the
  // browser's autoplay rules are satisfied.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  gong(base = 196, gain = 0.22, seconds = 1.4) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime;
    for (const p of PARTIALS) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = base * p;
      const g = this.ctx.createGain();
      const amp = gain / (1 + p * 0.9);
      g.gain.setValueAtTime(amp, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.05);
    }
  }

  pluck(freq = 660, gain = 0.1) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.15);
  }

  thump() {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t0);
    osc.frequency.exponentialRampToValueAtTime(55, t0 + 0.12);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.25, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.2);
  }

  eruption() {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime;
    // 0.9 s of lowpassed noise sweeping down, under a low gong.
    const len = Math.floor(this.ctx.sampleRate * 0.9);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, t0);
    filter.frequency.exponentialRampToValueAtTime(220, t0 + 0.9);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.4, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
    this.gong(98, 0.4, 2.2);
  }

  startMusic() {
    if (this.musicOn || !this.ensure()) return;
    this.musicOn = true;
    const pattern = [0, 2, 4, 7, 4, 2, 5, 3];
    const tick = () => {
      if (!this.musicOn) return;
      const note = PENTA[pattern[this.musicStep % pattern.length] % PENTA.length];
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = note;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.03, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.45);
      this.musicStep += 1;
      this.musicTimer = setTimeout(tick, 210);
    };
    tick();
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer) clearTimeout(this.musicTimer);
    this.musicTimer = null;
  }
}
