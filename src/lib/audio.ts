// Free zero-dependency Web Audio synthesizer for Islamic ambient / duff rhythm presets

export type MusicPresetId = 'none' | 'naat-soft' | 'jumma-chime' | 'quran-ambient' | 'duff-beat';

class HitCutAudioEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private activePreset: MusicPresetId = 'none';
  private masterGain: GainNode | null = null;
  private destNode: MediaStreamAudioDestinationNode | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);
      this.destNode = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.destNode);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getStream(): MediaStream | null {
    if (this.activePreset === 'none') return null;
    this.ensureContext();
    return this.destNode ? this.destNode.stream : null;
  }

  public playChime(freq: number, duration = 1.4, volume = 0.25) {
    const ctx = this.ensureContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    if (this.masterGain) gain.connect(this.masterGain);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.05);
  }

  public playDuff(low = true) {
    const ctx = this.ensureContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const startFreq = low ? 135 : 220;
    osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(low ? 52 : 95, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(low ? 0.5 : 0.28, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    if (this.masterGain) gain.connect(this.masterGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
  }

  public start(preset: MusicPresetId, bpm = 92) {
    this.stop();
    if (preset === 'none') return;
    this.activePreset = preset;
    this.ensureContext();
    const intervalMs = Math.max(250, Math.round(60000 / Math.max(50, Math.min(160, bpm))));
    let step = 0;

    const tick = () => {
      if (this.activePreset === 'naat-soft') {
        const scale = [293.66, 329.63, 392.0, 440.0, 392.0, 329.63];
        this.playChime(scale[step % scale.length], 1.8, 0.2);
        if (step % 2 === 0) this.playDuff(true);
      } else if (this.activePreset === 'jumma-chime') {
        const scale = [261.63, 329.63, 392.0, 523.25];
        this.playChime(scale[step % scale.length], 2.0, 0.22);
        if (step % 4 === 0) this.playChime(196.0, 2.8, 0.14);
      } else if (this.activePreset === 'quran-ambient') {
        const scale = [220.0, 261.63, 293.66, 329.63];
        this.playChime(scale[step % scale.length], 2.6, 0.16);
      } else if (this.activePreset === 'duff-beat') {
        this.playDuff(step % 2 === 0);
        if (step % 4 === 2) this.playDuff(false);
        if (step % 4 === 0) this.playChime(329.63, 0.5, 0.1);
      }
      step++;
    };

    tick();
    this.timer = window.setInterval(tick, intervalMs);
  }

  public stop() {
    this.activePreset = 'none';
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}

export const hitCutAudio = new HitCutAudioEngine();
