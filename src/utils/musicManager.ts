import { MusicTrack } from '../types/museum';

interface BuiltinPresetConfig {
  tempoMs: number;
  chords: Array<{ bass: number; notes: number[] }>;
  wave: OscillatorType;
}

const PRESETS: Record<
  NonNullable<MusicTrack['builtinPreset']>,
  BuiltinPresetConfig
> = {
  dreamy_doowop: {
    tempoMs: 340,
    wave: 'triangle',
    chords: [
      { bass: 130.81, notes: [261.63, 329.63, 392.0, 523.25] }, // C
      { bass: 110.0, notes: [220.0, 261.63, 329.63, 440.0] }, // Am
      { bass: 87.31, notes: [174.61, 220.0, 261.63, 349.23] }, // F
      { bass: 98.0, notes: [196.0, 246.94, 293.66, 392.0] }, // G
    ],
  },
  starlight_waltz: {
    tempoMs: 420,
    wave: 'sine',
    chords: [
      { bass: 146.83, notes: [293.66, 369.99, 440.0, 587.33] }, // D
      { bass: 123.47, notes: [246.94, 293.66, 369.99, 493.88] }, // Bm
      { bass: 98.0, notes: [196.0, 246.94, 293.66, 392.0] }, // G
      { bass: 110.0, notes: [220.0, 277.18, 329.63, 440.0] }, // A
    ],
  },
  sunset_acoustic: {
    tempoMs: 360,
    wave: 'triangle',
    chords: [
      { bass: 164.81, notes: [329.63, 415.3, 493.88, 659.25] }, // E
      { bass: 138.59, notes: [277.18, 329.63, 415.3, 554.37] }, // C#m
      { bass: 110.0, notes: [220.0, 277.18, 329.63, 440.0] }, // A
      { bass: 123.47, notes: [246.94, 311.13, 369.99, 493.88] }, // B
    ],
  },
  music_box: {
    tempoMs: 320,
    wave: 'sine',
    chords: [
      { bass: 261.63, notes: [523.25, 659.25, 783.99, 1046.5] },
      { bass: 220.0, notes: [440.0, 523.25, 659.25, 880.0] },
      { bass: 174.61, notes: [349.23, 440.0, 523.25, 698.46] },
      { bass: 196.0, notes: [392.0, 493.88, 587.33, 783.99] },
    ],
  },
};

export function extractYoutubeVideoId(url: string): string | null {
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const rx of patterns) {
    const m = trimmed.match(rx);
    if (m) return m[1];
  }
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  return null;
}

interface YTPlayerInstance {
  loadVideoById: (id: string) => void;
  cueVideoById?: (id: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (vol: number) => void;
  mute?: () => void;
  unMute?: () => void;
  getPlayerState?: () => number;
  getIframe?: () => HTMLIFrameElement;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          height?: string;
          width?: string;
          videoId?: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: () => void;
            onStateChange?: (event: { data: number }) => void;
            onError?: (event: { data: number }) => void;
          };
        },
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

class MusicManager {
  private ctx: AudioContext | null = null;
  private tracks: MusicTrack[] = [];
  private activeTrackId: string | null = null;
  private isPlaying = false;
  private manualPause = false;
  private softMode = false;
  private softFactor = 1.0;
  private targetSoftFactor = 1.0;
  private heartbeatMuted = false;
  private allMuted = false;
  private volume = 0.65;

  private builtinTimer: number | null = null;
  private step = 0;

  private audioEl: HTMLAudioElement | null = null;
  private envelopeTimer: number | null = null;

  private ytHostEl: HTMLElement | null = null;
  private ytPlayer: YTPlayerInstance | null = null;
  private ytReady = false;
  private ytPendingId: string | null = null;
  private ytLoadedVideoId: string | null = null;
  private ytScriptLoading = false;
  private songUnavailable = false;
  private statusListeners = new Set<(unavailable: boolean) => void>();

