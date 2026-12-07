import { loadMuted, saveMuted } from './Storage.js';

// 외부 음원 파일 없이 Web Audio API 오실레이터/노이즈로 효과음을 합성한다.
// 브라우저 자동재생 정책 때문에 AudioContext는 사용자의 첫 클릭 이후에 만든다(unlock).

// 효과음별 최소 재생 간격(초): 연사·다중 처치 시 소리가 뭉개지고 귀가 아픈 것 방지
const MIN_GAP = { shoot: 0.05, hit: 0.04, kill: 0.04, bigKill: 0.1, pickup: 0.1, hurt: 0.2 };

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = loadMuted();
    this.lastPlayed = {};
  }

  // 사용자 입력(클릭) 직후 호출해야 소리가 난다
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return; // 미지원 브라우저: 소리 없이 진행
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.3;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    saveMuted(this.muted);
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.3, this.ctx.currentTime, 0.02);
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - (this.lastPlayed[name] ?? -1) < (MIN_GAP[name] ?? 0)) return;
    this.lastPlayed[name] = now;

    switch (name) {
      case 'shoot':
        this.tone({ type: 'square', freq: 880, freqEnd: 440, dur: 0.06, vol: 0.12 });
        break;
      case 'hit':
        this.tone({ type: 'triangle', freq: 300, freqEnd: 200, dur: 0.04, vol: 0.15 });
        break;
      case 'kill':
        this.noise({ dur: 0.15, vol: 0.35, filterFreq: 2400, filterEnd: 300 });
        this.tone({ type: 'sawtooth', freq: 320, freqEnd: 80, dur: 0.12, vol: 0.12 });
        break;
      case 'bigKill':
        this.noise({ dur: 0.4, vol: 0.5, filterFreq: 1200, filterEnd: 100 });
        this.tone({ type: 'sine', freq: 120, freqEnd: 40, dur: 0.35, vol: 0.5 });
        break;
      case 'hurt':
        this.tone({ type: 'sine', freq: 160, freqEnd: 50, dur: 0.25, vol: 0.6 });
        this.noise({ dur: 0.2, vol: 0.3, filterFreq: 800, filterEnd: 150 });
        break;
      case 'pickup':
        // 상승 아르페지오
        [660, 880, 1320].forEach((f, i) =>
          this.tone({ type: 'triangle', freq: f, dur: 0.08, vol: 0.2, delay: i * 0.06 }));
        break;
      case 'start':
        [440, 660].forEach((f, i) =>
          this.tone({ type: 'square', freq: f, dur: 0.1, vol: 0.12, delay: i * 0.09 }));
        break;
      case 'gameover':
        // 신호가 끊기듯 하강
        this.tone({ type: 'sawtooth', freq: 440, freqEnd: 55, dur: 1.0, vol: 0.25 });
        this.noise({ dur: 0.6, vol: 0.4, filterFreq: 1500, filterEnd: 80 });
        break;
    }
  }

  // ── 합성 도구 ──────────────────────────────────────

  tone({ type, freq, freqEnd = freq, dur, vol, delay = 0 }) {
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (freqEnd !== freq) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    // 짧은 어택 + 지수 감쇠 (클릭 잡음 방지)
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise({ dur, vol, filterFreq, filterEnd = filterFreq }) {
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.frequency.exponentialRampToValueAtTime(filterEnd, t + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // 1초 분량 화이트 노이즈를 한 번만 만들어 재사용
  createNoiseBuffer() {
    const len = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }
}
