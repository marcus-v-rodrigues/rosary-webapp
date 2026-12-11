import type { PieceKind } from '../data/rosaryData';

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

/**
 * Sintetizador procedural em Web Audio API (zero assets externos):
 * recria o sussurro tátil de papel cartão recortado + nota acústica meditativa
 * para cada tipo de peça do terço.
 */
class PaperSoundEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Reproduz o efeito sonoro artesanal correspondente à peça do terço acionada:
   * um breve atrito de papel cartão (`65 ms`, ruído filtrado em `1450 Hz`) combinado
   * a uma nota suave em onda triangular afinada conforme o tipo da conta.
   *
   * @param stageType - Tipo da peça em foco (`'small'`, `'large'`, `'centerpiece'` ou `'cross'`). Padrão: `'small'`.
   *
   * @example
   * ```ts
   * paperSound.playStep('cross'); // Sussurro de papel + nota Mi4 (329.63 Hz)
   * ```
   */
  public playStep(stageType: PieceKind = 'small'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Sussurro curto de papel cartão (ruído branco filtrado em bandpass)
    const bufferSize = Math.floor(ctx.sampleRate * 0.065);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.14;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.Q.setValueAtTime(1.4, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.32, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // 2. Nota suave de harpa/madeira conforme a peça
    const freqMap: Record<PieceKind, number> = {
      small: 523.25, // Dó5 suave
      large: 392.0, // Sol4 quente
      centerpiece: 440.0, // Lá4 meditativo
      cross: 329.63 // Mi4 profundo
    };

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freqMap[stageType], now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }
}

export const paperSound = new PaperSoundEngine();