  constructor() {
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const handleReturn = () => {
        if (document.visibilityState === 'visible') {
          this.resumeIfUnexpectedlyPaused();
        }
      };
      document.addEventListener('visibilitychange', handleReturn);
      window.addEventListener('focus', () => this.resumeIfUnexpectedlyPaused());
      window.addEventListener('pageshow', () => this.resumeIfUnexpectedlyPaused());
      window.addEventListener('offline', () => {
        if (this.getActiveTrack()?.source === 'youtube') {
          this.setSongUnavailable(true);
        }
      });
      window.addEventListener('online', () => {
        const track = this.getActiveTrack();
        if (this.songUnavailable && track?.source === 'youtube' && track.url) {
          const vid = extractYoutubeVideoId(track.url);
          if (vid) {
            this.setSongUnavailable(false);
            this.ensureYouTubePlayer(vid);
          }
        }
      });
      window.addEventListener(
        'pointerdown',
        () => {
          if (this.isPlaying && !this.manualPause && this.audioEl?.paused) {
            this.resumeIfUnexpectedlyPaused();
          }
        },
        { passive: true },
      );
    }
  }

  private setSongUnavailable(val: boolean) {
    if (this.songUnavailable === val) return;
    this.songUnavailable = val;
    this.statusListeners.forEach((cb) => cb(val));
  }

  getSongUnavailable(): boolean {
    return this.songUnavailable;
  }

  onStatusChange(cb: (unavailable: boolean) => void): () => void {
    this.statusListeners.add(cb);
    cb(this.songUnavailable);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  setYouTubeHostElement(el: HTMLElement | null) {
    this.ytHostEl = el;
    if (el && this.ytPlayer) {
      try {
        const iframe = this.ytPlayer.getIframe?.();
        if (iframe && iframe.parentElement !== el) {
          el.innerHTML = '';
          el.appendChild(iframe);
          iframe.style.width = '100%';
          iframe.style.height = '100%';
          iframe.style.display = 'block';
          iframe.style.border = '0';
        }
      } catch {
        // ignore
      }
    } else if (el && !this.ytPlayer && this.ytPendingId) {
      this.ensureYouTubePlayer(this.ytPendingId);
    }
  }

  setTracks(tracks: MusicTrack[]) {
    this.tracks = tracks;
    if (
      tracks.length > 0 &&
      (!this.activeTrackId || !tracks.some((t) => t.id === this.activeTrackId))
    ) {
      this.activeTrackId = tracks[0].id;
    }
  }

  getActiveTrack(): MusicTrack | null {
    return (
      this.tracks.find((t) => t.id === this.activeTrackId) ||
      this.tracks[0] ||
      null
    );
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  getVolume(): number {
    return this.volume;
  }

  setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    this.applyOutputVolume();
  }

  setSoftMode(soft: boolean) {
    this.softMode = soft;
    this.targetSoftFactor = soft ? 0.35 : 1.0;
    this.ensureEnvelopeTimer();
    this.applyOutputVolume();
  }

  setAllMuted(muted: boolean) {
    this.allMuted = muted;
    if (this.audioEl) {
      this.audioEl.muted = muted;
    }
    if (this.ytPlayer && this.ytReady) {
      try {
        if (muted) {
          this.ytPlayer.mute?.();
        } else {
          this.ytPlayer.unMute?.();
        }
      } catch {
        // ignore YT errors
      }
    }
    this.applyOutputVolume();
    if (!muted) {
      this.resumeIfUnexpectedlyPaused();
    }
  }

  getAllMuted(): boolean {
    return this.allMuted;
  }

  private getEffectiveGain(): number {
    if (this.allMuted) return 0;
    return this.volume * this.softFactor;
  }

  private computeLoopFadeFactor(audio: HTMLAudioElement): number {
    const dur = audio.duration;
    const ct = audio.currentTime;
    if (!Number.isFinite(dur) || dur <= 3.0) {
      return 1;
    }
    if (ct < 1.0) {
      return Math.min(1, Math.max(0.02, ct / 1.0));
    }
    const rem = dur - ct;
    if (rem <= 1.0) {
      return Math.min(1, Math.max(0.02, rem / 1.0));
    }
    return 1;
  }

  private applyOutputVolume() {
    const eff = this.getEffectiveGain();
    if (this.audioEl) {
      const fadeFactor = this.computeLoopFadeFactor(this.audioEl);
      this.audioEl.volume = Math.max(0, Math.min(1, eff * fadeFactor));
    }
    if (this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.setVolume(Math.round(eff * 100));
      } catch {
        // ignore YT errors
      }
    }
  }

  private ensureEnvelopeTimer() {
    if (typeof window === 'undefined' || this.envelopeTimer !== null) return;
    this.envelopeTimer = window.setInterval(() => {
      let changed = false;
      if (Math.abs(this.softFactor - this.targetSoftFactor) > 0.005) {
        this.softFactor += (this.targetSoftFactor - this.softFactor) * 0.14;
        changed = true;
      } else if (this.softFactor !== this.targetSoftFactor) {
        this.softFactor = this.targetSoftFactor;
        changed = true;
      }

      if (this.audioEl && this.isPlaying && !this.manualPause) {
        if (this.audioEl.ended) {
          this.audioEl.loop = true;
          try {
            this.audioEl.currentTime = 0;
          } catch {
            // ignore
          }
          void this.audioEl.play().catch(() => {});
        }
        changed = true;
      }

      if (changed) {
        this.applyOutputVolume();
      } else if (!this.isPlaying) {
        this.stopEnvelopeTimer();
      }
    }, 50);
  }

  private stopEnvelopeTimer() {
    if (this.envelopeTimer !== null) {
      window.clearInterval(this.envelopeTimer);
      this.envelopeTimer = null;
    }
  }

  private resumeIfUnexpectedlyPaused() {
    if (!this.isPlaying || this.manualPause) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    const track = this.getActiveTrack();
    if (track?.source === 'mp3' && this.audioEl && this.audioEl.paused) {
      this.audioEl.loop = true;
      this.audioEl.muted = this.allMuted;
      void this.audioEl.play().catch(() => {});
      this.ensureEnvelopeTimer();
    } else if (track?.source === 'youtube' && this.ytPlayer && this.ytReady) {
      try {
        const st = this.ytPlayer.getPlayerState?.();
        if (st !== 1 && st !== 3) {
          this.ytPlayer.playVideo();
        }
      } catch {
        // ignore
      }
    }
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private ensureAudioElement(): HTMLAudioElement {
    if (!this.audioEl) {
      const audio = new Audio();
      audio.loop = true;
      audio.preload = 'auto';
      audio.muted = this.allMuted;
      audio.addEventListener('ended', () => {
        if (!this.isPlaying || this.manualPause) return;
        audio.loop = true;
        try {
          audio.currentTime = 0;
        } catch {
          // ignore
        }
        void audio.play().catch(() => {});
      });
      audio.addEventListener('timeupdate', () => {
        this.applyOutputVolume();
      });
      this.audioEl = audio;
    }
    this.audioEl.loop = true;
    this.audioEl.muted = this.allMuted;
    return this.audioEl;
  }

  private ensureYouTubePlayer(videoId: string) {
    if (typeof window === 'undefined') return;
    this.ytPendingId = videoId;

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.setSongUnavailable(true);
    }

    if (this.ytPlayer && this.ytReady) {
      if (this.ytLoadedVideoId !== videoId) {
        this.ytLoadedVideoId = videoId;
        this.setSongUnavailable(false);
        if (this.isPlaying) {
          this.ytPlayer.loadVideoById(videoId);
        } else {
          this.ytPlayer.cueVideoById?.(videoId);
        }
      }
      this.applyOutputVolume();
      if (this.isPlaying) {
        this.ytPlayer.playVideo();
      }
      return;
    }

    if (window.YT?.Player && !this.ytPlayer) {
      let targetEl: HTMLElement;
      if (this.ytHostEl) {
        this.ytHostEl.innerHTML = '';
        targetEl = document.createElement('div');
        targetEl.style.width = '100%';
        targetEl.style.height = '100%';
        this.ytHostEl.appendChild(targetEl);
      } else {
        targetEl = document.createElement('div');
        targetEl.id = 'our-museum-yt-host';
        targetEl.style.position = 'fixed';
        targetEl.style.width = '200px';
        targetEl.style.height = '113px';
        targetEl.style.bottom = '16px';
        targetEl.style.right = '16px';
        targetEl.style.zIndex = '15';
        document.body.appendChild(targetEl);
      }

      this.ytPlayer = new window.YT.Player(targetEl, {
        height: '113',
        width: '200',
        videoId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          playsinline: 1,
          loop: 1,
          playlist: videoId,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            this.ytReady = true;
            this.ytLoadedVideoId = videoId;
            try {
              const iframe = this.ytPlayer?.getIframe?.();
              if (iframe) {
                if (this.ytHostEl && iframe.parentElement !== this.ytHostEl) {
                  this.ytHostEl.innerHTML = '';
                  this.ytHostEl.appendChild(iframe);
                }
                iframe.style.width = '100%';
                iframe.style.height = '100%';
                iframe.style.display = 'block';
                iframe.style.border = '0';
              }
            } catch {
              // ignore
            }
            if (this.allMuted) {
              this.ytPlayer?.mute?.();
            }
            this.applyOutputVolume();
            if (this.ytPendingId && this.ytPendingId !== videoId) {
              this.ytLoadedVideoId = this.ytPendingId;
              if (this.isPlaying) {
                this.ytPlayer?.loadVideoById(this.ytPendingId);
                this.ytPlayer?.playVideo();
              } else {
                this.ytPlayer?.cueVideoById?.(this.ytPendingId);
              }
            } else if (this.isPlaying) {
              this.ytPlayer?.playVideo();
            } else {
              this.ytPlayer?.cueVideoById?.(videoId);
            }
          },
          onStateChange: (event) => {
            // 1 = PLAYING, 5 = CUED
            if (event.data === 1 || event.data === 5) {
              this.setSongUnavailable(false);
            }
            // YT.PlayerState.ENDED === 0: fallback restart immediately
            if (event.data === 0 && this.isPlaying && !this.manualPause) {
              this.ytPlayer?.seekTo?.(0, true);
              this.ytPlayer?.playVideo();
            }
          },
          onError: () => {
            this.setSongUnavailable(true);
          },
        },
      });
      return;
    }

    if (!this.ytScriptLoading) {
      this.ytScriptLoading = true;
      window.onYouTubeIframeAPIReady = () => {
        if (this.ytPendingId) {
          this.ensureYouTubePlayer(this.ytPendingId);
        }
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        this.setSongUnavailable(true);
      };
      document.head.appendChild(script);
    }
  }

  private playTone(
    freq: number,
    duration: number,
    baseVol: number,
    type: OscillatorType,
    delay = 0,
  ) {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    const eff = this.getEffectiveGain();
    const vol = baseVol * eff;
    if (vol <= 0.0002) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.softMode ? 900 : 1650, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private stopBuiltinLoop() {
    if (this.builtinTimer !== null) {
      window.clearTimeout(this.builtinTimer);
      this.builtinTimer = null;
    }
  }

  private stopMp3() {
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  private stopYouTube() {
    if (this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.pauseVideo();
      } catch {
        // ignore
      }
    }
  }

  private startCurrentSource() {
    const track = this.getActiveTrack();
    if (!track) return;

    this.manualPause = false;
    this.stopBuiltinLoop();
    if (track.source !== 'mp3') {
      this.stopMp3();
    }
    if (track.source !== 'youtube') {
      this.stopYouTube();
      this.setSongUnavailable(false);
    }

    if (track.source === 'builtin') {
      const presetKey = track.builtinPreset || 'dreamy_doowop';
      const preset = PRESETS[presetKey];
      this.ensureAudioContext();
      this.ensureEnvelopeTimer();

      const tick = () => {
        if (!this.isPlaying || this.getActiveTrack()?.id !== track.id) return;
        const chordIdx = Math.floor(this.step / 6) % preset.chords.length;
        const beatInBar = this.step % 6;
        const chord = preset.chords[chordIdx];

        if (beatInBar === 0) {
          this.playTone(chord.bass, 1.35, 0.08, 'sine');
          chord.notes.forEach((n, idx) => {
            this.playTone(n, 0.9, 0.038, preset.wave, idx * 0.02);
          });
        } else if (beatInBar === 3) {
          this.playTone(chord.bass * 1.5, 0.7, 0.05, 'sine');
          chord.notes.slice(0, 3).forEach((n) => {
            this.playTone(n, 0.55, 0.028, preset.wave);
          });
        } else {
          const note = chord.notes[beatInBar % chord.notes.length];
          this.playTone(note * 1.5, 0.45, 0.022, 'sine');
        }

        this.step += 1;
        this.builtinTimer = window.setTimeout(tick, preset.tempoMs);
      };
      tick();
    } else if (track.source === 'mp3' && track.url) {
      const audio = this.ensureAudioElement();
      if (audio.src !== track.url) {
        audio.src = track.url;
      }
      audio.loop = true;
      audio.muted = this.allMuted;
      this.applyOutputVolume();
      if (audio.paused) {
        void audio.play().catch(() => {});
      }
      this.ensureEnvelopeTimer();
    } else if (track.source === 'youtube' && track.url) {
      const vid = extractYoutubeVideoId(track.url);
      if (vid) {
        this.ensureYouTubePlayer(vid);
        this.ensureEnvelopeTimer();
      } else {
        this.setSongUnavailable(true);
      }
    }
  }

  preloadTrack(trackId?: string) {
    if (typeof window === 'undefined') return;
    if (trackId && this.tracks.some((t) => t.id === trackId)) {
      this.activeTrackId = trackId;
    }
    const track = this.getActiveTrack();
    if (!track) return;
    if (track.source === 'mp3' && track.url) {
      const audio = this.ensureAudioElement();
      if (audio.src !== track.url) {
        audio.src = track.url;
        audio.load();
      }
    } else if (track.source === 'youtube' && track.url) {
      const vid = extractYoutubeVideoId(track.url);
      if (vid) {
        this.ensureYouTubePlayer(vid);
      }
    }
  }

  startGuidedSong(trackId?: string) {
    const resolvedId =
      trackId && this.tracks.some((t) => t.id === trackId)
        ? trackId
        : this.tracks[0]?.id;

    // Never restart/reset if the same song is already playing continuously
    if (this.isPlaying && (!resolvedId || resolvedId === this.activeTrackId)) {
      this.setSoftMode(false);
      this.resumeIfUnexpectedlyPaused();
      return;
    }

    if (resolvedId) {
      this.activeTrackId = resolvedId;
    }
    this.softMode = false;
    this.softFactor = 1.0;
    this.targetSoftFactor = 1.0;
    this.step = 0;
    if (this.audioEl) {
      try {
        this.audioEl.currentTime = 0;
      } catch {
        // ignore if metadata not loaded yet
      }
    }
    this.play();
  }

  play() {
    this.isPlaying = true;
    this.manualPause = false;
    this.startCurrentSource();
  }

  fadeInIntro() {
    const target = this.volume;
    this.softMode = true;
    this.targetSoftFactor = 0.35;
    this.play();
    window.setTimeout(() => {
      if (this.isPlaying) {
        this.softMode = false;
        this.targetSoftFactor = 1.0;
        this.volume = target;
        this.applyOutputVolume();
      }
    }, 2200);
  }

  pause() {
    this.isPlaying = false;
    this.manualPause = true;
    this.stopBuiltinLoop();
    this.stopMp3();
    this.stopYouTube();
    this.stopEnvelopeTimer();
  }

  toggle(): boolean {
    if (this.isPlaying) {
      this.pause();
      return false;
    }
    this.play();
    return true;
  }

  switchToTrack(trackId?: string, onlyIfPlaying = true) {
    if (!trackId) return;
    if (trackId === this.activeTrackId) return;
    const exists = this.tracks.some((t) => t.id === trackId);
    if (!exists) return;

    this.activeTrackId = trackId;
    if (this.isPlaying || !onlyIfPlaying) {
      this.isPlaying = true;
      this.manualPause = false;
      this.startCurrentSource();
    }
  }

  nextTrack(): MusicTrack | null {
    if (this.tracks.length === 0) return null;
    if (this.tracks.length === 1) {
      const only = this.tracks[0];
      this.activeTrackId = only.id;
      if (this.audioEl) {
        this.audioEl.loop = true;
        try {
          this.audioEl.currentTime = 0;
        } catch {
          // ignore
        }
      }
      if (this.isPlaying) {
        this.startCurrentSource();
      }
      return only;
    }
    const idx = this.tracks.findIndex((t) => t.id === this.activeTrackId);
    const next = this.tracks[(idx + 1) % this.tracks.length];
    this.activeTrackId = next.id;
    if (this.isPlaying) {
      this.startCurrentSource();
    }
    return next;
  }

  prevTrack(): MusicTrack | null {
    if (this.tracks.length === 0) return null;
    if (this.tracks.length === 1) {
      const only = this.tracks[0];
      this.activeTrackId = only.id;
      if (this.audioEl) {
        this.audioEl.loop = true;
        try {
          this.audioEl.currentTime = 0;
        } catch {
          // ignore
        }
      }
      if (this.isPlaying) {
        this.startCurrentSource();
      }
      return only;
    }
    const idx = this.tracks.findIndex((t) => t.id === this.activeTrackId);
    const safeIdx = idx < 0 ? 0 : idx;
    const prev = this.tracks[(safeIdx - 1 + this.tracks.length) % this.tracks.length];
    this.activeTrackId = prev.id;
    if (this.isPlaying) {
      this.startCurrentSource();
    }
    return prev;
  }

  playSparkleChime() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.75, 0.06, 'sine', i * 0.09);
    });
  }

  playSoftClick() {
    this.playTone(440, 0.12, 0.03, 'sine');
  }

  setHeartbeatMuted(muted: boolean) {
    this.heartbeatMuted = muted;
  }

  getHeartbeatMuted(): boolean {
    return this.heartbeatMuted;
  }

  playHeartbeat(intensity = 1, ignoreMute = false) {
    if (this.allMuted) return;
    if (this.heartbeatMuted && !ignoreMute) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    const scaledGain = Math.max(0.03, Math.min(0.28, 0.16 * intensity));
    const triggerThump = (freqStart: number, freqEnd: number, delay: number, gainPeak: number) => {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + 0.11);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(160, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    };

    // Lub-dub double thump
    triggerThump(64, 38, 0, scaledGain);
    triggerThump(52, 34, 0.16, scaledGain * 0.72);
  }

  playCountdownPulse() {
    this.playHeartbeat(1.1, true);
    this.playTone(523.25, 0.35, 0.04, 'sine', 0.02);
  }

  playUnlockFanfare() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((freq, i) => {
      this.playTone(freq, 0.9, 0.065, 'triangle', i * 0.085);
    });
  }
}

export const musicManager = new MusicManager();
