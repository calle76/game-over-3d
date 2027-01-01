// Partite intere giocate dal pilota con semi fissi. SEMI=200 per il giro lungo su GitHub.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaMondo, passo, seguitoDi } from '../js/mondo.js';
import { CAMPO } from '../js/regole.js';
import { creaPilota } from '../js/pilota.js';

const SEMI = Number(process.env.SEMI || 20), SECONDI = 620;  // il livello ne dura 263 (e fino a 200 col boss, per chi non spara), piu' l'assalto al castello e l'attesa di chi resta in alto

function gioca(seme, opzioni = {}, mondoOpzioni = {}) {
  const m = creaMondo({ seme, ...mondoOpzioni }), pilota = creaPilota(opzioni);
  const r = { m, spari: 0, colpiti: 0, cambi: 0, vuoto: 0, vuotoMax: 0, folla: 0, colpiMax: 0, spariNemici: 0, inBasso: 0 };
  for (let i = 0; i < SECONDI * 60 && !m.finita; i++) {
    passo(m, pilota(m), 1 / 60);
    for (const e of m.eventi) {
      if (e.tipo === 'sparo') r.spari++;
      if (e.tipo === 'colpito') r.colpiti++;
      if (e.tipo === 'arrivoQuota') r.cambi++;
      if (e.tipo === 'sparoNemico') r.spariNemici++;
      if (e.tipo === 'abbattuto') assert.ok(e.f < (m.castello.dentro || m.boss ? 96 : CAMPO.fVisibile + 1), `abbattuto fuori dallo schermo, seme ${seme}`);
    }
    const qui = m.nemici.filter((n) => Math.abs(n.y - m.ufo.y) < 2 && n.f < CAMPO.fVisibile + 1).length;
    r.vuoto = qui || m.boss || m.ufo.passaggio || m.castello.dentro ? 0 : r.vuoto + 1 / 60;
    r.vuotoMax = Math.max(r.vuotoMax, r.vuoto);
    r.folla = Math.max(r.folla, m.nemici.length);
    r.colpiMax = Math.max(r.colpiMax, m.colpi.length, m.colpiNemici.length);
    if (m.ufo.quota === 'bassa') r.inBasso += 1 / 60;
    for (const v of [m.ufo.x, m.ufo.f, m.ufo.y]) assert.ok(Number.isFinite(v), `numero rotto, seme ${seme}`);
    assert.ok(Math.abs(m.ufo.x) <= CAMPO.xMax && m.ufo.f >= CAMPO.fMin && m.ufo.f <= CAMPO.fMax, 'UFO fuori dal campo');
  }
  return r;
}
const media = (l) => l.reduce((a, b) => a + b, 0) / l.length;

test(`partite normali, ${SEMI} semi`, () => {
  const p = Array.from({ length: SEMI }, (_, i) => gioca(i + 1));
  const riga = { partite: p.length, abbattuti: media(p.map((r) => r.m.abbattuti)), colpiti: media(p.map((r) => r.colpiti)),
    durata: media(p.map((r) => r.m.t)), cambi: media(p.map((r) => r.cambi)), vuotoMax: Math.max(...p.map((r) => r.vuotoMax)),
    folla: Math.max(...p.map((r) => r.folla)), colpiMax: Math.max(...p.map((r) => r.colpiMax)), armaMax: Math.max(...p.map((r) => r.m.ufo.arma)) };
  console.log('misure', JSON.stringify(riga));
  for (const r of p) {
    assert.ok(r.spari > 50 && r.m.abbattuti >= 10, 'il pilota deve aver combattuto davvero');
    assert.ok(r.cambi >= 2 && r.inBasso > 5, 'deve aver giocato in tutte e due le quote');
    assert.equal(r.m.esito, 'compiuta', 'il pilota arriva in fondo');
    assert.equal(r.m.boss.fase, 'cade', 'e abbatte il bombardiere');
    assert.ok(r.cambi >= 5, 'tre discese e almeno due risalite');
    assert.ok(r.folla <= 12, `troppi nemici insieme: ${r.folla}`);
    assert.ok(r.colpiMax < 160, 'più colpi di quanti se ne disegnano');
  }
  // La catena regge: chi raccoglie le bombe e scende raggiunge gli obiettivi
  const tutti = p.filter((r) => Object.values(r.m.obiettivi).every((n) => n >= 3)).length;
  const castelli = p.filter((r) => r.m.castello.parti.every((q) => q.giu)).length;
  console.log(`castelli abbattuti: ${castelli} su ${p.length}`);
  assert.ok(castelli >= p.length * 0.8);
  console.log(`obiettivi tutti raggiunti: ${tutti} su ${p.length}`);
  assert.ok(tutti >= p.length * 0.8);
  // "Dove sto, gioco": mai a lungo senza nessuno davanti (cambi di quota esclusi)
  assert.ok(riga.vuotoMax < 4, `buco di ${riga.vuotoMax.toFixed(1)} secondi`);
});

