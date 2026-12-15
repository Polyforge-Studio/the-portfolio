import { AUDIO_CONFIG } from '../config/portfolioConfig';

export interface NoirAudioState {
  isPlaying: boolean;
  isMuted: boolean;
  isDucked: boolean;
  volume: number;
  sourcePath: string;
  errorMessage: string | null;
}

const AUDIO_SOURCES = Array.from(
  new Set(
    [
      AUDIO_CONFIG.themePath.trim(),
      AUDIO_CONFIG.themePath.startsWith('/')
        ? `.${AUDIO_CONFIG.themePath.trim()}`
        : `./${AUDIO_CONFIG.themePath.trim()}`,
    ].filter(Boolean)
  )
);

/**
 * Direct HTML5 <audio> player for the uploaded noir theme MP3.
 * - Attempts unmuted autoplay immediately on page load (unlocks on first
 *   interaction anywhere if blocked by browser policy).
 * - Automatically fades out and mutes/pauses whenever a project viewport modal,
 *   iframe experience, or video opens, and smoothly fades back in to the
 *   user's saved volume when closed (respecting manual mute).
 */
class NoirAudioEngine {
  private audioEl: HTMLAudioElement | null = null;
  private sourceIndex = 0;
  private isPlaying = false;
  private isMuted = false;
  private userVolume = AUDIO_CONFIG.defaultVolume;
  private errorMessage: string | null = null;
  private awaitingGestureUnlock = false;
  private userExplicitlyMuted = false;
  private unlockListenersAttached = false;

  // Automatic ducking/muting state for active project modals, iframes & videos
  private experienceOpen = false;
  private activeVideos = new Set<HTMLVideoElement>();
  private isDucked = false;
  private resumeAfterDucking = false;
  private fadeTimer: number | null = null;

  private listeners = new Set<(state: NoirAudioState) => void>();

  constructor() {
    if (typeof window !== 'undefined') {
      this.initHtml5Audio();
      this.attachVideoListeners();
    }
  }

  private initHtml5Audio() {
    const audio = new Audio();
    audio.src = AUDIO_SOURCES[0];
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = AUDIO_CONFIG.defaultVolume;
    audio.muted = false;

    audio.addEventListener('play', () => {
      this.errorMessage = null;
      if (!this.isDucked) {
        this.isPlaying = !audio.muted;
        this.emit();
      }
    });

    audio.addEventListener('playing', () => {
      this.errorMessage = null;
      if (!this.isDucked) {
        this.isPlaying = !audio.muted;
        this.emit();
      }
    });

    audio.addEventListener('pause', () => {
      this.isPlaying = false;
      this.emit();
    });

    audio.addEventListener('volumechange', () => {
      // Do not overwrite userVolume during automated fade-out / fade-in ramps
      if (!this.isDucked && this.fadeTimer === null) {
        this.isMuted = audio.muted;
        this.isPlaying = !audio.paused && !audio.muted;
        this.emit();
      }
    });

    audio.addEventListener('error', () => {
      const code = audio.error?.code;
      const msg =
        audio.error?.message || `Media error code ${code ?? 'unknown'}`;
      const failedSrc = AUDIO_SOURCES[this.sourceIndex];
      console.error(
        `[NoirAudio] Failed to load "${failedSrc}": ${msg}`,
        audio.error
      );

      if (this.sourceIndex + 1 < AUDIO_SOURCES.length) {
        this.sourceIndex += 1;
        const nextSrc = AUDIO_SOURCES[this.sourceIndex];
        console.warn(`[NoirAudio] Retrying relative path "${nextSrc}"`);
        audio.src = nextSrc;
        audio.load();
        if (!this.userExplicitlyMuted && !this.isDucked) {
          this.attemptAutoplayOnLoad();
        }
        this.emit();
        return;
      }

      this.isPlaying = false;
      this.errorMessage = `Unable to load audio (${msg})`;
      this.emit();
    });

    this.audioEl = audio;
    this.attemptAutoplayOnLoad();
  }

