// Procedural Web Audio sound engine:
// - Realistic formant-filtered cat "meow" for Mochi Cat Companion
// - Pleasant 4-note alarm chime for Focus Timer & 15-minute Activity Reminders

class SoundEngine {
  private ctx: AudioContext | null = null;
  public catSoundEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setCatSoundEnabled(next: boolean): boolean {
    this.catSoundEnabled = Boolean(next);
    return this.catSoundEnabled;
  }

  // Formant-synthesized soft cat "meow" (m-ee-aa-oo-w vowel contour)
  public playMeow(force = false): void {
    if (!force && !this.catSoundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.62;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';

    osc1.frequency.setValueAtTime(470, now);
    osc1.frequency.exponentialRampToValueAtTime(760, now + 0.16);
    osc1.frequency.exponentialRampToValueAtTime(640, now + 0.36);
    osc1.frequency.exponentialRampToValueAtTime(430, now + duration);

    osc2.frequency.setValueAtTime(472, now);
    osc2.frequency.exponentialRampToValueAtTime(764, now + 0.16);
    osc2.frequency.exponentialRampToValueAtTime(642, now + 0.36);
    osc2.frequency.exponentialRampToValueAtTime(432, now + duration);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(6.2, now);
    lfoGain.gain.setValueAtTime(11, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.Q.setValueAtTime(4.2, now);
    f1.frequency.setValueAtTime(820, now);
    f1.frequency.exponentialRampToValueAtTime(1450, now + 0.19);
    f1.frequency.exponentialRampToValueAtTime(920, now + duration);

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.Q.setValueAtTime(5.5, now);
    f2.frequency.setValueAtTime(1950, now);
    f2.frequency.exponentialRampToValueAtTime(2650, now + 0.18);
    f2.frequency.exponentialRampToValueAtTime(1550, now + duration);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.11, now + 0.08);
    env.gain.setValueAtTime(0.095, now + 0.32);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const f1Gain = ctx.createGain();
    f1Gain.gain.setValueAtTime(0.72, now);
    const f2Gain = ctx.createGain();
    f2Gain.gain.setValueAtTime(0.35, now);

    const mix = ctx.createGain();
    mix.gain.setValueAtTime(0.55, now);

    osc1.connect(mix);
    osc2.connect(mix);
    mix.connect(f1);
    mix.connect(f2);
    f1.connect(f1Gain);
    f2.connect(f2Gain);
    f1Gain.connect(env);
    f2Gain.connect(env);
    env.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
    lfo.stop(now + duration + 0.05);
  }

  // Pleasant 4-note chime (C5, E5, G5, C6) for Focus Timer & 15-min Reminders
  public playChimeAlarm(): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.16);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.16 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.16 + 0.42);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.16);
        osc.stop(ctx.currentTime + i * 0.16 + 0.48);
      });
    } catch {
      // ignore autoplay blocks
    }
  }
}

export const soundEngine = new SoundEngine();
