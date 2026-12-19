/**
 * Procedural Web Audio synth sound engine for Driftplow.
 * Produces crisp, cozy winter audio: filtered engine purr, dynamic snow-scrape fizz,
 * drift powder whoosh, pentatonic bell combo chimes, cone pops, bump thuds,
 * upgrade ratchet chords, and block-clear sleigh-bell fanfare.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;

  // Continuous loop nodes
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  private scrapeGain: GainNode | null = null;
  private scrapeFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;

  private lastTickSecond = -1;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
      this.setupContinuousLoops();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Soft pink-ish noise feels warmer and more velvety like snow
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.9));
    }
    return buffer;
  }

  private setupContinuousLoops(): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;

    // 1. Cozy soft engine purr
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 180;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'triangle';
    this.engineOsc.frequency.value = 54;

    this.engineSubOsc = ctx.createOscillator();
    this.engineSubOsc.type = 'sawtooth';
    this.engineSubOsc.frequency.value = 27;

    const subGain = ctx.createGain();
    subGain.gain.value = 0.28;

    this.engineOsc.connect(this.engineFilter);
    this.engineSubOsc.connect(subGain);
    subGain.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);
    this.engineOsc.start();
    this.engineSubOsc.start();

    // 2. Dynamic snow scraping hiss (filtered noise)
    const noiseBuf = this.createNoiseBuffer(2.0);
    const scrapeSrc = ctx.createBufferSource();
    scrapeSrc.buffer = noiseBuf;
    scrapeSrc.loop = true;

    this.scrapeFilter = ctx.createBiquadFilter();
    this.scrapeFilter.type = 'bandpass';
    this.scrapeFilter.frequency.value = 1100;
    this.scrapeFilter.Q.value = 0.9;

    this.scrapeGain = ctx.createGain();
    this.scrapeGain.gain.value = 0;

    scrapeSrc.connect(this.scrapeFilter);
    this.scrapeFilter.connect(this.scrapeGain);
    this.scrapeGain.connect(this.masterGain);
    scrapeSrc.start();

    // 3. Drift tire powder whoosh
    const driftSrc = ctx.createBufferSource();
    driftSrc.buffer = noiseBuf;
    driftSrc.loop = true;

    this.driftFilter = ctx.createBiquadFilter();
    this.driftFilter.type = 'highpass';
    this.driftFilter.frequency.value = 1500;

    this.driftGain = ctx.createGain();
    this.driftGain.gain.value = 0;

    driftSrc.connect(this.driftFilter);
    this.driftFilter.connect(this.driftGain);
    this.driftGain.connect(this.masterGain);
    driftSrc.start();
  }

  public updateContinuous(
    active: boolean,
    speedRatio: number,
    snowPlowAmount: number,
    isDrifting: boolean
  ): void {
    if (!this.ctx || !this.engineGain || !this.scrapeGain || !this.driftGain) return;
    const now = this.ctx.currentTime;

    if (!active || this.muted) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.scrapeGain.gain.setTargetAtTime(0, now, 0.06);
      this.driftGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    const s = Math.max(0, Math.min(1.4, speedRatio));
    this.engineOsc!.frequency.setTargetAtTime(48 + s * 62, now, 0.06);
    this.engineSubOsc!.frequency.setTargetAtTime(24 + s * 31, now, 0.06);
    this.engineFilter!.frequency.setTargetAtTime(140 + s * 220, now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.032 + Math.min(s, 1) * 0.048, now, 0.06);

    const p = Math.max(0, Math.min(1, snowPlowAmount));
    const scrapeTarget = p > 0.02 ? (0.045 + p * 0.14) * Math.min(1, s * 1.6) : 0;
    this.scrapeFilter!.frequency.setTargetAtTime(780 + p * 1050 + s * 320, now, 0.05);
    this.scrapeGain.gain.setTargetAtTime(scrapeTarget, now, 0.05);

    const driftTarget = isDrifting && s > 0.25 ? 0.075 * Math.min(1, s) : 0;
    this.driftFilter!.frequency.setTargetAtTime(1250 + s * 900, now, 0.05);
    this.driftGain.gain.setTargetAtTime(driftTarget, now, 0.05);
  }

  /** Crisp ascending pentatonic chime when combo multiplier rises! */
  public playComboChime(combo: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const freq = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const over = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    over.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    over.frequency.setValueAtTime(freq * 2, now);

    const overGain = this.ctx.createGain();
    overGain.gain.value = 0.22;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    over.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    over.start(now);
    osc.stop(now + 0.4);
    over.stop(now + 0.4);
  }

  /** Playful pop when knocking over a traffic cone. */
  public playConePop(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Cushioned bump thud on building/car collision. */
  public playBump(strength = 1): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const amp = Math.max(0.08, Math.min(0.28, 0.2 * strength));

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    gain.gain.setValueAtTime(amp, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  /** Subtle warm tick for final 10 seconds countdown. */
  public playCountdownTick(secondsLeft: number): void {
    const sec = Math.ceil(secondsLeft);
    if (sec === this.lastTickSecond || sec > 10 || sec <= 0) return;
    this.lastTickSecond = sec;
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(sec <= 3 ? 880 : 660, now);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public resetCountdownTick(): void {
    this.lastTickSecond = -1;
  }

  /** Cheerful upgrade purchase sound (ratchet click + warm ascending chord). */
  public playUpgrade(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  /** Cozy winter bell fanfare when a town block is cleared! */
  public playRoundClear(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = this.ctx!.createOscillator();
      const over = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      over.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      over.frequency.setValueAtTime(freq * 2, t);
      const og = this.ctx!.createGain();
      og.gain.value = 0.25;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(gain);
      over.connect(og);
      og.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      over.start(t);
      osc.stop(t + 0.75);
      over.stop(t + 0.75);
    });
  }

  /** Gentle descending tone when time expires before reaching target %. */
  public playTimeUp(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [392, 349.23, 293.66].forEach((freq, idx) => {
      const t = now + idx * 0.14;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
