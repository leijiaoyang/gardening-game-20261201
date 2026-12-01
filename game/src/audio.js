// Sprout & Season — audio. One job: WebAudio-synthesised sound effects and
// a gentle pentatonic music loop. No audio files, no network.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // C major pentatonic, low and calm, so the garden hums instead of bangs.
  const MELODY = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
  const BASS = [130.81, 130.81, 174.61, 196.0];

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, filterFreq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    plant() { tone(392, 0.12, 'sine', 0.18); tone(523.25, 0.14, 'sine', 0.12, 0.06); },
    water() { noise(0.35, 0.22, 2400); tone(660, 0.1, 'sine', 0.06, 0.05, 880); },
    harvest() { tone(659.25, 0.12, 'triangle', 0.2); tone(783.99, 0.12, 'triangle', 0.2, 0.08); tone(1046.5, 0.2, 'triangle', 0.16, 0.16); },
    weed() { noise(0.12, 0.18, 900); tone(220, 0.1, 'square', 0.08, 0, 160); },
    deny() { tone(180, 0.15, 'square', 0.1, 0, 140); },
    dayEnd() { tone(523.25, 0.18, 'sine', 0.16); tone(659.25, 0.18, 'sine', 0.16, 0.14); tone(783.99, 0.3, 'sine', 0.16, 0.28); },
    market() { tone(880, 0.12, 'triangle', 0.18); tone(1108.7, 0.2, 'triangle', 0.16, 0.1); },
    startMusic() {
      ensure();
      if (musicTimer || !ctx) return;
      musicTimer = setInterval(() => {
        if (muted || !ctx) return;
        const note = MELODY[musicStep % MELODY.length];
        const bass = BASS[Math.floor(musicStep / 2) % BASS.length];
        tone(note, 0.5, 'sine', 0.05);
        if (musicStep % 2 === 0) tone(bass, 0.9, 'sine', 0.045);
        musicStep++;
      }, 420);
    },
  };
}
