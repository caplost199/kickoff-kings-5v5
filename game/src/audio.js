// Synthesised sound: every effect is built with the Web Audio API, so the
// game ships no audio files at all. Whistle, kick thump, goal cheer (filtered
// noise swell), click, and a low crowd bed that swells after a goal.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let crowdGain = null;
  let crowdOn = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // Crowd bed: looped brown-ish noise through a lowpass, very quiet.
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 420;
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.0;
      src.connect(filt).connect(crowdGain).connect(ctx.destination);
      src.start();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, freq) {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = freq || 900;
    filt.Q.value = 0.6;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(filt).connect(g).connect(c.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    kick(power) { tone(150 + power * 60, 0.09, 'triangle', 0.5); noiseBurst(0.06, 0.25, 500); },
    pass() { tone(220, 0.07, 'sine', 0.3, 320); },
    click() { tone(660, 0.05, 'square', 0.12); },
    whistle(long) {
      tone(2350, long ? 0.55 : 0.22, 'square', 0.16);
      tone(2450, long ? 0.55 : 0.22, 'square', 0.1);
    },
    goalCheer() {
      noiseBurst(1.4, 0.55, 800);
      noiseBurst(1.1, 0.4, 1400);
      tone(523, 0.5, 'sine', 0.18);
      tone(659, 0.5, 'sine', 0.18);
      tone(784, 0.7, 'sine', 0.2);
      if (crowdGain && !muted) crowdGain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.3);
    },
    crowdBed(on) {
      if (!ensure() || !crowdGain) return;
      crowdOn = on;
      crowdGain.gain.linearRampToValueAtTime(on && !muted ? 0.018 : 0.0, ctx.currentTime + 0.8);
    },
    powerup() { tone(440, 0.1, 'sine', 0.25, 880); tone(880, 0.14, 'sine', 0.2, 1320); },
  };
}
