/* Abgleich mit dem PC über ein eigenes, privates GitHub-Repository. Kein Claude, kein weiterer Dienst.
   Das Handy schreibt nur handy/<gerät>.json, der PC nur pc/paket.json; so kommt sich nichts in die Quere. */
const API = 'https://api.github.com/repos/';
const REPO = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/, TOKEN = /^(?:github_pat_|ghp_)[A-Za-z0-9_]{20,250}$/;
export class AbgleichFehler extends Error {}
const b64 = t => { const b = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); };
const text = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
export function codeLesen(t) {
  const m = String(t || '').match(/SK1\.([A-Za-z0-9_-]{20,600})/); if (!m) return null;
  try { const [r, k] = JSON.parse(text(m[1].replace(/-/g, '+').replace(/_/g, '/'))); return REPO.test(r) && TOKEN.test(k) ? { repo: r, token: k } : null; } catch (e) { return null; }
}
async function ruf(k, pfad, o = {}) {
  const ab = new AbortController(), uhr = setTimeout(() => ab.abort(), 20000); let r;
  try { const x = await fetch(API + k.repo + pfad, { ...o, cache: 'no-store', signal: ab.signal, referrerPolicy: 'no-referrer', headers: { Authorization: 'Bearer ' + k.token, Accept: o.roh ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(o.body ? { 'Content-Type': 'application/json' } : {}) } }), t = await x.text(); r = { ok: x.ok, status: x.status, text: async () => t, json: async () => JSON.parse(t) }; }   // Inhalt innerhalb der Uhr lesen
  catch (e) { throw new AbgleichFehler('Keine Verbindung. Dein Stand ist auf dem Handy gespeichert und geht später raus.'); }
  finally { clearTimeout(uhr); }
  if (r.status === 401) throw new AbgleichFehler('Der Schlüssel gilt nicht mehr. Erstelle am PC einen neuen und kopple noch einmal.');
  if (r.status === 403 || r.status === 429) throw new AbgleichFehler('GitHub lässt gerade nichts durch. Prüf, ob der Schlüssel lesen und schreiben darf, oder versuch es später.');
  return r;
}
export async function pruefenRepo(k) {
  const r = await ruf(k, ''); if (r.status === 404) throw new AbgleichFehler('Das Repository wurde nicht gefunden. Prüf den Namen und ob der Schlüssel dafür freigegeben ist.');
  if (!r.ok) throw new AbgleichFehler('GitHub antwortet nicht wie erwartet (' + r.status + ').');
  if ((await r.json()).private !== true) throw new AbgleichFehler('Dieses Repository ist öffentlich. Dorthin lade ich deine Ergebnisse nicht. Stell es auf privat.');
}
export async function senden(k, geraet, daten) {
  const pfad = '/contents/handy/' + geraet + '.json', inhalt = b64(JSON.stringify(daten));
  for (let versuch = 0; versuch < 2; versuch++) {
    const da = await ruf(k, pfad); const sha = da.ok ? (await da.json()).sha : undefined;
    const r = await ruf(k, pfad, { method: 'PUT', body: JSON.stringify({ message: 'Handy-Abgleich', content: inhalt, ...(sha ? { sha } : {}) }) });
    if (r.ok) return; if (r.status !== 409 && r.status !== 422) throw new AbgleichFehler('Senden hat nicht geklappt (' + r.status + ').');
  }
  throw new AbgleichFehler('Senden hat nicht geklappt. Versuch es gleich noch einmal.');
}
export async function paketHolen(k) { const r = await ruf(k, '/contents/pc/paket.json', { roh: true }); if (r.status === 404) return null; if (!r.ok) throw new AbgleichFehler('Holen hat nicht geklappt (' + r.status + ').'); try { return JSON.parse(await r.text()); } catch (e) { return null; } }
/* Neues Handy: den Lernstand aller früheren Geräte holen */
export async function sicherungenHolen(k, geraet) {
  const r = await ruf(k, '/contents/handy'), aus = []; if (r.status === 404) return aus; if (!r.ok) throw new AbgleichFehler('Holen hat nicht geklappt (' + r.status + ').');
  for (const d of (await r.json()).filter(x => /^h-[a-z0-9]{8}\.json$/.test(x.name) && x.name !== geraet + '.json')) { const i = await ruf(k, '/contents/handy/' + d.name, { roh: true }); if (i.ok) try { const o = JSON.parse(await i.text()); if (o.art === 'skonto-stand') aus.push(o); } catch (e) {} }
  return aus;
}
