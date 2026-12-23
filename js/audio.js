/* 橘猫快跑 · WebAudio 合成音效与循环背景音乐 */
(function () {
  'use strict';

  const M = window.Mikan;
  const MASTER_VOLUME = 0.62;

  const midiToFreq = function (m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  };

  // 8 小节轻快循环：C - Am - F - G × 2
  const BASS_ROOTS = [48, 45, 41, 43, 48, 45, 41, 43];
  const MELODY = [
    76, null, 79, 76, 84, 79, 76, 74,
    72, null, 76, 72, 81, 76, 72, 76,
    77, 81, 84, 81, 79, 77, 76, 74,
    74, null, 79, 74, 83, 79, 76, 74,
    76, 79, 84, null, 83, 84, 79, 76,
    81, null, 79, 76, 72, 76, 79, 81,
    77, null, 81, 77, 84, 81, 79, 77,
    79, 76, 74, 76, 79, 83, 86, null,
  ];
  const STEP_DURATION = 60 / 122 / 2;

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
      this.muted = false;
      try {
        this.muted = localStorage.getItem('mikan-muted') === '1';
      } catch (e) { /* 忽略本地存储不可用 */ }
      this.musicTimer = null;
      this.musicStep = 0;
      this.nextTime = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch (e) {
        this.ctx = null;
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : MASTER_VOLUME;
      this.master.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 0.8);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      if (this.ctx.state === 'suspended') this.ctx.resume();
    }

    setMuted(muted) {
      this.muted = !!muted;
      try {
        localStorage.setItem('mikan-muted', this.muted ? '1' : '0');
      } catch (e) { /* 忽略 */ }
      if (this.ctx && this.master) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : MASTER_VOLUME, this.ctx.currentTime, 0.02);
      }
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    tone(opt) {
      if (!this.ctx || !this.master) return;
      const t0 = this.ctx.currentTime + (opt.delay || 0);
      const dur = opt.dur || 0.1;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = opt.type || 'square';
      osc.frequency.setValueAtTime(opt.freq, t0);
      if (opt.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), t0 + dur);
      const vol = opt.vol || 0.06;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }

    noise(opt) {
      if (!this.ctx || !this.master || !this.noiseBuffer) return;
      const t0 = this.ctx.currentTime + (opt.delay || 0);
      const dur = opt.dur || 0.08;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = opt.filter || 'highpass';
      filter.frequency.value = opt.freq || 4000;
      const gain = this.ctx.createGain();
      const vol = opt.vol || 0.04;
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    }

    sfx(name) {
      if (!this.ctx) return;
      switch (name) {
        case 'jump':
          this.tone({ freq: 330, to: 580, dur: 0.13, type: 'square', vol: 0.055 });
          break;
        case 'double':
          this.tone({ freq: 520, to: 920, dur: 0.16, type: 'triangle', vol: 0.1 });
          this.tone({ freq: 1040, to: 1480, dur: 0.1, type: 'square', vol: 0.03, delay: 0.03 });
          break;
        case 'collect':
          this.tone({ freq: 988, dur: 0.07, type: 'square', vol: 0.05 });
          this.tone({ freq: 1319, dur: 0.11, type: 'square', vol: 0.05, delay: 0.06 });
          break;
        case 'stomp':
          this.tone({ freq: 230, to: 90, dur: 0.12, type: 'square', vol: 0.08 });
          this.noise({ dur: 0.06, freq: 1200, filter: 'lowpass', vol: 0.05 });
          break;
        case 'bounce':
          this.tone({ freq: 170, to: 540, dur: 0.2, type: 'sine', vol: 0.14 });
          this.tone({ freq: 540, to: 300, dur: 0.1, type: 'triangle', vol: 0.06, delay: 0.1 });
          break;
        case 'hurt':
          this.tone({ freq: 340, to: 85, dur: 0.26, type: 'sawtooth', vol: 0.08 });
          this.noise({ dur: 0.12, freq: 900, filter: 'lowpass', vol: 0.07 });
          break;
        case 'fall':
          this.tone({ freq: 520, to: 90, dur: 0.38, type: 'triangle', vol: 0.11 });
          break;
        case 'checkpoint':
          [523, 659, 784, 1047].forEach((f, i) => {
            this.tone({ freq: f, dur: 0.14, type: 'triangle', vol: 0.07, delay: i * 0.075 });
          });
          break;
        case 'zone':
          [659, 784, 988].forEach((f, i) => {
            this.tone({ freq: f, dur: 0.12, type: 'square', vol: 0.035, delay: i * 0.07 });
          });
          break;
        case 'click':
          this.tone({ freq: 660, to: 880, dur: 0.06, type: 'square', vol: 0.045 });
          break;
        case 'pause':
          this.tone({ freq: 440, to: 330, dur: 0.1, type: 'triangle', vol: 0.06 });
          break;
        case 'win':
          [523, 659, 784, 1047, 1319].forEach((f, i) => {
            this.tone({ freq: f, dur: 0.16, type: 'square', vol: 0.05, delay: i * 0.11 });
            this.tone({ freq: f / 2, dur: 0.2, type: 'triangle', vol: 0.06, delay: i * 0.11 });
          });
          [784, 1047, 1319].forEach((f) => {
            this.tone({ freq: f, dur: 0.55, type: 'triangle', vol: 0.055, delay: 0.62 });
          });
          break;
        case 'lose':
          [392, 330, 262, 196].forEach((f, i) => {
            this.tone({ freq: f, dur: 0.22, type: 'triangle', vol: 0.08, delay: i * 0.15 });
          });
          break;
        default:
          break;
      }
    }

    startMusic() {
      this.init();
      if (!this.ctx || this.musicTimer) return;
      this.musicStep = 0;
      this.nextTime = this.ctx.currentTime + 0.08;
      this.musicTimer = setInterval(() => this.scheduleMusic(), 30);
    }

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    scheduleMusic() {
      if (!this.ctx || !this.musicTimer) return;
      while (this.nextTime < this.ctx.currentTime + 0.16) {
        this.scheduleStep(this.musicStep, this.nextTime);
        this.musicStep = (this.musicStep + 1) % MELODY.length;
        this.nextTime += STEP_DURATION;
      }
    }

    scheduleStep(step, time) {
      const ctx = this.ctx;
      const when = Math.max(time, ctx.currentTime + 0.005);
      const bar = Math.floor(step / 8);
      const pos = step % 8;
      const root = BASS_ROOTS[bar];

      // 贝斯
      if (pos % 2 === 0) {
        const bassNote = pos === 4 ? root + 7 : root;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(bassNote), when);
        g.gain.setValueAtTime(0.0001, when);
        g.gain.exponentialRampToValueAtTime(0.11, when + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, when + STEP_DURATION * 1.7);
        osc.connect(g);
        g.connect(this.master);
        osc.start(when);
        osc.stop(when + STEP_DURATION * 1.9);
      }

      // 主旋律（方波 + 低八度三角波）
      const note = MELODY[step];
      if (note !== null) {
        const dur = STEP_DURATION * 1.55;
        const lead = ctx.createOscillator();
        const lg = ctx.createGain();
        lead.type = 'square';
        lead.frequency.setValueAtTime(midiToFreq(note), when);
        lg.gain.setValueAtTime(0.0001, when);
        lg.gain.exponentialRampToValueAtTime(0.036, when + 0.012);
        lg.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        lead.connect(lg);
        lg.connect(this.master);
        lead.start(when);
        lead.stop(when + dur + 0.02);

        const warm = ctx.createOscillator();
        const wg = ctx.createGain();
        warm.type = 'triangle';
        warm.frequency.setValueAtTime(midiToFreq(note - 12), when);
        wg.gain.setValueAtTime(0.0001, when);
        wg.gain.exponentialRampToValueAtTime(0.026, when + 0.02);
        wg.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        warm.connect(wg);
        wg.connect(this.master);
        warm.start(when);
        warm.stop(when + dur + 0.02);
      }

      // 轻巧的沙锤
      if (this.noiseBuffer && pos % 2 === 1) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6500;
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(0.018, when);
        hg.gain.exponentialRampToValueAtTime(0.0001, when + 0.035);
        src.connect(hp);
        hp.connect(hg);
        hg.connect(this.master);
        src.start(when);
        src.stop(when + 0.05);
      }
    }
  }

  Mikan.AudioEngine = AudioEngine;
})();
