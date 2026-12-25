/* Die Stadt: zwölf Türme, einer je Lernfeld. Bild „aus“ liegt unten, vom Bild „an“ wird je Turm nur so viel
   gezeigt, wie Etagen erreicht sind (samt Spiegelung im Wasser). Koordinaten gelten für 632 × 820. */
export const TUERME = [[37, 80, 545], [84, 127, 511], [130, 172, 475], [177, 218, 452], [225, 264, 418], [271, 311, 381], [317, 358, 336], [364, 404, 370], [410, 451, 418], [456, 497, 468], [501, 545, 506], [548, 591, 533]];
const B = 632, H = 820, FUSS = 641, WASSER = 652;   // Boden der Türme, Beginn der Spiegelung
const bild = {}; const laden = n => bild[n] || (bild[n] = new Promise((ok, nein) => { const i = new Image(); i.onload = () => ok(i); i.onerror = nein; i.src = 'bilder/stadt-' + n + '.jpg'; }));
const ruhe = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export class Stadt {
  constructor(leinwand) { this.c = leinwand; this.x = leinwand.getContext('2d'); this.stufe = Array(12).fill(0); this.dunkel = []; this.lebt = true; this.ro = new ResizeObserver(() => this.masse()); this.ro.observe(leinwand); }
  async start(ziel, von) {
    try { [this.aus, this.an] = await Promise.all([laden('aus'), laden('an')]); } catch (e) { return; }
    if (!this.lebt) return;
    this.stufe = (von || ziel).slice(); this.masse(); this.c.classList.add('da');
    if (von && von.some((v, i) => v !== ziel[i])) this.lauf(ziel, 1500);
    if (!ruhe()) this.uhr = setInterval(() => this.flackern(), 1700);
  }
  masse() { const b = this.c.clientWidth, d = Math.min(2.5, devicePixelRatio || 1); if (!b) return; const w = Math.round(b * d); if (this.c.width !== w) { this.c.width = w; this.c.height = Math.round(w * H / B); } this.malen(); }
  lauf(ziel, dauer) {
    const von = this.stufe.slice(), t0 = performance.now(); if (ruhe()) { this.stufe = ziel.slice(); return this.malen(); }
    const schritt = t => { if (!this.lebt) return; const k = Math.min(1, (t - t0) / dauer), e = 1 - Math.pow(1 - k, 3); this.stufe = von.map((v, i) => v + (ziel[i] - v) * e); this.malen(); if (k < 1) requestAnimationFrame(schritt); };
    requestAnimationFrame(schritt);
  }
  flackern() {                                   // ab und zu geht irgendwo ein Licht aus und wieder an
    if (document.hidden) return;
    const an = this.stufe.map((s, i) => s >= 1 ? i : -1).filter(i => i >= 0); if (!an.length) return;
    if (this.dunkel.length > 5) this.dunkel.shift();
    const i = an[Math.floor(Math.random() * an.length)], [l, r, o] = TUERME[i], h = (FUSS - o) / 12, e = Math.floor(Math.random() * Math.floor(this.stufe[i])), w = (r - l - 6) / 5;
    this.dunkel.push([l + 3 + w * Math.floor(Math.random() * 5), FUSS - h * (e + 1) + h * .15, w * (1 + Math.floor(Math.random() * 2)), h * .5, r - 3]); this.malen();
  }
  malen() {
    const { x, c, aus, an } = this; if (!aus || !c.width) return;
    const k = c.width / B, qa = aus.naturalWidth / B, qn = an.naturalWidth / B;
    x.drawImage(aus, 0, 0, c.width, c.height);
    const teil = (img, q, l, o, b, h) => { if (h > 0 && b > 0) x.drawImage(img, l * q, o * q, b * q, h * q, l * k, o * k, b * k, h * k); };
    TUERME.forEach(([l, r, o], i) => {
      const s = this.stufe[i]; if (s <= 0) return;
      const oben = FUSS - (FUSS - o) * Math.min(1, s / 12), hoch = FUSS - oben;
      teil(an, qn, l, oben, r - l, hoch);
      teil(an, qn, l - 3, WASSER, r - l + 6, Math.min(H - WASSER, hoch));
    });
    for (const [l, o, b, h, r] of this.dunkel) teil(aus, qa, l, o, Math.min(b, r - l), h);
  }
  ende() { this.lebt = false; clearInterval(this.uhr); this.ro.disconnect(); }
}
