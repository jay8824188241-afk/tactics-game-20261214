// Emberfall Tactics — tiny WebAudio sound effects, synthesised, no audio files.
'use strict';

let audioCtx = null;

function ensureAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function blip(freq, dur, type, gain, slideTo) {
  const ctx = ensureAudio();
  if (!ctx || !G.soundOn) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type || 'triangle';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  amp.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function playTone(kind) {
  if (!G.soundOn || G.shotMode) return;
  if (kind === 'select') blip(660, 0.07, 'sine', 0.04);
  else if (kind === 'move') blip(330, 0.12, 'sine', 0.05, 440);
  else if (kind === 'hit') { blip(150, 0.16, 'square', 0.07, 70); blip(720, 0.08, 'triangle', 0.05, 300); }
  else if (kind === 'shoot') blip(900, 0.14, 'sawtooth', 0.035, 240);
  else if (kind === 'miss') blip(500, 0.16, 'sine', 0.045, 180);
  else if (kind === 'heal') { blip(523, 0.16, 'sine', 0.06); setTimeout(() => blip(784, 0.22, 'sine', 0.06), 110); }
  else if (kind === 'fall') blip(220, 0.4, 'triangle', 0.09, 55);
  else if (kind === 'ability') { blip(440, 0.14, 'triangle', 0.07); setTimeout(() => blip(880, 0.2, 'triangle', 0.07), 100); }
  else if (kind === 'win') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.08), i * 150));
  else if (kind === 'turn') blip(392, 0.18, 'triangle', 0.06);
}
