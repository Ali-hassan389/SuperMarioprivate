// Authentic DOS PC Speaker (PIT Channel 2 ports 42h/43h/61h) Square-Wave Sound Synthesis

export class PCSpeakerAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

  /** Plays an authentic square-wave PC Speaker frequency tone (Hz) */
  private beep(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    delaySec = 0,
    volume = 0.08,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.setValueAtTime(volume, Math.max(now + 0.006, now + durationSec - 0.01));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.015);
  }

  public menuMove(): void {
    this.beep(660, 660, 0.035, 0, 0.06);
  }

  public menuSelect(): void {
    this.beep(523, 523, 0.05, 0, 0.07);
    this.beep(784, 784, 0.09, 0.055, 0.07);
  }

  public jump(isSuper: boolean): void {
    this.beep(isSuper ? 185 : 240, isSuper ? 480 : 620, 0.13, 0, 0.075);
  }

  public coin(): void {
    // Classic B5 (988Hz) -> E6 (1319Hz)
    this.beep(988, 988, 0.065, 0, 0.08);
    this.beep(1319, 1319, 0.19, 0.065, 0.08);
  }

  public blockBump(): void {
    this.beep(160, 82, 0.08, 0, 0.09);
  }

  public brickBreak(): void {
    this.beep(260, 90, 0.05, 0, 0.09);
    this.beep(190, 65, 0.07, 0.04, 0.08);
    this.beep(120, 50, 0.06, 0.08, 0.07);
  }

  public stomp(): void {
    this.beep(380, 130, 0.07, 0, 0.09);
    this.beep(520, 680, 0.06, 0.05, 0.07);
  }

  public kick(): void {
    this.beep(220, 560, 0.08, 0, 0.085);
  }

  public powerup(): void {
    const notes = [392, 494, 587, 784, 659, 784, 1047];
    notes.forEach((f, i) => this.beep(f, f, 0.055, i * 0.05, 0.075));
  }

  public shrink(): void {
    this.beep(520, 340, 0.07, 0, 0.08);
    this.beep(340, 220, 0.08, 0.075, 0.08);
    this.beep(220, 140, 0.11, 0.16, 0.08);
  }

  public pause(): void {
    this.beep(659, 659, 0.045, 0, 0.07);
    this.beep(523, 523, 0.045, 0.05, 0.07);
    this.beep(659, 659, 0.045, 0.1, 0.07);
    this.beep(523, 523, 0.07, 0.15, 0.07);
  }

  public die(): void {
    const notes = [494, 698, 698, 659, 587, 523];
    const times = [0, 0.08, 0.17, 0.27, 0.37, 0.48];
    notes.forEach((f, i) => this.beep(f, f, i === notes.length - 1 ? 0.22 : 0.08, times[i], 0.08));
  }

  public flagpole(): void {
    const notes = [392, 523, 659, 784, 659, 784, 1047];
    const times = [0, 0.08, 0.16, 0.24, 0.34, 0.42, 0.52];
    notes.forEach((f, i) => this.beep(f, f, i === notes.length - 1 ? 0.34 : 0.08, times[i], 0.08));
  }

  public gameOver(): void {
    const notes = [523, 392, 330, 440, 494, 440, 415, 466, 415, 330];
    notes.forEach((f, i) => this.beep(f, f, i === notes.length - 1 ? 0.35 : 0.11, i * 0.12, 0.075));
  }
}
