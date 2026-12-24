import type { ObjectActionType } from '../types/hololab';
import {
  computeAmbienceProfile,
  computePartMicroPitch,
  type AmbienceAcousticProfile,
  type AmbienceStateInput,
} from '../utils/ambienceLogic';
import {
  computeCollisionSoundRecipe,
  type AcousticMaterialType,
  type CollisionSoundRecipe,
} from '../utils/collisionAudioLogic';

export type AmbienceRuntimeState = 'idle' | 'running' | 'muted' | 'unsupported';

export interface CollisionAudioInput {
  impactSpeed: number;
  materialA?: AcousticMaterialType;
  materialB?: AcousticMaterialType;
  massA?: number;
  massB?: number;
}

/**
 * Procedural Web Audio tactile micro-foley & material collision SFX engine.
 * Background ambient drone/hum has been removed so the lab stays silent until
 * discrete interactions or material-specific physics collisions trigger foley cues.
 */
export class HoloAmbienceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private impactNoiseBuffer: AudioBuffer | null = null;

  private enabled = true;
  private volume = 0.65;
  private disposed = false;
  private lastProfile: AmbienceAcousticProfile;
  private lastHoverAt = 0;
  private lastMoveTickAt = 0;
  private lastCollisionAt = 0;
  private onStateChange?: (state: AmbienceRuntimeState) => void;

  constructor(onStateChange?: (state: AmbienceRuntimeState) => void) {
    this.onStateChange = onStateChange;
    this.lastProfile = computeAmbienceProfile({
      complexityScore: 0.5,
      action: 'idle',
      explodeLevel: 0,
      renderMode: 'realistic',
      wearMode: false,
      removedPartCount: 0,
      isGenerating: false,
      isRedesigning: false,
      voiceActive: false,
    });
  }

  private emitState(): void {
    if (!this.onStateChange) return;
    if (!this.enabled) {
      this.onStateChange('muted');
      return;
    }
    if (!this.ctx) {
      this.onStateChange('idle');
      return;
    }
    this.onStateChange(this.ctx.state === 'running' ? 'running' : 'idle');
  }

  /**
   * Initializes or resumes the AudioContext on the first user gesture for discrete SFX only.
   */
  public unlock(): boolean {
    if (this.disposed || !this.enabled) return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) {
      this.onStateChange?.('unsupported');
      return false;
    }

    if (!this.ctx) {
      this.buildGraph(new AudioCtx());
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        this.emitState();
      });
    } else {
      this.emitState();
    }
    return true;
  }

  private buildGraph(ctx: AudioContext): void {
    this.ctx = ctx;
    const now = ctx.currentTime;

    // Master bus (no continuous background oscillators connected)
    const master = ctx.createGain();
    master.gain.setValueAtTime(Math.max(0.0001, this.volume), now);
    master.connect(ctx.destination);
    this.masterGain = master;

    // Discrete tactile & collision SFX bus routed to master
    const sfx = ctx.createGain();
    sfx.gain.setValueAtTime(0.85, now);
    sfx.connect(master);
    this.sfxGain = sfx;

    // Pre-allocated crisp 80ms white-noise buffer for material-specific collision impact transients
    const impactLen = Math.max(256, Math.floor(ctx.sampleRate * 0.08));
    const impactBuf = ctx.createBuffer(1, impactLen, ctx.sampleRate);
    const impactData = impactBuf.getChannelData(0);
    for (let i = 0; i < impactLen; i++) {
      const env = Math.exp((-i / impactLen) * 5.2);
      impactData[i] = (Math.random() * 2 - 1) * env;
    }
    this.impactNoiseBuffer = impactBuf;

    this.syncMasterGain(0.08);
    this.emitState();
  }

  private syncMasterGain(timeConstant = 0.14): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.enabled ? Math.max(0.0001, this.volume) : 0.0001;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, timeConstant);
  }

  public updateState(input: AmbienceStateInput): AmbienceAcousticProfile {
    const profile = computeAmbienceProfile(input);
    this.lastProfile = profile;
    return profile;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.syncMasterGain(0.08);
    this.emitState();
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.syncMasterGain(0.08);
  }

  private canPlaySfx(): boolean {
    if (!this.enabled || this.disposed) return false;
    if (!this.ctx) {
      this.unlock();
    }
    return Boolean(this.ctx && this.sfxGain && this.ctx.state === 'running');
  }

  private playSoftPulse(
    startHz: number,
    endHz: number,
    peakGain: number,
    durationSec: number
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + durationSec);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  /** Crisp precision mechanical detent click for dragging explode/scale sliders or moving parts */
  public playPartMoveClick(partIndex = 0, totalParts = 8): void {
    const nowMs = performance.now();
    if (nowMs - this.lastMoveTickAt < 45) return;
    this.lastMoveTickAt = nowMs;
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const freq = computePartMicroPitch(partIndex, totalParts, 'move');

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.024);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.042, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  /** Soft holographic confirmation chime when selecting a 3D part */
  public playPartSelect(partIndex: number, totalParts: number): void {
    if (!this.canPlaySfx()) return;
    const freq = computePartMicroPitch(partIndex, totalParts, 'select');
    this.playSoftPulse(freq * 0.92, freq, 0.04, 0.085);
  }

  /** Whisper-quiet proximity tick when hovering across different parts */
  public playPartHover(partIndex: number, totalParts: number): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 95) return;
    this.lastHoverAt = nowMs;
    if (!this.canPlaySfx()) return;
    const freq = computePartMicroPitch(partIndex, totalParts, 'hover');
    this.playSoftPulse(freq, freq * 1.06, 0.014, 0.032);
  }

  /** Material-aware procedural collision foley (metallic clink, carbon clack, glass chime, plastic thud, composite knock) */
  public playPartCollision(
    input: number | CollisionAudioInput
  ): CollisionSoundRecipe | null {
    const normalized: CollisionAudioInput =
      typeof input === 'number'
        ? { impactSpeed: input, materialA: 'metal', materialB: 'metal' }
        : input;

    const recipe = computeCollisionSoundRecipe({
      materialA: normalized.materialA ?? 'metal',
      materialB: normalized.materialB ?? 'metal',
      impactSpeed: normalized.impactSpeed,
      massA: normalized.massA,
      massB: normalized.massB,
    });

    const nowMs = performance.now();
    if (nowMs - this.lastCollisionAt < 65) return recipe;
    this.lastCollisionAt = nowMs;
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return recipe;

    const now = this.ctx.currentTime;
    const nyquist = this.ctx.sampleRate * 0.45;

    // 1. Modal resonant partials shaped by material acoustics & part masses
    for (const partial of recipe.partials) {
      const startHz = Math.min(nyquist, Math.max(45, recipe.fundamentalHz * partial.ratio));
      const endHz = Math.max(40, startHz * recipe.pitchDropRatio);

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = partial.waveform;
      osc.frequency.setValueAtTime(startHz, now);
      osc.frequency.exponentialRampToValueAtTime(endHz, now + partial.decaySec);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(partial.gain, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + partial.decaySec);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + partial.decaySec + 0.015);
    }

    // 2. Bandpass-filtered impact transient burst for realistic contact snap / thud
    if (this.impactNoiseBuffer && recipe.noiseBurst.gain > 0.0005) {
      const noiseSrc = this.ctx.createBufferSource();
      noiseSrc.buffer = this.impactNoiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(
        Math.min(nyquist, recipe.noiseBurst.filterFreqHz),
        now
      );
      filter.Q.setValueAtTime(recipe.noiseBurst.filterQ, now);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(recipe.noiseBurst.gain, now + 0.002);
      nGain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + recipe.noiseBurst.durationSec
      );

      noiseSrc.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.sfxGain);
      noiseSrc.start(now);
      noiseSrc.stop(now + recipe.noiseBurst.durationSec + 0.015);
    }

    return recipe;
  }

  /** Magnetic detach (pull out) or precision snap-lock (attach back) foley */
  public playPartDetach(isRemoving: boolean, partIndex = 0, totalParts = 8): void {
    if (!this.canPlaySfx()) return;
    const freq = computePartMicroPitch(
      partIndex,
      totalParts,
      isRemoving ? 'remove' : 'attach'
    );
    if (isRemoving) {
      // Unlatch click + downward magnetic release glide
      this.playSoftPulse(freq * 1.25, freq * 0.68, 0.048, 0.13);
    } else {
      // Ascending magnetic snap-lock double-pulse
      this.playSoftPulse(freq * 0.75, freq * 1.18, 0.045, 0.1);
      window.setTimeout(() => {
        if (this.canPlaySfx()) {
          this.playSoftPulse(freq * 1.5, freq * 1.55, 0.025, 0.055);
        }
      }, 65);
    }
  }

  /** Distinct subtle cue when switching object actions (Activate / Scan / Cycle / Idle) */
  public playActionTransition(action: ObjectActionType): void {
    if (!this.canPlaySfx()) return;
    switch (action) {
      case 'activate':
        this.playSoftPulse(165, 440, 0.045, 0.24);
        break;
      case 'scan':
        this.playSoftPulse(880, 1320, 0.035, 0.15);
        break;
      case 'assembly':
        this.playSoftPulse(240, 320, 0.042, 0.22);
        break;
      case 'idle':
        this.playSoftPulse(360, 210, 0.028, 0.14);
        break;
    }
  }

  /** Holographic materialize shimmer scaled to the newly loaded model's complexity */
  public playModelSwitch(complexityScore: number): void {
    if (!this.canPlaySfx()) return;
    const root = 260 + complexityScore * 90;
    this.playSoftPulse(root, root * 1.5, 0.04, 0.2);
    window.setTimeout(() => {
      if (this.canPlaySfx()) {
        this.playSoftPulse(root * 1.5, root * 2.0, 0.024, 0.16);
      }
    }, 85);
  }

  /** Crystalline micro-chime when changing material finish or color */
  public playMaterialEdit(partIndex = 0, totalParts = 8): void {
    if (!this.canPlaySfx()) return;
    const freq = computePartMicroPitch(partIndex, totalParts, 'edit');
    this.playSoftPulse(freq, freq * 1.12, 0.032, 0.075);
  }

  /** Crisp optical holo-shutter double-click for Capture View */
  public playCaptureShutter(): void {
    if (!this.canPlaySfx()) return;
    const freq = computePartMicroPitch(0, 1, 'capture');
    this.playSoftPulse(freq, freq * 0.85, 0.045, 0.045);
    window.setTimeout(() => {
      if (this.canPlaySfx()) {
        this.playSoftPulse(freq * 1.15, freq * 1.2, 0.03, 0.05);
      }
    }, 55);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
