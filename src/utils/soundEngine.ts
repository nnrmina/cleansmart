import { ActuatorState } from '../types/simulation';

/**
 * Pure Web Audio API procedural industrial sound synthesizer (100% offline).
 * Produces realistic soft mechanical/fluid ambience + fault siren + QC scan chime.
 */
class IndustrialSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private conveyorGain: GainNode | null = null;
  private washGain: GainNode | null = null;
  private rinseGain: GainNode | null = null;
  private fanGain: GainNode | null = null;
  private alarmGain: GainNode | null = null;
  private alarmOsc: OscillatorNode | null = null;
  private enabled = false;
  private alarmToggle = false;
  private alarmTimer: number | null = null;
  private lastQcTimestamp = -1;

  private init(): boolean {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Shared looped white-noise buffer for water sprays & airflow
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const createNoiseChannel = (freq: number, q: number, type: BiquadFilterType) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
      return gain;
    };

    // 1. Conveyor hum (low mechanical hum)
    const convOsc = ctx.createOscillator();
    convOsc.type = 'triangle';
    convOsc.frequency.value = 92;
    const convFilter = ctx.createBiquadFilter();
    convFilter.type = 'lowpass';
    convFilter.frequency.value = 210;
    const convGain = ctx.createGain();
    convGain.gain.value = 0;
    convOsc.connect(convFilter);
    convFilter.connect(convGain);
    convGain.connect(master);
    convOsc.start();
    this.conveyorGain = convGain;

    // 2. High-pressure washing spray
    this.washGain = createNoiseChannel(1150, 0.9, 'bandpass');

    // 3. Fine clean water rinsing mist
    this.rinseGain = createNoiseChannel(3600, 1.3, 'bandpass');

    // 4. Hot-air blower fan whoosh
    this.fanGain = createNoiseChannel(310, 1.1, 'bandpass');

    // 5. Industrial fault / E-Stop siren
    const alarmOsc = ctx.createOscillator();
    alarmOsc.type = 'sawtooth';
    alarmOsc.frequency.value = 720;
    const alarmFilter = ctx.createBiquadFilter();
    alarmFilter.type = 'lowpass';
    alarmFilter.frequency.value = 1400;
    const alarmGain = ctx.createGain();
    alarmGain.gain.value = 0;
    alarmOsc.connect(alarmFilter);
    alarmFilter.connect(alarmGain);
    alarmGain.connect(master);
    alarmOsc.start();
    this.alarmOsc = alarmOsc;
    this.alarmGain = alarmGain;

    this.alarmTimer = window.setInterval(() => {
      if (!this.ctx || !this.alarmOsc) return;
      this.alarmToggle = !this.alarmToggle;
      this.alarmOsc.frequency.setTargetAtTime(
        this.alarmToggle ? 840 : 620,
        this.ctx.currentTime,
        0.04
      );
    }, 380);

    return true;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      if (!this.init()) return;
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(enabled ? 0.28 : 0.0, this.ctx.currentTime, 0.08);
    }
  }

  public update(actuators: ActuatorState, lastQcSimTime: number | null, lastQcPassed: boolean): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    this.conveyorGain?.gain.setTargetAtTime(actuators.conveyorMotor ? 0.16 : 0, now, 0.08);
    this.washGain?.gain.setTargetAtTime(actuators.washingPump ? 0.34 : 0, now, 0.08);
    this.rinseGain?.gain.setTargetAtTime(actuators.rinsingValve ? 0.22 : 0, now, 0.08);
    this.fanGain?.gain.setTargetAtTime(actuators.dryingFan ? 0.32 : 0, now, 0.1);
    this.alarmGain?.gain.setTargetAtTime(actuators.alarmSystem ? 0.14 : 0, now, 0.05);

    if (lastQcSimTime !== null && lastQcSimTime !== this.lastQcTimestamp) {
      this.lastQcTimestamp = lastQcSimTime;
      this.playQcChime(lastQcPassed);
    }
  }

  private playQcChime(passed: boolean): void {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(passed ? 880 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(passed ? 1320 : 210, now + 0.12);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public dispose(): void {
    if (this.alarmTimer !== null) {
      clearInterval(this.alarmTimer);
      this.alarmTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const soundEngine = new IndustrialSoundEngine();
