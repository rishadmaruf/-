import type { AudioSettings, WeatherType } from './types';

// Lightweight Web Audio API sound effects & ambient Dhaka street soundscape
let audioCtx: AudioContext | null = null;
let settings: AudioSettings = {
  master: true,
  sfx: true,
  ambient: true,
  dialogue: true,
};
let currentWeather: WeatherType = 'rainy';

// Ambient nodes
let ambientRunning = false;
let ambientGain: GainNode | null = null;
let rainGain: GainNode | null = null;
let trafficGain: GainNode | null = null;
let bellTimer: number | null = null;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!settings.master) return null;
  if (!audioCtx) {
    const AudioCtxClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtxClass) return null;
    audioCtx = new AudioCtxClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setAudioSettings(next: AudioSettings, weather?: WeatherType) {
  settings = { ...next };
  if (weather) currentWeather = weather;
  syncAmbient();
}

export function setSoundMuted(muted: boolean) {
  settings = { ...settings, master: !muted };
  syncAmbient();
}

export function setAmbientWeather(weather: WeatherType) {
  currentWeather = weather;
  syncAmbient();
}

function buildNoiseBuffer(ctx: AudioContext, seconds = 2): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const len = sampleRate * seconds;
  const buffer = ctx.createBuffer(1, len, sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink-ish smoothing for pleasant rain / traffic hum
    data[i] = (last + 0.08 * white) / 1.08;
    last = data[i];
  }
  return buffer;
}

function startAmbientNodes(ctx: AudioContext) {
  if (ambientRunning) return;
  ambientRunning = true;

  ambientGain = ctx.createGain();
  ambientGain.gain.value = 0.0;
  ambientGain.connect(ctx.destination);

  const noiseBuf = buildNoiseBuffer(ctx, 2.5);

  // Soft rain patter (bandpass filtered noise)
  const rainSrc = ctx.createBufferSource();
  rainSrc.buffer = noiseBuf;
  rainSrc.loop = true;
  const rainFilter = ctx.createBiquadFilter();
  rainFilter.type = 'bandpass';
  rainFilter.frequency.value = 2600;
  rainFilter.Q.value = 0.7;
  rainGain = ctx.createGain();
  rainGain.gain.value = 0.0;
  rainSrc.connect(rainFilter);
  rainFilter.connect(rainGain);
  rainGain.connect(ambientGain);
  rainSrc.start();

  // Gentle Dhaka distant traffic hum (lowpass noise)
  const trafficSrc = ctx.createBufferSource();
  trafficSrc.buffer = noiseBuf;
  trafficSrc.loop = true;
  const trafficFilter = ctx.createBiquadFilter();
  trafficFilter.type = 'lowpass';
  trafficFilter.frequency.value = 220;
  trafficGain = ctx.createGain();
  trafficGain.gain.value = 0.0;
  trafficSrc.connect(trafficFilter);
  trafficFilter.connect(trafficGain);
  trafficGain.connect(ambientGain);
  trafficSrc.start();

  // Occasional soft distant rickshaw bell ("tring-tring")
  const scheduleBell = () => {
    const delay = 14000 + Math.random() * 18000;
    bellTimer = window.setTimeout(() => {
      if (settings.master && settings.ambient && audioCtx && audioCtx.state === 'running') {
        playToneRaw(1680, 0.07, 'sine', 0.022);
        window.setTimeout(() => playToneRaw(1980, 0.09, 'sine', 0.022), 110);
      }
      scheduleBell();
    }, delay);
  };
  scheduleBell();
}

export function syncAmbient() {
  if (typeof window === 'undefined') return;
  const shouldPlay = settings.master && settings.ambient;
  if (!shouldPlay) {
    if (ambientGain && audioCtx) {
      ambientGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.15);
    }
    return;
  }
  if (!audioCtx || audioCtx.state !== 'running') return;
  startAmbientNodes(audioCtx);
  if (ambientGain && rainGain && trafficGain) {
    ambientGain.gain.setTargetAtTime(1, audioCtx.currentTime, 0.2);
    rainGain.gain.setTargetAtTime(
      currentWeather === 'rainy' ? 0.055 : currentWeather === 'cloudy' ? 0.01 : 0,
      audioCtx.currentTime,
      0.35
    );
    trafficGain.gain.setTargetAtTime(0.032, audioCtx.currentTime, 0.35);
  }
}

export function unlockAudioFromGesture() {
  const ctx = ensureCtx();
  if (ctx) {
    syncAmbient();
  }
}

export function stopAmbientTimers() {
  if (bellTimer !== null) {
    window.clearTimeout(bellTimer);
    bellTimer = null;
  }
}

function playToneRaw(
  freq: number,
  duration = 0.08,
  type: OscillatorType = 'triangle',
  volume = 0.12,
  slideTo?: number
) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
  }
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTone(
  freq: number,
  duration = 0.08,
  type: OscillatorType = 'triangle',
  volume = 0.12,
  slideTo?: number
) {
  if (!settings.master || !settings.sfx) return;
  playToneRaw(freq, duration, type, volume, slideTo);
}

export const sfx = {
  tap() {
    playTone(520, 0.05, 'triangle', 0.07, 680);
  },
  dialogue() {
    if (!settings.master || !settings.dialogue) return;
    playToneRaw(420, 0.045, 'sine', 0.06, 560);
  },
  coin() {
    playTone(988, 0.08, 'sine', 0.12);
    setTimeout(() => playTone(1319, 0.14, 'sine', 0.12), 65);
  },
  rickshawBell() {
    playTone(1760, 0.09, 'sine', 0.09);
    setTimeout(() => playTone(2093, 0.08, 'sine', 0.09), 90);
    setTimeout(() => playTone(1760, 0.09, 'sine', 0.08), 190);
    setTimeout(() => playTone(2093, 0.12, 'sine', 0.09), 280);
  },
  good() {
    playTone(660, 0.07, 'triangle', 0.1, 880);
  },
  bad() {
    playTone(230, 0.14, 'sawtooth', 0.08, 130);
  },
  eat() {
    playTone(340, 0.06, 'square', 0.05, 420);
    setTimeout(() => playTone(380, 0.06, 'square', 0.05, 470), 90);
  },
  heal() {
    playTone(523, 0.1, 'sine', 0.09);
    setTimeout(() => playTone(659, 0.1, 'sine', 0.09), 90);
    setTimeout(() => playTone(784, 0.16, 'sine', 0.1), 180);
  },
  sleep() {
    playTone(392, 0.22, 'sine', 0.08);
    setTimeout(() => playTone(330, 0.26, 'sine', 0.07), 180);
    setTimeout(() => playTone(262, 0.32, 'sine', 0.06), 380);
  },
  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => {
      setTimeout(() => playTone(n, i === 3 ? 0.28 : 0.1, 'triangle', 0.11), i * 85);
    });
  },
  levelUp() {
    const notes = [523, 659, 784, 988, 1047, 1319];
    notes.forEach((n, i) => {
      setTimeout(() => playTone(n, i === 5 ? 0.35 : 0.09, 'triangle', 0.12), i * 75);
    });
  },
};
