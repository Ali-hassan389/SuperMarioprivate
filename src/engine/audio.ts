// Procedural Web Audio API sound effects — clean, zero external asset dependencies

export class SoundEffects {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public jump(isSuper: boolean): void {
    this.playTone(isSuper ? 220 : 280, isSuper ? 560 : 680, 0.14, 'triangle', 0.13);
  }

  public coin(): void {
    this.playTone(988, 988, 0.07, 'sine', 0.14, 0);
    this.playTone(1319, 1319, 0.22, 'sine', 0.14, 0.065);
  }

  public blockBump(): void {
    this.playTone(170, 95, 0.09, 'triangle', 0.15);
  }

  public brickBreak(): void {
    this.playTone(190, 60, 0.12, 'sawtooth', 0.12, 0);
    this.playTone(140, 48, 0.14, 'square', 0.08, 0.03);
  }

  public stomp(): void {
    this.playTone(320, 120, 0.09, 'triangle', 0.18, 0);
    this.playTone(460, 620, 0.08, 'sine', 0.1, 0.05);
  }

  public kick(): void {
    this.playTone(260, 520, 0.09, 'triangle', 0.15);
  }

  public powerup(): void {
    const notes = [392, 494, 587, 784, 988];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.09, 'triangle', 0.13, i * 0.055);
    });
  }

  public shrink(): void {
    this.playTone(480, 180, 0.24, 'sawtooth', 0.11);
  }

  public die(): void {
    this.playTone(520, 420, 0.12, 'triangle', 0.14, 0);
    this.playTone(390, 220, 0.22, 'triangle', 0.14, 0.12);
    this.playTone(200, 110, 0.3, 'triangle', 0.12, 0.34);
  }

  public flagpole(): void {
    const notes = [523, 659, 784, 1047, 784, 1047];
    const times = [0, 0.09, 0.18, 0.27, 0.42, 0.54];
    notes.forEach((n, i) => {
      this.playTone(n, n, i === notes.length - 1 ? 0.38 : 0.12, 'triangle', 0.14, times[i]);
    });
  }

  public pause(): void {
    this.playTone(659, 659, 0.06, 'sine', 0.1, 0);
    this.playTone(523, 523, 0.08, 'sine', 0.1, 0.07);
  }

  public gameOver(): void {
    const notes = [392, 370, 349, 311, 262];
    notes.forEach((n, i) => {
      this.playTone(n, n * 0.98, 0.2, 'triangle', 0.12, i * 0.16);
    });
  }
}
