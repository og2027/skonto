/* Die Stadt vor der Kanzlei: ein Foto mit dunklen Fenstern, darüber je Fenster ein kleines Stück Licht. Jede Frage, die
   sitzt, macht ein Fenster hell, von den Häusern vorn bis zum Horizont. Rechtecke gelten für BREITE × HOEHE. */
import { BREITE, HOEHE, FENSTER } from '../daten/fenster.js';
export const ZAHL = FENSTER.length / 4;
const fertig = {}, unterwegs = {};
export const laden = n => fertig[n] ? Promise.resolve(fertig[n]) : unterwegs[n] || (unterwegs[n] = new Promise((ok, nein) => { const i = new Image(); i.onload = () => ok(fertig[n] = i); i.onerror = () => { delete unterwegs[n]; nein(new Error(n)); }; i.src = 'bilder/' + n + '.webp'; }));
/* Welcher Teil des Fotos in eine Fläche passt: volle Breite; ist sie niedrig, bleiben Skyline und Kanzlei im Bild und unten fällt
   etwas weg; ist sie hoch (Handy mit Aussparung oben), fällt links etwas weg, die Kanzlei steht rechts. */
const HIMMEL = 330;
export function schnitt(form) { let b = BREITE, h = b / form; if (h > HOEHE) { h = HOEHE; b = h * form; } return [BREITE - b, Math.min(HIMMEL, HOEHE - h), b, h]; }
const ruhe = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export class Stadt {
  constructor(leinwand, zeit) { this.c = leinwand; this.x = leinwand.getContext('2d'); this.zeit = zeit; this.hell = new Float32Array(ZAHL); this.lebt = true; this.ro = new ResizeObserver(() => this.masse()); }
  /* von → ziel: so viele Fenster leuchten; nah = nur der Teil der Stadt, in dem gerade etwas hell wird */
  start(ziel, von, nah) {
    if (von == null) von = ziel; this.nah = nah && ziel > von ? [von, ziel] : null; this.hell.fill(0); this.hell.fill(1, 0, von); this.ziel = ziel;
    const los = () => { if (!this.lebt) return; this.ro.observe(this.c); this.masse(); this.c.classList.add('da'); if (von !== ziel) this.lauf(von, ziel); if (!ruhe()) this.uhr = setInterval(() => this.schalten(), 5200); };
    this.bild = fertig['stadt-' + this.zeit]; this.licht = fertig['stadt-licht'];
    if (this.bild && this.licht) { this.c.classList.add('da'); return los(); }
    return Promise.all([laden('stadt-' + this.zeit), laden('stadt-licht')]).then(([b, l]) => { this.bild = b; this.licht = l; los(); }, () => {});
  }
  async tageszeit(z) { this.zeit = z; try { const b = await laden('stadt-' + z); if (this.zeit === z) { this.bild = b; this.malen(); } } catch (e) {} }
  masse() { const b = this.c.clientWidth, h = this.c.clientHeight; if (!b || !h) return; const d = Math.min(3, devicePixelRatio || 1, 1500 / b), w = Math.round(b * d); this.c.width = w; this.c.height = Math.round(h * d); this.teil = this.ausschnitt(b / h); this.malen(); }
  ausschnitt(form) {                             // der ganze Blick oder nach einer Runde der Teil, in dem es gerade hell wird
    let [ax, ay, b, h] = schnitt(form), mx = ax + b / 2, my = ay + h / 2;
    if (this.nah) {
      let l = BREITE, r = 0, o = HOEHE, u = 0; for (let i = this.nah[0]; i < Math.min(this.nah[1], this.nah[0] + 60); i++) { const [x, y, w, k] = FENSTER.slice(i * 4, i * 4 + 4); l = Math.min(l, x); r = Math.max(r, x + w); o = Math.min(o, y); u = Math.max(u, y + k); }
      const n = Math.min(b, Math.max(b * .52, (r - l) * 1.5, (u - o) * 1.5 * form)); h *= n / b; b = n; mx = (l + r) / 2; my = (o + u) / 2;
    }
    return [Math.max(0, Math.min(BREITE - b, mx - b / 2)), Math.max(0, Math.min(HOEHE - h, my - h / 2)), b, h];
  }
  lauf(von, ziel) {                              // ein Fenster nach dem anderen
    const auf = ziel > von, a = Math.min(von, ziel), n = Math.abs(ziel - von), dauer = Math.min(1400, 180 * n), t0 = performance.now() + 250;
    if (ruhe()) { this.hell.fill(auf ? 1 : 0, a, a + n); return this.malen(); }
    const schritt = t => { if (!this.lebt) return; let offen = false; for (let i = 0; i < n; i++) { const k = Math.max(0, Math.min(1, (t - t0 - dauer * i / n) / 260)); if (k < 1) offen = true; this.hell[a + i] = auf ? k : 1 - k; } this.malen(); if (offen) requestAnimationFrame(schritt); };
    requestAnimationFrame(schritt);
  }
  schalten() {                                   // ab und zu macht jemand das Licht aus und später wieder an
    if (document.hidden || !this.ziel) return; const i = Math.floor(Math.random() * this.ziel); if (this.hell[i] !== 1) return;
    this.hell[i] = 0; this.malen(); setTimeout(() => { if (this.lebt) { this.hell[i] = 1; this.malen(); } }, 3000 + Math.random() * 6000);
  }
  malen() {
    const { x, c, bild, licht } = this; if (!bild || !licht || !this.teil || !c.width) return; const [ax, ay, ab, ah] = this.teil, k = c.width / ab, q = c.height / ah;
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.drawImage(bild, ax, ay, ab, ah, 0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter';
    for (let i = 0, j = 0; i < ZAHL; i++, j += 4) { const s = this.hell[i]; if (!s) continue; const l = FENSTER[j], o = FENSTER[j + 1], b = FENSTER[j + 2], h = FENSTER[j + 3]; if (l + b < ax || l > ax + ab || o + h < ay || o > ay + ah) continue; x.globalAlpha = s; x.drawImage(licht, l, o, b, h, (l - ax) * k, (o - ay) * q, b * k, h * q); }
  }
  ende() { this.lebt = false; clearInterval(this.uhr); this.ro.disconnect(); }
}
