/* Skonto: Oberfläche. Kein Konto nötig; alles liegt auf dem Gerät, der Abgleich mit dem PC ist freiwillig. */
import { FRAGEN, THEMEN, LERNFELDER } from '../daten/fragen.js';
import * as L from './lern.js'; import * as Ton from './ton.js'; import { Stadt, TUERME } from './stadt.js'; import * as Netz from './abgleich.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* Text für die Seite; Zahl und Einheit („1.500 €“, „§ 7“, „Abs. 2“) bleiben beim Umbruch zusammen */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])).replace(/(\d) (?=[€%])/g, '$1\u00A0').replace(/(§|Abs\.|Nr\.|Art\.) (?=\d)/g, '$1\u00A0');
/* Schmale Felder: weiche Trennstellen in langen Wörtern, damit „Einfuhrumsatzsteuer“ nicht mitten in der Silbe umbricht */
const FUGE = /(?<=[a-zäöüß]{4})(?=umsatz|steuer|rückstell|voraus|zahlung|preis|minder|versamml|kapital|rentab|verrechn|konto|wert|berichtig|versicher|finanz|gemein|schaft|lich|aufwend|neben|kosten|rente|geschäft|gegenst|ständ|ausstatt|abschreib|beitrag|erstatt|zuschl|abgrenz|pflichtig|grundlage|umlage|vermögen|simulation|schmäler|empfänger|liefer|erträge|verluste|bescheid|zinsen|keiten|wirksam|beseit|unternehm|zeit|quote|güter|institut|bildung|verkäuf|erlös|ausgab|erzieh|verhält|geld|führung|leitung|einsetz|einnahm|entnahm|leist|befrei|betreu|plan|säum|einlag|halt|betrieb|haushalt|stätte|abgäng|räum|gebühr|wesen|kundgabe)/g;
const weich = s => esc(s).replace(/[A-Za-zÄÖÜäöüß]{14,}/g, w => w.replace(FUGE, '\u00AD')).replace(/([a-zäöüß.])\/(?=[A-Za-zÄÖÜ])/g, '$1/\u200B');
const FRAGE = new Map(FRAGEN.map(q => [q.id, q])), THEMA = new Map(THEMEN.map(t => [t.id, t])), LF = new Map(LERNFELDER.map(l => [l.lf, l]));
const JE_LF = LERNFELDER.map(l => FRAGEN.filter(q => q.lf === l.lf).length);
const geld = n => n.toLocaleString('de-DE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const mz = (n, e, m) => n + ' ' + (n === 1 ? e : m);
const app = $('#app'), leiste = $('#leiste');

/* ---------- Speicher ---------- */
const ORT = 'skonto-v1';
const NEU = () => ({ v: 1, start: false, wissen: {}, runden: [], offen: null, paket: null, kopplung: null, geraet: 'h-' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join(''), gesendet: 0, zuletzt: 0, etagen: null, einst: { aussehen: 'auto', ton: true, regen: false, laenge: 10, pruefung: '2027-04-20', lf: LERNFELDER.map(l => l.lf) } });
let roh = null; const laden = () => { let z = {}; try { roh = localStorage.getItem(ORT); z = JSON.parse(roh) || {}; } catch (e) {} const n = NEU(); return Object.assign(n, z, { einst: Object.assign(n.einst, z.einst || {}) }); };
let Z = laden();
/* Unter Android teilen sich Browser und App denselben Speicher: Hat das andere Fenster etwas gespeichert, neu lesen statt
   überschreiben. Im storage-Ereignis nur lesen, nicht zeichnen (sonst zeichnen sich beide Fenster gegenseitig neu). */
let veraltet = false; function neuLesen() { let t = null; try { t = localStorage.getItem(ORT); } catch (e) {} if (t && t !== roh) { Z = laden(); schwachPuffer = null; veraltet = true; } }
const wiederDa = () => { if (document.hidden) return; neuLesen(); if (veraltet) { veraltet = false; aussehen(); zeigen(); } };
addEventListener('storage', neuLesen); addEventListener('pageshow', wiederDa); addEventListener('focus', wiederDa); document.addEventListener('visibilitychange', wiederDa);
let voll = false;
function merken() { try { const t = JSON.stringify(Z); localStorage.setItem(ORT, t); roh = t; voll = false; } catch (e) { if (!voll) melden('Der Speicher des Handys ist voll. Dein Stand kann gerade nicht gesichert werden.'); voll = true; } }

/* ---------- Abgeleitetes ---------- */
let schwachPuffer = null;
const schwach = () => schwachPuffer || (schwachPuffer = L.schwaechen(Z.paket, FRAGEN));
const offeneFehler = () => FRAGEN.filter(q => L.offenerFehler(Z.wissen[q.id]));
const sicher = lf => FRAGEN.reduce((n, q) => n + (q.lf === lf && L.sitzt(Z.wissen[q.id]) ? 1 : 0), 0);
const etagenAlle = () => LERNFELDER.map((l, i) => L.etagen(sicher(l.lf), JE_LF[i]).etage);
function fehlerZahl() { const s = new Set(offeneFehler().map(q => q.id)); for (const i of schwach().alle) if (!(Z.wissen[i] && Z.wissen[i][0] >= L.FEST)) s.add(i); return s.size; }

/* ---------- Kleinkram ---------- */
const P = (d, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${d}</svg>`;
const I = {
  stadt: P('<path d="M3 21h18M5 21V11h5v10M10 21V4h5v17M15 21v-9h4v9M12.5 8v.01M12.5 12v.01M12.5 16v.01M7.5 15v.01"/>'), fehler: P('<path d="M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6"/>'), themen: P('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'), stand: P('<path d="M5 20v-6M12 20V5M19 20v-9"/>'),
  pfeil: P('<path d="m9 5 7 7-7 7"/>', 'class="pfeil"'), zurueck: P('<path d="m15 5-7 7 7 7"/>'), zu: P('<path d="M6 6l12 12M18 6 6 18"/>'), ja: P('<path d="m5 12.5 4.5 4.5L19 7.5"/>'), nein: P('<path d="M7 7l10 10M17 7 7 17"/>'), weg: P('<path d="M9 5h11v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5"/>'), neu: P('<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>')
};
const summt = m => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(m); } catch (e) {} };
const klang = n => { if (Z.einst.ton) try { Ton[n](); } catch (e) {} };
let meldUhr; function melden(t, knopf, tun) { const m = $('#meldung'); m.innerHTML = `<div><span>${esc(t)}</span>${knopf ? `<button type="button">${esc(knopf)}</button>` : ''}</div>`; if (knopf) $('button', m).onclick = () => { m.innerHTML = ''; tun(); }; clearTimeout(meldUhr); meldUhr = setTimeout(() => { m.innerHTML = ''; }, knopf ? 12000 : 4200); }
function aussehen() { const h = Z.einst.aussehen === 'hell' || (Z.einst.aussehen === 'auto' && matchMedia('(prefers-color-scheme: light)').matches); document.documentElement.toggleAttribute('data-hell', h); }
matchMedia('(prefers-color-scheme: light)').addEventListener('change', aussehen);
/* Szene: Foto als Kopf eines Bereichs. Haus: ein Turm aus zwölf Etagen, hell = geschafft. */
const szene = (bild, titel, text, z, mehr = '') => `<header class="szene"><img src="bilder/${bild}.jpg" alt="" width="840" height="630">${z ? `<a class="zurueck" href="${z}" aria-label="Zurück">${I.zurueck}</a>` : ''}<div class="szene-text"><h1 class="${titel.length > 34 ? 'eng' : ''}">${titel}</h1>${text ? `<p>${text}</p>` : ''}${mehr}</div></header>`;
const etagenReihe = n => `<span class="etagen" role="img" aria-label="${n} von 12 Etagen leuchten">${[...Array(12)].map((_, i) => `<i${i < n ? ' class="an"' : ''}></i>`).join('')}</span>`;
const kopf = (t, z) => `<header class="kopfzeile">${z ? `<a class="zurueck" href="${z}" aria-label="Zurück">${I.zurueck}</a>` : ''}<h1>${t}</h1></header>`;

/* ---------- Wege ---------- */
let stadt = null, neueFassung = null, linkCode = '';
const WEGE = { '': start, fehler, themen, thema, stand, runde, ergebnis, koppeln, willkommen };
const gehe = h => { if (location.hash === h) zeigen(); else location.hash = h; };
/* Jeder Eintrag im Verlauf merkt sich, woher man kam: X und Pfeil gehen dann wirklich zurück, statt neue Einträge anzulegen */
let vorige = ''; const ersetze = h => { history.replaceState(history.state, '', h); zeigen(); }, zurueck = z => history.state && history.state.von === z ? history.back() : ersetze(z);
function zeigen() {
  const [name, wert] = location.hash.replace(/^#\/?/, '').split('/');
  if (/^koppeln=/.test(name)) { linkCode = location.hash.replace(/^#\/?koppeln=/, ''); history.replaceState(null, '', '#/koppeln'); return zeigen(); }
  if (!Z.start && !['willkommen', 'koppeln'].includes(name)) return void history.replaceState(null, '', '#/willkommen') || zeigen();
  if (!history.state) history.replaceState({ von: vorige }, ''); vorige = location.hash || '#/';
  if (stadt) { stadt.ende(); stadt = null; }
  const f = WEGE[name] || start; leiste.hidden = ['runde', 'ergebnis', 'willkommen', 'koppeln'].includes(name);
  leiste.innerHTML = '<ul>' + [['', 'Start', 'stadt'], ['fehler', 'Fehler', 'fehler'], ['themen', 'Themen', 'themen'], ['stand', 'Stand', 'stand']].map(([w, t, i]) => `<li><a href="#/${w}" ${(name || '') === w || (w === 'themen' && name === 'thema') ? 'aria-current="page"' : ''}>${I[i]}<span>${t}</span></a></li>`).join('') + '</ul>';
  f(wert); scrollTo(0, 0); if (f !== runde) app.focus({ preventScroll: true });
}
addEventListener('hashchange', zeigen);

function stadtBild(knoepfe) { return `<div class="bild"><canvas role="img" aria-label="Deine Stadt: ${mz(etagenAlle().reduce((a, b) => a + b, 0), 'Etage leuchtet', 'von 144 Etagen leuchten')}"></canvas>${knoepfe ? TUERME.map(([l, r, o], i) => `<a class="turm" href="#/thema/${i + 1}" tabindex="-1" aria-hidden="true" style="left:${(l - 3) / 6.32}%;width:${(r - l + 6) / 6.32}%;top:${o / 8.2 - 2}%"></a>`).join('') : ''}</div>`; }
function stadtAn(ziel, von) { stadt = new Stadt($('canvas', app)); stadt.start(ziel, von); }

/* ---------- Willkommen ---------- */
const lfText = () => Z.einst.lf.length === 12 ? 'Gerade sind alle zwölf Lernfelder dabei.' : `${Z.einst.lf.length} von 12 Lernfeldern ${Z.einst.lf.length === 1 ? 'ist' : 'sind'} dabei.`;
function willkommen() {
  app.innerHTML = `<div class="willkommen"><section class="stadt"><div class="gruss"><span class="marke">Skonto</span><h1>Kurz wiederholen, ruhig ankommen</h1></div>${stadtBild()}</section>
  <div class="unter-stadt"><div class="abschnitt"><p>Zwölf Türme, einer je Lernfeld. Jede Frage, die sitzt, bringt Licht hinein.</p><h2>Tippe weg, was du noch nicht hattest</h2><p class="klein leise"><span id="lfZahl" role="status">${lfText()}</span> Unter Stand kannst du das jederzeit ändern.</p><div class="lf-wahl" role="group" aria-label="Lernfelder">${LERNFELDER.map(l => `<button type="button" data-tu="lfAn" data-x="${l.lf}" aria-pressed="${Z.einst.lf.includes(l.lf)}" aria-label="Lernfeld ${l.lf}: ${esc(l.titel)}">${l.lf}</button>`).join('')}</div></div>
  <button type="button" class="knopf fest" data-tu="los">Los geht’s</button></div></div>`;
  stadtAn(Array(12).fill(12));
}

/* ---------- Start ---------- */
function satz() {
  const e = LERNFELDER.map((l, i) => ({ lf: l.lf, ...L.etagen(sicher(l.lf), JE_LF[i]) })), n = e.reduce((a, x) => a + x.etage, 0);
  if (!Object.keys(Z.wissen).length) return 'Noch ist es dunkel. Die erste Runde macht Licht.';
  const nah = e.filter(x => x.bis > 0 && x.etage > 0).sort((a, b) => a.bis - b.bis)[0];
  return `${mz(n, 'Etage leuchtet', 'Etagen leuchten')}.${nah ? ` Lernfeld ${nah.lf}: noch ${mz(nah.bis, 'Frage', 'Fragen')} bis zur nächsten.` : ''}`;
}
function start() {
  const h = new Date().getHours(), g = h < 5 ? 'Noch wach?' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Schön, dass du da bist' : 'Guten Abend', f = fehlerZahl(), n = Z.einst.laenge, ziel = etagenAlle(), o = Z.offen;
  const tage = L.tagNr(new Date(Z.einst.pruefung + 'T12:00')) - L.tagNr();
  app.innerHTML = `<section class="stadt"><div class="gruss"><h1>${g}</h1><p>${satz()}</p></div>${stadtBild(true)}</section>
  <div class="unter-stadt"><div>${o ? `<button type="button" class="knopf" data-tu="weiterRunde">Runde fortsetzen <span class="neben">noch ${mz(o.liste.length - o.pos, 'Frage', 'Fragen')}</span></button><button type="button" class="knopf still" data-tu="runde" data-x="mix" style="margin-top:.625rem">Neue Runde</button>` : `<button type="button" class="knopf" data-tu="runde" data-x="mix">Runde starten</button>`}
  <div class="laengen" role="group" aria-label="Länge der Runde">${[[5, 2], [10, 4], [20, 8]].map(([a, m]) => `<button type="button" data-tu="laenge" data-x="${a}" aria-pressed="${a === n}">${a} Fragen</button>`).join('')}</div></div>
  <div class="liste"><a class="zeile" href="#/fehler"><img src="bilder/fehler.jpg" alt="" width="840" height="630"><span class="mitte"><b>Meine Fehler</b><span class="klein leise">${f ? 'Hier holst du dir Punkte zurück' : 'Gerade nichts offen'}</span></span><span class="wert">${f}</span>${I.pfeil}</a>
  <a class="zeile" href="#/themen"><img src="bilder/lf-1.jpg" alt="" width="840" height="630"><span class="mitte"><b>Thema aussuchen</b><span class="klein leise">Zwölf Lernfelder, ${THEMEN.length} Themen</span></span>${I.pfeil}</a>${neueFassung ? `<button type="button" class="zeile" data-tu="fassung">${I.neu}<span class="mitte"><b>Neue Fassung laden</b><span class="klein leise">Dein Lernstand bleibt</span></span>${I.pfeil}</button>` : ''}</div>
  ${woche()}${tage > 0 ? `<p class="klein leise" style="text-align:center">Noch ${mz(tage, 'Tag', 'Tage')} bis zur Prüfung. ${tage > 60 ? 'Du hast Zeit.' : 'Kleine Schritte reichen.'}</p>` : tage === 0 ? '<p class="klein leise" style="text-align:center">Heute ist Prüfung. Viel Erfolg!</p>' : ''}${installHinweis()}</div>`;
  stadtAn(ziel, Z.etagen && Z.etagen.length === 12 ? Z.etagen : ziel.map(() => 0)); Z.etagen = ziel; merken();
}
function woche() {
  const h = new Date(), mo = new Date(h); mo.setDate(h.getDate() - (h.getDay() + 6) % 7); const da = new Set(Z.runden.map(r => r.d));
  return `<div class="woche mono leise" role="img" aria-label="Diese Woche an ${mz([...Array(7)].filter((_, i) => { const d = new Date(mo); d.setDate(mo.getDate() + i); return da.has(L.tagText(d)); }).length, 'Tag', 'Tagen')} geübt">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((t, i) => { const d = new Date(mo); d.setDate(mo.getDate() + i); const x = L.tagText(d); return `<div class="${da.has(x) ? 'an' : ''} ${x === L.tagText() ? 'heute' : ''}"><i></i>${t}</div>`; }).join('')}</div>`;
}
let installFrage = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installFrage = e; if (!location.hash.replace(/^#\/?/, '')) zeigen(); });
const alsApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function installHinweis() {
  if (alsApp() || Z.einst.ohneHinweis) return '';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return `<div class="kasten-info"><h2>Auf den Home-Bildschirm legen</h2><p class="klein leise">${ios ? 'Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“. Mach das am besten gleich: Die App dort hat einen eigenen Speicher.' : installFrage ? 'Dann startet Skonto wie eine normale App, auch ohne Internet.' : 'Öffne das Menü deines Browsers und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.'}</p>${installFrage && !ios ? '<button type="button" class="knopf still" data-tu="installieren">Installieren</button>' : ''}<button type="button" class="text-knopf" data-tu="hinweisWeg">Nicht mehr zeigen</button></div>`;
}

/* ---------- Fehler ---------- */
function fehler() {
  const eigene = offeneFehler(), s = schwach().liste.filter(p => p.ids.some(i => !(Z.wissen[i] && Z.wissen[i][0] >= L.FEST))), n = fehlerZahl(), nach = {};
  s.forEach(p => { (nach[p.lf] = nach[p.lf] || []).push(p); });
  app.innerHTML = `<div class="seite">${szene('fehler', 'Meine Fehler', n ? `${mz(n, 'Frage wartet', 'Fragen warten')} auf dich.` : 'Gerade ist nichts offen.')}
  ${n ? `<p class="klein leise">Hast du eine Frage mit Abstand dreimal richtig, ist der Fehler erledigt.</p><button type="button" class="knopf fest" data-tu="runde" data-x="fehler">Fehler üben <span class="neben">${mz(Math.min(n, Z.einst.laenge), 'Frage', 'Fragen')}</span></button>` : `<p class="leise">Was du in einer Runde nicht weißt, landet hier und kommt wieder, bis es sitzt.</p><button type="button" class="knopf" data-tu="runde" data-x="mix">Runde starten</button>`}
  ${eigene.length ? `<section class="abschnitt"><h2>Aus deinen Runden</h2><div class="liste">${eigene.sort((a, b) => Z.wissen[b.id][3] - Z.wissen[a.id][3]).map((q, i, l) => (i === 5 && l.length > 6 ? `<details class="mehr"><summary><span>Alle ${l.length} zeigen</span>${I.pfeil}</summary><div>` : '') + aufklapp(q, dreiFenster(Z.wissen[q.id][0])) + (l.length > 6 && i === l.length - 1 ? '</div></details>' : '')).join('')}</div></section>` : ''}
  ${Object.keys(nach).length ? `<section class="abschnitt"><h2>Aus der Lernstatistik am PC</h2>${Object.keys(nach).map(lf => `<div class="gruppe"><div class="gruppe-kopf"><img src="bilder/lf-${lf}.jpg" alt="" width="840" height="630"><h3>Lernfeld ${lf}<span class="klein leise">${esc(LF.get(Number(lf)).titel)}</span></h3></div><div class="liste">${nach[lf].map(p => { const offen = p.ids.filter(i => !(Z.wissen[i] && Z.wissen[i][0] >= L.FEST)); return `<button type="button" class="zeile schmal" data-tu="punkt" data-x="${esc(offen.join(','))}"><span class="mitte"><b>${esc(p.thema || p.text.slice(0, 60))}</b></span><span class="klein leise">${mz(offen.length, 'Frage', 'Fragen')}</span>${I.pfeil}</button>`; }).join('')}</div></div>`).join('')}</section>` : ''}
  ${!Z.kopplung && !Z.paket ? `<a class="hinweis-karte" href="#/koppeln"><img src="bilder/koppeln.jpg" alt="" width="840" height="630"><span><b>Mit dem PC verbinden</b><span class="klein leise">Dann kommen die Fehler aus deiner Lernstatistik dazu.</span></span>${I.pfeil}</a>` : ''}</div>`;
}
const dreiFenster = n => `<span class="drei" role="img" aria-label="${Math.min(n, 3)} von 3 Mal richtig">${[0, 1, 2].map(i => `<i${i < n ? ' class="an"' : ''}></i>`).join('')}</span>`;
/* Lösung: Buchungen als Buchungssatz in Spalten, Reihenfolgen als Liste, Paare nebeneinander */
function loesung(q) {
  const wort = x => `<p class="lsg">${esc(x)}</p>`, konto = (z, an) => `<tr><td class="an">${an}</td><td class="mono">${z[0]}</td><td>${weich(z[2])}</td><td class="betrag">${geld(z[1])} €</td></tr>`;
  if (q.typ === 'mc') return wort(q.a[q.r]);
  if (q.typ === 'wf') return wort(q.r ? 'Die Aussage stimmt.' : 'Die Aussage stimmt nicht.');
  if (q.typ === 'zahl') return wort(q.einheit ? geld(q.r) + ' ' + q.einheit : String(q.r).replace('.', ','));   // ohne Einheit ist es eine Jahreszahl
  if (q.typ === 'reihe') return `<ol class="lsg-folge">${q.a.map(a => `<li>${esc(a)}</li>`).join('')}</ol>`;
  if (q.typ === 'paare') return `<table class="lsg-tab"><tbody>${q.p.map(p => `<tr><td>${weich(p[0])}</td><td class="betrag">${weich(p[1])}</td></tr>`).join('')}</tbody></table>`;
  return `<table class="lsg-tab buchung"><tbody>${q.s.map(z => konto(z, '')).join('')}${q.h.map((z, i) => konto(z, i ? '' : 'an')).join('')}</tbody></table>`;
}
function aufklapp(q, rechts) { return `<details><summary><span>${esc(q.f)}</span>${rechts || ''}${I.pfeil}</summary><div>${loesung(q)}<p class="klein leise">${esc(q.e)}</p></div></details>`; }

/* ---------- Themen ---------- */
function themen() {
  const e = etagenAlle();
  app.innerHTML = `<div class="seite">${kopf('Themen')}<p class="leise unterzeile">Such dir aus, was heute dran ist.</p><div class="kacheln">${LERNFELDER.map((l, i) => `<a class="kachel" href="#/thema/${l.lf}"><span class="foto"><img src="bilder/lf-${l.lf}.jpg" alt="" width="840" height="630" ${i > 5 ? 'loading="lazy"' : ''}><span class="lf" aria-hidden="true">${l.lf}</span></span><b><span class="nur-vorlesen">Lernfeld ${l.lf}: </span>${esc(KURZ[l.lf] || l.titel)}</b>${etagenReihe(e[i])}</a>`).join('')}</div></div>`;
}
/* Kurze Namen für die Karten; der volle Titel steht im Lernfeld selbst */
const KURZ = { 1: 'Rolle im Betrieb', 4: 'Einkommen\u00ADsteuer: Beschäftigte', 6: 'Umsatzsteuer: Ausland', 7: 'Anlagen, Investition, Finan\u00ADzierung', 8: 'Gewinn\u00ADeinkünfte und weitere', 9: 'Körperschaft- und Gewerbe\u00ADsteuer', 10: 'Jahres\u00ADabschluss', 11: 'Bescheide und Rechts\u00ADbehelfe', 12: 'Mandanten\u00ADgespräche' };
let wahlTh = new Set(), wahlLf = 0;
function thema(x) {
  const lf = Number(x), l = LF.get(lf); if (!l) return themen();
  const th = THEMEN.filter(t => t.lf === lf); if (wahlLf !== lf) { wahlLf = lf; wahlTh = new Set(th.map(t => t.id)); }
  const s = sicher(lf), g = JE_LF[lf - 1], e = L.etagen(s, g);
  app.innerHTML = `<div class="seite">${szene('lf-' + lf, esc(l.titel).replace('Mandantengespräche', 'Mandanten\u00ADgespräche'), `Lernfeld ${lf}. ${s} von ${g} Fragen sitzen${e.bis ? `, noch ${e.bis} bis zur nächsten Etage` : ''}.`, '#/themen', etagenReihe(e.etage))}
  <section class="abschnitt"><h2 id="was">Was möchtest du üben?</h2><div class="liste" role="group" aria-labelledby="was">${th.map(t => { const q = FRAGEN.filter(f => f.th === t.id); return `<button type="button" class="haken" role="checkbox" aria-checked="${wahlTh.has(t.id)}" data-tu="thAn" data-x="${t.id}"><span class="kasten">${I.ja}</span><span style="flex:1"><b style="font-weight:600">${esc(t.titel)}</b><br><span class="klein leise">${q.filter(f => L.sitzt(Z.wissen[f.id])).length} von ${q.length} sitzen</span></span></button>`; }).join('')}</div></section>
  <button type="button" class="knopf fest" data-tu="runde" data-x="thema" ${wahlTh.size ? '' : 'disabled'}>${wahlTh.size ? 'Üben' : 'Wähle mindestens ein Thema'}${wahlTh.size ? ` <span class="neben">${Z.einst.laenge} Fragen</span>` : ''}</button></div>`;
}

/* ---------- Runde ---------- */
let ruhe = 0;                                    // kurze Sperre gegen Doppeltipps (Antwort und „Weiter“ liegen an derselben Stelle)
let R = null;                                    // Zustand der gezeigten Frage
function rundeStarten(art, ids) {
  const liste = ids || L.rundeBauen({ fragen: FRAGEN, wissen: Z.wissen, art, laenge: Z.einst.laenge, themen: [...wahlTh], schwach: schwach().alle, lernfelder: Z.einst.lf });
  if (!liste.length) return melden('Dazu gibt es gerade keine Fragen.');
  if (Z.offen) { ablegen(Z.offen); Z.offen = null; abgleichen(true); }
  Z.offen = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), art, th: art === 'thema' ? [...wahlTh] : null, liste, pos: 0, erst: {}, n: liste.length, t: Date.now(), vorher: etagenAlle() }; merken(); Ton.neueRunde(); (location.hash === '#/ergebnis' ? ersetze : gehe)('#/runde');
}
function runde() {
  const o = Z.offen; if (!o) return gehe('#/'); const q = FRAGE.get(o.liste[o.pos]);
  if (!q) { o.pos++; if (o.pos >= o.liste.length) return rundeFertig(); return runde(); }
  R = { q, fertig: false, von: o.pos >= o.n, mc: L.mischen([0, 1, 2, 3]), zahl: '', griffe: 0, links: null, paare: new Set(), rechts: L.mischen([0, 1, 2, 3]), folge: [], misch: q.typ === 'reihe' ? reiheMischen(q.a.length) : [], s: [], h: [], seite: 's', vorrat: q.typ === 'buch' ? L.mischen([...q.s, ...q.h, ...q.ab]) : [] };
  const lang = q.f.length > 130, karte = q.typ === 'wf';
  app.innerHTML = `<div class="runde t-${q.typ}"><img class="ort" src="bilder/lf-${q.lf}.jpg" alt="" width="840" height="630"><header class="oben"><button type="button" class="zurueck" data-tu="pause" aria-label="Runde unterbrechen">${I.zu}</button><div class="fenster ${o.liste.length > 24 ? 'viele' : ''}" role="img" aria-label="Frage ${Math.min(o.pos + 1, o.liste.length)} von ${o.liste.length}">${balken(o)}</div></header>
  <div class="frage"><p class="wo mono">LF ${q.lf} · ${esc(THEMA.get(q.th).titel)}${R.von ? ' · zweite Chance' : ''}</p>${karte ? `<div class="karte"><span class="urteil no" aria-hidden="true">Stimmt nicht</span><span class="urteil ja" aria-hidden="true">Stimmt</span><h2 tabindex="-1" class="${lang ? 'lang' : ''}">${esc(q.f)}</h2></div>` : `<h2 tabindex="-1" class="${lang ? 'lang' : ''}">${esc(q.f)}</h2>`}</div><div class="antworten">${feld(q)}</div></div>`;
  if (karte) wischen($('.karte')); $('.frage h2').focus({ preventScroll: true });
}
const reiheMischen = n => { let m; do m = L.mischen([...Array(n).keys()]); while (m.every((x, i) => x === i)); return m; };
function balken(o) { return o.liste.map((id, i) => i < o.pos ? `<i class="${o.gut && o.gut[i] ? 'an' : 'nein'}"></i>` : i === o.pos ? '<i class="jetzt"></i>' : '<i></i>').join(''); }
function feld(q) {
  if (q.typ === 'mc') return R.mc.map(i => `<button type="button" class="wahl" data-tu="mc" data-x="${i}"><span>${esc(q.a[i])}</span></button>`).join('');
  if (q.typ === 'wf') return `<div class="zwei"><button type="button" class="wahl" data-tu="wf" data-x="0">${I.nein}<span>Stimmt nicht</span></button><button type="button" class="wahl" data-tu="wf" data-x="1"><span>Stimmt</span>${I.ja}</button></div>`;
  if (q.typ === 'zahl') return `<div class="anzeige" role="status" aria-live="polite" id="anzeige"></div><div class="tasten">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'weg'].map(t => `<button type="button" data-tu="taste" data-x="${t}" ${t === 'weg' ? 'aria-label="Löschen"' : t === ',' ? 'aria-label="Komma"' : ''}>${t === 'weg' ? I.weg : t}</button>`).join('')}</div><button type="button" class="knopf" data-tu="zahlFertig" disabled>Prüfen</button><button type="button" class="text-knopf" data-tu="weissNicht">Weiß ich nicht</button>`.replace('id="anzeige"></div>', `id="anzeige">${anzeige()}</div>`);
  if (q.typ === 'paare') return `<p class="klein leise">Tippe links etwas an und dann rechts, was dazugehört.</p><div class="paare">${[0, 1, 2, 3].map(i => `<button type="button" class="wahl" data-tu="links" data-x="${i}" aria-pressed="false"><span>${weich(q.p[i][0])}</span></button><button type="button" class="wahl" data-tu="rechts" data-x="${R.rechts[i]}"><span>${weich(q.p[R.rechts[i]][1])}</span></button>`).join('')}</div>`;
  if (q.typ === 'reihe') return `<p class="klein leise">Tippe in der richtigen Reihenfolge.</p>${R.misch.map(i => `<button type="button" class="wahl" data-tu="reihe" data-x="${i}"><span class="nr"></span><span>${esc(q.a[i])}</span></button>`).join('')}<button type="button" class="knopf" data-tu="reiheFertig" disabled>Prüfen</button>`;
  return buchFeld();
}
const mitPunkt = z => R.q.einheit ? z.replace(/\B(?=(\d{3})+(?=,|$))(?<!,\d*)/g, '.') : z;
const anzeige = () => `<span>${esc(mitPunkt(R.zahl))}</span><span class="strich" aria-hidden="true"></span>${R.q.einheit ? `<small>${esc(R.q.einheit)}</small>` : ''}`;
function buchFeld() {
  const da = new Set([...R.s, ...R.h]), k = (z, wo) => `<button type="button" class="konto" data-tu="${wo ? 'kontoWeg' : 'kontoHin'}" data-x="${z[0]}"><span class="mono">${z[0]}</span>${weich(z[2] || z[1])}</button>`, zu = n => R.vorrat.find(z => z[0] === n);
  return `<div class="tkonto">${[['s', 'Soll'], ['h', 'Haben']].map(([w, t]) => `<div class="${R.seite === w ? 'aktiv' : ''}" data-tu="seite" data-x="${w}"><button type="button" class="seite-knopf" data-tu="seite" data-x="${w}" aria-pressed="${R.seite === w}">${t}</button>${R[w].map(n => k(zu(n), true)).join('')}</div>`).join('')}</div><p class="klein leise">${R.seite === 's' ? 'Welche Konten kommen ins Soll? Danach tippe auf Haben.' : 'Welche Konten kommen ins Haben?'}</p><div class="vorrat">${R.vorrat.filter(z => !da.has(z[0])).map(z => k(z)).join('')}</div><button type="button" class="knopf" data-tu="buchFertig" ${R.s.length && R.h.length ? '' : 'disabled'}>Prüfen</button>`;
}
function buchNeu(wohin) { $('.antworten').innerHTML = buchFeld(); const z = $(wohin) || $('.antworten > .knopf'); if (z) z.focus({ preventScroll: true }); }
function wischen(k) {
  let x0 = null, dx = 0, y0 = 0; const n = $('.no', k), j = $('.ja', k);
  k.addEventListener('pointerdown', e => { if (R.fertig || e.clientX < 22) return; x0 = e.clientX; y0 = e.clientY; dx = 0; k.setPointerCapture(e.pointerId); k.style.transition = 'none'; });
  k.addEventListener('pointermove', e => { if (x0 == null) return; dx = e.clientX - x0; k.style.transform = `translateX(${dx}px) rotate(${dx / 26}deg)`; j.style.opacity = Math.max(0, Math.min(1, dx / 90)); n.style.opacity = Math.max(0, Math.min(1, -dx / 90)); });
  const los = () => { if (x0 == null) return; x0 = null; k.style.transition = 'transform .4s cubic-bezier(.22,.8,.25,1)'; k.style.transform = ''; j.style.opacity = n.style.opacity = 0; if (Math.abs(dx) > 88) TUN.wf(dx > 0 ? '1' : '0'); };
  k.addEventListener('pointerup', los); k.addEventListener('pointercancel', () => { dx = 0; los(); });
}
function antwort(ok) {
  if (R.fertig) return; R.fertig = true; const o = Z.offen, q = R.q; o.gut = o.gut || [];
  o.gut[o.pos] = ok ? 1 : 0; if (!(q.id in o.erst)) o.erst[q.id] = ok ? 1 : 0;
  o.z = Date.now(); L.verbuchen(Z.wissen, q.id, ok); if (!ok && o.liste.filter(i => i === q.id).length < 3) o.liste.push(q.id); o.pos++; merken();
  klang(ok ? 'richtig' : 'daneben'); summt(ok ? [12, 40, 20] : 28);
  $('.fenster').innerHTML = balken({ ...o, pos: o.pos }); aufloesen(q, ok);
  const wort = ok ? ['Richtig', 'Sitzt', 'Genau', 'Stimmt'][o.pos % 4] : 'Noch nicht', a = $('.antworten');
  const zeigt = q.typ === 'mc' || q.typ === 'wf' || (ok && q.typ !== 'buch') || q.typ === 'paare';
  a.insertAdjacentHTML('beforeend', `<div class="erklaerung ${ok ? 'gut' : 'nein'}" role="status"><h3>${ok ? I.ja : I.nein}${wort}</h3>${zeigt ? (ok || q.typ === 'paare' ? '' : `<span class="nur-vorlesen">Richtig ist: ${esc(q.typ === 'mc' ? q.a[q.r] : q.r ? 'Die Aussage stimmt.' : 'Die Aussage stimmt nicht.')}</span>`) : loesung(q)}<p class="klein">${esc(q.e)}</p>${!ok && o.liste.includes(q.id, o.pos) ? `<p class="klein leise">${q.typ === 'paare' ? 'Ein Griff ging daneben, deshalb kommt die Frage' : 'Die Frage kommt'} gleich noch einmal.</p>` : ''}</div><button type="button" class="knopf" data-tu="weiter">Weiter</button>`);
  $('[data-tu=weiter]', a).focus({ preventScroll: true }); ruhe = performance.now() + 450;
  // Die Erklärung ins Bild holen, nicht den Knopf (der klebt ohnehin unten): so weit wie nötig, höchstens bis zu ihrem Anfang
  requestAnimationFrame(() => { const e = $('.erklaerung'); if (!e) return; const k = e.getBoundingClientRect(), d = Math.min(k.top - 64, k.bottom - innerHeight + 92); if (d > 0) scrollBy({ top: d, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
}
function aufloesen(q, ok) {
  if (q.typ === 'mc' || q.typ === 'wf') $$('.wahl').forEach(b => { const x = q.typ === 'mc' ? Number(b.dataset.x) : b.dataset.x === '1', r = x === q.r; b.disabled = true; if (r) { b.classList.add('gut'); if (q.typ === 'mc') b.insertAdjacentHTML('beforeend', I.ja); } else if (x === R.gab) { b.classList.add('nein'); if (q.typ === 'mc') b.insertAdjacentHTML('beforeend', I.nein); } else b.classList.add('blass'); if (q.typ === 'wf' && (r || x === R.gab)) $('svg', b).outerHTML = r ? I.ja : I.nein; if (q.typ === 'mc' && !r && x !== R.gab) b.hidden = true, b.style.display = 'none'; });
  else if (q.typ === 'paare') { $('.antworten > p').remove(); $$('[data-tu=links]').forEach(l => { const x = $(`[data-tu=rechts][data-x="${l.dataset.x}"]`); l.disabled = x.disabled = true; l.after(x); }); }   // am Ende steht jedes Paar in einer Zeile
  else $('.antworten').innerHTML = q.typ === 'zahl' && R.zahl ? `<div class="anzeige">${esc(mitPunkt(R.zahl))} <small>${esc(q.einheit || '')}</small></div>` : '';
}
/* Auch eine abgebrochene Runde zählt: Antworten gehen in Stand und Lernstatistik, mit dem Tag der letzten Antwort */
function ablegen(o) { const a = Object.entries(o.erst), z = o.z || Date.now(); if (a.length) { Z.runden.push({ id: o.id, d: L.tagText(new Date(z)), art: o.art, dauer: Math.min(3600, Math.round((z - o.t) / 1000)), a }); if (Z.runden.length > 500) Z.runden = Z.runden.slice(-500); } return a; }
function rundeFertig() {
  const o = Z.offen; if (!o) return gehe('#/'); const a = ablegen(o); Z.offen = null;
  Z.letzte = { a, vorher: o.vorher, art: o.art, th: o.th }; merken(); klang('schluss'); summt([20, 60, 20, 60, 40]); ersetze('#/ergebnis'); abgleichen(true);
}
function ergebnis() {
  const e = Z.letzte; if (!e) return gehe('#/'); if (e.th && e.th.length) { wahlTh = new Set(e.th); wahlLf = THEMA.get(e.th[0]).lf; } const n = e.a.length, r = e.a.filter(x => x[1]).length, f = e.a.filter(x => !x[1]).map(x => FRAGE.get(x[0])).filter(Boolean), jetzt = etagenAlle(), plus = jetzt.map((x, i) => [i + 1, x - (e.vorher || jetzt)[i]]).filter(x => x[1] > 0), q = r / n;
  app.innerHTML = `<div class="ergebnis"><header class="blick"><img src="bilder/ergebnis.jpg" alt="" width="860" height="1067"><p class="gross" aria-label="${r} von ${n} richtig">${r}<small> von ${n}</small></p><div class="fenster ${n > 24 ? 'viele' : ''}" aria-hidden="true">${e.a.map((x, i) => `<i class="${x[1] ? 'an' : 'nein'}" style="--i:${Math.min(i, 20)}"></i>`).join('')}</div></header>
  <div class="unten"><div class="abschnitt"><h1 class="satz">${q === 1 ? 'Alles beim ersten Versuch' : q >= .8 ? 'Das sitzt schon richtig gut' : q >= .5 ? 'Ein gutes Stück weiter' : 'Gut, dass du drangeblieben bist'}</h1><p class="leise">${plus.length ? `Neues Licht in ${plus.length > 1 ? 'den Lernfeldern' : 'Lernfeld'} ${plus.map(x => x[0]).join(', ').replace(/, ([^,]*)$/, ' und $1')}.` : f.length ? 'Die offenen Fragen kommen in den nächsten Tagen wieder.' : 'Bis zur nächsten Etage fehlt nicht mehr viel.'}</p></div>
  ${f.length ? `<section class="abschnitt"><h2>Noch einmal ansehen</h2><div class="liste">${f.map(x => aufklapp(x)).join('')}</div></section>` : ''}<div class="abschnitt schluss"><button type="button" class="knopf" data-tu="heim">Zur Stadt</button><button type="button" class="knopf still" data-tu="runde" data-x="${e.art === 'fehler' && !fehlerZahl() ? 'mix' : e.art === 'punkt' ? 'fehler' : e.art}">Noch eine Runde</button></div></div>`;
}

/* ---------- Stand ---------- */
function stand() {
  const g = Z.runden.reduce((a, r) => a + r.a.length, 0), r = Z.runden.reduce((a, x) => a + x.a.filter(y => y[1]).length, 0), E = Z.einst, dr = (n, l) => `<div class="dreier" role="group">${l.map(([w, t]) => `<button type="button" data-tu="${n}" data-x="${w}" aria-pressed="${E[n] === w}">${t}</button>`).join('')}</div>`, sch = (n, t, u) => `<button type="button" class="einst" style="width:100%" role="switch" aria-checked="${!!E[n]}" data-tu="schalter" data-x="${n}"><span>${t}${u ? `<br><span class="klein leise">${u}</span>` : ''}</span><span class="schalter"></span></button>`;
  app.innerHTML = `<div class="seite">${szene('stand', 'Dein Stand', g ? `${etagenAlle().reduce((a, b) => a + b, 0)} von 144 Etagen leuchten.` : 'Nach der ersten Runde siehst du hier, was sitzt.')}<div class="werte"><div><b>${g}</b><span class="klein leise">Fragen</span></div><div><b>${g ? Math.round(r / g * 100) + ' %' : '–'}</b><span class="klein leise">auf Anhieb</span></div><div><b>${new Set(Z.runden.map(x => x.d)).size}</b><span class="klein leise">Lerntage</span></div></div>
  <section class="abschnitt"><h2>Diese Woche</h2>${woche()}</section>
  <section class="abschnitt"><h2>Deine zwölf Türme</h2><p class="klein leise">Zwölf Etagen je Lernfeld. Tippe auf einen Turm, um dort weiterzumachen.</p><div class="tuerme">${etagenAlle().map((e, i) => `<a href="#/thema/${i + 1}" aria-label="Lernfeld ${i + 1}: ${e} von 12 Etagen"><span>${[...Array(12)].map((_, k) => `<i${11 - k < e ? ' class="an"' : ''}></i>`).join('')}</span><b>${i + 1}</b></a>`).join('')}</div></section>
  <section class="abschnitt"><h2>Verbindung zum PC</h2>${Z.kopplung ? `<p class="klein leise" id="netz">${netzText()}</p><button type="button" class="knopf still" data-tu="jetztAbgleichen">Jetzt abgleichen</button><a class="text-knopf" href="#/koppeln/neu">Neuen Code eingeben</a><button type="button" class="text-knopf" data-tu="trennen">Verbindung trennen</button>` : `<p class="klein leise">Verbindest du die App mit deiner Lernstatistik am PC, kommen deine Fehler von dort hierher und umgekehrt. Ohne Verbindung bleibt alles nur auf diesem Handy.</p><a class="knopf still" href="#/koppeln">Mit dem PC verbinden</a>`}</section>
  <section class="abschnitt"><h2>Einstellungen</h2><div class="liste"><div class="einst"><span>Aussehen</span>${dr('aussehen', [['auto', 'Auto'], ['hell', 'Hell'], ['dunkel', 'Dunkel']])}</div>${sch('ton', 'Klänge', 'Deine Musik läuft weiter')}${sch('regen', 'Regen im Hintergrund')}<label class="einst"><span>Prüfungstermin</span><input type="date" id="pruefung" value="${esc(E.pruefung)}"></label></div></section>
  <section class="abschnitt"><h2>Lernfelder in gemischten Runden</h2><div class="lf-wahl" role="group">${LERNFELDER.map(l => `<button type="button" data-tu="lfAn" data-x="${l.lf}" aria-pressed="${E.lf.includes(l.lf)}" aria-label="Lernfeld ${l.lf}: ${esc(l.titel)}">${l.lf}</button>`).join('')}</div></section>
  <section class="abschnitt"><h2>Sicherung</h2><p class="klein leise">Als Datei speichern oder teilen, zum Beispiel für ein neues Handy oder den PC ohne Verbindung.</p><div class="zwei"><button type="button" class="knopf still" data-tu="sichern">Speichern</button><label class="knopf still">Laden<input type="file" id="datei" accept=".json,application/json" hidden></label></div></section>
  <p class="klein leise">${FRAGEN.length} Fragen, Rechtsstand 01.01.2026. Zum Üben gedacht; verbindlich sind Gesetz und Unterricht.</p></div>`;
}
const netzText = () => netzStand === 'laeuft' ? 'Gleicht gerade ab …' : netzFehler ? esc(netzFehler) : Z.zuletzt ? 'Zuletzt abgeglichen: ' + new Date(Z.zuletzt).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' Uhr.' : 'Verbunden, noch nicht abgeglichen.';
/* Der QR-Code füllt nur das Feld aus; verbunden wird immer erst auf Knopfdruck */
function koppeln(x) {
  const lk = Netz.codeLesen(linkCode), browser = !alsApp(), kopie = '<button type="button" class="knopf still" data-tu="codeKopieren">Code kopieren</button>'; if (lk) kopieCode = codeText(lk);
  app.innerHTML = `<div class="seite">${szene('koppeln', 'Mit dem PC verbinden', 'Deine Fehler kommen aufs Handy, und was du hier übst, kommt in die Lernstatistik.', Z.start ? '#/stand' : '#/willkommen')}${Z.kopplung && x !== 'neu' && !linkCode ? `<div class="kasten-info"><h2>Verbunden</h2><p id="netz" class="leise">${netzText()}</p><button type="button" class="knopf" data-tu="heim">Fertig</button></div>${browser ? '<p class="klein leise">Du bist gerade im Browser. Hast du Skonto auf dem Home-Bildschirm, öffne die App dort und füge denselben Code ein.</p>' + (kopieCode ? kopie : '') : ''}`
    : `${lk ? `<p>Verbinden mit <b>${esc(lk.repo)}</b>${Z.kopplung && Z.kopplung.repo !== lk.repo ? ' statt mit ' + esc(Z.kopplung.repo) : ''}?</p>` : linkCode ? '<p>Dieser Code ist unvollständig. Scanne ihn noch einmal.</p>' : '<ol class="schritte"><li>Öffne am PC die Steuerfachangestellten-App und dort „Handy-App“.</li><li>Lass dir den Kopplungscode anzeigen und scanne ihn mit der Kamera, oder schick ihn dir selbst.</li><li>Füge den Code hier ein.</li></ol>'}<label class="abschnitt"><span>Kopplungscode</span><input type="text" id="code" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="SK1.…" value="${esc(linkCode)}"></label><button type="button" class="knopf" data-tu="codeEinfuegen">${lk ? 'Verbinden' : 'Einfügen und verbinden'}</button>${lk && browser ? '<p class="klein leise">Liegt Skonto schon auf deinem Home-Bildschirm? Dann kopiere den Code und füge ihn dort ein. Auf dem iPhone haben Browser und App getrennte Speicher.</p>' + kopie : ''}<p class="klein leise">Der Code ist wie ein Schlüssel. Gib ihn niemandem weiter.</p>`}</div>`;
}
const codeText = k => 'SK1.' + btoa(JSON.stringify([k.repo, k.token])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
let kopieCode = null;
async function koppelnMit(k) {
  try { melden('Prüfe die Verbindung …'); await Netz.pruefenRepo(k); } catch (e) { return melden(/^Keine Verbindung/.test(e.message) ? 'Gerade kein Netz. Der Code bleibt stehen, versuch es gleich noch einmal.' : e.message); }
  Z.kopplung = k; Z.gesendet = 0; Z.zuletzt = 0; Z.holen = true; linkCode = ''; kopieCode = codeText(k); netzFehler = ''; merken();
  if (location.hash === '#/koppeln/neu') history.replaceState(history.state, '', '#/koppeln');
  await abgleichen(true); zeigen();
}

/* ---------- Abgleich ---------- */
let netzStand = '', netzFehler = '';
const netzNeu = () => { const n = $('#netz'); if (n) n.innerHTML = netzText(); };
const paketOk = p => p && Array.isArray(p.punkte) ? { stand: String(p.stand || ''), punkte: p.punkte.slice(0, 400).filter(x => x && x.lf >= 1 && x.lf <= 12).map(x => ({ lf: Number(x.lf), art: String(x.art || '').slice(0, 60), thema: String(x.thema || '').slice(0, 160), text: String(x.text || '').slice(0, 900) })) } : null;
const saubererStand = w => { const o = {}; for (const [i, x] of Object.entries(w || {})) if (FRAGE.has(i) && Array.isArray(x) && x.length === 5 && x.every(Number.isFinite)) o[i] = x; return o; };
const saubereRunden = l => (Array.isArray(l) ? l : []).filter(r => r && /^[a-z0-9]{6,20}$/.test(r.id) && /^\d{4}-\d\d-\d\d$/.test(r.d) && Array.isArray(r.a)).map(r => ({ id: r.id, d: r.d, art: String(r.art).slice(0, 12), dauer: Number(r.dauer) || 0, a: r.a.filter(x => Array.isArray(x) && FRAGE.has(x[0])).map(x => [x[0], x[1] ? 1 : 0]) }));
/* Lernstand eines anderen Geräts dazunehmen (Kopplung oder Datei); je Frage zählt, wo öfter geübt wurde */
function dazu(s) { const da = new Set(Z.runden.map(x => x.id)), neu = saubereRunden(s.runden).filter(x => !da.has(x.id)); let n = neu.length; for (const [i, x] of Object.entries(saubererStand(s.wissen))) if (!Z.wissen[i] || Z.wissen[i][2] < x[2]) { Z.wissen[i] = x; n++; } Z.runden = [...neu, ...Z.runden].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); return n; }
const paketDaten = () => ({ art: 'skonto-stand', v: 1, geraet: Z.geraet, stand: new Date().toISOString(), runden: Z.runden, wissen: Z.wissen });
/* Läuft schon ein Abgleich, wird danach noch einmal abgeglichen; so geht auch eine Runde raus, die währenddessen fertig wurde */
let nochmal = false, lauf = null;
function abgleichen(leiseLauf) { if (!Z.kopplung) return Promise.resolve(); if (lauf) { nochmal = true; return lauf; } return lauf = (async () => { do { nochmal = false; await einmal(leiseLauf); } while (nochmal && Z.kopplung); lauf = null; })(); }
async function einmal(leiseLauf) {
  const k = Z.kopplung, noch = () => Z.kopplung && Z.kopplung.repo === k.repo; netzStand = 'laeuft'; netzFehler = ''; netzNeu();
  try {
    if (Z.holen) { const l = await Netz.sicherungenHolen(k, Z.geraet); if (noch()) { let m = 0; for (const s of l) m += dazu(s); Z.holen = false; if (m) { Z.gesendet = 0; melden('Dein Lernstand vom letzten Handy ist da.'); } } }
    const n = Z.runden.length ? Z.runden[Z.runden.length - 1].id : '';
    if (n && n !== Z.gesendet) { await Netz.pruefenRepo(k); await Netz.senden(k, Z.geraet, paketDaten()); if (noch()) Z.gesendet = n; }
    const p = paketOk(await Netz.paketHolen(k)); if (noch()) { if (p) { Z.paket = p; schwachPuffer = null; } Z.zuletzt = Date.now(); if (!leiseLauf) melden('Abgeglichen.'); }
  } catch (e) { netzFehler = e instanceof Netz.AbgleichFehler ? e.message : 'Abgleich hat nicht geklappt.'; if (!leiseLauf) melden(netzFehler); }
  netzStand = ''; merken(); netzNeu();
}
addEventListener('online', () => abgleichen(true));
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - Z.zuletzt > 6e5) abgleichen(true); });

/* ---------- Handgriffe ---------- */
const TUN = {
  los() { Z.start = true; merken(); location.replace('#/'); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} },
  lfAn(x, b) { const n = Number(x), l = new Set(Z.einst.lf); l.has(n) ? l.delete(n) : l.add(n); if (!l.size) return melden('Ein Lernfeld brauchst du mindestens.'); Z.einst.lf = [...l].sort((a, c) => a - c); b.setAttribute('aria-pressed', l.has(n)); merken(); const z = $('#lfZahl'); if (z) z.textContent = lfText(); },
  laenge(x) { Z.einst.laenge = Number(x); merken(); $$('.laengen button').forEach(b => b.setAttribute('aria-pressed', b.dataset.x === x)); }, runde(x) { rundeStarten(x); }, weiterRunde() { gehe('#/runde'); }, pause() { if (Z.offen && Z.offen.pos >= Z.offen.liste.length) rundeFertig(); else zurueck('#/'); }, heim() { zurueck('#/'); },
  punkt(x) { rundeStarten('punkt', L.mischen(x.split(',')).slice(0, Z.einst.laenge)); },
  thAn(x) { wahlTh.has(x) ? wahlTh.delete(x) : wahlTh.add(x); const y = scrollY; thema(wahlLf); scrollTo(0, y); $(`[data-x="${x}"]`).focus({ preventScroll: true }); },
  weiter() { ruhe = performance.now() + 450; if (Z.offen && Z.offen.pos >= Z.offen.liste.length) rundeFertig(); else { runde(); scrollTo(0, 0); } },
  mc(x) { R.gab = Number(x); antwort(L.pruefen(R.q, R.gab)); }, wf(x) { R.gab = x === '1'; antwort(L.pruefen(R.q, R.gab)); },
  taste(x) { if (R.fertig) return; if (x === 'weg') R.zahl = R.zahl.slice(0, -1); else if (x === ',') { if (!R.zahl.includes(',')) R.zahl = (R.zahl || '0') + ','; } else if (R.zahl.length < 10 && !/,\d\d$/.test(R.zahl)) R.zahl = R.zahl === '0' ? x : R.zahl + x; $('#anzeige').innerHTML = anzeige(); $('[data-tu=zahlFertig]').disabled = L.zahlLesen(R.zahl) == null; },
  zahlFertig() { const n = L.zahlLesen(R.zahl); if (n != null) antwort(L.pruefen(R.q, n)); }, weissNicht() { antwort(false); },
  links(x, b) { R.links = Number(x); $$('[data-tu=links]').forEach(c => { c.classList.toggle('gewaehlt', c === b); c.setAttribute('aria-pressed', c === b); }); },
  rechts(x, b) { if (R.links == null) return melden('Tippe zuerst links.'); const l = $(`[data-tu=links][data-x="${R.links}"]`); if (Number(x) === R.links) { R.paare.add(R.links); for (const c of [l, b]) { c.classList.remove('gewaehlt'); c.classList.add('gut'); c.disabled = true; c.insertAdjacentHTML('beforeend', `<span class="nr" aria-label="Paar ${R.paare.size}">${R.paare.size}</span>`); } R.links = null; klang('tippen'); summt(10); if (R.paare.size === 4) antwort(R.griffe === 0); } else { R.griffe++; summt(24); b.classList.add('zittert'); setTimeout(() => b.classList.remove('zittert'), 420); } },
  reihe(x, b) { const n = Number(x), i = R.folge.indexOf(n); i >= 0 ? R.folge.splice(i, 1) : R.folge.push(n); $$('[data-tu=reihe]').forEach(c => { const p = R.folge.indexOf(Number(c.dataset.x)); c.classList.toggle('gewaehlt', p >= 0); $('.nr', c).textContent = p >= 0 ? p + 1 : ''; }); $('[data-tu=reiheFertig]').disabled = R.folge.length < R.q.a.length; }, reiheFertig() { antwort(L.pruefen(R.q, R.folge)); },
  seite(x) { if (R.fertig) return; R.seite = x; buchNeu('.seite-knopf[aria-pressed=true]'); }, kontoHin(x) { R[R.seite].push(x); buchNeu('.vorrat .konto'); }, kontoWeg(x) { R.s = R.s.filter(k => k !== x); R.h = R.h.filter(k => k !== x); buchNeu(`.vorrat [data-x="${x}"]`); }, buchFertig() { antwort(L.pruefen(R.q, { s: R.s, h: R.h })); },
  aussehen(x) { Z.einst.aussehen = x; merken(); aussehen(); $$('.dreier button').forEach(b => b.setAttribute('aria-pressed', b.dataset.x === x)); }, schalter(x, b) { Z.einst[x] = !Z.einst[x]; b.setAttribute('aria-checked', Z.einst[x]); merken(); if (x === 'regen') Ton.regenAn(Z.einst.regen); else if (Z.einst.ton) Ton.richtig(); },
  jetztAbgleichen() { abgleichen(false); }, trennen() { Z.kopplung = null; Z.gesendet = 0; merken(); stand(); melden('Getrennt. Dein Lernstand bleibt auf dem Handy.'); },
  async codeEinfuegen() { const f = $('#code'); let t = f.value; if (!t.trim()) try { t = f.value = await navigator.clipboard.readText(); } catch (e) {} const k = Netz.codeLesen(t); if (!k) return melden(t.trim() ? 'Das ist kein gültiger Kopplungscode.' : 'Füge den Code zuerst in das Feld ein.'); koppelnMit(k); },
  async codeKopieren() { try { await navigator.clipboard.writeText(kopieCode); melden('Kopiert. Jetzt in der App auf dem Home-Bildschirm einfügen.'); } catch (e) { melden('Kopieren ging nicht.'); } },
  async sichern() { const n = 'skonto-' + L.tagText() + '.json', b = new Blob([JSON.stringify(paketDaten())], { type: 'application/json' }), f = new File([b], n, { type: 'application/json' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  fassung() { neueFassung.postMessage('jetzt'); },
  async installieren() { if (installFrage) { installFrage.prompt(); await installFrage.userChoice; installFrage = null; zeigen(); } }, hinweisWeg() { Z.einst.ohneHinweis = true; merken(); zeigen(); }
};
document.addEventListener('click', e => { const p = e.target.closest('a.zurueck'); if (p) { e.preventDefault(); return zurueck(p.getAttribute('href')); } const b = e.target.closest('[data-tu]'); if (!b || b.disabled || performance.now() < ruhe) return; if (Z.einst.ton || Z.einst.regen) Ton.bereit(); if (Z.einst.regen) Ton.regenAn(true); summt(6); TUN[b.dataset.tu](b.dataset.x, b); });
document.addEventListener('change', async e => {
  if (e.target.id === 'pruefung' && /^\d{4}-\d\d-\d\d$/.test(e.target.value)) { Z.einst.pruefung = e.target.value; merken(); }
  if (e.target.id === 'datei' && e.target.files[0]) { try { const o = JSON.parse(await e.target.files[0].text()), p = paketOk(o); if (p) { Z.paket = p; schwachPuffer = null; melden('Deine Fehler vom PC sind da.'); } else if (o.art === 'skonto-stand') { dazu(o); Z.gesendet = 0; melden('Lernstand geladen.'); } else throw 0; merken(); stand(); } catch (x) { melden('Diese Datei kann Skonto nicht lesen.'); } e.target.value = ''; }
});
document.addEventListener('keydown', e => { if (!R || R.fertig || !$('.runde')) return; if (R.q.typ === 'zahl') { if (/^[0-9,]$/.test(e.key)) TUN.taste(e.key); else if (e.key === 'Backspace') TUN.taste('weg'); else if (e.key === 'Enter' && !e.target.closest('button')) TUN.zahlFertig(); } else if (R.q.typ === 'wf' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) TUN.wf(e.key === 'ArrowRight' ? '1' : '0'); });

/* ---------- Los ---------- */
aussehen(); zeigen(); abgleichen(true);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (neueFassung) location.reload(); });
  navigator.serviceWorker.register('sw.js').then(r => { const da = w => { if (!w || !navigator.serviceWorker.controller) return; neueFassung = w; if (!location.hash.replace(/^#\/?/, '')) zeigen(); }; da(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed') da(w); }); }); }).catch(() => {});
}
