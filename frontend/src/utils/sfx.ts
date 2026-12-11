// Procedural Web Audio API Sound Generator for EXIT_0 (Offline, zero-asset)

let audioCtx: AudioContext | null = null;
let soundEnabled = true;
let radioSpeech: SpeechSynthesisUtterance | null = null;

function stopRadioSpeech() {
  if (!radioSpeech) return;
  window.speechSynthesis.cancel();
  radioSpeech = null;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export const sfx = {
  isMuted: (): boolean => !soundEnabled,

  toggleMute: (): boolean => {
    soundEnabled = !soundEnabled;
    if (!soundEnabled) stopRadioSpeech();
    return soundEnabled;
  },

  setMuted: (muted: boolean) => {
    soundEnabled = !muted;
    if (muted) stopRadioSpeech();
  },

  // Terminal UI Click / Button Tap
  playClick: () => {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.04);

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.04);
    } catch {
      // Audio not permitted or supported
    }
  },

  // Choice Selection
  playSelect: () => {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {
      // ignore
    }
  },

  // EDEN AI Recommendation Chime (Sci-Fi harmonic chord)
  playEden: () => {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const frequencies = [523.25, 659.25, 783.99, 1046.5]; // C Major arpeggio
      frequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = ctx.currentTime + idx * 0.04;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.08, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.2);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.2);
      });
    } catch {
      // ignore
    }
  },

  // Alert / Threat Invalidation
  playAlert: () => {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.setValueAtTime(220, ctx.currentTime + 0.1);

      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.22);
    } catch {
      // ignore
    }
  },

  // Glitch static noise burst
  playGlitch: (level = 0.06, duration = 0.06) => {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      const bufferSize = Math.round(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, ctx.currentTime);
      filter.Q.setValueAtTime(1.5, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(level, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start();
    } catch {
      // ignore
    }
  },

  playRadioStatic: (signal: number) => {
    sfx.playGlitch(0.018 + (1 - signal) * 0.08, 0.12);
  },

  stopRadioSpeech,

  playRadioChannel: (live: boolean, line: string) => {
    if (!soundEnabled) return;
    try {
      const speaker = window.speechSynthesis;
      const voice = speaker?.getVoices().find(entry => entry.localService && entry.lang.toLowerCase().startsWith('tr'));
      if (voice) {
        stopRadioSpeech();
        const utterance = new SpeechSynthesisUtterance(line);
        utterance.voice = voice;
        utterance.lang = 'tr-TR';
        utterance.rate = live ? .93 : .85;
        utterance.onend = utterance.onerror = () => {
          if (radioSpeech === utterance) radioSpeech = null;
        };
        radioSpeech = utterance;
        speaker.speak(utterance);
        return;
      }
      const ctx = getAudioContext();
      if (!ctx) return;
      const pulses = live ? [0, 0.12, 0.24] : [0, 0.23, 0.46];
      for (const offset of pulses) {
        const start = ctx.currentTime + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = live ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(live ? 250 : 540, start);
        osc.frequency.exponentialRampToValueAtTime(live ? 105 : 200, start + 0.08);
        gain.gain.setValueAtTime(0.09, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.1);
      }
    } catch {
      // Audio not permitted or supported.
    }
  },
};
