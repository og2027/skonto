/* Lernlogik: Wiederholung in wachsenden Abständen, Auswahl der Fragen, Zuordnung der Schwächen vom PC.
   Nur reine Funktionen, ohne Oberfläche; wird auch von test/logik.mjs geprüft. */

const ABSTAND = [0, 1, 3, 7, 16, 35];          // Tage bis zur nächsten Wiederholung je Stufe
export const FEST = 3;                          // ab dieser Stufe gilt ein Fehler als erledigt
export const ETAGEN = 12;

export function tagNr(d = new Date()) { return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }
export function tagText(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function mischen(l, zufall = Math.random) {
  const a = l.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* wissen[id] = [stufe, fällig (Tagesnummer), wie oft gefragt, wie oft falsch, zuletzt richtig 1/0] */
export function verbuchen(wissen, id, ok, heute = tagNr()) {
  const alt = wissen[id], w = alt ? alt.slice() : [0, heute, 0, 0, 0];
  w[2]++;
  if (ok) {
    if (!alt) w[0] = 2;                         // auf Anhieb gewusst
    else if (w[1] <= heute) w[0] = Math.min(5, w[0] + 1);
    else if (w[0] === 0) w[0] = 1;
    if (!alt || alt[1] <= heute) w[1] = heute + ABSTAND[w[0]];   // zu früh geübt: Termin bleibt, sonst käme man nie an
    w[4] = 1;
  } else { w[0] = 0; w[1] = heute; w[3]++; w[4] = 0; }
  wissen[id] = w;
  return w;
}
export function offenerFehler(w) { return !!w && w[3] > 0 && w[0] < FEST; }
export function sitzt(w) { return !!w && w[4] === 1; }

/* Etagen: die erste leuchtet nach ein, zwei Fragen, jede weitere braucht etwas mehr. Die oberste heißt: alles sitzt. */
export function schwelle(etage, gesamt) { return etage >= ETAGEN ? gesamt : Math.min(gesamt, Math.max(etage, Math.round(gesamt * etage * (etage + 1) / (ETAGEN * (ETAGEN + 1))))); }
export function etagen(sicher, gesamt) {
  let e = 0;
  while (e < ETAGEN && gesamt > 0 && sicher >= schwelle(e + 1, gesamt)) e++;
  return { etage: e, bis: e < ETAGEN ? schwelle(e + 1, gesamt) - sicher : 0 };
}

/* ---------- Schwächen vom PC den Fragen zuordnen ---------- */
const GESETZE = 'BGB|BBiG|HGB|AO|UStG|UStDV|EStG|EStDV|EStR|LStDV|LStR|KStG|GewStG|KSchG|JArbSchG|ArbZG|BUrlG|EntgFG|MuSchG|MiLoG|StBerG|StBVV|StGB|DSGVO|BDSG|FGO|GmbHG|AktG|SGB|InsO|UStAE|ZPO|GKG|BetrVG|PAngV|UWG|HRV|GoBD';
export function paragrafen(text) {
  const aus = new Set(); if (!text) return aus;
  const re = new RegExp('(?:§§?|Art\\.?|R)\\s*(\\d+(?:\\.\\d+)?[a-z]?)([^§]{0,70}?)\\b(' + GESETZE + ')\\b', 'g');
  let m; while ((m = re.exec(text))) aus.add(m[1].toLowerCase() + ' ' + m[3].toLowerCase());
  return aus;
}
const LEER = new Set('welche welcher welches werden wurde einer eines einem einen diese dieser dieses nicht nach wenn gilt gelten richtig falsch halb leer erneut stimmt aussage frage antwort höchstens mindestens zwischen betrieb steuer steuern unternehmer unternehmen rechnung kunde jahr jahre monat monate tage woche wochen beträgt betrag prozent wieviel lange dürfen darfst muss müssen kann können konto konten bucht buchen gebucht aufgabe beispiel grenze grenzen'.split(' '));
function norm(t) { return String(t || '').toLowerCase().replace(/[^a-zäöüß0-9§%€ ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function worte(t) { return norm(t).split(' ').filter(x => x.length >= 6 && !LEER.has(x) && !/^\d/.test(x)); }

export function vorbereiten(fragen) {
  for (const q of fragen) {
    if (q._p) continue;
    q._p = paragrafen((q.par || []).join(' ; ') + ' ; ' + (q.e || ''));
    q._k = (q.kw || []).map(norm).filter(x => x.length >= 4);
    q._w = new Set(worte(q.f + ' ' + (q.typ === 'mc' ? q.a[q.r] : '')));
  }
  return fragen;
}
export function punkteFuer(q, punkt) {
  if (q.lf !== punkt.lf) return 0;
  let s = 0;
  const text = punkt._n || (punkt._n = norm((punkt.thema || '') + ' ' + punkt.text));
  const par = punkt._p || (punkt._p = paragrafen((punkt.thema || '') + ' ' + punkt.text));
  const kopf = punkt._t || (punkt._t = norm(punkt.thema));
  for (const p of q._p) if (par.has(p)) { s += 3; break; }
  let k = 0;
  for (const w of q._k) {
    if (text.includes(w)) k += kopf.includes(w) ? 3 : 2;
    else if (w.length >= 8 && text.includes(w.slice(0, 7))) k += 1;
  }
  let v = 0;
  for (const w of q._w) if (text.includes(w)) v += kopf.includes(w) ? 2 : 1;
  return s + Math.min(6, k) + Math.min(3, v);
}
/* Ergebnis: Liste { punkt, ids } und die Menge aller Kennungen */
export function schwaechen(paket, fragen, jePunkt = 8) {
  const liste = [], alle = new Set();
  if (!paket || !Array.isArray(paket.punkte)) return { liste, alle };
  vorbereiten(fragen);
  for (const roh of paket.punkte) {
    const punkt = { lf: Number(roh.lf), thema: String(roh.thema || ''), text: String(roh.text || ''), art: String(roh.art || '') };
    const ids = fragen.map(q => [punkteFuer(q, punkt), q.id]).filter(x => x[0] >= 3).sort((a, b) => b[0] - a[0]).slice(0, jePunkt).map(x => x[1]);
    ids.forEach(i => alle.add(i));
    liste.push({ lf: punkt.lf, thema: punkt.thema, text: punkt.text, art: punkt.art, ids });
  }
  return { liste, alle };
}

/* ---------- Eine Runde zusammenstellen ---------- */
function verteilen(ids, art) {                   // nicht dreimal dieselbe Frageart hintereinander
  const rest = ids.slice(), aus = [];
  while (rest.length) {
    const n = aus.length;
    let i = 0;
    if (n >= 2 && art(aus[n - 1]) === art(aus[n - 2])) { const j = rest.findIndex(x => art(x) !== art(aus[n - 1])); if (j > 0) i = j; }
    aus.push(rest.splice(i, 1)[0]);
  }
  return aus;
}
export function rundeBauen(o) {
  const { fragen, wissen, art, laenge } = o, heute = o.heute == null ? tagNr() : o.heute, z = o.zufall || Math.random;
  const lf = o.lernfelder && o.lernfelder.length ? new Set(o.lernfelder) : null;
  const schwach = o.schwach || new Set();
  let pool = fragen;
  if (art === 'thema') { const t = new Set(o.themen || []); pool = fragen.filter(q => t.has(q.th)); }
  else if (art === 'fehler') pool = fragen.filter(q => offenerFehler(wissen[q.id]) || (schwach.has(q.id) && !(wissen[q.id] && wissen[q.id][0] >= FEST)));
  else if (lf) pool = fragen.filter(q => lf.has(q.lf));
  const fach = { fehler: [], faellig: [], schwach: [], neu: [], spaeter: [] };
  for (const q of mischen(pool, z)) {
    const w = wissen[q.id];
    if (offenerFehler(w) && w[1] <= heute) fach.fehler.push(q.id);
    else if (!w) (schwach.has(q.id) ? fach.schwach : fach.neu).push(q.id);
    else if (w[1] <= heute) fach.faellig.push(q.id);
    else fach.spaeter.push(q.id);
  }
  fach.spaeter.sort((a, b) => wissen[a][1] - wissen[b][1]);
  const wahl = [], nimm = (l, n) => { while (n-- > 0 && l.length && wahl.length < laenge) wahl.push(l.shift()); };
  if (art === 'fehler') { nimm(fach.fehler, Math.ceil(laenge * .7)); nimm(fach.schwach, laenge); nimm(fach.fehler, laenge); }
  else { nimm(fach.fehler, Math.ceil(laenge * .35)); nimm(fach.faellig, Math.ceil(laenge * .3)); nimm(fach.schwach, Math.ceil(laenge * .3)); }
  for (const l of [fach.neu, fach.faellig, fach.fehler, fach.schwach, fach.spaeter]) nimm(l, laenge);
  const typ = {}; for (const q of pool) typ[q.id] = q.typ;
  return verteilen(mischen(wahl, z), id => typ[id]);
}

/* Antwort prüfen */
export function pruefen(q, a) {
  switch (q.typ) {
    case 'mc': return a === q.r;
    case 'wf': return a === q.r;
    case 'zahl': return a != null && Math.abs(a - q.r) < 0.005;
    case 'paare': return a === 0;                // Zahl der Fehlgriffe
    case 'reihe': return Array.isArray(a) && a.length === q.a.length && a.every((x, i) => x === i);
    case 'buch': { const g = (x, y) => x.length === y.length && x.every(k => y.includes(k)); return !!a && g(a.s, q.s.map(x => x[0])) && g(a.h, q.h.map(x => x[0])); }
  }
  return false;
}
export function zahlLesen(t) {
  t = String(t).trim(); if (!/^\d{1,3}(\.\d{3})+(,\d+)?$|^\d+(,\d*)?$/.test(t)) return null;
  const n = Number(t.replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : null;
}
