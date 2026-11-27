/* Tiny WebAudio sound generator - no external audio files needed. */
(function () {
  'use strict';

  var ctx = null;
  var master = null;
  var noiseBuffer = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);

      var len = Math.floor(ctx.sampleRate * 0.5);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  }

  function tone(from, to, duration, type, volume, delay) {
    if (!ensure()) return;
    try {
      var t0 = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(from, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + duration);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(volume || 0.3, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch (e) { /* audio is optional */ }
  }

  function noise(duration, volume, cutoff) {
    if (!ensure() || !noiseBuffer) return;
    try {
      var t0 = ctx.currentTime;
      var src = ctx.createBufferSource();
      var filter = ctx.createBiquadFilter();
      var gain = ctx.createGain();
      src.buffer = noiseBuffer;
      filter.type = 'lowpass';
      filter.frequency.value = cutoff || 1200;
      gain.gain.setValueAtTime(volume || 0.4, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t0);
      src.stop(t0 + duration);
    } catch (e) { /* audio is optional */ }
  }

  window.AudioFX = {
    init: ensure,
    flap: function () { tone(320, 620, 0.09, 'triangle', 0.25); },
    launch: function () { tone(180, 520, 0.22, 'sawtooth', 0.14); },
    hit: function () { noise(0.3, 0.6, 900); tone(160, 45, 0.32, 'square', 0.3); },
    level: function () {
      tone(440, 440, 0.1, 'square', 0.2, 0);
      tone(554, 554, 0.1, 'square', 0.2, 0.1);
      tone(659, 659, 0.16, 'square', 0.22, 0.2);
    },
    pickup: function () {
      tone(660, 660, 0.08, 'square', 0.2, 0);
      tone(880, 880, 0.08, 'square', 0.2, 0.07);
      tone(1174, 1174, 0.16, 'triangle', 0.22, 0.14);
    },
    over: function () {
      tone(330, 220, 0.25, 'triangle', 0.3, 0);
      tone(240, 150, 0.3, 'triangle', 0.3, 0.2);
      tone(160, 70, 0.55, 'sawtooth', 0.25, 0.45);
    },
    start: function () {
      tone(220, 440, 0.12, 'square', 0.2, 0);
      tone(440, 660, 0.14, 'square', 0.2, 0.12);
    }
  };
})();
