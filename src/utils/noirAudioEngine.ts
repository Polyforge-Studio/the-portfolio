import { AUDIO_CONFIG } from '../config/portfolioConfig';

export interface NoirAudioState {
  initialized: boolean;
  isMuted: boolean;
  volume: number;
  rainEnabled: boolean;
  musicEnabled: boolean;
  customTrackAvailable: boolean;
}

/**
 * Atmospheric Neo-Noir Audio Engine
 * -------------------------------------------------------------------------
 * 1. Checks if /audio/noir-theme.mp3 exists with an audio/* content-type
 *    so Vite's SPA HTML fallback never triggers a console media error.
 * 2. Synthesizes continuous rain ambience via Web Audio API filtered pink noise
 *    with zero external file dependencies.
 * 3. Provides a subtle melancholic D-minor cello/piano pad fallback when
 *    no custom MP3 file has been added yet.
 */
class NoirAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private padInterval: number | null = null;
  private padNodes: AudioNode[] = [];
  private customTrackAvailable = false;
  private initialized = false;
  private isMuted = true;
  private volume = AUDIO_CONFIG.defaultVolume;
  private rainEnabled = true;
  private musicEnabled = true;
  private listeners = new Set<(state: NoirAudioState) => void>();

  public subscribe(listener: (state: NoirAudioState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): NoirAudioState {
    return {
      initialized: this.initialized,
      isMuted: this.isMuted,
      volume: this.volume,
      rainEnabled: this.rainEnabled,
      musicEnabled: this.musicEnabled,
      customTrackAvailable: this.customTrackAvailable,
    };
  }

  private emit() {
    const snapshot = this.getState();
    this.listeners.forEach((cb) => cb(snapshot));
  }

  public async initializeAndPlay(startMuted = false): Promise<void> {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;

      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = startMuted ? 0 : this.volume;
        this.masterGain.connect(this.ctx.destination);

        this.setupRainAmbience();
        await this.setupThemeTrackOrFallback();
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => {});
    }

    this.initialized = true;
    this.isMuted = startMuted;
    this.applyGains();

    if (this.audioEl && this.customTrackAvailable && !startMuted && this.musicEnabled) {
      this.audioEl.play().catch(() => {});
    }

    this.emit();
  }

  private setupRainAmbience() {
    if (!this.ctx || !this.masterGain) return;

    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(2, bufferSize, this.ctx.sampleRate);

    // Generate warm pink noise for steady urban rainfall
    for (let ch = 0; ch < 2; ch += 1) {
      const output = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 950;
    bandpass.Q.value = 0.45;

    const lowshelf = this.ctx.createBiquadFilter();
    lowshelf.type = 'lowshelf';
    lowshelf.frequency.value = 240;
    lowshelf.gain.value = 4;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = this.rainEnabled ? 0.52 : 0;

    noise.connect(bandpass);
    bandpass.connect(lowshelf);
    lowshelf.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    noise.start();
  }

  private async setupThemeTrackOrFallback(): Promise<void> {
    // Check cleanly if /audio/noir-theme.mp3 exists and is actually an audio file
    try {
      const response = await fetch(AUDIO_CONFIG.themePath, { method: 'HEAD' });
      const contentType = response.headers.get('content-type') || '';
      if (response.ok && contentType.startsWith('audio/')) {
        this.customTrackAvailable = true;
        this.audioEl = new Audio(AUDIO_CONFIG.themePath);
        this.audioEl.loop = true;
        this.audioEl.preload = 'auto';

        if (this.ctx && this.masterGain) {
          this.mediaSource = this.ctx.createMediaElementSource(this.audioEl);
          this.padGain = this.ctx.createGain();
          this.padGain.gain.value = this.musicEnabled ? 0.85 : 0;
          this.mediaSource.connect(this.padGain);
          this.padGain.connect(this.masterGain);
        }
        return;
      }
    } catch {
      // Fall back to synthesized noir strings/piano drone
    }

    this.customTrackAvailable = false;
    this.setupProceduralNoirPad();
  }

  private setupProceduralNoirPad() {
    if (!this.ctx || !this.masterGain) return;

    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = this.musicEnabled ? 0.22 : 0;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 520;
    lowpass.Q.value = 0.7;

    this.padGain.connect(lowpass);
    lowpass.connect(this.masterGain);

    // Deep melancholic cello-like D minor chord progression (D2, A2, F3, C3)
    const progression = [
      [73.42, 110.0, 174.61], // Dm
      [65.41, 98.0, 155.56],  // Cm
      [58.27, 87.31, 146.83], // Bbmaj
      [55.0, 82.41, 138.59],  // A7sus
    ];
    let step = 0;

    const triggerChord = () => {
      if (!this.ctx || !this.padGain) return;
      const now = this.ctx.currentTime;
      const freqs = progression[step % progression.length];
      step += 1;

      freqs.forEach((freq, idx) => {
        if (!this.ctx || !this.padGain) return;
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();

        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((idx - 1) * 4, now);

        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.22 : 0.14, now + 1.8);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 7.2);

        osc.connect(noteGain);
        noteGain.connect(this.padGain);

        osc.start(now);
        osc.stop(now + 7.4);
        this.padNodes.push(osc, noteGain);
      });
    };

    triggerChord();
    this.padInterval = window.setInterval(triggerChord, 7000);
  }

  private applyGains() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const targetMaster = this.isMuted ? 0 : this.volume;

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.08);

    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(
        this.rainEnabled ? 0.52 : 0,
        now,
        0.08
      );
    }
    if (this.padGain) {
      const musicLevel = this.customTrackAvailable ? 0.85 : 0.22;
      this.padGain.gain.setTargetAtTime(
        this.musicEnabled ? musicLevel : 0,
        now,
        0.12
      );
    }
  }

  public async toggleMute(): Promise<void> {
    if (!this.initialized) {
      await this.initializeAndPlay(false);
      return;
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => {});
    }

    this.isMuted = !this.isMuted;
    this.applyGains();

    if (this.audioEl && this.customTrackAvailable) {
      if (this.isMuted || !this.musicEnabled) {
        this.audioEl.pause();
      } else {
        this.audioEl.play().catch(() => {});
      }
    }

    this.emit();
  }

  public setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.volume > 0 && this.isMuted && this.initialized) {
      this.isMuted = false;
      if (this.audioEl && this.customTrackAvailable && this.musicEnabled) {
        this.audioEl.play().catch(() => {});
      }
    }
    this.applyGains();
    this.emit();
  }

  public toggleRain() {
    this.rainEnabled = !this.rainEnabled;
    this.applyGains();
    this.emit();
  }

  public toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    this.applyGains();
    if (this.audioEl && this.customTrackAvailable) {
      if (!this.musicEnabled || this.isMuted) {
        this.audioEl.pause();
      } else if (this.initialized) {
        this.audioEl.play().catch(() => {});
      }
    }
    this.emit();
  }

  public dispose() {
    if (this.padInterval !== null) {
      window.clearInterval(this.padInterval);
      this.padInterval = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
    }
  }
}

export const noirAudio = new NoirAudioEngine();
