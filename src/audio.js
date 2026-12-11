class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.initialized = false;

    this.windGain = null;
    this.birdTimer = 1.5;
    this.frogTimer = 3.0;
    this.currentBiome = 'Lodge';

    this.atvOsc = null;
    this.atvOsc2 = null;
    this.atvGain = null;

    this.boatOsc = null;
    this.boatGain = null;

    this.heliOsc = null;
    this.heliLfo = null;
    this.heliGain = null;
  }

  ensureReady() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return Boolean(this.ctx);
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.45;
      this.master.connect(this.ctx.destination);

      // Shared white noise buffer (2 seconds)
      const len = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this._setupAmbience();
      this._setupAtvEngine();
      this._setupBoatEngine();
      this._setupHeliEngine();
      this.initialized = true;
      return true;
    } catch {
      return false;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.05);
    }
  }

  _setupAmbience() {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.045;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.master);
    src.start();
  }

  _setupAtvEngine() {
    if (!this.ctx) return;
    this.atvOsc = this.ctx.createOscillator();
    this.atvOsc.type = 'sawtooth';
    this.atvOsc.frequency.value = 48;

    this.atvOsc2 = this.ctx.createOscillator();
    this.atvOsc2.type = 'triangle';
    this.atvOsc2.frequency.value = 96;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;

    this.atvGain = this.ctx.createGain();
    this.atvGain.gain.value = 0;

    this.atvOsc.connect(filter);
    this.atvOsc2.connect(filter);
    filter.connect(this.atvGain);
    this.atvGain.connect(this.master);

    this.atvOsc.start();
    this.atvOsc2.start();
  }

  _setupBoatEngine() {
    if (!this.ctx) return;
    this.boatOsc = this.ctx.createOscillator();
    this.boatOsc.type = 'sawtooth';
    this.boatOsc.frequency.value = 42;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 180;
    this.boatGain = this.ctx.createGain();
    this.boatGain.gain.value = 0;
    this.boatOsc.connect(filt);
    filt.connect(this.boatGain);
    this.boatGain.connect(this.master);
    this.boatOsc.start();
  }

  _setupHeliEngine() {
    if (!this.ctx) return;
    this.heliOsc = this.ctx.createOscillator();
    this.heliOsc.type = 'triangle';
    this.heliOsc.frequency.value = 62;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 210;
    this.heliGain = this.ctx.createGain();
    this.heliGain.gain.value = 0;

    this.heliLfo = this.ctx.createOscillator();
    this.heliLfo.type = 'sine';
    this.heliLfo.frequency.value = 11.5;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.06;
    this.heliLfo.connect(lfoGain);
    lfoGain.connect(this.heliGain.gain);

    this.heliOsc.connect(filt);
    filt.connect(this.heliGain);
    this.heliGain.connect(this.master);
    this.heliOsc.start();
    this.heliLfo.start();
  }

  updateAtvEngine(active, speedRatio = 0) {
    if (!this.ctx || !this.atvGain) return;
    const now = this.ctx.currentTime;
    if (!active) {
      this.atvGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const clamped = Math.max(0, Math.min(1, speedRatio));
    const baseFreq = 46 + clamped * 68;
    this.atvOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.atvOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.06);
    this.atvGain.gain.setTargetAtTime(0.09 + clamped * 0.09, now, 0.08);
  }

  updateBoatEngine(active, speedRatio = 0) {
    if (!this.ctx || !this.boatGain) return;
    const now = this.ctx.currentTime;
    if (!active) {
      this.boatGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const clamped = Math.max(0, Math.min(1, speedRatio));
    this.boatOsc.frequency.setTargetAtTime(38 + clamped * 52, now, 0.08);
    this.boatGain.gain.setTargetAtTime(0.06 + clamped * 0.08, now, 0.08);
  }

  updateHeliEngine(active, throttle = 0) {
    if (!this.ctx || !this.heliGain) return;
    const now = this.ctx.currentTime;
    if (!active) {
      this.heliGain.gain.setTargetAtTime(0, now, 0.12);
      return;
    }
    const t = Math.max(0, Math.min(1, throttle));
    this.heliOsc.frequency.setTargetAtTime(55 + t * 26, now, 0.1);
    this.heliLfo.frequency.setTargetAtTime(10 + t * 6, now, 0.1);
    this.heliGain.gain.setTargetAtTime(0.09 + t * 0.06, now, 0.1);
  }

  updateAmbience(dt, biome) {
    this.currentBiome = biome;
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;

    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this.birdTimer = 3.2 + Math.random() * 4.5;
      this._playMorningBirdChirp();
    }

    if (biome === 'Swamp' || biome === 'Lake') {
      this.frogTimer -= dt;
      if (this.frogTimer <= 0) {
        this.frogTimer = 4.0 + Math.random() * 5.0;
        if (biome === 'Swamp') this._playFrogCroak();
        else this._playWaterLap();
      }
    }
  }

  _playMorningBirdChirp() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 3);
    const baseF = 1800 + Math.random() * 1400;
    for (let i = 0; i < notes; i++) {
      const t = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseF, t);
      osc.frequency.exponentialRampToValueAtTime(baseF * (1.15 + Math.random() * 0.25), t + 0.06);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.032, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  _playFrogCroak() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.24;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(115, t);
      osc.frequency.linearRampToValueAtTime(85, t + 0.14);
      filter.type = 'bandpass';
      filter.frequency.value = 380;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.04, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.17);
    }
  }

  _playWaterLap() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.45);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.035, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.55);
  }

  playShot(weaponKey, fx = {}) {
    if (!this.ensureReady()) return;
    const now = this.ctx.currentTime;

    if (fx.duckQuack) {
      this._playRubberDuckQuack(now);
    } else if (fx.trumpet) {
      this._playTrumpetBlast(now);
    } else if (fx.confettiMuzzle) {
      this._playPartyPopper(now);
    } else if (fx.rainbowLaser) {
      this._playLaserPew(now);
    } else if (fx.suppressed) {
      this._playSuppressedShot(now, weaponKey);
    } else if (weaponKey === 'shotgun') {
      this._playShotgunBoom(now);
    } else {
      this._playRifleCrack(now);
    }

    if (fx.springStock) {
      this.playSpringBoing(now + 0.06);
    }
  }

  _playRifleCrack(now) {
    // Low punch + high crack + valley echo tail
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    og.gain.setValueAtTime(0.55, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(og);
    og.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.24);

    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(1600, now);
      filt.frequency.exponentialRampToValueAtTime(380, now + 0.45);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.65, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      n.connect(filt);
      filt.connect(ng);
      ng.connect(this.master);
      n.start(now);
      n.stop(now + 0.58);
    }

    // Subtle bolt cycle click
    this._click(now + 0.36, 980, 0.08);
    this._click(now + 0.48, 1280, 0.06);
  }

  _playShotgunBoom(now) {
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.25);
    og.gain.setValueAtTime(0.7, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(og);
    og.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.3);

    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(2200, now);
      filt.frequency.exponentialRampToValueAtTime(260, now + 0.55);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.8, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      n.connect(filt);
      filt.connect(ng);
      ng.connect(this.master);
      n.start(now);
      n.stop(now + 0.62);
    }

    // Pump rack clack
    this._click(now + 0.34, 640, 0.09);
    this._click(now + 0.44, 860, 0.09);
  }

  _playSuppressedShot(now, weaponKey) {
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 1200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      n.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      n.start(now);
      n.stop(now + 0.12);
    }
    this._click(now, weaponKey === 'shotgun' ? 320 : 480, 0.16);
  }

  _playRubberDuckQuack(now) {
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.13;
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(290, t + 0.11);
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(1150, t);
      filt.frequency.linearRampToValueAtTime(720, t + 0.11);
      filt.Q.value = 4.2;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.45, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.13);
    }
  }

  _playTrumpetBlast(now) {
    const freqs = [196, 293.66, 392];
    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.94, now);
      osc.frequency.linearRampToValueAtTime(f, now + 0.05);
      osc.frequency.linearRampToValueAtTime(f * 0.97, now + 0.34);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.4);
    });
  }

  _playPartyPopper(now) {
    this._click(now, 420, 0.5);
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 2400;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.4, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      n.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      n.start(now);
      n.stop(now + 0.26);
    }
    // Sparkle arpeggio
    [880, 1175, 1568].forEach((f, idx) => {
      const t = now + 0.04 + idx * 0.045;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.15);
    });
  }

  _playLaserPew(now) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.2);
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  playSpringBoing(startTime = null) {
    if (!this.ensureReady()) return;
    const now = startTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(420, now + 0.35);
    lfo.frequency.value = 18;
    lfoGain.gain.value = 55;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(g);
    g.connect(this.master);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.44);
    osc.stop(now + 0.44);
  }

  playReload(fx = {}) {
    if (!this.ensureReady()) return;
    const now = this.ctx.currentTime;
    if (fx.bananaMag) {
      this.playSpringBoing(now);
    }
    this._click(now + 0.05, 520, 0.15);
    this._click(now + 0.28, 760, 0.14);
    this._click(now + 0.55, 1120, 0.18);
  }

  playEmptyClick() {
    if (!this.ensureReady()) return;
    this._click(this.ctx.currentTime, 1500, 0.16);
  }

  playHit(vital = false, fx = {}) {
    if (!this.ensureReady()) return;
    const now = this.ctx.currentTime;
    if (fx.plunger) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(140, now);
      o.frequency.exponentialRampToValueAtTime(420, now + 0.09);
      g.gain.setValueAtTime(0.35, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.14);
      return;
    }

    this._click(now, vital ? 240 : 180, 0.25);
    if (vital) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(740, now);
      o.frequency.setValueAtTime(980, now + 0.07);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.24);
    }
  }

  playFootstep(surface = 'grass') {
    if (!this.ensureReady()) return;
    const now = this.ctx.currentTime;
    if (surface === 'water') {
      this._playWaterLap();
      return;
    }
    const freq = surface === 'wood' ? 190 : 310;
    this._click(now, freq + Math.random() * 45, 0.07);
  }

  playHorn() {
    if (!this.ensureReady()) return;
    const now = this.ctx.currentTime;
    [440, 554].forEach((f) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.23);
    });
  }

  playBark(excited = false) {
    if (!this.ensureReady()) return;
    const now = this.ctx.currentTime;
    const count = excited ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const t = now + i * 0.18;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(340, t);
      o.frequency.exponentialRampToValueAtTime(175, t + 0.11);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.14);
    }
  }

  playCall(weaponKey = 'rifle') {
    if (!this.ensureReady()) return;
    const now = this.ctx.currentTime;
    if (weaponKey === 'shotgun') {
      // Duck/Goose reed call
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.14;
        const o = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(420, t);
        o.frequency.linearRampToValueAtTime(310, t + 0.11);
        filt.type = 'bandpass';
        filt.frequency.value = 950;
        filt.Q.value = 3.5;
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        o.connect(filt);
        filt.connect(g);
        g.connect(this.master);
        o.start(t);
        o.stop(t + 0.13);
      }
    } else {
      // Deep elk/bison horn lure
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(155, now);
      o.frequency.linearRampToValueAtTime(195, now + 0.18);
      o.frequency.linearRampToValueAtTime(135, now + 0.55);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.6);
    }
  }

  playAnimalSound(species) {
    if (!this.ensureReady()) return;
    const now = this.ctx.currentTime;
    if (species === 'duck') {
      this._playRubberDuckQuack(now);
    } else if (species === 'goose') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(310, now);
      o.frequency.linearRampToValueAtTime(430, now + 0.16);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.23);
    } else if (species === 'bison' || species === 'buffalo') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(species === 'buffalo' ? 78 : 92, now);
      o.frequency.linearRampToValueAtTime(58, now + 0.45);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.5);
    } else if (species === 'moose' || species === 'wildebeest') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(species === 'moose' ? 115 : 165, now);
      o.frequency.linearRampToValueAtTime(species === 'moose' ? 84 : 130, now + 0.38);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      o.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.45);
    } else if (species === 'bear' || species === 'lion' || species === 'tiger') {
      const o = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(species === 'lion' ? 105 : 130, now);
      o.frequency.exponentialRampToValueAtTime(54, now + 0.55);
      filt.type = 'lowpass';
      filt.frequency.value = 380;
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      o.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      o.start(now);
      o.stop(now + 0.62);
    } else if (species === 'croc') {
      if (this.noiseBuffer) {
        const n = this.ctx.createBufferSource();
        n.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = 1100;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        n.connect(filt);
        filt.connect(g);
        g.connect(this.master);
        n.start(now);
        n.stop(now + 0.38);
      }
    }
  }

  playCash() {
    if (!this.ensureReady()) return;
    const now = this.ctx.currentTime;
    [988, 1318, 1760].forEach((f, idx) => {
      const t = now + idx * 0.06;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.24);
    });
  }

  playTrophyFanfare() {
    if (!this.ensureReady()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const t = now + idx * 0.09;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.34);
    });
  }

  playUiClick() {
    if (!this.ensureReady()) return;
    this._click(this.ctx.currentTime, 880, 0.06);
  }

  _click(time, freq, vol = 0.12) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, time);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.45), time + 0.05);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
    o.connect(g);
    g.connect(this.master);
    o.start(time);
    o.stop(time + 0.065);
  }
}

export const sound = new SoundEngine();
