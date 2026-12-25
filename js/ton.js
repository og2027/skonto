/* Klänge: weiches E-Piano, alles im Gerät erzeugt (keine Aufnahmen, keine fremde Musik).
   'ambient' lässt Musik aus anderen Apps weiterlaufen und achtet auf den Stummschalter des iPhones. */
let ctx = null, aus = null, regen = null, folge = 0;
const AKKORDE = [[146.83, 261.63, 329.63, 440], [98, 246.94, 329.63, 392], [130.81, 246.94, 293.66, 392], [110, 261.63, 329.63, 493.88]];
export function bereit() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const K = window.AudioContext || window.webkitAudioContext; if (!K) return false;
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}
  try {
    ctx = new K(); aus = ctx.createGain(); aus.gain.value = .5;
    const tief = ctx.createBiquadFilter(); tief.type = 'lowpass'; tief.frequency.value = 2400;
    const echo = ctx.createDelay(1), zurueck = ctx.createGain(), nass = ctx.createGain();
    echo.delayTime.value = .27; zurueck.gain.value = .28; nass.gain.value = .22;
    aus.connect(tief); tief.connect(ctx.destination); tief.connect(echo); echo.connect(zurueck); zurueck.connect(echo); echo.connect(nass); nass.connect(ctx.destination);
  } catch (e) { ctx = null; return false; }
  return true;
}
function taste(f, wann, laut, dauer) {
  const t = ctx.currentTime + wann, traeger = ctx.createOscillator(), mod = ctx.createOscillator(), tiefe = ctx.createGain(), h = ctx.createGain();
  traeger.frequency.value = f; mod.frequency.value = f; tiefe.gain.setValueAtTime(f * 1.1, t); tiefe.gain.exponentialRampToValueAtTime(f * .05, t + .5);
  mod.connect(tiefe); tiefe.connect(traeger.frequency); traeger.connect(h); h.connect(aus);
  h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(laut, t + .012); h.gain.exponentialRampToValueAtTime(.0008, t + dauer);
  traeger.start(t); mod.start(t); traeger.stop(t + dauer); mod.stop(t + dauer);
}
export function richtig() { if (!bereit()) return; const a = AKKORDE[folge++ % 4]; a.slice(1).forEach((f, i) => taste(f, i * .055, .13, 1.5)); taste(a[0], 0, .12, 1.7); }
export function daneben() { if (!bereit()) return; taste(110, 0, .13, .9); taste(130.81, .09, .09, .9); }
export function tippen() { if (!bereit()) return; taste(523.25, 0, .025, .12); }
export function schluss() { if (!bereit()) return; [130.81, 196, 246.94, 293.66, 329.63, 493.88].forEach((f, i) => taste(f, i * .11, .12, 3)); }
export function neueRunde() { folge = 0; }
export function regenAn(an) {
  if (!an) { if (regen) { const r = regen; regen = null; r.g.gain.linearRampToValueAtTime(0, ctx.currentTime + .8); setTimeout(() => { r.q.stop(); clearInterval(r.uhr); }, 900); } return; }
  if (regen || !bereit()) return;
  const n = ctx.sampleRate * 5, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let l = 0;
  for (let i = 0; i < n; i++) { l = .97 * l + .03 * (Math.random() * 2 - 1); d[i] = l * 2.4 + (Math.random() < .0009 ? (Math.random() - .5) * .5 : 0); }
  for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }
  const q = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); q.buffer = b; q.loop = true; q.loopEnd = (n - 4000) / ctx.sampleRate; f.type = 'highpass'; f.frequency.value = 180;
  g.gain.value = 0; q.connect(f); f.connect(g); g.connect(ctx.destination); q.start(); g.gain.linearRampToValueAtTime(.32, ctx.currentTime + 2);
  regen = { q, g, uhr: 0 };
}