  private attachVideoListeners() {
    if (typeof document === 'undefined') return;

    const handleVideoPlay = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLVideoElement) {
        this.activeVideos.add(target);
        this.syncDuckState();
      }
    };

    const handleVideoStop = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLVideoElement && this.activeVideos.has(target)) {
        this.activeVideos.delete(target);
        this.syncDuckState();
      }
    };

    document.addEventListener('play', handleVideoPlay, true);
    document.addEventListener('pause', handleVideoStop, true);
    document.addEventListener('ended', handleVideoStop, true);
  }

  private clearFade() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private attemptAutoplayOnLoad() {
    if (!this.audioEl || this.userExplicitlyMuted || this.isDucked) return;

    const targetVolume =
      this.userVolume > 0 ? this.userVolume : AUDIO_CONFIG.defaultVolume;
    this.audioEl.muted = false;
    this.audioEl.volume = targetVolume;

    const playPromise = this.audioEl.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (this.isDucked || this.userExplicitlyMuted) return;
          this.awaitingGestureUnlock = false;
          this.isMuted = false;
          this.isPlaying = true;
          this.removeUnlockListeners();
          this.emit();
        })
        .catch(() => {
          // Browser blocked unmuted autoplay on initial load:
          // prime muted stream if permitted and unlock immediately on first interaction.
          if (!this.audioEl || this.userExplicitlyMuted) return;
          this.awaitingGestureUnlock = true;
          this.isMuted = true;
          this.isPlaying = false;
          this.audioEl.muted = true;
          this.audioEl.play().catch(() => {
            // Even muted autoplay blocked until first gesture; handled by unlock listeners.
          });
          this.attachUnlockListeners();
          this.emit();
        });
    }
  }

  private handleGlobalUnlockGesture = (event: Event) => {
    if (
      !this.audioEl ||
      this.userExplicitlyMuted ||
      !this.awaitingGestureUnlock ||
      this.isDucked
    ) {
      if (this.userExplicitlyMuted) {
        this.removeUnlockListeners();
      }
      return;
    }

    // Let the corner HUD mute/unmute button or slider handle its own click/drag cleanly
    const target = event.target as HTMLElement | null;
    if (target?.closest?.('[data-audio-hud]')) {
      return;
    }

    this.unlockPlaybackSynchronously();
  };

  private attachUnlockListeners() {
    if (this.unlockListenersAttached || typeof window === 'undefined') return;
    this.unlockListenersAttached = true;
    window.addEventListener('pointerdown', this.handleGlobalUnlockGesture, {
      capture: true,
    });
    window.addEventListener('click', this.handleGlobalUnlockGesture, {
      capture: true,
    });
    window.addEventListener('keydown', this.handleGlobalUnlockGesture, {
      capture: true,
    });
    window.addEventListener('touchstart', this.handleGlobalUnlockGesture, {
      capture: true,
      passive: true,
    });
  }

  private removeUnlockListeners() {
    if (!this.unlockListenersAttached || typeof window === 'undefined') return;
    this.unlockListenersAttached = false;
    window.removeEventListener('pointerdown', this.handleGlobalUnlockGesture, {
      capture: true,
    });
    window.removeEventListener('click', this.handleGlobalUnlockGesture, {
      capture: true,
    });
    window.removeEventListener('keydown', this.handleGlobalUnlockGesture, {
      capture: true,
    });
    window.removeEventListener('touchstart', this.handleGlobalUnlockGesture, {
      capture: true,
    });
  }

  private unlockPlaybackSynchronously() {
    if (!this.audioEl) return;

    this.clearFade();
    this.removeUnlockListeners();
    this.awaitingGestureUnlock = false;
    this.userExplicitlyMuted = false;
    this.errorMessage = null;

    const targetVolume =
      this.userVolume > 0 ? this.userVolume : AUDIO_CONFIG.defaultVolume;
    this.userVolume = targetVolume;
    this.isMuted = false;

    this.audioEl.muted = false;
    this.audioEl.volume = targetVolume;
    const playPromise = this.audioEl.play();
    this.isPlaying = true;
    this.emit();

    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        console.error('[NoirAudio] HTML5 audio play() rejected:', err);
        this.isPlaying = false;
        this.isMuted = true;
        this.errorMessage = err?.message || 'Playback blocked by browser';
        this.emit();
      });
    }
  }

  /**
   * Called by the application whenever a project experience / iframe modal opens or closes.
   */
  public setExperienceOpen(open: boolean): void {
    if (this.experienceOpen === open) return;
    this.experienceOpen = open;
    this.syncDuckState();
  }

  private syncDuckState() {
    const shouldDuck = this.experienceOpen || this.activeVideos.size > 0;
    if (shouldDuck && !this.isDucked) {
      this.duckAudio();
    } else if (!shouldDuck && this.isDucked) {
      this.unduckAudio();
    }
  }

  private duckAudio() {
    this.clearFade();
    this.isDucked = true;

    // Remember whether background music should resume automatically when closed:
    // true if the user had NOT manually muted (even if awaiting initial unlock,
    // because clicking to launch a project counts as page interaction).
    this.resumeAfterDucking = !this.userExplicitlyMuted;
    this.removeUnlockListeners();
    this.awaitingGestureUnlock = false;

    // Immediately reflect muted state on the corner icon while fading smoothly
    this.isMuted = true;
    this.isPlaying = false;
    this.emit();

    if (!this.audioEl) return;
    const audio = this.audioEl;

    if (audio.paused || audio.muted || audio.volume <= 0.01) {
      audio.pause();
      audio.muted = true;
      return;
    }

    const startVolume = audio.volume;
    const steps = 12;
    const stepMs = 28; // ~336ms smooth fade-out
    let step = 0;

    this.fadeTimer = window.setInterval(() => {
      step += 1;
      const progress = step / steps;
      const nextVol = Math.max(0, startVolume * (1 - progress));
      audio.volume = nextVol;

      if (step >= steps) {
        this.clearFade();
        audio.pause();
        audio.muted = true;
        audio.volume = this.userVolume;
      }
    }, stepMs);
  }

  private unduckAudio() {
    this.clearFade();
    this.isDucked = false;

    if (this.userExplicitlyMuted || !this.resumeAfterDucking) {
      this.resumeAfterDucking = false;
      this.isMuted = true;
      this.isPlaying = false;
      this.emit();
      return;
    }

    this.resumeAfterDucking = false;
    if (!this.audioEl) return;
    const audio = this.audioEl;

    const targetVolume =
      this.userVolume > 0 ? this.userVolume : AUDIO_CONFIG.defaultVolume;
    this.userVolume = targetVolume;

    audio.volume = 0.01;
    audio.muted = false;
    this.isMuted = false;
    this.isPlaying = true;
    this.emit();

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        console.error('[NoirAudio] Resume after experience failed:', err);
        this.clearFade();
        this.isPlaying = false;
        this.isMuted = true;
        this.emit();
      });
    }

    const steps = 16;
    const stepMs = 32; // ~512ms smooth fade-in back to saved volume
    let step = 0;

    this.fadeTimer = window.setInterval(() => {
      if (!this.isPlaying || this.isMuted || this.isDucked) {
        this.clearFade();
        return;
      }
      step += 1;
      const progress = step / steps;
      audio.volume = Math.min(targetVolume, targetVolume * progress);

      if (step >= steps) {
        audio.volume = targetVolume;
        this.clearFade();
      }
    }, stepMs);
  }

  public subscribe(listener: (state: NoirAudioState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): NoirAudioState {
    return {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      isDucked: this.isDucked,
      volume: this.userVolume,
      sourcePath: AUDIO_SOURCES[this.sourceIndex] ?? AUDIO_CONFIG.themePath,
      errorMessage: this.errorMessage,
    };
  }

  private emit() {
    const snapshot = this.getState();
    this.listeners.forEach((cb) => cb(snapshot));
  }

  /**
   * Ensures audio is playing if autoplay was blocked, without interrupting
   * an active unmuted stream or overriding an explicit manual mute.
   */
  public unlockIfNeeded(): void {
    if (!this.audioEl || this.userExplicitlyMuted || this.isDucked) return;

    if (
      this.awaitingGestureUnlock ||
      this.audioEl.paused ||
      this.audioEl.muted
    ) {
      this.unlockPlaybackSynchronously();
    }
  }

  public playFromUserGesture(): void {
    this.userExplicitlyMuted = false;
    this.isDucked = false;
    this.resumeAfterDucking = false;
    this.unlockPlaybackSynchronously();
  }

  /**
   * Corner toggle handler: explicitly calls audioElement.play() inside the
   * user click handler when unmuting, or pauses/mutes cleanly.
   */
  public toggleFromUserGesture(): void {
    if (!this.audioEl) return;

    this.clearFade();
    this.removeUnlockListeners();
    this.awaitingGestureUnlock = false;

    if (this.audioEl.paused || this.audioEl.muted || this.isMuted) {
      this.playFromUserGesture();
    } else {
      this.userExplicitlyMuted = true;
      this.resumeAfterDucking = false;
      this.audioEl.pause();
      this.audioEl.muted = true;
      this.isMuted = true;
      this.isPlaying = false;
      this.emit();
    }
  }

  public stayMuted(): void {
    this.clearFade();
    this.removeUnlockListeners();
    this.awaitingGestureUnlock = false;
    this.userExplicitlyMuted = true;
    this.resumeAfterDucking = false;
    this.isMuted = true;
    this.isPlaying = false;
    if (this.audioEl) {
      this.audioEl.muted = true;
      this.audioEl.pause();
    }
    this.emit();
  }

  public setVolume(value: number): void {
    const clamped = Math.max(0, Math.min(1, value));
    this.userVolume = clamped;
    this.clearFade();
    this.removeUnlockListeners();
    this.awaitingGestureUnlock = false;

    if (!this.audioEl) return;

    this.audioEl.volume = clamped;
    if (clamped > 0) {
      this.userExplicitlyMuted = false;
      this.isDucked = false;
      this.resumeAfterDucking = false;
      if (this.audioEl.muted || this.audioEl.paused) {
        this.audioEl.muted = false;
        this.isMuted = false;
        this.isPlaying = true;
        this.audioEl.play().catch((err) => {
          console.error('[NoirAudio] Volume change play() error:', err);
        });
      }
    } else {
      this.userExplicitlyMuted = true;
      this.resumeAfterDucking = false;
      this.audioEl.muted = true;
      this.isMuted = true;
      this.isPlaying = false;
    }
    this.emit();
  }

  public dispose() {
    this.clearFade();
    this.removeUnlockListeners();
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }
}

export const noirAudio = new NoirAudioEngine();
