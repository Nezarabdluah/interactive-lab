/**
 * Pure Non-Musical Interactive Physics Sound Effects (SFX) Engine
 *
 * 100% zero music — zero chords, zero melodies, zero musical instruments or pitched chimes.
 * Generates purely natural air/wind/plasma physics foley using filtered noise bursts:
 *  - Kinetic air whoosh when launching orbiting stars
 *  - Damped vacuum thud + soft plasma sizzle when a star crosses the event horizon
 *  - Broadband thruster wind surge when firing relativistic polar jets
 *  - Subtle interactive wind rush proportional to 3D camera drag speed (silent when idle)
 *  - Crisp 14ms mechanical observatory switch tick on camera angle changes
 */

function createPinkNoiseBuffer(ctx: AudioContext, seconds = 2.0): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  // Paul Kellet refined pink-noise filter (natural wind/air texture, zero tonal pitch)
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;

  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
    data[i] = pink * 0.09;
  }
  return buffer;
}

export class CosmicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private enabled = false;
  private paused = false;
  private lastImpactAt = 0;
  private lastWhooshAt = 0;

  public setEnabled(next: boolean): boolean {
    if (next === this.enabled) return this.enabled;
    if (next) {
      return this.start();
    }
    this.mute();
    return false;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setPaused(isPaused: boolean) {
    this.paused = isPaused;
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(isPaused ? 0.0001 : 0.65, now, 0.08);
  }

  private start(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      if (!this.ctx) {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        // Speaker-safe highpass + clean limiter
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 65;

        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.ratio.value = 4;

        const master = ctx.createGain();
        master.gain.value = 0.0001;
        master.connect(hp).connect(limiter).connect(ctx.destination);
        this.masterGain = master;

        const noiseBuffer = createPinkNoiseBuffer(ctx, 2.5);
        this.noiseBuffer = noiseBuffer;

        // Motion-only air-rush channel (completely silent at 0 gain until user drags/orbits)
        const windSrc = ctx.createBufferSource();
        windSrc.buffer = noiseBuffer;
        windSrc.loop = true;

        const windFilter = ctx.createBiquadFilter();
        windFilter.type = 'bandpass';
        windFilter.frequency.value = 260;
        windFilter.Q.value = 0.9;

        const windGain = ctx.createGain();
        windGain.gain.value = 0.0001;

        windSrc.connect(windFilter).connect(windGain).connect(master);
        windSrc.start();

        this.windSource = windSrc;
        this.windFilter = windFilter;
        this.windGain = windGain;
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(this.paused ? 0.0001 : 0.65, now, 0.06);
      }
      this.enabled = true;
      // Crisp non-musical mechanical switch tick confirming SFX are active
      this.playUiTick();
      return true;
    } catch {
      this.enabled = false;
      return false;
    }
  }

  private mute() {
    this.enabled = false;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.06);
    }
  }

  /** Subtle responsive air-rush ONLY while dragging/orbiting the camera (silent when still). */
  public updateMotionWind(dragSpeed: number, zoom: number) {
    if (!this.enabled || this.paused || !this.ctx || !this.windGain || !this.windFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    const clampedSpeed = Math.min(1, dragSpeed);
    const proximity = Math.max(0, Math.min(1, (zoom - 0.65) / 1.45));
    const targetGain = clampedSpeed > 0.02 ? clampedSpeed * (0.14 + proximity * 0.1) : 0.0001;
    const targetFreq = 190 + clampedSpeed * 520 + proximity * 140;

    this.windGain.gain.setTargetAtTime(targetGain, now, 0.09);
    this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
  }

  /** Crisp 14ms laboratory instrument click (pure high-passed air transient, zero pitch). */
  public playUiTick() {
    if (!this.enabled || this.paused || !this.ctx || !this.masterGain || !this.noiseBuffer) {
      return;
    }
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1850;
      filter.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

      src.connect(filter).connect(gain).connect(this.masterGain);
      src.start(now, Math.random() * 1.5, 0.03);
    } catch {
      // Ignore transient errors
    }
  }

  /** Kinetic air whoosh when launching orbiting stars or bursts. */
  public playLaunchWhoosh(intensity = 0.7) {
    if (!this.enabled || this.paused || !this.ctx || !this.masterGain || !this.noiseBuffer) {
      return;
    }
    const now = this.ctx.currentTime;
    if (now - this.lastWhooshAt < 0.09) return;
    this.lastWhooshAt = now;

    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.exponentialRampToValueAtTime(980, now + 0.09);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.26);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.32 * intensity, now + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      src.connect(filter).connect(gain).connect(this.masterGain);
      src.start(now, Math.random() * 1.5, 0.32);
    } catch {
      // Ignore transient errors
    }
  }

  /** Damped gravitational air-thud + brief plasma sizzle when a star crosses the horizon. */
  public playHorizonConsumption(intensity = 0.75) {
    if (!this.enabled || this.paused || !this.ctx || !this.masterGain || !this.noiseBuffer) {
      return;
    }
    const now = this.ctx.currentTime;
    if (now - this.lastImpactAt < 0.16) return;
    this.lastImpactAt = now;

    try {
      // 1. Short muffled low-pressure air thud (pure filtered noise burst — zero musical pitch)
      const thudSrc = this.ctx.createBufferSource();
      thudSrc.buffer = this.noiseBuffer;

      const thudFilter = this.ctx.createBiquadFilter();
      thudFilter.type = 'lowpass';
      thudFilter.frequency.setValueAtTime(190, now);
      thudFilter.frequency.exponentialRampToValueAtTime(75, now + 0.18);

      const thudGain = this.ctx.createGain();
      thudGain.gain.setValueAtTime(0.0001, now);
      thudGain.gain.linearRampToValueAtTime(0.42 * intensity, now + 0.015);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      thudSrc.connect(thudFilter).connect(thudGain).connect(this.masterGain);
      thudSrc.start(now, Math.random() * 1.5, 0.25);

      // 2. Subtle brief plasma flare sizzle (soft filtered air puff)
      const sizzleSrc = this.ctx.createBufferSource();
      sizzleSrc.buffer = this.noiseBuffer;

      const sizzleFilter = this.ctx.createBiquadFilter();
      sizzleFilter.type = 'bandpass';
      sizzleFilter.frequency.setValueAtTime(1400, now);
      sizzleFilter.frequency.exponentialRampToValueAtTime(520, now + 0.24);
      sizzleFilter.Q.value = 1.1;

      const sizzleGain = this.ctx.createGain();
      sizzleGain.gain.setValueAtTime(0.0001, now);
      sizzleGain.gain.linearRampToValueAtTime(0.14 * intensity, now + 0.02);
      sizzleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

      sizzleSrc.connect(sizzleFilter).connect(sizzleGain).connect(this.masterGain);
      sizzleSrc.start(now, Math.random() * 1.5, 0.28);
    } catch {
      // Ignore transient errors
    }
  }

  /** Broadband solar-wind / plasma jet thruster rush when firing polar jets. */
  public playJetSurge() {
    if (!this.enabled || this.paused || !this.ctx || !this.masterGain || !this.noiseBuffer) {
      return;
    }
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 0.8;
      filter.frequency.setValueAtTime(180, now);
      filter.frequency.exponentialRampToValueAtTime(1150, now + 0.35);
      filter.frequency.exponentialRampToValueAtTime(240, now + 1.25);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.36, now + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);

      src.connect(filter).connect(gain).connect(this.masterGain);
      src.start(now, Math.random() * 0.8, 1.35);
    } catch {
      // Ignore transient errors
    }
  }

  public dispose() {
    this.enabled = false;
    try {
      this.windSource?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore teardown errors
    }
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.windSource = null;
    this.windFilter = null;
    this.windGain = null;
  }
}