test('con ogni modo di volare il livello si gioca fino in fondo', () => {
  for (const [volo, semi] of [[1, 3], [2, SEMI]]) {  // la SIMULAZIONE è quella con cui gioca Ale: più partite
    const p = Array.from({ length: semi }, (_, i) => i + 1).map((seme) => gioca(seme, {}, { volo }));
    console.log(`volo ${volo}: colpiti`, media(p.map((r) => r.colpiti)).toFixed(1));
    for (const r of p) assert.ok(r.m.esito === 'compiuta' && r.m.castello.parti.every((q) => q.giu), `volo ${volo}`);
    // la difficoltà si giudica sulla media: su 200 partite una sfortunata c'è sempre
    assert.ok(media(p.map((r) => r.colpiti)) < 14 && p.every((r) => r.colpiti < 30), `volo ${volo}: troppi colpi`);
  }
});

test('pacifista: nessun atto ostile, ma i nemici sparano', () => {
  const p = Array.from({ length: SEMI }, (_, i) => gioca(i + 1, { pacifista: true }));
  assert.ok(p.every((r) => r.m.attiOstili === 0 && r.m.abbattuti === 0 && r.spari === 0));
  assert.ok(media(p.map((r) => r.spariNemici)) > 10);
  assert.ok(p.every((r) => r.m.esito !== 'compiuta' || r.m.boss.fase === 'ritira'), 'chi non spara lo vede ritirarsi');
  const arrivati = p.filter((r) => r.m.esito === 'compiuta').length;
  console.log(`pacifisti arrivati in fondo: ${arrivati} su ${p.length}, colpi presi ${media(p.map((r) => r.colpiti)).toFixed(1)}`);
  assert.ok(arrivati >= p.length * 0.8, 'la via pacifista deve essere possibile');
  assert.ok(p.every((r) => r.m.ufo.bombe === 0 && seguitoDi(r.m).generazione === 0), 'e la Terra non impara');
});

test('chi sta fermo viene colpito', () => {
  const colpiti = [];
  for (let s = 1; s <= SEMI; s++) {
    const m = creaMondo({ seme: s }); let n = 0;
    for (let i = 0; i < 9000 && !m.finita; i++) { passo(m, { dx: 0, df: 0, fuoco: false, quota: false }, 1 / 60); n += m.eventi.filter((e) => e.tipo === 'colpito').length; }
    colpiti.push(n);
  }
  console.log('fermo, colpi presi in 150 s:', media(colpiti).toFixed(1));
  assert.ok(colpiti.every((n) => n >= 3));
});

test('stesso seme, stessa partita', () => {
  const a = gioca(5).m, b = gioca(5).m;
  assert.equal(JSON.stringify([a.punti, a.ufo.x, a.nemici, a.t]), JSON.stringify([b.punti, b.ufo.x, b.nemici, b.t]));
  assert.notEqual(gioca(6).m.ufo.x, a.ufo.x);
});

test('chi resta sempre in alto, o sempre in basso, ha comunque da fare', () => {
  for (const quota of ['alta', 'bassa']) {
    for (let s = 1; s <= 5; s++) {
      const m = creaMondo({ seme: s, immortale: true }), pilota = creaPilota({ quote: false }); let vuoto = 0, max = 0;
      if (quota === 'bassa') Object.assign(m.ufo, { quota, y: 8 });
      while (!m.finita) {
        passo(m, pilota(m), 1 / 60);
        vuoto = m.boss || m.castello.dentro || m.nemici.some((n) => n.y === m.ufo.y && n.f < CAMPO.fVisibile + 1) ? 0 : vuoto + 1 / 60;
        max = Math.max(max, vuoto);
      }
      assert.ok(max < 5, `in quota ${quota} un buco di ${max.toFixed(1)} secondi`);
    }
  }
});
