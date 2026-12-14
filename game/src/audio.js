// Every sound in Golden Hour Angler is synthesized with WebAudio — no audio
// files, nothing to download. The context starts on the first user gesture,
// as browsers require; M toggles mute.

let ctx = null;
let master = null;
let muted = false;
let ambientStarted = false;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startAmbience();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.2, lowpass = 1200, delay = 0, sweepTo = null } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(lowpass, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  source.connect(filter).connect(env).connect(master);
  source.start(t0);
}

// A soft loop of filtered noise for lake water, plus the odd distant bird.
function startAmbience() {
  if (!ctx || ambientStarted) return;
  ambientStarted = true;
  const length = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; // brown-ish rumble
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.05;
  lfo.connect(lfoGain).connect(gain.gain);
  source.connect(filter).connect(gain).connect(master);
  source.start();
  lfo.start();
  const chirp = () => {
    if (!muted && Math.random() < 0.7) {
      const base = 2100 + Math.random() * 900;
      tone(base, 0.14, { type: 'sine', gain: 0.035, slideTo: base * 1.25 });
      tone(base * 1.1, 0.11, { type: 'sine', gain: 0.028, slideTo: base * 0.9, delay: 0.17 });
    }
    setTimeout(chirp, 5000 + Math.random() * 9000);
  };
  setTimeout(chirp, 2600);
}

/** Play one named game event. Unknown names are ignored. */
export function playEvent(name, detail = 0) {
  if (!ctx || muted) return;
  switch (name) {
    case 'cast': // rod whoosh
      noise(0.32, { gain: 0.14, lowpass: 2600, sweepTo: 500 });
      break;
    case 'splash':
      noise(0.4, { gain: 0.22, lowpass: 900, sweepTo: 240 });
      tone(320, 0.16, { gain: 0.05, slideTo: 140 });
      break;
    case 'nibble':
      tone(880, 0.07, { gain: 0.06, slideTo: 660 });
      break;
    case 'bite':
      tone(1180, 0.1, { type: 'triangle', gain: 0.16 });
      tone(1560, 0.14, { type: 'triangle', gain: 0.14, delay: 0.07 });
      noise(0.25, { gain: 0.16, lowpass: 1100, sweepTo: 300 });
      break;
    case 'hook':
      tone(520, 0.12, { type: 'triangle', gain: 0.16, slideTo: 780 });
      noise(0.3, { gain: 0.18, lowpass: 1000, sweepTo: 260 });
      break;
    case 'perfect':
      [784, 988, 1319].forEach((f, i) => tone(f, 0.18, { type: 'triangle', gain: 0.14, delay: i * 0.07 }));
      break;
    case 'reelClick':
      tone(1900 + Math.random() * 500, 0.03, { type: 'square', gain: 0.025 });
      break;
    case 'surge':
      noise(0.5, { gain: 0.2, lowpass: 700, sweepTo: 180 });
      tone(190, 0.4, { gain: 0.07, slideTo: 110 });
      break;
    case 'snap':
      noise(0.12, { gain: 0.26, lowpass: 4200, sweepTo: 900 });
      tone(1400, 0.22, { type: 'sawtooth', gain: 0.05, slideTo: 300 });
      break;
    case 'escape':
      tone(660, 0.3, { gain: 0.09, slideTo: 330 });
      noise(0.35, { gain: 0.12, lowpass: 800, sweepTo: 220 });
      break;
    case 'catch': {
      // A little arpeggio; higher rarity climbs higher and rings longer.
      const scale = [523, 659, 784, 1047, 1319, 1568];
      const notes = 3 + Math.min(3, detail);
      for (let i = 0; i < notes; i += 1) {
        tone(scale[i], 0.34, { type: 'triangle', gain: 0.15, delay: i * 0.09 });
      }
      noise(0.45, { gain: 0.14, lowpass: 900, sweepTo: 240 });
      break;
    }
    case 'coin':
      tone(1568, 0.09, { type: 'square', gain: 0.05 });
      tone(2093, 0.16, { type: 'square', gain: 0.045, delay: 0.06 });
      break;
    case 'buy':
      tone(988, 0.1, { type: 'triangle', gain: 0.12 });
      tone(1319, 0.16, { type: 'triangle', gain: 0.12, delay: 0.08 });
      break;
    case 'denied':
      tone(220, 0.16, { type: 'square', gain: 0.06 });
      tone(185, 0.2, { type: 'square', gain: 0.06, delay: 0.12 });
      break;
    case 'dayEnd':
      [392, 494, 587, 784].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.1, delay: i * 0.16 }));
      break;
    case 'gameOver':
      [392, 370, 330, 262].forEach((f, i) => tone(f, 0.55, { type: 'triangle', gain: 0.11, delay: i * 0.2 }));
      break;
    default:
      break;
  }
}
