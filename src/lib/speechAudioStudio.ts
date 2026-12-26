import { getDocFlowNative } from '../types/docflowNative';

export type SpeechReadingMode = 'standard' | 'audiobook' | 'sing';
export type SingMusicStyle = 'folk' | 'classical' | 'rhythmic' | 'lullaby';
export type BookAmbienceType = 'off' | 'rain' | 'tanpura' | 'piano';

/**
 * 100% Client-Side & Offline Web Audio Studio Engine.
 * Works identically on the Website, PWA, Desktop Offline Readers (Windows/Linux/BOSS),
 * Android Reader, and Chrome Extension with ZERO external audio assets or network requests.
 *
 * Provides:
 *  1. Audible-style studio voice mastering (warm low-end presence + smooth dynamics compressor)
 *     for local/blob WAV audio (both Online Gemini WAV and Offline eSpeak-NG WAV).
 *  2. Soft offline Audiobook ambience (Warm Rain, Indian Tanpura Drone, Soft Piano Pad).
 *  3. Real-time procedural musical accompaniment for Sing Aloud mode
 *     (Folk Acoustic, Indian Classical Raga + Tanpura, Rhythmic Poetry Groove, Soothing Lullaby).
 */
export class SpeechAudioStudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private accompanimentTimer: ReturnType<typeof setInterval> | null = null;
  private persistentNodes: AudioNode[] = [];
  private persistentSources: Array<{ stop: () => void }> = [];
  private activeConfigKey = '';
  private paused = false;
  private stepIdx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /**
   * Synchronously creates/resumes the Web Audio context directly inside a user gesture
   * (Play, Audiobook, Sing tap) so mobile WebViews never stay suspended.
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
    } catch {
      // ignore unlock errors
    }
  }

  /**
   * Applies Audible-style warm studio EQ + gentle dynamics compression to same-origin/blob
   * HTMLAudioElements (Gemini WAV & Offline eSpeak-NG WAV). Never touches cross-origin URLs
   * or Android WebView media elements (where routing through AudioContext can stall playback).
   */
  public attachVoiceMastering(
    audio: HTMLAudioElement,
    url: string,
    mode: SpeechReadingMode,
  ): void {
    if (mode === 'standard') return;
    if (!url.startsWith('blob:') && !url.startsWith('data:')) return;
    const isAndroid =
      getDocFlowNative()?.platform === 'android' ||
      (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent));
    if (isAndroid) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    try {
      const src = ctx.createMediaElementSource(audio);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 72;

      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowshelf';
      warmth.frequency.value = 220;
      warmth.gain.value = mode === 'audiobook' ? 3.2 : 2.2;

      const presence = ctx.createBiquadFilter();
      presence.type = 'peaking';
      presence.frequency.value = mode === 'sing' ? 3400 : 2900;
      presence.Q.value = 1.1;
      presence.gain.value = mode === 'sing' ? 2.4 : 1.8;

      const air = ctx.createBiquadFilter();
      air.type = 'highshelf';
      air.frequency.value = 8500;
      air.gain.value = mode === 'audiobook' ? 1.0 : 1.8;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 16;
      comp.ratio.value = 3.2;
      comp.attack.value = 0.008;
      comp.release.value = 0.16;

      const outGain = ctx.createGain();
      outGain.gain.value = 1.08;

      src
        .connect(hp)
        .connect(warmth)
        .connect(presence)
        .connect(air)
        .connect(comp)
        .connect(outGain)
        .connect(ctx.destination);
    } catch {
      // If browser blocks MediaElementSource or audio was already routed, fall back to direct playback
    }
  }

  public startAccompaniment(config: {
    mode: SpeechReadingMode;
    singStyle: SingMusicStyle;
    ambience: BookAmbienceType;
  }): void {
    const wantsMusic =
      config.mode === 'sing' ||
      (config.mode === 'audiobook' && config.ambience !== 'off');

    if (!wantsMusic) {
      this.stopAccompaniment();
      return;
    }

    const key =
      config.mode === 'sing'
        ? `sing:${config.singStyle}`
        : `book:${config.ambience}`;

    if (this.activeConfigKey === key && this.masterGain) {
      this.setPaused(false);
      return;
    }

    this.stopAccompaniment();

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.activeConfigKey = key;
    this.paused = false;
    this.stepIdx = 0;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    const targetVol = config.mode === 'sing' ? 0.16 : 0.11;
    master.gain.linearRampToValueAtTime(targetVol, ctx.currentTime + 0.55);
    master.connect(ctx.destination);
    this.masterGain = master;

    if (config.mode === 'audiobook') {
      if (config.ambience === 'rain') {
        this.startRainBed(ctx, master);
      } else if (config.ambience === 'tanpura') {
        this.startTanpuraDrone(ctx, master, 0.85);
      } else if (config.ambience === 'piano') {
        this.startWarmPianoPad(ctx, master);
      }
      return;
    }

    // Sing Aloud real-time procedural musical accompaniment
    if (config.singStyle === 'classical') {
      this.startTanpuraDrone(ctx, master, 0.65);
      this.startClassicalRagaLoop(ctx, master);
    } else if (config.singStyle === 'folk') {
      this.startFolkAcousticLoop(ctx, master);
    } else if (config.singStyle === 'rhythmic') {
      this.startRhythmicGrooveLoop(ctx, master);
    } else {
      this.startLullabyLoop(ctx, master);
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      if (paused) {
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.2);
      } else {
        const targetVol = this.activeConfigKey.startsWith('sing:') ? 0.16 : 0.11;
        this.masterGain.gain.linearRampToValueAtTime(targetVol, now + 0.35);
      }
    } catch {
      // ignore gain automation errors
    }
  }

  public stopAccompaniment(): void {
    this.activeConfigKey = '';
    this.paused = false;
    if (this.accompanimentTimer !== null) {
      clearInterval(this.accompanimentTimer);
      this.accompanimentTimer = null;
    }

    const oldMaster = this.masterGain;
    const oldSources = this.persistentSources;
    const oldNodes = this.persistentNodes;
    this.masterGain = null;
    this.persistentSources = [];
    this.persistentNodes = [];

    if (oldMaster && this.ctx && this.ctx.state !== 'closed') {
      try {
        const now = this.ctx.currentTime;
        oldMaster.gain.cancelScheduledValues(now);
        oldMaster.gain.setValueAtTime(Math.max(0.0001, oldMaster.gain.value), now);
        oldMaster.gain.linearRampToValueAtTime(0.0001, now + 0.22);
      } catch {
        // ignore
      }
    }

    setTimeout(() => {
      for (const s of oldSources) {
        try {
          s.stop();
        } catch {
          // ignore
        }
      }
      for (const n of oldNodes) {
        try {
          n.disconnect();
        } catch {
          // ignore
        }
      }
      try {
        oldMaster?.disconnect();
      } catch {
        // ignore
      }
    }, 260);
  }

  // ---- Warm Soft Rain Bed (Audiobook Ambience) ----
  private startRainBed(ctx: AudioContext, dest: AudioNode): void {
    const sampleRate = ctx.sampleRate;
    const bufferLength = sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferLength, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferLength; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 2.8;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 650;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 140;

    const gain = ctx.createGain();
    gain.gain.value = 0.85;

    noise.connect(lp).connect(hp).connect(gain).connect(dest);
    noise.start();
    this.persistentSources.push(noise);
    this.persistentNodes.push(lp, hp, gain);
  }

  // ---- Authentic Indian Tanpura Drone (Sa - Pa - Sa - Sa) ----
  private startTanpuraDrone(ctx: AudioContext, dest: AudioNode, level = 0.8): void {
    const droneFreqs = [
      { freq: 130.81, type: 'sawtooth' as OscillatorType, vol: 0.22 }, // Low Sa (C3)
      { freq: 196.0, type: 'triangle' as OscillatorType, vol: 0.24 },  // Pa (G3)
      { freq: 261.63, type: 'triangle' as OscillatorType, vol: 0.22 }, // Mid Sa (C4)
      { freq: 262.4, type: 'sine' as OscillatorType, vol: 0.16 },      // Slight jawari shimmer detune
      { freq: 392.0, type: 'sine' as OscillatorType, vol: 0.09 },      // Upper Pa overtone
    ];

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 720;
    lp.Q.value = 2.0;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.18;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain).connect(lp.frequency);
    lfo.start();

    const droneBus = ctx.createGain();
    droneBus.gain.value = level;
    lp.connect(droneBus).connect(dest);

    this.persistentSources.push(lfo);
    this.persistentNodes.push(lp, lfoGain, droneBus);

    for (const d of droneFreqs) {
      const osc = ctx.createOscillator();
      osc.type = d.type;
      osc.frequency.value = d.freq;
      const g = ctx.createGain();
      g.gain.value = d.vol;
      osc.connect(g).connect(lp);
      osc.start();
      this.persistentSources.push(osc);
      this.persistentNodes.push(g);
    }
  }

  // ---- Warm Ambient Book-Reading Piano Pad ----
  private startWarmPianoPad(ctx: AudioContext, dest: AudioNode): void {
    const chords = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [110.0, 196.0, 261.63, 329.63],  // Am7
      [196.0, 246.94, 293.66, 329.63], // G6
    ];

    const playChord = () => {
      if (this.paused || !this.masterGain) return;
      const chord = chords[this.stepIdx % chords.length];
      this.stepIdx += 1;
      const now = ctx.currentTime;
      for (const freq of chord) {
        this.triggerSoftTone(ctx, dest, freq, now, 4.4, 'sine', 0.16, 0.75);
      }
    };

    playChord();
    this.accompanimentTimer = setInterval(playChord, 4200);
  }

  // ---- Sing Style 1: Indian Classical Raga Bhupali (Sa Re Ga Pa Dha Sa) + Gentle Pulse ----
  private startClassicalRagaLoop(ctx: AudioContext, dest: AudioNode): void {
    // Raga Bhupali / Mohanam pentatonic melody notes (C4 D4 E4 G4 A4 C5)
    const ragaPhrase = [
      261.63, 293.66, 329.63, 392.0,
      440.0, 392.0, 329.63, 293.66,
      329.63, 392.0, 440.0, 523.25,
      440.0, 392.0, 329.63, 261.63,
    ];

    const tick = () => {
      if (this.paused || !this.masterGain) return;
      const now = ctx.currentTime;
      const i = this.stepIdx;
      this.stepIdx += 1;

      const note = ragaPhrase[i % ragaPhrase.length];
      // Expressive bansuri/santoor-like melodic tone on alternating beats
      if (i % 2 === 0 || i % 4 === 3) {
        this.triggerSoftTone(ctx, dest, note, now, 0.92, 'triangle', 0.22, 0.06);
        this.triggerSoftTone(ctx, dest, note * 2, now, 0.45, 'sine', 0.05, 0.05);
      }

      // Subtle resonant tabla-like pulse on 8-beat Keherwa cycle
      const beat = i % 8;
      if (beat === 0) {
        this.triggerPercussionTone(ctx, dest, 130.81, 68, now, 0.22, 0.28); // Dha (warm bass)
      } else if (beat === 4) {
        this.triggerPercussionTone(ctx, dest, 196.0, 145, now, 0.15, 0.18); // Na (mid)
      } else if (beat === 2 || beat === 6) {
        this.triggerPercussionTone(ctx, dest, 261.63, 220, now, 0.09, 0.1); // Tin (soft)
      }
    };

    tick();
    this.accompanimentTimer = setInterval(tick, 440);
  }

  // ---- Sing Style 2: Folk / Acoustic Strumming Chords (C - G - Am - F) ----
  private startFolkAcousticLoop(ctx: AudioContext, dest: AudioNode): void {
    const progression = [
      { bass: 130.81, notes: [261.63, 329.63, 392.0, 523.25] }, // C
      { bass: 98.0, notes: [196.0, 246.94, 293.66, 392.0] },    // G
      { bass: 110.0, notes: [220.0, 261.63, 329.63, 440.0] },   // Am
      { bass: 87.31, notes: [174.61, 220.0, 261.63, 349.23] },  // F
    ];

    const tick = () => {
      if (this.paused || !this.masterGain) return;
      const now = ctx.currentTime;
      const i = this.stepIdx;
      this.stepIdx += 1;

      const chord = progression[Math.floor(i / 4) % progression.length];
      const beat = i % 4;

      if (beat === 0) {
        // Warm acoustic bass + gentle downward chord strum
        this.triggerSoftTone(ctx, dest, chord.bass, now, 1.1, 'triangle', 0.34, 0.015);
        chord.notes.forEach((f, idx) => {
          this.triggerSoftTone(ctx, dest, f, now + idx * 0.024, 0.85, 'triangle', 0.14, 0.01);
        });
      } else if (beat === 2) {
        // Soft mid-bar strum
        chord.notes.slice(1).forEach((f, idx) => {
          this.triggerSoftTone(ctx, dest, f, now + idx * 0.02, 0.55, 'triangle', 0.1, 0.01);
        });
      } else {
        // Gentle plucked arpeggio note
        const pickNote = chord.notes[(beat + 1) % chord.notes.length];
        this.triggerSoftTone(ctx, dest, pickNote, now, 0.42, 'sine', 0.11, 0.01);
      }
    };

    tick();
    this.accompanimentTimer = setInterval(tick, 410);
  }

  // ---- Sing Style 3: Rhythmic Poetry / Lo-Fi Groove ----
  private startRhythmicGrooveLoop(ctx: AudioContext, dest: AudioNode): void {
    const chords = [
      { bass: 146.83, notes: [293.66, 349.23, 440.0, 523.25] }, // Dm7
      { bass: 98.0, notes: [246.94, 293.66, 349.23, 440.0] },   // G9
      { bass: 130.81, notes: [246.94, 329.63, 392.0, 493.88] }, // Cmaj7
      { bass: 110.0, notes: [220.0, 261.63, 329.63, 392.0] },   // Am7
    ];

    const tick = () => {
      if (this.paused || !this.masterGain) return;
      const now = ctx.currentTime;
      const i = this.stepIdx;
      this.stepIdx += 1;

      const chord = chords[Math.floor(i / 8) % chords.length];
      const step = i % 8;

      if (step === 0) {
        this.triggerPercussionTone(ctx, dest, 115, 46, now, 0.22, 0.38);
        this.triggerSoftTone(ctx, dest, chord.bass, now, 1.35, 'sine', 0.34, 0.02);
        chord.notes.forEach((f) => {
          this.triggerSoftTone(ctx, dest, f, now, 1.25, 'sine', 0.09, 0.04);
        });
      } else if (step === 4) {
        this.triggerPercussionTone(ctx, dest, 110, 48, now, 0.18, 0.3);
      }
      if (step === 2 || step === 6) {
        // Soft rim-click accent
        this.triggerPercussionTone(ctx, dest, 620, 240, now, 0.055, 0.12);
      }
    };

    tick();
    this.accompanimentTimer = setInterval(tick, 310);
  }

  // ---- Sing Style 4: Soothing Lullaby (3/4 Waltz Harp/Celesta Arpeggio) ----
  private startLullabyLoop(ctx: AudioContext, dest: AudioNode): void {
    const waltzBars = [
      [261.63, 329.63, 392.0, 523.25, 392.0, 329.63], // C
      [220.0, 261.63, 329.63, 440.0, 329.63, 261.63], // Am
      [174.61, 261.63, 349.23, 440.0, 349.23, 261.63], // F
      [196.0, 246.94, 293.66, 392.0, 293.66, 246.94], // G
    ];

    const tick = () => {
      if (this.paused || !this.masterGain) return;
      const now = ctx.currentTime;
      const i = this.stepIdx;
      this.stepIdx += 1;

      const bar = waltzBars[Math.floor(i / 6) % waltzBars.length];
      const note = bar[i % 6];
      const isDownbeat = i % 6 === 0;
      this.triggerSoftTone(
        ctx,
        dest,
        note,
        now,
        isDownbeat ? 1.45 : 0.9,
        'sine',
        isDownbeat ? 0.24 : 0.16,
        0.02,
      );
      if (isDownbeat) {
        this.triggerSoftTone(ctx, dest, note / 2, now, 1.8, 'sine', 0.18, 0.04);
      }
    };

    tick();
    this.accompanimentTimer = setInterval(tick, 470);
  }

  private triggerSoftTone(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    durationSec: number,
    type: OscillatorType,
    peakGain: number,
    attackSec: number,
  ): void {
    try {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, startTime);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peakGain, startTime + Math.max(0.008, attackSec));
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

      osc.connect(lp).connect(env).connect(dest);
      osc.start(startTime);
      osc.stop(startTime + durationSec + 0.04);
    } catch {
      // ignore transient audio errors
    }
  }

  private triggerPercussionTone(
    ctx: AudioContext,
    dest: AudioNode,
    startFreq: number,
    endFreq: number,
    startTime: number,
    durationSec: number,
    peakGain: number,
  ): void {
    try {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), startTime + durationSec);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peakGain, startTime + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

      osc.connect(env).connect(dest);
      osc.start(startTime);
      osc.stop(startTime + durationSec + 0.03);
    } catch {
      // ignore
    }
  }
}
