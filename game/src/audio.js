// WebAudio synth: engine hum tied to throttle, wind, chimes, thuds and crunch.
// Everything is generated; nothing is loaded. Starts on first interaction, M mutes.

export function createAudio() {
  let ctx = null, engine = null, engineGain = null, windGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();

    const noiseLen = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource();
    wind.buffer = buffer; wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 700;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    wind.connect(windFilter).connect(windGain).connect(ctx.destination);
    wind.start();
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.16, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur + 0.02);
  }

  function noiseBurst(dur, vol, freq) {
    if (!ctx || muted) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = freq || 500;
    const gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  }

  return {
    unlock: ensure,
    setMuted(value) {
      muted = value;
      if (engineGain) engineGain.gain.value = 0;
      if (windGain) windGain.gain.value = 0;
    },
    update(throttle, speed, flying) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      engine.frequency.setTargetAtTime(46 + throttle * 74 + speed * 0.22, t, 0.08);
      engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.055 : 0, t, 0.1);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.09, speed / 1100) : 0, t, 0.15);
    },
    play(event) {
      if (!ctx || muted) return;
      if (event === 'ring') { tone(880, 0.34, 'sine', 0.2); tone(1318, 0.42, 'sine', 0.14); }
      else if (event === 'ring-clip') noiseBurst(0.22, 0.3, 900);
      else if (event === 'drop') tone(620, 0.5, 'sine', 0.12, 240);
      else if (event === 'parcel-landed') { tone(523, 0.3, 'triangle', 0.18); tone(784, 0.4, 'triangle', 0.16); }
      else if (event === 'liftoff') tone(392, 0.4, 'triangle', 0.14, 587);
      else if (event === 'touchdown' || event === 'landed-home') noiseBurst(0.28, 0.32, 320);
      else if (event === 'stall') tone(196, 0.32, 'square', 0.07);
      else if (event === 'lost') { noiseBurst(0.8, 0.5, 420); tone(160, 0.9, 'sawtooth', 0.12, 52); }
      else if (event === 'debrief') [523, 659, 784, 1046].forEach((f, i) =>
        setTimeout(() => tone(f, 0.45, 'triangle', 0.16), i * 130));
    },
  };
}
