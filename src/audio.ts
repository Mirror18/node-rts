// Procedural Web Audio API sound synthesizer - zero external audio assets needed!

interface ChordDef {
  name: string;
  bass: number;
  padNotes: number[];
  arpScale: number[];
}

const SCI_FI_CHORDS: ChordDef[] = [
  // Am9 (Mysterious deep space)
  {
    name: 'Am9',
    bass: 110.0,
    padNotes: [110.0, 164.81, 220.0, 261.63, 329.63],
    arpScale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 659.25],
  },
  // Fmaj7 (Cosmic wonder)
  {
    name: 'Fmaj7',
    bass: 87.31,
    padNotes: [87.31, 130.81, 174.61, 220.0, 261.63, 329.63],
    arpScale: [174.61, 220.0, 246.94, 261.63, 329.63, 349.23, 440.0, 523.25],
  },
  // Dm9 (Tactical tension)
  {
    name: 'Dm9',
    bass: 73.42,
    padNotes: [73.42, 110.0, 146.83, 174.61, 220.0, 261.63],
    arpScale: [146.83, 174.61, 220.0, 261.63, 293.66, 349.23, 440.0, 523.25],
  },
  // Em7 (Deep void)
  {
    name: 'Em7',
    bass: 82.41,
    padNotes: [82.41, 123.47, 164.81, 196.0, 246.94, 293.66],
    arpScale: [164.81, 196.0, 246.94, 293.66, 329.63, 392.0, 493.88, 587.33],
  },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private bgmVolume: number = 0.75;
  private sfxVolume: number = 0.80;
  private bgmRunning: boolean = false;
  private bgmInterval: number | null = null;
  private bgmStep: number = 0;
  private currentChordIdx: number = 0;
  private lastAlertTime: number = 0;

  constructor() {
    try {
      const savedBgm = localStorage.getItem('node_rts_bgm_vol');
      if (savedBgm !== null) this.bgmVolume = parseFloat(savedBgm);
      const savedSfx = localStorage.getItem('node_rts_sfx_vol');
      if (savedSfx !== null) this.sfxVolume = parseFloat(savedSfx);
      const savedMute = localStorage.getItem('node_rts_muted');
      if (savedMute !== null) this.isMuted = savedMute === 'true';
    } catch {
      // Local storage unavailable
    }
  }

  private init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.7, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    this.sfxGain.connect(this.masterGain);

    this.startBgm();
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    try {
      localStorage.setItem('node_rts_muted', muted.toString());
    } catch {}
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.7, this.ctx.currentTime);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setBgmVolume(volume: number) {
    this.bgmVolume = Math.max(0, Math.min(1, volume));
    try {
      localStorage.setItem('node_rts_bgm_vol', this.bgmVolume.toString());
    } catch {}
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(this.bgmVolume, this.ctx.currentTime, 0.05);
    }
  }

  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  public setSfxVolume(volume: number) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    try {
      localStorage.setItem('node_rts_sfx_vol', this.sfxVolume.toString());
    } catch {}
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.05);
    }
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  private getSfxDest(): AudioNode | null {
    return this.sfxGain || this.masterGain;
  }

  public stopBgm() {
    this.bgmRunning = false;
    if (this.bgmInterval !== null) {
      window.clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }

  public startBgm() {
    if (this.bgmRunning || !this.ctx || !this.masterGain) return;
    this.bgmRunning = true;

    this.bgmFilter = this.ctx.createBiquadFilter();
    this.bgmFilter.type = 'lowpass';
    this.bgmFilter.frequency.setValueAtTime(1400, this.ctx.currentTime);
    this.bgmFilter.Q.setValueAtTime(1.1, this.ctx.currentTime);

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.setValueAtTime(this.bgmVolume, this.ctx.currentTime);

    this.bgmFilter.connect(this.bgmGain);
    this.bgmGain.connect(this.masterGain);

    // Initial pad chord
    this.triggerChordPad(SCI_FI_CHORDS[this.currentChordIdx]);

    // Sequencer tick every 200ms
    this.bgmInterval = window.setInterval(() => {
      if (!this.ctx || !this.bgmRunning || this.ctx.state === 'suspended') return;

      this.bgmStep = (this.bgmStep + 1) % 32;

      // Chord transition every 32 steps (~6.4 seconds)
      if (this.bgmStep === 0) {
        this.currentChordIdx = (this.currentChordIdx + 1) % SCI_FI_CHORDS.length;
        this.triggerChordPad(SCI_FI_CHORDS[this.currentChordIdx]);
      }

      const currentChord = SCI_FI_CHORDS[this.currentChordIdx];

      // Subtle heartbeat sub-pulse on beats (every 4 steps ~ 800ms)
      if (this.bgmStep % 4 === 0) {
        this.triggerBassPulse(currentChord.bass);
      }

      // 放缓里面的“叮叮”声音：从原来的每 2 步(400ms)放缓至每 8 步(1.6秒)才温和轻响一声，空灵舒缓不急促
      if (this.bgmStep % 8 === 2) {
        this.triggerArpNote(currentChord);
      }
    }, 200);
  }

  private triggerChordPad(chord: ChordDef) {
    if (!this.ctx || !this.bgmFilter) return;

    const now = this.ctx.currentTime;
    const duration = 6.4;
    const noteTargetGain = 0.22 / Math.sqrt(chord.padNotes.length);

    chord.padNotes.forEach((freq, idx) => {
      if (!this.ctx || !this.bgmFilter) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx - 2) * 3.5, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(noteTargetGain, now + 1.2);
      gain.gain.setValueAtTime(noteTargetGain, now + duration - 1.2);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.bgmFilter);

      osc.start(now);
      osc.stop(now + duration + 0.1);
    });
  }

  private triggerBassPulse(bassFreq: number) {
    if (!this.ctx || !this.bgmFilter) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(bassFreq, now);
    osc.frequency.exponentialRampToValueAtTime(bassFreq * 0.55, now + 0.22);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.bgmFilter);

    osc.start(now);
    osc.stop(now + 0.25);
  }

  // “叮叮”琶音音符：已放缓触发频率，增加泛音柔和度和余音长度
  private triggerArpNote(chord: ChordDef) {
    if (!this.ctx || !this.bgmFilter) return;

    const scale = chord.arpScale;
    const noteIdx = Math.floor(Math.random() * scale.length);
    const freq = scale[noteIdx];

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.10, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    osc.connect(gain);
    gain.connect(this.bgmFilter);

    osc.start(now);
    osc.stop(now + 0.65);
  }

  public restoreBgm() {
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(this.bgmVolume, this.ctx.currentTime, 0.2);
    }
    if (this.bgmFilter && this.ctx) {
      this.bgmFilter.frequency.setTargetAtTime(1400, this.ctx.currentTime, 0.2);
    }
  }

  public resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        this.startBgm();
      });
    } else {
      this.startBgm();
    }
  }

  // Node selected click
  public playSelect() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, this.ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.09);

    osc.connect(gain);
    gain.connect(dest);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  // Fleet dispatched whoosh / launch thruster
  public playLaunch(isWarp: boolean = false) {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = isWarp ? 'triangle' : 'sine';
    const startFreq = isWarp ? 300 : 180;
    const endFreq = isWarp ? 900 : 420;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.18);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  // Mid-space dogfight laser chirp
  public playDogfight() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.06);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  // Bastion defensive turret shot
  public playTurretShot() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(950, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.09);

    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // Node hit / combat damage thud
  public playHit() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  // Node captured fanfare / harmonic resonance
  public playCapture(isPlayer: boolean) {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const notes = isPlayer ? [523.25, 659.25, 783.99, 1046.5] : [349.23, 311.13, 277.18]; // Major chord vs ominous chord

    notes.forEach((freq, idx) => {
      if (!this.ctx || !dest) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);

      gain.gain.setValueAtTime(0.16, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.35);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.36);
    });
  }

  // Node upgraded ascending arpeggio
  public playUpgrade() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const freqs = [440, 554.37, 659.25, 880];

    freqs.forEach((freq, i) => {
      if (!this.ctx || !dest) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);

      gain.gain.setValueAtTime(0.14, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.25);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.26);
    });
  }

  // Victory Fanfare
  public playVictory() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    if (this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(0.04, now, 0.15);
    }

    const melody = [523.25, 659.25, 783.99, 1046.5, 1318.51];

    melody.forEach((f, i) => {
      if (!this.ctx || !dest) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.12);

      gain.gain.setValueAtTime(0.22, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.5);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.52);
    });
  }

  // Defeat tone
  public playDefeat() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    if (this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(0.04, now, 0.15);
    }

    const melody = [440, 415.3, 392, 349.23];

    melody.forEach((f, i) => {
      if (!this.ctx || !dest) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + i * 0.18);

      gain.gain.setValueAtTime(0.18, now + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.18 + 0.6);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + i * 0.18);
      osc.stop(now + i * 0.18 + 0.62);
    });
  }

  // Tactical Pause: temporal freeze pitch drop
  public playPause() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.28);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.28);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc.stop(now + 0.31);

    if (this.bgmFilter && this.bgmGain) {
      this.bgmFilter.frequency.setTargetAtTime(280, now, 0.12);
      this.bgmGain.gain.setTargetAtTime(0.08, now, 0.12);
    }
  }

  // Tactical Resume: temporal unfreeze ascending chime
  public playResume() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.22);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.25);

    // Harmonic top chime
    const chimeOsc = this.ctx.createOscillator();
    const chimeGain = this.ctx.createGain();
    chimeOsc.type = 'sine';
    chimeOsc.frequency.setValueAtTime(880, now + 0.1);
    chimeOsc.frequency.exponentialRampToValueAtTime(1320, now + 0.28);

    chimeGain.gain.setValueAtTime(0.12, now + 0.1);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    chimeOsc.connect(chimeGain);
    chimeGain.connect(dest);
    chimeOsc.start(now + 0.1);
    chimeOsc.stop(now + 0.31);

    if (this.bgmFilter && this.bgmGain) {
      this.bgmFilter.frequency.setTargetAtTime(1400, now, 0.18);
      this.bgmGain.gain.setTargetAtTime(this.bgmVolume, now, 0.18);
    }
  }

  // UI button click / cyber chirp
  public playButtonClick() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.04);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  // Action error / insufficient units warning buzz
  public playError() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.setValueAtTime(90, now + 0.08);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  // Player base under attack radar alert ping
  public playAlert() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    if (now - this.lastAlertTime < 0.8) return;
    this.lastAlertTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5, now); // C6
    osc.frequency.setValueAtTime(880, now + 0.07); // A5

    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  // Commander Skill: Quantum Overdrive power-up hum
  public playOverdrive() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.3);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  // Commander Skill: Orbital Ion Strike laser discharge & thunder
  public playIonStrike() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    // High energy pre-strike whistle
    const beamOsc = this.ctx.createOscillator();
    const beamGain = this.ctx.createGain();
    beamOsc.type = 'sawtooth';
    beamOsc.frequency.setValueAtTime(1800, now);
    beamOsc.frequency.exponentialRampToValueAtTime(120, now + 0.35);
    beamGain.gain.setValueAtTime(0.24, now);
    beamGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    beamOsc.connect(beamGain);
    beamGain.connect(dest);
    beamOsc.start(now);
    beamOsc.stop(now + 0.4);

    // Deep thunderous rumble
    const boomOsc = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boomOsc.type = 'triangle';
    boomOsc.frequency.setValueAtTime(130, now + 0.1);
    boomOsc.frequency.exponentialRampToValueAtTime(32, now + 0.55);
    boomGain.gain.setValueAtTime(0.35, now + 0.1);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    boomOsc.connect(boomGain);
    boomGain.connect(dest);
    boomOsc.start(now + 0.1);
    boomOsc.stop(now + 0.62);
  }

  // Commander Skill: Global EMP Shockwave arc
  public playEmpBlast() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.4);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  // Sphere Construction Start (Genesis Constructor Dispatched)
  public playConstructStart() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.linearRampToValueAtTime(480, now + 0.12);
    osc.frequency.linearRampToValueAtTime(720, now + 0.28);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  // Sphere Construction Complete (Sphere Genesis Resonance)
  public playConstructComplete() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    // Harmonic bell
    const notes = [440, 659.25, 880, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);

      gain.gain.setValueAtTime(0.18, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.45);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.48);
    });
  }

  // Dyson Sphere Energy Radiation Pulse
  public playDysonPulse() {
    this.resume();
    const dest = this.getSfxDest();
    if (!this.ctx || !dest || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.25);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.6);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.68);
  }
}

export const sound = new SoundEngine();
