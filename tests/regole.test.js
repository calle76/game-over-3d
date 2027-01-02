// Collaudo delle regole pure: danni, riparazioni, armi, quota.
import { creaRovine } from '../js/rovine.js';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/regole.js';
import { danneggia, cannoneCastello, bersaglioCastello, ordineCastello, puntoCastello, creaMondo, passo, colpisciUfo, allertaDi, seguitoDi, portaAlCastello, portaAlBoss, salta, allarmeDi } from '../js/mondo.js';
import { ARCO, CAMPANE, CAMPANILI, CITTA, FERRARA, GRATTACIELI, MURA, SPIANATE, STORMI } from '../js/livelli.js';
import { avvisoBoss, statoBoss, ordineBoss, bersaglioBoss, daColpire } from '../js/boss.js';
import { creaTempo } from '../js/tempo.js';
import { creaVita } from '../js/vita.js';
import { viale, TRATTO } from '../js/viale.js';
import { CASE, FOSSATO } from '../js/pianta.js';
import { creaPersone, GENTE } from '../js/persone.js';
import { muoviCampane } from '../js/campane.js';
import { creaPilota } from '../js/pilota.js';
import { CANALI, creaSuoni, FILE } from '../js/suoni.js';

const SEMI = 2000, FERMO = { dx: 0, df: 0, fuoco: false, quota: false };
const Q = { ...FERMO, quota: true };
const corri = (m, secondi, c = FERMO) => { const ev = []; for (let i = 0; i < secondi * 60; i++) { passo(m, c, 1 / 60); ev.push(...m.eventi); } return ev; };
const VUOTO = { ...FERRARA, scaletta: [], siti: [], palloni: [], boss: false, durata: 1e9 };
const vuoto = (o) => { const m = creaMondo({ livello: VUOTO, ...o }); m.base = 1e9; return m; };

test('danni: scudo, tre intermedi in ordine sparso, quota, nucleo', () => {
  const ordini = new Set();
  for (let s = 0; s < SEMI; s++) {
    const caso = R.creaCaso(s), d = R.creaDanni(caso);
    const presi = Array.from({ length: 6 }, () => R.subisci(d, caso));
    assert.equal(presi[0], 'scudo');
    assert.deepEqual(presi.slice(1, 4).sort(), [...R.INTERMEDI].sort());
    assert.equal(presi[4], 'quota');
    assert.equal(presi[5], 'nucleo');
    ordini.add(presi.slice(1, 4).join());
  }
  assert.equal(ordini.size, 6, 'devono uscire tutti e sei gli ordini');
});

test('riparazione: la quota per prima, poi dall\'ultimo danno', () => {
  const caso = R.creaCaso(3), d = R.creaDanni(caso);
  const presi = Array.from({ length: 5 }, () => R.subisci(d, caso));
  assert.equal(R.ripara(d), 'quota');
  assert.equal(R.ripara(d), presi[3]);
  assert.equal(R.subisci(d, caso), presi[3], 'un danno riparato può tornare');
  for (let i = 0; i < 4; i++) R.ripara(d);
  assert.equal(R.ripara(d), null);
  assert.deepEqual(d.dettagli, {});
});

test('riparazione: la quota esce per prima anche se non è l\'ultimo danno', () => {
  const d = { applicati: ['scudo', 'quota', 'motore'], daColpire: [], dettagli: { motore: 1 } };
  assert.equal(R.ripara(d), 'quota');
  assert.deepEqual(d.applicati, ['scudo', 'motore']);
});

test('armi: colpi e danno per livello', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((l) => R.raffica(l).length), [1, 2, 3, 5, 3]);
  assert.ok([1, 2, 3, 4].every((l) => R.raffica(l).every((c) => c.danno === 1)));
  assert.ok(R.raffica(5).every((c) => c.danno === 2));
});

test('quota: Z parte subito, si arriva in basso e si torna su', () => {
  const m = vuoto();
  passo(m, Q, 1 / 60); assert.ok(m.ufo.passaggio, 'parte nello stesso istante');
  const ev = corri(m, 1.3);
  assert.ok(ev.some((e) => e.tipo === 'arrivoQuota'));
  assert.deepEqual([m.ufo.quota, m.ufo.y], ['bassa', R.QUOTA_BASSA]);
  corri(m, 2.1); passo(m, Q, 1 / 60); corri(m, 1.3);
  assert.equal(m.ufo.y, R.QUOTA_ALTA);
});

test('quota: dopo l\'arrivo Z riposa due secondi, senza scritte; a tenerla premuta di continuo si resta colpibili', () => {
  const m = vuoto(); passo(m, Q, 1 / 60); finche(m, () => !m.ufo.passaggio);
  for (let t = 0; t < 1.9; t += 1 / 60) { passo(m, Q, 1 / 60); assert.equal(m.ufo.passaggio, null); assert.ok(!m.eventi.some((e) => e.tipo === 'comunicato')); }
  corri(m, 0.2); passo(m, Q, 1 / 60); assert.ok(m.ufo.passaggio);
  const n = vuoto(); let al_sicuro = 0; for (let k = 0; k < 1200; k++) { passo(n, Q, 1 / 60); if (n.ufo.passaggio) al_sicuro++; }
  assert.ok(al_sicuro / 1200 < 0.45, `al sicuro ${al_sicuro / 12}% del tempo`);
});

test('quota: il danno blocca Z; la riparazione sblocca', () => {
  const m = vuoto();
  for (let i = 0; i < 5; i++) colpisciUfo(m);
  passo(m, Q, 1 / 60); assert.ok(m.eventi.some((e) => e.tipo === 'quotaBloccata')); corri(m, 2);
  assert.equal(m.ufo.quota, 'alta');
  m.raccolte.push({ tipo: 'riparazione', x: m.ufo.x, f: m.ufo.f, y: m.ufo.y, t: 0 });
  passo(m, FERMO, 1 / 60);
  passo(m, Q, 1 / 60); corri(m, 2);
  assert.equal(m.ufo.quota, 'bassa');
});

test('persa una vita la navicella non c\'è per un momento: non spara, non si muove, non si colpisce; poi torna protetta', () => {
  const m = vuoto(); m.ufo.invulnerabile = 0; corri(m, 0.5); for (let i = 0; i < 6; i++) colpisciUfo(m);
  assert.equal(m.ufo.vite, R.VITE - 1); assert.ok(m.ufo.esploso > 0);
  const tutto = { dx: 1, df: 1, fuoco: true, quota: true, bomba: true }, x = m.ufo.x;
  const ev = corri(m, R.RINASCITA - 0.1, tutto);
  assert.ok(!ev.some((e) => ['sparo', 'passaggio', 'bomba', 'rinasce'].includes(e.tipo))); assert.ok(Math.abs(m.ufo.x - x) < 1);
  const poi = corri(m, 0.3, tutto);
  assert.equal(poi.filter((e) => e.tipo === 'rinasce').length, 1); assert.ok(poi.some((e) => e.tipo === 'sparo'));
  assert.ok(m.ufo.invulnerabile > 2, 'due secondi buoni per riprendersi');
});

test('arma: il danno toglie un livello, la riparazione lo ridà', () => {
  for (const arma of [1, 3]) {
    const m = vuoto();
    m.ufo.arma = arma;
    m.ufo.danni.daColpire = ['arma', 'motore', 'stabilizzatori'];
    colpisciUfo(m); colpisciUfo(m);
    assert.equal(m.ufo.arma, Math.max(1, arma - 1));
    m.raccolte.push({ tipo: 'riparazione', x: m.ufo.x, f: m.ufo.f, y: m.ufo.y, t: 0 });
    passo(m, FERMO, 1 / 60);
    assert.equal(m.ufo.arma, arma);
  }
});

test('diciotto colpi finiscono la partita, non uno di meno', () => {
  const m = vuoto();
  for (let i = 0; i < 17; i++) colpisciUfo(m);
  assert.equal(m.finita, false);
  colpisciUfo(m);
  assert.equal(m.finita, true);
});

test('invulnerabile: un colpo solo anche con tanti proiettili addosso', () => {
  const m = vuoto();
  m.ufo.invulnerabile = 0;
  for (let i = 0; i < 20; i++) m.colpiNemici.push({ x: 0, f: m.ufo.f, y: m.ufo.y, vx: 0, vf: 0 });
  corri(m, 1);
  assert.equal(m.ufo.danni.applicati.length, 1);
});

test('chi è a un\'altra quota non si tocca', () => {
  const m = vuoto();
  m.ufo.invulnerabile = 0;
  m.colpiNemici.push({ x: 0, f: m.ufo.f, y: R.QUOTA_BASSA, vx: 0, vf: 0 });
  corri(m, 0.5);
  assert.equal(m.ufo.danni.applicati.length, 0);
});

// ---- Aggiunti dopo la revisione indipendente del 1 gennaio 2027 ----
const davanti = (m, dati = {}) => m.nemici.push({ id: 1, tipo: 'caccia', x: m.ufo.x, x0: m.ufo.x, f: m.ufo.f + 8, y: m.ufo.y,
  vx: 0, vf: -14, velocita: 14, pausa: 2, punti: 100, aspetto: 'elica', hp: 1, rotta: 'dritta', lato: 1, t: 0, spara: 99, morto: false, ...dati });
const raccogli = (m, tipo) => { m.raccolte.push({ tipo, x: m.ufo.x, f: m.ufo.f, y: m.ufo.y, t: 0 }); passo(m, FERMO, 1 / 60); };

test('potenziamento: alza l\'arma fino a 5, poi 300 punti se integro', () => {
  const m = vuoto();
  for (let i = 2; i <= 5; i++) { raccogli(m, 'arma'); assert.equal(m.ufo.arma, i); }
  assert.equal(m.punti, 0);
  raccogli(m, 'arma');
  assert.equal(m.ufo.arma, 5);
  assert.equal(m.punti, 300);
});

test('abbattere: 100 punti, un potenziamento ogni dieci, riparazioni ogni tanto', () => {
  const conta = (bloccata) => {
    const m = vuoto({ seme: 4 }); let arma = 0, riparazioni = 0;
    if (bloccata) m.ufo.danni.applicati.push('quota');
    for (let i = 0; i < 1000; i++) {
      davanti(m); m.colpi.push({ x: m.ufo.x, f: m.ufo.f + 8, y: m.ufo.y, vx: 0, vf: 0, danno: 1 });
      passo(m, FERMO, 1 / 60);
      arma += m.raccolte.filter((r) => r.tipo === 'arma').length;
      riparazioni += m.raccolte.filter((r) => r.tipo === 'riparazione').length;
      m.raccolte = [];
    }
    return { arma, riparazioni, punti: m.punti, abbattuti: m.abbattuti };
  };
  const n = conta(false), b = conta(true);
  assert.deepEqual([n.abbattuti, n.punti, n.arma], [1000, 100000, 100]);
  assert.ok(n.riparazioni > 100 && n.riparazioni < 170, `riparazioni ${n.riparazioni}, attese circa 135`);
  assert.ok(b.riparazioni > 390 && b.riparazioni < 510, `a quota bloccata ${b.riparazioni}, attese circa 450`);
});

test('scontro con un aereo: danno, ma non è un atto ostile né un abbattimento', () => {
  const m = vuoto(); m.ufo.invulnerabile = 0;
  davanti(m); corri(m, 1);
  assert.deepEqual(m.ufo.danni.applicati, ['scudo']);
  assert.deepEqual([m.nemici.length, m.attiOstili, m.abbattuti, m.punti], [0, 0, 0, 0]);
});

test('durante il passaggio di quota non si viene colpiti', () => {
  const m = vuoto();
  passo(m, Q, 1 / 60); corri(m, 0.1);
  assert.ok(m.ufo.passaggio);
  m.ufo.invulnerabile = 0;
  for (let i = 0; i < 55; i++) { m.colpiNemici = [{ x: m.ufo.x, f: m.ufo.f, y: m.ufo.y, vx: 0, vf: 0 }]; passo(m, FERMO, 1 / 60); }
  assert.equal(m.ufo.danni.applicati.length, 0);
});

test('stabilizzatori e motore danneggiati: si va piano da un lato solo', () => {
  for (const [nome, asse, comando] of [['stabilizzatori', 'x', 'dx'], ['motore', 'f', 'df']]) {
    for (const lato of [-1, 1]) {
      const strada = (verso, rotto) => {
        const m = vuoto(); m.ufo.f = 25;
        if (rotto) { m.ufo.danni.applicati.push(nome); m.ufo.danni.dettagli[nome] = lato; }
        const prima = m.ufo[asse]; corri(m, 0.3, { ...FERMO, [comando]: verso });
        return Math.abs(m.ufo[asse] - prima);
      };
      assert.ok(Math.abs(strada(lato, true) / strada(lato, false) - R.LENTO_SE_ROTTO) < 0.01);
      assert.equal(strada(-lato, true), strada(-lato, false));
    }
  }
});

test('mira: i proiettili vanno verso il giocatore, mai oltre 60 gradi', () => {
  const m = vuoto();
  m.ufo.x = 8; davanti(m, { x: -4, x0: -4, f: 44, spara: 0 });
  passo(m, FERMO, 1 / 60);
  const c = m.colpiNemici[0], t = (c.f - m.ufo.f) / -c.vf;
  assert.ok(Math.abs(c.x + c.vx * t - m.ufo.x) < 1.5, 'deve arrivare vicino all\'UFO');
  const k = vuoto();
  k.ufo.x = 24; davanti(k, { x: -24, x0: -24, f: 30, spara: 0 });
  passo(k, FERMO, 1 / 60);
  assert.ok(Math.abs(Math.atan2(k.colpiNemici[0].vx, -k.colpiNemici[0].vf) - R.MIRA_MAX) < 1e-9);
});

test('perdere una vita azzera i danni ma non ridà il livello d\'arma', () => {
  const m = vuoto(); m.ufo.arma = 5;
  for (let i = 0; i < 6; i++) colpisciUfo(m);
  assert.deepEqual([m.ufo.vite, m.ufo.arma, m.ufo.danni.applicati.length], [2, 4, 0]);
});

test('stessa velocità su ogni schermo', () => {
  for (const hz of [30, 50, 59.94, 60, 72, 75, 90, 120, 144, 165, 240]) {
    const t = creaTempo(); let n = 0;
    for (let i = 0; i < hz * 60; i++) n += t.passi(1 / hz);
    assert.ok(Math.abs(n - 3600) <= 4, `${hz} Hz: ${n} passi invece di 3600`);
  }
  // a 60 Hz con sbalzi di 2 millesimi: sempre un passo per fotogramma
  const t = creaTempo(), caso = R.creaCaso(1);
  let prima = 0;
  for (let i = 1; i < 3600; i++) { const ora = i / 60 + (caso() - 0.5) * 0.004; assert.equal(t.passi(ora - prima), 1); prima = ora; }
});

test('i nemici corrono rispetto al terreno: le ombre si devono muovere', () => {
  for (const g of R.GENERAZIONI) assert.ok(g.velocita - R.VELOCITA_TERRENO >= 7, `${g.aspetto} sembra fermo sul terreno`);
  for (const g of R.GENERAZIONI) assert.ok(R.VELOCITA_COLPO_NEMICO > g.velocita + 2, `${g.aspetto} supera i suoi proiettili`);
});

test('un jet corazzato regge il primo colpo e cade al secondo', () => {
  const m = vuoto();
  davanti(m, { hp: 2, punti: 200 });
  const colpo = () => { m.colpi.push({ x: m.nemici[0].x, f: m.nemici[0].f, y: m.ufo.y, vx: 0, vf: 0, danno: 1 }); passo(m, FERMO, 1 / 60); };
  colpo();
  assert.deepEqual([m.nemici.length, m.punti], [1, 0]);
  assert.ok(m.eventi.some((e) => e.tipo === 'ammaccato'));
  colpo();
  assert.deepEqual([m.nemici.length, m.punti], [0, 200]);
});

// ---- La trama: bombe in alto, bersagli in basso (0.4.0) ----
const BOMBA = { ...FERMO, bomba: true };
const sito = (tipo = 'radar', cannoni = []) => ({ ...VUOTO, siti: [{ tipo, s: 45, cannoni }] });
// mondo già in quota bassa, con le bombe a bordo e fermo sopra il primo bersaglio
const sotto = (livello, bombe = 5) => {
  const m = vuoto({ livello }); Object.assign(m.ufo, { quota: 'bassa', y: R.QUOTA_BASSA, bombe, x: -17 });
  passo(m, FERMO, 1 / 60);
  return m;
};
const abbatti = (m) => { for (let i = 0; i < 40 && m.nemici.length; i++) { const n = m.nemici[0]; m.colpi.push({ x: n.x, f: n.f, y: n.y, vx: 0, vf: 0, danno: 2 }); passo(m, FERMO, 1 / 60); } };

test('il Trasportatore regge otto colpi e lascia cinque bombe; se ne portano dieci', () => {
  const m = vuoto({ livello: { ...VUOTO, scaletta: [{ t: 0, quota: 'alta', cosa: 'convoglio', x: 0 }] } });
  passo(m, FERMO, 1 / 60);
  assert.equal(m.nemici.length, 4, 'uno grosso e tre scorte');
  const capo = m.nemici.find((n) => n.aspetto === 'trasportatore');
  m.nemici = [capo]; capo.f = 50;
  for (let i = 1; i <= 8; i++) {
    m.colpi.push({ x: capo.x, f: capo.f, y: capo.y, vx: 0, vf: 0, danno: 1 }); passo(m, FERMO, 1 / 60);
    assert.equal(m.raccolte.length, i === 8 ? 5 : 0, `dopo ${i} colpi`);
  }
  assert.ok(m.raccolte.every((r) => r.tipo === 'bomba'));
  for (let i = 0; i < 12; i++) raccogli(m, 'bomba');
  assert.equal(m.ufo.bombe, R.BOMBE_MAX);
  assert.equal(m.punti, 500, 'le bombe non sono punti');
});

test('X in basso distrugge il bersaglio agganciato, e uno solo', () => {
  const m = sotto(sito());
  assert.equal(m.aggancio, m.terra[0]);
  passo(m, BOMBA, 1 / 60);
  assert.equal(m.ufo.bombe, 4);
  const ev = corri(m, 2);
  assert.ok(ev.some((e) => e.tipo === 'distrutto' && e.cosa === 'radar'));
  assert.deepEqual(m.terra.map((b) => b.distrutto), [true, false, false, false]);
  assert.deepEqual([m.obiettivi.radar, m.bersagli, m.punti, m.attiOstili], [1, 1, 200, 1]);
});

test('X in alto, o senza bombe, non sgancia niente e lo dice', () => {
  const alto = vuoto({ livello: sito() }); alto.ufo.bombe = 5; alto.ufo.x = -17;
  passo(alto, BOMBA, 1 / 60);
  assert.deepEqual([alto.ufo.bombe, alto.bombe.length, alto.aggancio], [5, 0, null]);
  assert.ok(alto.eventi.some((e) => e.tipo === 'comunicato'));
  const scarico = sotto(sito(), 0);
  passo(scarico, BOMBA, 1 / 60);
  assert.equal(scarico.bombe.length, 0);
  assert.ok(scarico.eventi.some((e) => e.tipo === 'comunicato'));
});

test('bomba fuori bersaglio: sprecata; i proiettili non toccano chi sta a terra', () => {
  const m = sotto(sito()); m.ufo.x = 27;
  passo(m, FERMO, 1 / 60); passo(m, BOMBA, 1 / 60);
  const ev = corri(m, 2, { ...FERMO, fuoco: true });
  assert.ok(ev.some((e) => e.tipo === 'scoppio'));
  m.ufo.x = -17; corri(m, 2, { ...FERMO, fuoco: true });
  assert.equal(m.bersagli, 0);
});

test('due bombe di fila vanno su due bersagli diversi', () => {
  const m = sotto(sito()); m.terra[1].x = m.terra[0].x;
  passo(m, BOMBA, 1 / 60); corri(m, 0.4); passo(m, BOMBA, 1 / 60); corri(m, 2);
  assert.deepEqual([m.bersagli, m.terra.filter((b) => b.distrutto).length], [2, 2]);
});

test('obiettivo raggiunto al terzo bersaglio, annunciato una volta', () => {
  const m = sotto({ ...VUOTO, siti: [{ tipo: 'antenna', s: 60, cannoni: [] }] }); const annunci = [];
  for (const b of m.terra) { m.ufo.x = b.x; passo(m, FERMO, 1 / 60); passo(m, BOMBA, 1 / 60); if (corri(m, 0.9).some((e) => e.tipo === 'obiettivo')) annunci.push(m.bersagli); }
  assert.deepEqual([m.obiettivi.antenna, annunci], [4, [3]]);
});

test('i cannoni sparano solo a chi è in basso, e una bomba li zittisce', () => {
  const livello = sito('radar', [[0, 10]]);
  const alto = vuoto({ livello });
  assert.equal(corri(alto, 5).filter((e) => e.tipo === 'sparoNemico').length, 0);
  const m = sotto(livello);
  assert.ok(corri(m, 4).some((e) => e.tipo === 'sparoNemico'));
  const c = sotto(livello); c.terra.at(-1).distrutto = true;
  assert.equal(corri(c, 4).filter((e) => e.tipo === 'sparoNemico').length, 0);
});

test('chi arriva tardi trova ancora l\'ondata, ma non per sempre', () => {
  const livello = { ...VUOTO, scaletta: [{ t: 1, quota: 'bassa', finestra: 10, cosa: 'elicottero', lato: 1 }] };
  for (const [quando, attesi] of [[8, 1], [14, 0]]) {
    const m = vuoto({ livello });
    corri(m, quando);
    assert.equal(m.nemici.length, 0, 'in alto non si vede');
    Object.assign(m.ufo, { quota: 'bassa', y: R.QUOTA_BASSA }); passo(m, FERMO, 1 / 60);
    assert.equal(m.nemici.length, attesi);
  }
});

test('la Terra impara da ciò che si distrugge, non da chi schiva', () => {
  const m = vuoto();
  assert.deepEqual([allertaDi(m), seguitoDi(m).generazione], [0, 0]);
  m.bersagli = 6; m.abbattuti = 40;
  assert.equal(seguitoDi(m).generazione, 1);
  // un giro pieno fa avanzare di un modello; di due solo chi se la prende anche con campanili e cannoni
  m.bersagli = 12; m.abbattuti = 112; m.castello.parti.forEach((p) => { p.giu = true; }); m.boss = { fase: 'cade' }; Object.assign(m.danni, { pallone: 7, casa: 65, albero: 9 });
  assert.equal(seguitoDi(m).generazione, 1); m.campanili = 3; m.danni.cannone = 6;
  assert.equal(seguitoDi(m).generazione, 2);
  assert.ok(allertaDi(m) <= 100);
  const n = creaMondo({ seguito: { ...seguitoDi(m), generazione: 3 } });
  assert.equal(seguitoDi({ ...n, bersagli: 12, abbattuti: 190 }).generazione, 3, 'oltre l\'ultima non si va');
  passo(n, FERMO, 1 / 60); corri(n, 1);
  assert.equal(n.nemici[0].aspetto, 'kamikaze');
  for (let i = 1; i < 4; i++) assert.ok(R.GENERAZIONI[i].velocita > R.GENERAZIONI[i - 1].velocita && R.GENERAZIONI[i].hp >= R.GENERAZIONI[i - 1].hp);
});

test('la Terra tiene conto di tutto ciò che si rompe, ma di ogni cosa poco', () => {
  for (const cosa of ['cannone', 'pallone', 'casa', 'mezzo', 'albero']) { const m = vuoto(); danneggia(m, Array(10).fill(cosa)); assert.equal(allertaDi(m), Math.round(R.OFFESE[cosa] * 10), cosa); assert.ok(allertaDi(m) > 0 && R.OFFESE[cosa] <= 1); }
  const b = vuoto(); b.boss = { fase: 'combatte' }; assert.equal(allertaDi(b), 0); b.boss.fase = 'cade'; assert.equal(allertaDi(b), R.OFFESE.boss);
  const c = sotto(sito('radar', [[0, 0]])); c.terra = c.terra.filter((q) => q.tipo === 'cannone'); c.ufo.x = c.terra[0].x;
  passo(c, FERMO, 1 / 60); passo(c, BOMBA, 1 / 60); corri(c, 2); assert.equal(c.danni.cannone, 1, 'un cannone bombardato conta');
});

test('premio di fine livello: 4, 7 e 10 bersagli; punti, arma e vite restano', () => {
  const dopo = (bersagli) => { const m = vuoto(); m.bersagli = bersagli; m.punti = 900; Object.assign(m.ufo, { arma: 3, vite: 2 }); const s = seguitoDi(m); return [s.vite, s.bombe, s.punti, s.arma, s.giro]; };
  assert.deepEqual([3, 4, 7, 10].map(dopo), [[2, 0, 900, 3, 2], [2, 5, 900, 3, 2], [2, 10, 900, 3, 2], [3, 10, 900, 3, 2]]);
});

test('il livello finisce da solo alla sua ora', () => {
  const m = vuoto({ livello: { ...VUOTO, durata: 3 } });
  corri(m, 2.9); assert.equal(m.finita, false);
  const ev = corri(m, 0.2);
  assert.deepEqual([m.finita, m.esito, ev.filter((e) => e.tipo === 'compiuta').length], [true, 'compiuta', 1]);
});

test('contro il bordo la diagonale non rallenta', () => {
  const corsa = (x, f, c, asse) => { const m = vuoto(); Object.assign(m.ufo, { x, f }); const prima = m.ufo[asse]; corri(m, 0.5, { ...FERMO, ...c }); return m.ufo[asse] - prima; };
  const { fMin, fMax, xMax } = R.CAMPO;
  assert.equal(corsa(0, fMin, { dx: -1, df: -1 }, 'x'), corsa(0, 35, { dx: -1, df: 0 }, 'x'));
  assert.equal(corsa(0, fMax, { dx: 1, df: 1 }, 'x'), corsa(0, 35, { dx: 1, df: 0 }, 'x'));
  for (const l of [-1, 1]) assert.ok(Math.abs(corsa(l * xMax, 25, { dx: l, df: 1 }, 'f') - corsa(0, 25, { dx: 0, df: 1 }, 'f')) < 1e-9);
});

// ---- Assalto al castello (0.5.0) ----
const davantiAlCastello = (seguito) => { const m = creaMondo({ seme: 2, seguito }); m.base = 1e9; portaAlCastello(m); passo(m, FERMO, 1 / 60); m.ufo.invulnerabile = 1e9; return m; };
// davanti alle mura, a difensori passati e con tutto il tempo ancora a disposizione
const finoAlleMura = (m) => {
  for (let i = 0; i < 1200 && m.castello.f > R.ASSALTO.ferma; i++) passo(m, FERMO, 1 / 60);
  assert.ok(m.castello.f <= R.ASSALTO.ferma);
  Object.assign(m.castello, { durata: 99, ondate: 9, resta: FERRARA.castello.secondi }); m.nemici = []; m.colpiNemici = [];
  return m;
};
const finche = (m, vero) => { for (let i = 0; i < 7200; i++) { if (vero()) return; passo(m, FERMO, 1 / 60); } assert.fail('non succede entro due minuti'); };
const inAlto = (f = 470) => { const m = creaMondo({ seme: 2 }); portaAlCastello(m, f); m.base = 1e9; m.castello.annunciato = false; Object.assign(m.ufo, { quota: 'alta', y: R.QUOTA_ALTA, invulnerabile: 1e9 }); return m; };
const spariSu = (m, p, n = 1) => { for (let i = 0; i < n; i++) { m.colpi.push({ x: p.x, f: m.castello.f + p.avanti, y: p.avanti > 0 ? 13 : 8, vx: 0, vf: 0, danno: 1 }); passo(m, FERMO, 1 / 60); } };

test('l\'assalto comincia solo in quota bassa', () => {
  assert.equal(davantiAlCastello().castello.dentro, true);
  const m = inAlto(), ev = corri(m, 100);
  assert.ok(!ev.some((e) => e.tipo === 'assalto') && !m.castello.dentro);
  assert.ok(m.castello.f < R.ASSALTO.ferma, 'chi resta in alto alla fine lo sorvola');
});

test('chi è in alto viene avvisato 8 secondi prima, poi il mondo lo aspetta 15 secondi', () => {
  const m = inAlto(); let avviso = null, fermata = null, ripresa = null;
  for (let t = 0; t < 50 && ripresa === null; t += 1 / 60) {
    const prima = m.scorrimento; passo(m, FERMO, 1 / 60);
    if (avviso === null && m.eventi.some((e) => e.tipo === 'comunicato' && e.testo.includes('SCENDI CON Z'))) avviso = t;
    if (fermata === null && m.scorrimento === prima) fermata = t; else if (fermata !== null && m.scorrimento > prima) ripresa = t;
  }
  assert.ok(Math.abs(fermata - avviso - 8) < 0.2, `avviso ${avviso}, fermata ${fermata}`);
  assert.ok(Math.abs(ripresa - fermata - 15) < 0.2, `fermata ${fermata}, ripresa ${ripresa}`);
});

test('chi preme Z durante l\'attesa, anche all\'ultimo, non perde il castello', () => {
  for (const quando of [1, 14.5]) {
    const m = inAlto(); finche(m, () => m.castello.aspetta !== null);
    corri(m, quando); passo(m, Q, 1 / 60);
    assert.ok(m.castello.dentro && m.eventi.some((e) => e.tipo === 'assalto'), `Z dopo ${quando} secondi`);
    assert.ok(m.castello.f > R.ASSALTO.ferma - 1);
  }
});

test('all\'assalto lo schermo si sgombra: bonus a bordo, niente casse in giro', () => {
  const m = creaMondo({ seme: 2 }); m.base = 1e9; portaAlCastello(m); m.ufo.invulnerabile = 1e9;
  m.raccolte.push({ tipo: 'bomba', x: 20, f: 50, y: 8, t: 0 }, { tipo: 'arma', x: -20, f: 50, y: 8, t: 0 }); davanti(m, { x: 15, x0: 15, f: 50, y: 8 });
  passo(m, FERMO, 1 / 60);
  assert.deepEqual([m.raccolte.length, m.ufo.bombe, m.ufo.arma], [0, 1, 2]);
  corri(m, 1); assert.equal(m.nemici.length, 0, 'chi volava già si è allontanato');
  for (let i = 0; i < 900; i++) { passo(m, { ...FERMO, fuoco: true, dx: Math.sin(i / 20) }, 1 / 60); assert.equal(m.raccolte.length, 0); }
});

test('i difensori si alzano dal castello e si vedono arrivare; le torri sparano dopo', () => {
  const m = davantiAlCastello(), visti = new Map(); let torre = null, t = 0;
  for (; t < 14; t += 1 / 60) {
    passo(m, FERMO, 1 / 60);
    for (const n of m.nemici) if (!visti.has(n.id)) visti.set(n.id, [t, n.f - m.ufo.f]);
    if (torre === null && m.eventi.some((e) => e.tipo === 'sparoNemico' && m.castello.parti.some((p) => p.x === e.x))) torre = t;
  }
  assert.equal(visti.size, 5, 'due aerei e tre elicotteri');
  const w = davantiAlCastello(); corri(w, 3.9); assert.ok(w.nemici.some((n) => n.y > 20 && n.f > 70), 'si alzano sopra le torri, contro il cielo');
  const g = davantiAlCastello(); finche(g, () => g.nemici.some((n) => n.rotta === 'difesa' && n.f < 100));
  for (let i = 0; i < 90; i++) { g.ufo.x = g.nemici[0]?.x ?? 0; g.castello.ondate = 9; passo(g, { ...FERMO, fuoco: true }, 1 / 60); }
  assert.ok(g.abbattuti >= 1, 'si abbattono anche mentre sono più in alto');
  for (const [, lontano] of visti.values()) assert.ok(lontano > 50, `nato a ${lontano}: troppo vicino per vederlo arrivare`);
  assert.ok(torre > 7.5, `torri già a ${torre} secondi`);
  // anche per chi scende all'ultimo, già davanti alle mura: entra lo stesso, e trova prima i difensori, poi le torri
  const v = inAlto(140); v.castello.atteso = true; finche(v, () => v.castello.f < R.ASSALTO.ultima + 0.5); passo(v, Q, 1 / 60); finche(v, () => v.castello.dentro || v.castello.fatto);
  assert.ok(v.castello.dentro && v.castello.f < 86, 'Z all\'ultimo momento vale');
  assert.ok(!corri(v, 7.5).some((e) => e.tipo === 'sparoNemico' && v.castello.parti.some((p) => p.x === e.x)));
});

test('i cannoni del castello: il colpo esce dalla bocca, che si accende un attimo prima e solo quando sta per sparare', () => {
  for (const giu of [[], ['marchesana', 'sanPaolo', 'leoni', 'santaCaterina']]) {
    const m = finoAlleMura(davantiAlCastello({ castello: giu })); m.immortale = true; m.ufo.x = 6; const acceso = new Map(); let spari = 0;
    for (const p of m.castello.parti) p.spara = 1 + p.x * 0.01;
    for (let i = 0; i < 60 * 8; i++) {
      const prima = new Map(m.castello.parti.map((p) => [p.x, cannoneCastello(m, p)])); m.colpiNemici = []; passo(m, FERMO, 1 / 60);
      for (const [x, q] of prima) { acceso.set(x, q.carico > 0 ? (acceso.get(x) || 0) + 1 / 60 : 0); if (giu.length && x) assert.equal(q.carico, 0, 'una torre a terra non si accende'); }
      for (const e of m.eventi) if (e.bocca) {
        spari++; const q = prima.get(e.x); assert.ok(Math.hypot(q.bocca.x - e.bocca.x, q.bocca.y - e.bocca.y, q.bocca.f - e.bocca.f) < 0.3, 'la bocca è dove si vede');
        assert.ok(m.colpiNemici.some((c) => Math.abs(c.x - e.bocca.x) < 0.6 && Math.abs(c.y - e.bocca.y) < 0.6 && Math.abs(c.f - e.bocca.f) < 0.6), 'il colpo nasce lì');
        assert.ok(m.colpiNemici.every((c) => (c.f - m.ufo.f) / -c.vf > 1.5), 'c\'è il tempo di schivarlo');
        assert.ok(acceso.get(e.x) > 0.5 && acceso.get(e.x) < 0.7, `acceso da ${acceso.get(e.x)}`);
      }
    }
    assert.ok(spari >= 4, `${spari} spari`); if (!giu.length) assert.equal(cannoneCastello(m, m.castello.parti.at(-1)).carico, 0, 'il corpo aspetta le torri');
  }
});

test('davanti alle mura il mondo e l\'orologio si fermano, e su e giù cambiano altezza', () => {
  const m = finoAlleMura(davantiAlCastello()), t = m.t, s = m.scorrimento;
  corri(m, 1, { ...FERMO, df: 1 });
  assert.deepEqual([m.t, m.scorrimento], [t, s]);
  assert.ok(m.ufo.y > R.QUOTA_BASSA + 3 && Math.abs(m.ufo.f - R.ASSALTO.f) < 0.5);
  corri(m, 3, { ...FERMO, df: 1 }); assert.equal(m.ufo.y, R.ASSALTO.yMax);
  corri(m, 3, { ...FERMO, df: -1 }); assert.equal(m.ufo.y, R.ASSALTO.yMin);
});

test('prima le quattro torri, poi il corpo: 60 colpi, 2250 punti, e si risale', () => {
  const m = finoAlleMura(davantiAlCastello()), parti = m.castello.parti, corpo = parti.at(-1);
  spariSu(m, corpo, 5);
  assert.equal(corpo.hp, 20, 'con le torri in piedi il corpo non si tocca');
  m.colpi = [];
  for (const p of parti.slice(0, 4)) { spariSu(m, p, 9); assert.equal(p.giu, false); spariSu(m, p); assert.equal(p.giu, true); }
  spariSu(m, corpo, 20);
  assert.deepEqual([m.punti, m.attiOstili, allertaDi(m)], [2250, 60, R.OFFESE.castello]);
  corri(m, R.ASSALTO.dopo + R.DURATA_PASSAGGIO + 0.3);
  assert.deepEqual([m.castello.dentro, m.castello.fatto, m.ufo.quota, m.ufo.y], [false, true, 'alta', R.QUOTA_ALTA]);
});

test('castello: le torri dietro si prendono solo da sopra le mura; cerchio rosso acceso, il colpo arriva lì; se no si legge che cosa fare', () => {
  const nuovo = (giu = []) => { const m = finoAlleMura(davantiAlCastello({ castello: giu })); m.immortale = true; m.nemici = []; m.castello.ondate = 99; return m; }, davanti = ['santaCaterina', 'sanPaolo'];
  const metti = (m, x, y) => { Object.assign(m.ufo, { x, y, vx: 0, vf: 0 }); passo(m, FERMO, 1 / 60); }, pezzo = (m, n) => m.castello.parti.find((p) => p.nome === n);
  for (const [nome, x] of [['leoni', -14], ['marchesana', 11]]) {
    const m = nuovo(davanti), p = pezzo(m, nome); metti(m, x, 8);
    assert.equal(m.castello.mira, null); assert.equal(bersaglioCastello(m), p); assert.match(ordineCastello(m).testo, /ALZATI/);
    let muro = 0; for (let i = 0; i < 90; i++) { Object.assign(m.ufo, { x, y: 8 }); passo(m, { ...FERMO, fuoco: true }, 1 / 60); muro += m.eventi.filter((e) => e.tipo === 'ammaccato' && e.f < m.castello.f).length; }
    assert.equal(p.hp, p.tutti ?? 10, 'da bassi non si tocca'); assert.ok(muro > 3, 'e si vede che si colpisce il muro');
    m.colpi = []; metti(m, x, 13); assert.equal(m.castello.mira, p); assert.equal(ordineCastello(m).testo, 'SPARA ALLA TORRE');
    for (let i = 0; i < 60; i++) { Object.assign(m.ufo, { x, y: 13 }); passo(m, { ...FERMO, fuoco: true }, 1 / 60); } assert.ok(p.hp < 10);
  }
  // ci si sposta dopo lo sparo, anche al bordo del cerchio: il colpo finisce dentro il cerchio
  for (const [nome, x, y, giu] of [['santaCaterina', -8, 7, []], ['sanPaolo', 17, 15, []], ['marchesana', 8, 11.5, davanti], ['corpo', 3, 15, [...davanti, 'leoni', 'marchesana']]]) {
    const m = nuovo(giu), p = pezzo(m, nome), hp = p.hp; metti(m, x, y); assert.equal(m.castello.mira, p, nome); m.ufo.pausaSparo = 0; passo(m, { ...FERMO, fuoco: true }, 1 / 60); m.ufo.x = 0; m.ufo.y = 7;
    let dove; for (let i = 0; i < 120 && !dove; i++) { passo(m, FERMO, 1 / 60); dove = m.eventi.find((e) => e.tipo === 'ammaccato'); } const q = puntoCastello(m, p); assert.equal(p.hp, hp - 1, nome); assert.ok(Math.hypot(dove.x - q.x, dove.y - q.y) < 1, `${nome}: ${dove.x} ${dove.y}`);
  }
  const m = nuovo(); metti(m, 0, 8); assert.equal(ordineCastello(m).testo, 'ALLINEATI ALLA TORRE'); for (const x of [0, 9]) { metti(m, x, 8); assert.ok(bersaglioCastello(m).avanti < 0, 'prima le torri davanti'); } assert.equal(ordineCastello(davantiAlCastello()), null);
});

test('castello: scritta e cerchio non si contraddicono ai confini, e gli aerei col cerchio rosso non si mancano', () => {
  const m = finoAlleMura(davantiAlCastello()); m.immortale = true; m.castello.ondate = 99; m.nemici = []; m.ufo.y = 8; m.ufo.x = 0;
  for (let i = 0; i < 90; i++) { passo(m, { ...FERMO, dx: -1 }, 1 / 60); assert.ok(!/ALZATI/.test(ordineCastello(m)?.testo), `x ${m.ufo.x}`); }
  const c = finoAlleMura(davantiAlCastello({ castello: ['santaCaterina', 'sanPaolo'] })); c.immortale = true; c.castello.ondate = 99; c.nemici = []; let cambi = 0, era = null;
  for (let i = 0; i < 200; i++) { Object.assign(c.ufo, { x: -14, y: 11.1 + Math.sin(i / 5) * 0.5 }); passo(c, FERMO, 1 / 60); if (!!c.castello.mira !== era) { era = !!c.castello.mira; cambi++; } } assert.ok(era && cambi <= 2, `${cambi} cambi`);
  let presi = 0; for (const seme of [1, 2, 3, 4, 5, 6]) {
    const v = creaMondo({ seme, immortale: true }); portaAlCastello(v, 320); passo(v, FERMO, 1 / 60); const vivi = new Map();
    for (let i = 0; i < 60 * 22 && v.castello.dentro; i++) {
      const prima = new Set(v.colpi), w = Math.sin(i / 40 + seme) * 9; for (const n of v.nemici) n.hp = 9;
      passo(v, { ...FERMO, fuoco: true, dx: Math.abs(w - v.ufo.x) > 1 ? Math.sign(w - v.ufo.x) : 0 }, 1 / 60); for (const k of v.colpi) if (!prima.has(k) && k.su?.rotta) vivi.set(k, k.su);
      for (const [k, n] of vivi) if (!v.colpi.includes(k)) { if (k.usato) presi++; else assert.ok(!v.nemici.includes(n), `seme ${seme}: colpo perso a ${n.f.toFixed(0)}`); vivi.delete(k); }
    }
  } assert.ok(presi > 100, `${presi} a segno`);
});

test('dall\'assalto si esce con Z, allo scadere, e anche con la quota bloccata', () => {
  for (const modo of ['Q', 'tempo', 'bloccata']) {
    const m = finoAlleMura(davantiAlCastello());
    if (modo === 'bloccata') m.ufo.danni.applicati.push('quota');
    if (modo === 'Q') passo(m, Q, 1 / 60); else { corri(m, 20); assert.ok(m.castello.dentro); corri(m, 7); }
    assert.equal(m.castello.dentro, false, modo);
    corri(m, 2); assert.equal(m.ufo.quota, 'alta');
    assert.equal(m.attiOstili, 0);
  }
});

test('le torri sparano mirando anche in altezza; quelle crollate tacciono', () => {
  for (const df of [1, -1]) {
    const m = finoAlleMura(davantiAlCastello()); corri(m, 2, { ...FERMO, df });
    m.colpiNemici = []; m.ufo.danni.applicati = [];
    let c; for (let i = 0; i < 400 && !c; i++) { passo(m, FERMO, 1 / 60); c = m.colpiNemici[0]; }
    const t = (c.f - m.ufo.f) / -c.vf;
    assert.ok(Math.abs(c.y + c.vy * t - m.ufo.y) < 1 && Math.abs(c.x + c.vx * t - m.ufo.x) < 1);
  }
  const m = finoAlleMura(davantiAlCastello({ castello: ['marchesana', 'sanPaolo', 'leoni', 'santaCaterina'] }));
  const x = new Set(corri(m, 6).filter((e) => e.tipo === 'sparoNemico').map((e) => e.x));
  assert.deepEqual([...x], [0], 'spara solo il corpo');
});

test('un castello distrutto resta distrutto nel giro dopo: il viale si percorre, ma nessuno lo difende', () => {
  const tutte = FERRARA.castello.parti.map((p) => p.nome), m = davantiAlCastello({ castello: tutte });
  m.fatte = new Set(FERRARA.scaletta.keys()); const ev = corri(m, 12);
  assert.ok(!ev.some((e) => e.tipo === 'sparoNemico' || e.tipo === 'allarme') && m.nemici.length === 0);
  assert.deepEqual([m.castello.dentro, m.castello.fatto, m.ufo.quota], [false, true, 'alta'], 'lo sorvola senza fermarsi');
  assert.deepEqual(seguitoDi(m).castello, tutte);
});

test('ripartiti, sopra il castello Z non fa scendere: ci si finirebbe dentro', () => {
  const m = inAlto(); finche(m, () => m.castello.fatto);
  passo(m, Q, 1 / 60); assert.equal(m.ufo.passaggio, null);
  finche(m, () => m.castello.f < 15); passo(m, Q, 1 / 60); assert.equal(m.ufo.passaggio, null, 'è ancora sotto la navicella');
  finche(m, () => m.castello.f < 4.9); passo(m, Q, 1 / 60); assert.ok(m.ufo.passaggio);
});

// ---- Viale Cavour (0.8.0) ----
test('si entra fra i due grattacieli, dall\'alto e dal basso, e si plana sul viale', () => {
  for (const quota of ['alta', 'bassa']) {
    const m = inAlto(440); if (quota === 'bassa') Object.assign(m.ufo, { quota, y: R.QUOTA_BASSA });
    m.ufo.x = 24; if (quota === 'alta') passo(m, Q, 1 / 60);
    finche(m, () => m.castello.dentro);
    assert.ok(m.castello.f > 400, quota);
    let passati = 0, prima = m.ufo.y;
    while (m.castello.f > 255) {
      passo(m, { ...FERMO, dx: 1, df: m.castello.f > R.ASSALTO.planata.da + 1 ? 1 : 0 }, 1 / 60);
      assert.ok(Math.abs(m.ufo.y - prima) < 0.3, 'niente salti d\'altezza'); prima = m.ufo.y;
      const davanti = GRATTACIELI - m.scorrimento - m.ufo.f;
      if (Math.abs(davanti) < 12) { passati++; assert.ok(Math.abs(m.ufo.x) <= 6.5, `di lato ${m.ufo.x}`); assert.ok(m.ufo.y > 15 && m.ufo.y < 29, `alto ${m.ufo.y}`); }
    }
    assert.ok(passati > 60 && m.ufo.y < 13, 'in fondo alla planata si è sul viale');
    corri(m, 2, { ...FERMO, dx: 1, df: 1 });
    assert.ok(m.ufo.x > 15 && m.ufo.y > 12, 'poi comanda di nuovo il giocatore');
  }
});

test('passati i grattacieli i comandi rispondono subito, in su, in giù e di lato', () => {
  for (const df of [1, -1]) {
    const m = inAlto(440); passo(m, Q, 1 / 60); finche(m, () => m.castello.dentro && m.castello.f <= R.ASSALTO.planata.da);
    const fermo = structuredClone(m.ufo.y), x = m.ufo.x;
    const g = inAlto(440); passo(g, Q, 1 / 60); finche(g, () => g.castello.dentro && g.castello.f <= R.ASSALTO.planata.da);
    let prima = fermo;
    for (let i = 0; i < 60; i++) { passo(m, { ...FERMO, dx: 1, df }, 1 / 60); passo(g, FERMO, 1 / 60); assert.ok(Math.abs(m.ufo.y - prima) < 0.3, 'niente salti'); prima = m.ufo.y; }
    assert.ok(m.castello.libero && !g.castello.libero);
    assert.ok(m.ufo.x - x > 6, `di lato ${m.ufo.x - x}`);
    assert.ok(df > 0 ? m.ufo.y > g.ufo.y - 0.1 : m.ufo.y < g.ufo.y - 0.5, `${df}: ${m.ufo.y} contro ${g.ufo.y}`);
  }
});

test('chi lascia passare i grattacieli può scendere a metà viale, e chi risale può tornare giù', () => {
  const m = inAlto(); finche(m, () => m.castello.atteso && m.castello.f < 250);
  assert.equal(allarmeDi(m), null, 'non lo si assilla per tutto il viale');
  passo(m, Q, 1 / 60); corri(m, 3.1); assert.ok(m.castello.dentro);
  corri(m, 4); assert.ok(m.nemici.some((n) => n.rotta === 'difesa'));
  passo(m, Q, 1 / 60); assert.ok(!m.castello.dentro && !m.castello.fatto);
  corri(m, 1.3); assert.equal(m.ufo.quota, 'alta');
  corri(m, 2.1); passo(m, Q, 1 / 60); corri(m, 1); assert.ok(m.castello.dentro);
  const u = inAlto(); finche(u, () => u.castello.atteso && u.castello.f < 120); assert.match(allarmeDi(u).testo, /ULTIMA/);
});

test('lungo il viale c\'è sempre qualcuno: cinque gruppi di difensori prima delle mura', () => {
  const m = inAlto(440); passo(m, Q, 1 / 60); finche(m, () => m.castello.dentro);
  const visti = new Set(); let vuoto = 0, max = 0;
  while (m.castello.f > R.ASSALTO.ferma) {
    passo(m, FERMO, 1 / 60); for (const n of m.nemici) if (n.rotta === 'difesa') visti.add(n.id);
    if (m.castello.f < 300) { vuoto = m.nemici.length ? 0 : vuoto + 1 / 60; max = Math.max(max, vuoto); }
  }
  assert.ok(visti.size >= 11, `${visti.size} difensori`); assert.ok(max < 3, `buco di ${max}`);
});

test('il mirino aggancia chi è più in linea, lo tiene mentre si sposta, e i colpi gli arrivano', () => {
  const scenaMira = () => { const m = davantiAlCastello(); m.castello.ondate = 9; m.nemici = []; m.ufo.x = 0; return m; };
  const metti = (m, x, f, o) => { davanti(m, { x, x0: x, f, y: 20, rotta: 'difesa', verso: x, aspetto: 'elicottero', velocita: 0, hp: 99, ...o }); return m.nemici.at(-1); };
  const m = scenaMira(), lato = metti(m, 5, 60), linea = metti(m, 1, 75), fuori = metti(m, -20, 50);
  passo(m, FERMO, 1 / 60); assert.equal(m.castello.mira, linea);
  m.nemici = [lato, fuori]; passo(m, FERMO, 1 / 60); assert.equal(m.castello.mira, lato, 'anche se non è proprio davanti');
  m.nemici = [fuori]; passo(m, FERMO, 1 / 60); assert.equal(m.castello.mira, null, 'troppo di lato: niente cerchio');
  m.nemici = []; metti(m, 0, 120); passo(m, FERMO, 1 / 60); assert.equal(m.castello.mira, null, 'fuori tiro non si aggancia');
  // due quasi pari: non salta avanti e indietro
  const t = scenaMira(), a = metti(t, 3, 60), b = metti(t, -3.1, 60); passo(t, FERMO, 1 / 60); const primo = t.castello.mira;
  t.ufo.x = primo === a ? -0.3 : 0.3; passo(t, FERMO, 1 / 60); assert.equal(t.castello.mira, primo); assert.ok(b);
  // a cerchio acceso i colpi arrivano, a distanze, altezze e velocità diverse
  let sparati = 0, aSegno = 0;
  for (const [x, f, velocita] of [[6, 88, 20], [-5, 70, 15], [3, 60, 20], [-4, 80, 15], [0, 50, 15]]) {
    const k = scenaMira(), n = metti(k, x, f, { velocita, y: 17 }); passo(k, FERMO, 1 / 60);
    for (let i = 0; i < 24; i++) { passo(k, { ...FERMO, fuoco: true }, 1 / 60); sparati += k.eventi.filter((e) => e.tipo === 'sparo').length; aSegno += k.eventi.filter((e) => e.tipo === 'ammaccato').length; }
    for (let i = 0; i < 90; i++) { passo(k, FERMO, 1 / 60); aSegno += k.eventi.filter((e) => e.tipo === 'ammaccato').length; }
    assert.ok(n.hp < 99, `mancato a ${f}, di lato ${x}`);
  }
  assert.ok(aSegno >= sparati * 0.85, `${aSegno} a segno su ${sparati}`);
  // con le armi a ventaglio anche i laterali salgono e si aprono attorno al bersaglio
  const v = scenaMira(); v.ufo.arma = 3; metti(v, 6, 70, { y: 17 }); passo(v, FERMO, 1 / 60); v.ufo.pausaSparo = 0; passo(v, { ...FERMO, fuoco: true }, 1 / 60);
  const lati = v.colpi.filter((c) => !c.su); assert.equal(lati.length, 2); assert.ok(lati.every((c) => c.vy > 2) && lati[0].vx + lati[1].vx > 4, JSON.stringify(lati.map((c) => [c.vx, c.vy])));
});

test('i siti stanno in campagna, nelle radure, mai dentro la città', () => {
  for (const q of FERRARA.siti) {
    assert.ok(q.s + 20 < CITTA.da || q.s - 20 > CITTA.a, q.tipo);
    assert.ok(SPIANATE.some((p) => Math.abs(q.s % 480 - p.s) < 5), `${q.tipo} su una radura`);
  }
  assert.ok(GRATTACIELI > CITTA.da && GRATTACIELI < FERRARA.castello.s && FERRARA.castello.s < ARCO && ARCO < MURA && MURA < CITTA.a);
});

// ---- Caratteri dei nemici ----
const scena = (cosa, o = {}) => {
  const m = creaMondo({ seme: 4 }); m.base = 1e9; m.ufo.invulnerabile = 1e9;
  const quota = o.quota || 'alta';
  Object.assign(m.ufo, { quota, y: quota === 'alta' ? R.QUOTA_ALTA : R.QUOTA_BASSA });
  m.livello = { ...m.livello, scaletta: [{ t: 0, quota, cosa, x: 0, lato: 1, ...o }] };
  passo(m, FERMO, 1 / 60);
  return m;
};
const quando = (m, tipo) => { for (let i = 0; i < 1200; i++) { passo(m, FERMO, 1 / 60); if (m.eventi.some((e) => e.tipo === tipo)) return m.t; } assert.fail(`mai ${tipo}`); };

test('il pazzo avvisa quasi un secondo prima, poi non cambia più idea: chi si sposta si salva', () => {
  const m = scena('pazzo', { x: -9 }), n = m.nemici[0], mira = quando(m, 'mira'), via = quando(m, 'picchiata');
  assert.ok(via - mira > 0.8, `avviso di ${via - mira} secondi`);
  assert.ok(n.f - m.ufo.f > 25, 'parte da lontano');
  passo(m, FERMO, 1 / 60); const rotta = n.vx / n.vf;
  m.ufo.invulnerabile = 0;
  for (let i = 0; i < 180; i++) { passo(m, { ...FERMO, dx: 1 }, 1 / 60); if (!m.nemici.includes(n)) break; assert.ok(Math.abs(n.vx / n.vf - rotta) < 1e-6, 'tira dritto'); }
  assert.equal(m.ufo.danni.applicati.length, 0);
  const fermo = scena('pazzo', { x: -9 }); fermo.ufo.invulnerabile = 0;
  quando(fermo, 'colpito');
  assert.equal(fermo.attiOstili, 0, 'chi viene travolto non ha fatto niente di ostile');
});

test('l\'asso resta davanti, scarta i colpi, ma si abbatte; da solo se ne va', () => {
  const m = scena('asso', { x: 10 }), n = m.nemici[0];
  corri(m, 5); assert.ok(n.f > 38 && n.f < 56, `distanza ${n.f}`);
  m.ufo.x = n.x; m.colpi.push({ x: n.x, f: n.f - 12, y: n.y, vx: 0, vf: R.VELOCITA_COLPO, danno: 1 });
  corri(m, 0.4); assert.equal(n.hp, 4, 'il colpo singolo lo scarta');
  corri(m, 14); assert.ok(!m.nemici.includes(n), 'non resta per sempre');
  const b = scena('asso', { x: 4 }), k = b.nemici[0];
  for (let i = 0; i < 840 && !k.morto; i++) passo(b, { ...FERMO, fuoco: true, dx: Math.sign(k.x - b.ufo.x) }, 1 / 60);
  assert.ok(k.morto, 'inseguendolo si abbatte');
});

test('il cacciatore si ferma a mezz\'aria, spara a tre a tre e ferito scappa', () => {
  const m = scena('cacciatore', { quota: 'bassa' }), n = m.nemici[0], spari = [];
  for (let i = 0; i < 420; i++) { passo(m, FERMO, 1 / 60); if (m.eventi.some((e) => e.tipo === 'sparoNemico')) spari.push(m.t); }
  assert.ok(Math.abs(n.f - R.CACCIATORE.lontano) < 2, `fermo a ${n.f}`);
  assert.ok(spari.length >= 3 && spari[2] - spari[0] < 0.6, 'raffica di tre');
  const f = scena('cacciatore', { quota: 'bassa' }), k = f.nemici[0]; corri(f, 3); k.hp = 1;
  corri(f, 5); assert.ok(!f.nemici.includes(k), 'ferito, se ne va');
});

test('abbattuto il Trasportatore, una scorta lo vendica e le altre scappano', () => {
  const m = scena('convoglio'); corri(m, 3);
  m.nemici.find((n) => n.aspetto === 'trasportatore').hp = 0.5; const capo = m.nemici[0];
  m.colpi.push({ x: capo.x, f: capo.f, y: capo.y, vx: 0, vf: 0, danno: 1 });
  corri(m, 0.1);
  assert.deepEqual(m.nemici.map((n) => n.rotta).sort(), ['fuga', 'fuga', 'punta']);
  assert.ok(quando(m, 'picchiata') > 0);
  corri(m, 6); assert.equal(m.nemici.length, 0);
});

test('le scorte stanno dietro al Trasportatore e reagiscono al primo colpo, una alla volta', () => {
  const m = scena('convoglio'); corri(m, 3);
  const capo = m.nemici[0], scorte = m.nemici.filter((n) => n.capo);
  assert.ok(scorte.length === 3 && scorte.every((n) => n.f > capo.f + 1), 'non devono fare da bersaglio per prime');
  capo.hp = 99; m.colpi.push({ x: capo.x, f: capo.f, y: capo.y, vx: 0, vf: 0, danno: 1 });
  corri(m, 0.1); assert.ok(scorte.every((n) => n.rotta === 'scorta'), 'non tutte di colpo');
  corri(m, 1.2); assert.deepEqual(scorte.map((n) => n.rotta).sort().filter((r) => r !== 'picchiata' && r !== 'punta'), ['attacco', 'attacco']);
  const lato = scena('convoglio'); corri(lato, 3);
  const [una, ...altre] = lato.nemici.filter((n) => n.capo); una.hp = 99;
  lato.colpi.push({ x: una.x, f: una.f, y: una.y, vx: 0, vf: 0, danno: 1 }); corri(lato, 1.4);
  assert.ok(altre.every((n) => n.rotta !== 'scorta'), 'colpita una, reagiscono tutte');
  const quieto = scena('convoglio'); corri(quieto, 4);
  assert.ok(quieto.nemici.filter((n) => n.capo).every((n) => n.rotta === 'scorta'), 'chi non attacca non le provoca');
});

test('il pazzo ferito mentre prende la mira si butta subito', () => {
  const m = scena('pazzo', { x: -9 }), n = m.nemici[0], da = quando(m, 'mira');
  m.colpi.push({ x: n.x, f: n.f, y: n.y, vx: 0, vf: 0, danno: 1 });
  assert.ok(quando(m, 'picchiata') - da < 0.3);
  assert.ok(!n.morto && n.hp === R.PAZZO.hp - 1);
});

test('gli aerei hanno un peso: di lato nessuno scatta, e la navicella prende velocità in fretta ma non di colpo', () => {
  for (const cosa of ['coppia', 'asso', 'convoglio', 'pazzo']) {
    const m = scena(cosa), prima = new Map();
    for (let i = 0; i < 500; i++) {
      if (i === 200) for (const n of m.nemici) m.colpi.push({ x: n.x + 0.5, f: n.f - 3, y: n.y, vx: 0, vf: 20, danno: 0.01 });
      passo(m, FERMO, 1 / 60);
      for (const n of m.nemici) { assert.ok(Math.abs(n.vx - (prima.get(n) ?? 0)) < 2.6, `${cosa} ${n.rotta}: ${n.vx - prima.get(n)}`); prima.set(n, n.vx); }
    }
  }
  const u = creaMondo({ seme: 1 }); passo(u, { ...FERMO, dx: 1 }, 1 / 60);
  assert.ok(u.ufo.vx < R.VELOCITA_UFO * 0.2);
  corri(u, 0.4, { ...FERMO, dx: 1 }); assert.ok(u.ufo.vx > R.VELOCITA_UFO * 0.9);
});

test('modi di volare: col peso prima ci si inclina e poi si scivola, e più è simulazione più si scivola', () => {
  const prova = (volo) => {
    const m = creaMondo({ seme: 1, volo, immortale: true }); m.livello = { ...m.livello, scaletta: [] }; m.ufo.x = -12;
    passo(m, { ...FERMO, dx: 1 }, 1 / 60); const inizio = { ala: m.ufo.ala, vx: m.ufo.vx };
    for (let i = 0; i < 24; i++) passo(m, { ...FERMO, dx: 1 }, 1 / 60);
    const ala = m.ufo.ala, x = m.ufo.x; assert.ok(x > -10, `volo ${volo}: dopo 0,4 secondi si è già spostata`);
    for (let i = 0; i < 90; i++) passo(m, FERMO, 1 / 60);
    return { inizio, ala, scivola: m.ufo.x - x, resta: Math.abs(m.ufo.ala) };
  };
  const [pronto, pesante, simula] = [0, 1, 2].map(prova);
  assert.equal(pronto.ala, 0, 'il primo modo è quello di sempre');
  for (const p of [pesante, simula]) { assert.ok(p.inizio.ala > 0.05 && p.inizio.vx / R.VELOCITA_UFO < p.inizio.ala / 3, 'prima l\'ala, poi la velocità'); assert.ok(p.ala > 0.8 && p.resta < 0.02); }
  assert.ok(pronto.scivola + 1.5 < pesante.scivola && pesante.scivola + 1.5 < simula.scivola, `${pronto.scivola} ${pesante.scivola} ${simula.scivola}`);
});

test('modi di volare: aria e bordi', () => {
  const balla = (volo, quota) => {
    const m = creaMondo({ seme: 1, volo, immortale: true }); m.livello = { ...m.livello, scaletta: [] }; Object.assign(m.ufo, { quota, y: quota === 'bassa' ? 8 : 34 });
    let min = 99, max = -99; for (let i = 0; i < 900; i++) { passo(m, FERMO, 1 / 60); min = Math.min(min, m.ufo.x); max = Math.max(max, m.ufo.x); }
    return max - min;
  };
  assert.equal(balla(0, 'bassa'), 0);
  assert.ok(balla(2, 'bassa') > balla(2, 'alta') && balla(2, 'alta') > balla(1, 'alta') && balla(2, 'bassa') < 6, 'sobbalza, ma resta dov\'è');
  for (const volo of [1, 2]) {  // dopo aver spinto contro il bordo si torna indietro subito, senza smaltire lo slancio
    const m = creaMondo({ seme: 1, volo, immortale: true }); m.livello = { ...m.livello, scaletta: [] };
    corri(m, 4, { ...FERMO, dx: 1, df: 1 }); assert.ok(m.ufo.x >= R.CAMPO.xMax - 1 && m.ufo.x <= R.CAMPO.xMax && m.ufo.f <= R.CAMPO.fMax);
    corri(m, 0.6, { ...FERMO, dx: -1, df: -1 }); assert.ok(m.ufo.x < R.CAMPO.xMax - 2 && m.ufo.f < R.CAMPO.fMax - 2);
  }
});

test('visto da dietro l\'aria culla e non vibra, e davanti al castello non si blocca', () => {
  for (const volo of [1, 2]) for (const f of [200, 62]) {
    const m = creaMondo({ seme: 1, volo, immortale: true }); portaAlCastello(m, f); corri(m, 1);
    assert.ok(m.castello.dentro);
    const aria = []; for (let i = 0; i < 480; i++) { passo(m, FERMO, 1 / 60); aria.push(m.ufo.ariaX); }
    const passi = aria.slice(1).map((a, i) => a - aria[i]), giri = passi.slice(1).filter((p, i) => p * passi[i] < 0).length;
    assert.ok(Math.max(...aria) - Math.min(...aria) > 0.5, `volo ${volo}, a ${f}: l'aria è bloccata`);
    assert.ok(Math.max(...passi.map(Math.abs)) * 60 < R.VOLI[volo].aria * 2.8 && giri / 8 < 2, `volo ${volo}, a ${f}: vibra, ${giri} inversioni in 8 secondi`);
  }
});

test('a ogni giro gli aerei reggono più colpi', () => {
  const hp = (generazione, aspetto) => { const m = creaMondo({ seme: 4, seguito: { generazione } }); m.livello = { ...m.livello, scaletta: ['pazzo', 'asso', 'convoglio'].map((cosa) => ({ t: 0, quota: 'alta', cosa, x: 0 })) }; passo(m, FERMO, 1 / 60); return m.nemici.find((n) => n.aspetto === aspetto).hp; };
  for (const a of ['pazzo', 'asso', 'trasportatore']) assert.ok(hp(1, a) > hp(0, a), a);
  assert.ok(R.GENERAZIONI[1].hp > R.GENERAZIONI[0].hp);
});

test('l\'avviso del castello: grande, con la sirena, e dice sempre la cosa giusta', () => {
  const m = inAlto(); assert.equal(allarmeDi(m), null);
  finche(m, () => m.eventi.some((e) => e.tipo === 'allarme'));
  assert.match(allarmeDi(m).testo, /PREMI Z$/);
  finche(m, () => m.castello.aspetta !== null);
  const sirene = corri(m, 11).filter((e) => e.tipo === 'allarme').length;
  assert.equal(sirene, 2, 'la sirena insiste');
  assert.match(allarmeDi(m).testo, /PREMI Z +[34]$/);
  m.ufo.danni.applicati.push('scudo', 'quota'); assert.match(allarmeDi(m).testo, /BLOCCATA/); m.ufo.danni.applicati.length = 0;
  passo(m, Q, 1 / 60); assert.ok(m.castello.dentro); assert.equal(allarmeDi(m), null);
  const g = inAlto(); finche(g, () => g.castello.fatto); assert.equal(allarmeDi(g), null);
});

test('case e alberi: si rompe quello colpito, e poi torna com\'era', () => {
  const campo = (v) => ({ array: Float32Array.from(v), addUpdateRange() {}, clearUpdateRanges() {}, onUpload() {} });
  const punti = [], colori = []; for (const x of [0, 20]) for (let i = 0; i < 6; i++) { punti.push(x + i % 2, i % 3, 1); colori.push(1, 1, 1); }
  const madre = { visible: true, position: { z: -30 } }, rete = { visible: true, userData: {}, geometry: { attributes: { position: campo(punti), color: campo(colori) } } };
  const r = creaRovine(); r.aggiungi(rete, [{ tipo: 'casa', x: 0, z: 0, r: 2, h: 3, da: 0, a: 6 }, { tipo: 'albero', x: 20, z: 0, r: 2, h: 3, da: 6, a: 12 }], madre);
  const p = rete.geometry.attributes.position.array, c = rete.geometry.attributes.color.array;
  assert.equal(r.colpisci(0, -30, 5).length, 0, 'troppo in alto'); assert.equal(r.colpisci(10, -30).length, 0, 'in mezzo non c\'è niente');
  assert.deepEqual(r.colpisci(0.5, -30).map((q) => q.tipo), ['casa']);
  assert.ok(Math.max(p[4], p[7]) < 1.3 && c[0] < 0.6, 'crollata e bruciata');
  assert.deepEqual([...p.slice(18)], punti.slice(18), 'l\'albero accanto è intatto');
  assert.equal(r.colpisci(0.5, -30).length, 0, 'due volte no');
  r.ripristina(); assert.ok(c[0] < 0.6, 'finché si vede resta rotta');
  madre.visible = false; r.ripristina(); assert.deepEqual([...p], punti); assert.deepEqual([...c], colori);
});

test('ogni file del gioco porta la versione: il browser non può mescolare pezzi vecchi e nuovi', () => {
  const pagina = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), versione = readFileSync(new URL('../js/gioco.js', import.meta.url), 'utf8').match(/VERSIONE = '([^']+)'/)[1];
  const { imports } = JSON.parse(pagina.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
  for (const f of readdirSync(new URL('../js/', import.meta.url))) assert.equal(imports['./js/' + f], `./js/${f}?v=${versione}`, `${f}: lanciare strumenti/versione.py`);
  assert.ok(pagina.includes(`src="js/avvio.js?v=${versione}"`) && pagina.includes(`href="stile.css?v=${versione}"`));
});

// ---- Revisione indipendente (0.15.1) ----
test('scontro: si distingue da un proiettile; a navicella protetta si avvisa una volta e non c\'è danno', () => {
  const m = vuoto(); m.ufo.invulnerabile = 0; davanti(m);
  assert.deepEqual(corri(m, 1).filter((e) => e.tipo === 'colpito').map((e) => [e.danno, e.scontro]), [['scudo', true]]);
  const c = vuoto(); c.ufo.invulnerabile = 0; c.colpiNemici.push({ x: c.ufo.x, f: c.ufo.f, y: c.ufo.y, vx: 0, vf: 0 });
  passo(c, FERMO, 1 / 60); assert.equal(c.eventi.find((e) => e.tipo === 'colpito').scontro, false);
  const p = vuoto(); p.ufo.invulnerabile = 9; davanti(p);
  const ev = corri(p, 1); assert.equal(ev.filter((e) => e.tipo === 'parato').length, 1);
  assert.ok(!ev.some((e) => e.tipo === 'colpito') && p.ufo.danni.applicati.length === 0);
  const i = vuoto({ immortale: true }); i.ufo.invulnerabile = 0; davanti(i);
  assert.ok(!corri(i, 1).some((e) => e.tipo === 'colpito'), 'nella misura non si annunciano danni finti');
});

test('l\'arma danneggiata si ripara fra un giro e l\'altro', () => {
  const m = vuoto(); m.ufo.arma = 4; m.ufo.danni.applicati.push('scudo'); m.ufo.danni.daColpire = ['arma'];
  colpisciUfo(m); assert.equal(m.ufo.arma, 3); assert.equal(seguitoDi(m).arma, 4);
});

test('sulle rovine, risalire e riscendere riporta sul viale, non in mezzo ai grattacieli', () => {
  const m = inAlto(440); for (const p of m.castello.parti) p.giu = true;
  passo(m, Q, 1 / 60); finche(m, () => m.castello.dentro && m.ufo.riposoQuota <= 0);
  passo(m, Q, 1 / 60); assert.ok(!m.castello.dentro && !m.castello.fatto);
  finche(m, () => !m.ufo.passaggio && m.ufo.riposoQuota <= 0); passo(m, Q, 1 / 60);
  assert.ok(m.castello.dentro && !m.ufo.passaggio);
  finche(m, () => m.castello.fatto); corri(m, 2); assert.deepEqual([m.castello.dentro, m.ufo.quota], [false, 'alta']);
});

test('caduto il castello, mirino spento e i difensori se ne vanno senza sparare', () => {
  const m = finoAlleMura(davantiAlCastello()); for (const p of m.castello.parti.slice(0, 4)) p.giu = true;
  for (const x of [-4, 4]) davanti(m, { x: m.ufo.x + x, x0: x, f: 50, rotta: 'difesa', verso: x, velocita: 0, spara: 0.5, pausa: 1 });
  passo(m, FERMO, 1 / 60); assert.ok(m.castello.mira);
  const corpo = m.castello.parti.at(-1); corpo.hp = 1; spariSu(m, corpo); assert.ok(corpo.giu);
  assert.equal(m.castello.mira, null);
  assert.ok(!corri(m, 4).some((e) => e.tipo === 'sparoNemico')); assert.equal(m.nemici.length, 0);
});

test('sul viale le bombe non si sprecano: si resta con quelle che si hanno, e lo si dice', () => {
  const m = davantiAlCastello(); m.ufo.bombe = 5;
  passo(m, { ...FERMO, bomba: true }, 1 / 60);
  assert.deepEqual([m.ufo.bombe, m.bombe.length], [5, 0]); assert.ok(m.eventi.some((e) => e.tipo === 'comunicato' && /SPARANDO/.test(e.testo)));
});

test('la navicella esplosa non raccoglie le casse', () => {
  const m = vuoto(); m.ufo.esploso = 1; raccogli(m, 'bomba'); assert.deepEqual([m.ufo.bombe, m.raccolte.length], [0, 1]);
});

test('non si aggancia un bersaglio fuori dallo schermo', () => {
  const m = creaMondo({ seme: 1 }); m.base = 1e9; Object.assign(m.ufo, { quota: 'bassa', y: R.QUOTA_BASSA, f: 57, invulnerabile: 1e9 });
  const b = m.terra[0]; m.ufo.x = b.x; m.terra = [b];
  m.scorrimento = b.s - 95; passo(m, FERMO, 1 / 60); assert.equal(m.aggancio, null);
  m.scorrimento = b.s - 78; passo(m, FERMO, 1 / 60); assert.equal(m.aggancio, b);
});

test('finito il suo tempo, l\'asso risale e non spara più', () => {
  const m = scena('asso', { x: 10 }), n = m.nemici[0]; finche(m, () => n.resta <= 0);
  const da = n.f; let spari = 0;
  for (let i = 0; i < 60; i++) { passo(m, FERMO, 1 / 60); spari += m.eventi.filter((e) => e.tipo === 'sparoNemico').length; }
  assert.ok(n.f > da + 10, `da ${da} a ${n.f}`); assert.equal(spari, 0);
});

test('zona d\'urto: con le ali ben sovrapposte il danno c\'è, se si sfiorano appena no', () => {
  for (const [lato, danni] of [[3.4, 1], [-3.4, 1], [4.2, 0], [-4.2, 0]]) {
    const m = vuoto(); m.ufo.invulnerabile = 0; davanti(m, { x: m.ufo.x + lato, x0: m.ufo.x + lato, rotta: 'ferma', f: m.ufo.f + 3 });
    corri(m, 0.6); assert.equal(m.ufo.danni.applicati.length, danni, `di lato ${lato}`);
  }
});

// ---- Mezzi e piccioni (0.16.0) ----
const strade = (stormi = []) => creaVita({ strada: (s) => 23 + Math.sin(s / 76), quotaStrada: () => 0, viale: () => 0, citta: CITTA, tratto: { da: 752, a: 1143 }, stormi });
test('mezzi: pochi, fuori dalla città quelli di campagna, mai uno dentro l\'altro', () => {
  const v = strade(); let visti = 0;
  for (let i = 0; i < 258 * 60; i++) {
    const scorri = i / 60 * 5.5; v.aggiorna(scorri, { f: 22, bassa: i % 3000 > 1500 }, 1 / 60);
    if (i % 20) continue;
    const campagna = v.mezzi.filter((m) => m.via === 'campagna'); visti = Math.max(visti, campagna.length);
    assert.ok(campagna.length <= 10 && v.mezzi.length < 80);
    for (const t of ['auto', 'camion', 'bici']) assert.ok(v.mezzi.filter((m) => m.tipo === t && m.s > scorri - 6 && m.s < scorri + 300).length <= 40, `${t}: se ne disegnano 40`);
    for (const m of v.mezzi) assert.ok(Number.isFinite(m.x + m.s + m.y + m.gira));
    for (const m of campagna) assert.ok(m.s < CITTA.da - 4 || m.s > CITTA.a + 4, `campagna a ${m.s}`);
    for (const a of v.mezzi) for (const b of v.mezzi) if (a !== b && a.via === b.via && a.verso === b.verso && Math.abs(a.x - b.x) < 0.8) assert.ok(Math.abs(a.s - b.s) > 1.7, `${a.tipo} e ${b.tipo} a ${Math.abs(a.s - b.s)}`);
  }
  assert.ok(visti >= 7, 'la strada non è deserta');
  const fine = 257 * 5.5; assert.ok(v.mezzi.filter((m) => m.via === 'campagna' && m.s > fine && m.s < fine + 260).length >= 5, 'c\'è traffico anche alla fine');
});

test('sulla strada vera nessun mezzo finisce nel fossato del castello nemmeno chi accosta, e nessuno parcheggia in una casa', () => {
  const S = FERRARA.castello.s, contorno = (l) => Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2] / 10, l[i * 2 + 1] / 10 + S]);
  const dentro = (p, x, y) => { let si = false; p.forEach(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) si = !si; }); return si; };
  const acqua = contorno(FOSSATO[0]), muri = CASE.map(([, , c]) => contorno(c)).filter((c) => c.some(([x, s]) => Math.abs(x) < 50 && Math.abs(s - S) < 45)), META = { auto: [0.5, 1.05], camion: [0.67, 1.9], bici: [0.2, 0.6] };
  let accanto = 0;
  for (let seme = 1; seme <= 8; seme++) {
    const v = creaVita({ strada: () => 23, quotaStrada: () => 0, viale, citta: CITTA, tratto: TRATTO, stormi: [] }, seme);
    for (let i = 0; i < 60 * 40; i++) {
      v.aggiorna(900 + i * 0.07, { f: 22, bassa: true }, 1 / 60);
      if (i % 10) continue;
      for (const m of v.mezzi) if (m.via === 'viale' && Math.abs(m.s - S) < 42) {
        accanto++;
        for (const [a, b] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const [l, h] = META[m.tipo], dx = a * l, dz = b * h, x = m.x + dx * Math.cos(m.gira) + dz * Math.sin(m.gira), s = m.s + dx * Math.sin(m.gira) - dz * Math.cos(m.gira);
          assert.ok(!dentro(acqua, x, s), `${m.tipo} nell'acqua a ${x.toFixed(1)}, ${s.toFixed(1)}`);
          if (!m.fa && !m.incidente || !a) assert.ok(!muri.some((c) => dentro(c, x, s)), `${m.tipo} in una casa a ${x.toFixed(1)}, ${s.toFixed(1)}`);
        }
      }
    }
  }
  assert.ok(accanto > 500, `mezzi accanto al castello: ${accanto}`);
});

test('arriva la navicella bassa: chi scappa, chi accosta storto, chi viene tamponato; nessuno sbanda e le bici vanno dritte', () => {
  const visto = new Set(); let botte = 0, calme = 0;
  for (let seme = 1; seme <= 6; seme++) {
    const v = creaVita({ strada: () => 23, quotaStrada: () => 0, viale: () => 0, citta: CITTA, tratto: { da: 752, a: 1143 }, stormi: [] }, seme), largo = new Map();
    for (let i = 0; i < 60 * 60; i++) {
      const scorri = i < 2000 ? i * 0.09 : 700 + (i - 2000) * 0.16; v.aggiorna(scorri, { f: 22, bassa: true }, 1 / 60); botte += v.botte.splice(0).length;
      for (const m of v.mezzi) {
        if (m.fa) visto.add(m.fa);
        const lato = m.x * m.verso - (m.via === 'viale' ? 0 : 23 * m.verso), prima = largo.get(m) ?? lato; largo.set(m, lato);
        assert.ok(lato >= prima - 1e-9 && lato - prima < 0.08, `${m.tipo}: di lato ${lato - prima}`);  // si va solo verso il ciglio, e piano
        if (m.tipo === 'bici') assert.ok(m.storto === 0 && m.fuori === 0);
        if (m.fa === 'accosta' && m.v < 0.05 && m.da > 4) { assert.ok(m.storto > 0.25 && m.fuori > 0.3, 'parcheggiato male'); calme++; }
      }
    }
  }
  assert.deepEqual([...visto].sort(), ['accosta', 'fugge', 'inchioda', 'niente']);
  assert.ok(botte >= 6 && botte < 60 && calme > 0, `${botte} tamponamenti`);
  const c = strade(); for (let i = 0; i < 3600; i++) c.aggiorna(i * 0.09, { f: 22, bassa: false }, 1 / 60); assert.ok(c.botte.length === 0 && c.mezzi.every((m) => !m.fa), 'da lassù nessuno si spaventa');
});

test('un mezzo colpito salta una volta sola e resta lì', () => {
  const v = strade(); v.aggiorna(0, { f: 22, bassa: false }, 1 / 60);
  const m = v.mezzi[0]; assert.equal(v.colpisci(m.x, m.s, 1), m); assert.notEqual(v.colpisci(m.x, m.s, 1), m);
  const s = m.s; v.aggiorna(s - 50, { f: 22, bassa: true }, 1 / 60); assert.ok(m.rotto > 0 && m.s === s);
});

test('i piccioni stanno a terra, e si alzano quando la navicella bassa si avvicina', () => {
  const v = strade([{ s: 105, x: 0, quanti: 20, largo: 5, fuga: 40, gira: 9, alto: 9 }]), q = v.stormi[0];
  v.aggiorna(20, { f: 22, bassa: true }, 1 / 60); assert.ok(q.uccelli.every((b) => b.y < 0.3));
  assert.deepEqual(v.aggiorna(44, { f: 22, bassa: true }, 1 / 60), ['ali']);
  for (let i = 0; i < 240; i++) assert.deepEqual(v.aggiorna(44, { f: 22, bassa: true }, 1 / 60), [], 'il suono si fa una volta');
  assert.ok(q.uccelli.every((b) => b.y > 3 && Math.hypot(b.x, b.s - 105) < 16));
  const totale = Math.max(...STORMI.map((a) => STORMI.filter((b) => b.s >= a.s && b.s - a.s < 300).reduce((n, b) => n + b.quanti, 0))); assert.ok(totale <= 90, `${totale} insieme: se ne disegnano 90`);
});

// ---- Persone (0.23.0) ----
// una campagna finta: acqua oltre x 40, un fienile e un filare vicino a dove si lavora e si marcia
const OSTACOLI = [[26.5, 70, 1.2], [29, 96, 0.8], [3, 62, 1.5], [-3, 57, 1.5]], sgombro = (x, s) => x < 40 && Math.abs(x - 20) > 2.3 && OSTACOLI.every(([a, b, r]) => Math.hypot(a - x, b - s) > r);
const folla = (seme = 5, altro = {}) => creaPersone({ strada: () => 20, viale: (s) => Math.sin(s / 30) * 4, tratto: { da: 756, a: 962 }, piazza: { x: 0, s: 1009, lx: 17, ls: 15, quanti: 12 }, campi: [{ x: 0, s: 60 }, { x: -12, s: 75 }], marce: [{ s: 60, lato: 1, verso: 1 }], libero: sgombro, ...altro }, seme);
const vivi = (g, secondi, scorri, ogni) => { for (let i = 0; i < secondi * 60; i++) { g.aggiorna(scorri, 1 / 60); ogni?.(i); } };
const alPosto = (g) => { for (const p of g.gente) { assert.ok(Number.isFinite(p.x + p.s + p.gira + p.giu)); if (p.luogo === 'viale') { const o = (p.x - Math.sin(p.s / 30) * 4) * p.lato; assert.ok(GENTE.viale.some(([a, b]) => o > a - 1e-6 && o < b + 1e-6) && p.s >= 756 && p.s <= 962, `passante a ${o} dal centro`); } else assert.ok(sgombro(p.x, p.s), `${p.tipo} dentro un ostacolo a ${p.x}, ${p.s}`); if (p.luogo === 'piazza') assert.ok(Math.abs(p.x) <= 17 && Math.abs(p.s - 1009) <= 15); } };
test('persone: passeggiano, marciano e lavorano senza finire in strada, nei muri o nell\'acqua, nemmeno quando scappano', () => {
  for (const [scorri, x, s] of [[740, 0, 860], [740, 2, 1010], [0, 20, 66]]) {
    const g = folla(), prima = g.gente.map((p) => [p.x, p.s]), qui = (p) => p.s > scorri && p.s < scorri + (scorri ? 300 : 130);
    vivi(g, 8, scorri, (i) => i % 10 || alPosto(g)); assert.ok(g.gente.filter((p, i) => qui(p) && Math.hypot(p.x - prima[i][0], p.s - prima[i][1]) > 0.3).length > 8, 'si muovono');
    for (let n = 0; n < 12; n++) { g.spavento(x + (n % 5 - 2) * 4, s + (n * 7) % 41 - 20, 12, true); vivi(g, 1.5, scorri, (i) => i % 5 || alPosto(g)); }
  }
});
test('persone: vicino a uno scoppio dopo poco nessuno è più in piedi; chi è lontano non se ne accorge; poi si rialzano tutti', () => {
  for (const [scorri, x, s] of [[740, 5, 860], [740, 0, 1005], [0, 21, 58], [0, -4, 64]]) {
    const g = folla(), vicini = g.gente.filter((p) => Math.hypot(p.x - x, p.s - s) < 13), lontani = g.gente.filter((p) => Math.hypot(p.x - x, p.s - s) > 15), quanti = g.gente.length; assert.ok(vicini.length > 1);
    g.spavento(x, s, 13); const d0 = vicini.map((p) => Math.hypot(p.x - x, p.s - s)); vivi(g, 2.3, scorri);
    assert.ok(vicini.every((p) => p.fa === 'terra' && p.giu > 0.9), 'tutti a terra'); assert.ok(lontani.every((p) => p.fa === 'calma' && p.giu === 0));
    assert.ok(vicini.filter((p, i) => Math.hypot(p.x - x, p.s - s) > d0[i] + 0.5).length > vicini.length * 0.6, 'prima sono scappati via');
    for (let n = 0; n < 10; n++) { g.spavento(x, s, 30); vivi(g, 0.5, scorri); } assert.ok(vicini.every((p) => p.fa === 'terra'), 'finché si spara restano giù');
    vivi(g, 12, scorri); assert.ok(g.gente.every((p) => p.fa === 'calma' && p.giu === 0)); assert.equal(g.gente.length, quanti);
  }
});
test('persone: nessuno resta sotto uno scoppio, nemmeno chi era già a terra', () => {
  for (const scorri of [740, 0]) for (let seme = 1; seme <= 4; seme++) {
    const g = folla(seme), scelti = g.gente.filter((p) => p.s > scorri && p.s < scorri + 300).filter((p, i) => i % 7 === 0);
    for (const c of scelti) for (const gia of [false, true]) {
      if (gia) { g.spavento(c.x, c.s, 9); vivi(g, 1.9, scorri); }
      const x = c.x + 0.4, s = c.s - 0.3; g.spavento(x, s, 12, true); vivi(g, 0.5, scorri);
      for (const p of g.gente) assert.ok(Math.hypot(p.x - x, p.s - s) > 2.6, `${p.tipo} a ${Math.hypot(p.x - x, p.s - s).toFixed(1)} dallo scoppio`);
    }
  }
});
test('plotone: marcia in colonna, si disperde e poi si ricompone; davanti a un ostacolo si ferma', () => {
  const g = folla(), z = g.plotoni[0], s0 = z.s; vivi(g, 4, 0); assert.ok(z.s > s0 + 3.5, 'marcia');
  const inFila = () => z.uomini.every((p) => Math.abs(p.s - (z.s - z.verso * p.r * GENTE.passoRiga)) < 0.15 && Math.abs(p.x - 20 - GENTE.fila - p.k * GENTE.colonna) < 0.15); assert.ok(inFila());
  g.spavento(21, z.s, 15); vivi(g, 2, 0); assert.ok(!inFila(), 'si disperde'); const fermo = z.s; vivi(g, 1, 0); assert.equal(z.s, fermo, 'nessuno marcia da solo');
  vivi(g, 14, 0); assert.ok(z.s > fermo && inFila(), 'di nuovo in colonna'); assert.equal(z.uomini.length, 12);
  const b = folla(5, { libero: (x, s) => sgombro(x, s) && s < 75 }); vivi(b, 30, 0); assert.ok(b.plotoni[0].s < 75 && b.plotoni[0].uomini.every((p) => p.s < 75));
  const m = folla(5, { marce: [{ s: 60, lato: 1, verso: 1 }] }); assert.deepEqual([m.sulCiglio(55, 1), m.sulCiglio(55, -1), m.sulCiglio(90, 1)], [true, false, false]);
});
test('persone: chi si rialza, o scappa di nuovo mentre si alza, non striscia da sdraiato', () => {
  for (const ancora of [false, true]) {
    const g = folla(), z = g.plotoni[0]; g.spavento(21, z.s, 15); let prima = new Map(), alzati = 0;
    vivi(g, 14, 0, () => { for (const p of z.uomini) { const q = prima.get(p); if (q && q.giu > 0.55 && p.giu < q.giu) { alzati++; assert.ok(Math.hypot(p.x - q.x, p.s - q.s) < 1e-9, `${p.fa} da sdraiato`); } prima.set(p, { x: p.x, s: p.s, giu: p.giu }); } if (ancora && z.uomini.some((p) => p.fa === 'calma' && p.giu > 0.8)) g.spavento(21, z.s, 15); });
    assert.ok(alzati > 0);
  }
});
test('un mezzo spaventato non accosta dove marcia un plotone', () => {
  const accosta = (gente) => { let n = 0; for (let seme = 1; seme <= 6; seme++) { const v = creaVita({ strada: () => 23, quotaStrada: () => 0, viale: () => 0, citta: CITTA, tratto: { da: 752, a: 1143 }, stormi: [], gente }, seme); for (let i = 0; i < 1500; i++) v.aggiorna(i * 0.09, { f: 22, bassa: true }, 1 / 60); n += v.mezzi.filter((m) => m.via === 'campagna' && m.fa === 'accosta').length; } return n; };
  assert.ok(accosta(undefined) > 0); assert.equal(accosta(() => true), 0);
});

test('campanili: dove si passa stanno sotto la navicella, e suonano solo quelli che si possono raggiungere', () => {
  for (const c of CAMPANILI.posti) assert.ok(Math.abs(c.x) > R.CAMPO.xMax + 3 || c.h < R.QUOTA_BASSA - 0.9, `il campanile a ${c.x} è alto ${c.h}`);
  for (const c of CAMPANE) assert.ok(Math.abs(c.x) < R.CAMPO.xMax && (c.s < CITTA.da - 9 || c.s > CITTA.a + 9) && CAMPANILI.posti.some((p) => p.x === c.x && c.s % CAMPANILI.giro === p.s), `a ${c.s} la torre c'è davvero`);
  // dopo ogni sito, a pochi secondi: lì si è già in basso e si sa quante bombe avanzano
  assert.deepEqual(CAMPANE.map((c) => FERRARA.siti.some((q) => c.s - q.s > 10 && c.s - q.s < 45)), [true, true, true]); assert.equal(CAMPANE.length, FERRARA.siti.length);
});
const aCampana = (o = {}) => { const m = vuoto({ seme: 1, immortale: true }), c = m.campane[0]; m.scorrimento = c.s - 80; Object.assign(m.ufo, { quota: 'bassa', y: R.QUOTA_BASSA, x: c.x, bombe: 3, ...o }); return { m, c }; };
test('campane: da bassi martellano sempre più forte, a cadenza fissa, finché si passa oltre; da alti una sola eco; mai col boss', () => {
  const { m } = aCampana(), t = []; for (let i = 0; i < 22 * 60; i++) { passo(m, FERMO, 1 / 60); for (const e of m.eventi) if (e.tipo === 'rintocco') t.push([i / 60, e.vicino]); }
  const mezzo = t.findIndex((q, i) => i && t[i + 1]?.[1] < q[1]); assert.ok(t.length > 9 && t.every((q, i) => !i || Math.abs(q[0] - t[i - 1][0] - R.CAMPANE.cadenza) < 0.02), 'la cadenza non cambia mai'); assert.ok(t[mezzo][1] > 0.95 && t[0][1] < 0.1);
  assert.ok(t.at(-1)[0] < 17, `dopo si tace: ${t.at(-1)[0]}`);
  const su = aCampana({ quota: 'alta', y: R.QUOTA_ALTA }).m, ev = corri(su, 14); assert.deepEqual([ev.filter((e) => e.tipo === 'campaneLontane').length, ev.filter((e) => e.tipo === 'rintocco').length], [1, 0]);
  const b = aCampana().m; b.castello = { ...b.castello, dentro: false }; b.boss = { dentro: false, fase: 'attesa', parti: [], finito: false }; b.scorrimento = b.campane[0].s - b.ufo.f - 10; muoviCampane(b, 1, true, () => assert.fail('col boss tace')); let suona = 0; muoviCampane(b, 1, false, () => suona++); assert.equal(suona, 1);
});
test('campane: effetto Doppler: acute andandoci incontro, gravi appena passate, e la nota cala mentre suona', () => {
  const senti = (lato) => { const { m, c } = aCampana(), t = []; for (let i = 0; i < 18 * 60; i++) { m.ufo.x = c.x + lato; passo(m, FERMO, 1 / 60); for (const e of m.eventi) if (e.tipo === 'rintocco') t.push({ d: c.f - m.ufo.f, tono: e.tono, poi: e.poi }); } return t; };
  const t = senti(0), prima = t.filter((e) => e.d > 20), dopo = t.filter((e) => e.d < -15); assert.ok(prima.length > 3 && dopo.length > 1);
  assert.ok(prima.every((e) => e.tono > 1.04) && dopo.every((e) => e.tono < 0.965)); assert.ok(t.every((e, i) => e.poi < e.tono && (!i || e.tono < t[i - 1].tono)), 'cala sempre');
  const vicino = (q) => Math.max(...q.filter((e) => Math.abs(e.d) < 4).map((e) => e.tono - e.poi)); assert.ok(vicino(senti(15)) < vicino(t), 'di lato è più dolce');
});
test('campane: una bomba le zittisce, dà punti e offende la Terra; non è un obiettivo e non ruba la bomba a un radar', () => {
  const { m, c } = aCampana(); while (m.aggancio !== c) passo(m, FERMO, 1 / 60); const prima = allertaDi(m), punti = m.punti; passo(m, { ...FERMO, bomba: true }, 1 / 60); const ev = corri(m, 2.5);
  assert.ok(c.distrutto && ev.some((e) => e.tipo === 'distrutto' && e.cosa === 'campanile')); const dopo = ev.slice(ev.findIndex((e) => e.tipo === 'distrutto')); assert.ok(!dopo.some((e) => e.tipo === 'rintocco'), 'silenzio');
  assert.deepEqual([m.punti - punti, allertaDi(m) - prima, m.bersagli, m.attiOstili, m.campanili], [R.CAMPANE.punti, R.OFFESE.campanile, 0, 1, 1]);
  const g = aCampana(); while (g.m.aggancio !== g.c || g.c.f - g.m.ufo.f > 20) passo(g.m, FERMO, 1 / 60); g.m.terra.push({ id: 999, tipo: 'radar', x: g.c.x, s: g.m.scorrimento + g.m.ufo.f + 40, f: g.m.ufo.f + 40, y: 0, distrutto: false, punti: 1 }); passo(g.m, FERMO, 1 / 60); assert.equal(g.m.aggancio.tipo, 'radar');
});

// ---- Palloni di sbarramento (0.17.0) ----
const conPalloni = (posti, scorri = 0) => { const m = vuoto({ livello: { ...VUOTO, palloni: posti } }); m.scorrimento = scorri; m.ufo.invulnerabile = 0; passo(m, FERMO, 1 / 60); return m; };
test('campane: si colpiscono anche a occhio, se la bomba cade vicino; il pilota automatico non ci spreca bombe', () => {
  const tira = (lato) => { const { m, c } = aCampana(); m.ufo.x = c.x + lato; m.scorrimento = c.s - m.ufo.f - 26 - R.VELOCITA_TERRENO * 0.02; passo(m, FERMO, 1 / 60); assert.equal(m.aggancio, null); m.ufo.x = c.x + lato; passo(m, { ...FERMO, bomba: true }, 1 / 60); corri(m, 2.5); return c.distrutto; };
  const cade = [0, 1, 2, 3, 4, 5, 6].map((i) => tira(3.42 + i)); assert.ok(cade[0], 'a 3,42 di lato cade'); assert.ok(!cade.slice(1).includes(true), 'più in là no');
  const { m, c } = aCampana(); while (m.aggancio !== c) passo(m, FERMO, 1 / 60); assert.equal(creaPilota()(m, 1 / 60).bomba, false); c.tipo = 'radar'; assert.equal(creaPilota()(m, 1 / 60).bomba, true);
});
test('palloni: il cavo toccato fa un danno solo, si riconosce e si spezza; a lato si passa', () => {
  for (const quota of ['alta', 'bassa']) for (const [lato, danni] of [[0, 1], [1, 1], [-1, 1], [4, 0], [-4, 0]]) {
    const m = conPalloni([[lato, 30]]); Object.assign(m.ufo, { quota, y: quota === 'alta' ? R.QUOTA_ALTA : R.QUOTA_BASSA });
    const ev = corri(m, 5); assert.equal(m.ufo.danni.applicati.length, danni, `${quota}, di lato ${lato}`);
    if (danni) { assert.equal(ev.filter((e) => e.tipo === 'colpito' && e.scontro === 'cavo').length, 1); assert.ok(!m.palloni.some((p) => !p.stato)); }
    assert.equal(m.attiOstili, 0, 'un cavo toccato non è un atto ostile');
  }
  const m = conPalloni([[0, 30]]); m.ufo.invulnerabile = 9; assert.ok(corri(m, 3).some((e) => e.tipo === 'parato')); assert.equal(m.ufo.danni.applicati.length, 0);
});

test('palloni: il secondo colpo incendia, 150 punti, e il cavo non taglia più; da quota bassa non si colpiscono', () => {
  const colpo = (m, y = R.QUOTA_ALTA) => { const p = m.palloni[0]; m.colpi.push({ x: p.x + p.vento, f: p.f * R.PALLONE.scarto, y, vx: 0, vf: 0, danno: 1 }); passo(m, FERMO, 1 / 60); return m.eventi.map((e) => e.tipo); };
  const m = conPalloni([[0, 45]]);
  assert.ok(colpo(m).includes('ammaccato')); assert.equal(m.palloni[0].stato, null);
  assert.ok(colpo(m).includes('pallone')); assert.deepEqual([m.palloni[0].stato, m.punti, m.attiOstili, m.abbattuti, m.danni.pallone], ['brucia', 150, 2, 0, 1]);
  corri(m, 6); assert.deepEqual([m.ufo.danni.applicati.length, m.palloni.length], [0, 0]);
  const b = conPalloni([[0, 45]]); b.ufo.y = R.QUOTA_BASSA; colpo(b, R.QUOTA_BASSA); assert.equal(b.palloni[0].hp, R.PALLONE.hp);
  const lontano = conPalloni([[0, 75]]); colpo(lontano); assert.equal(lontano.palloni[0].hp, R.PALLONE.hp, 'fuori dallo schermo non si colpisce');
});

test('palloni: avviso una volta, prima del primo cavo; fra un cavo e l\'altro si passa; arrivano dopo l\'antenna e prima della fine', () => {
  const P = FERRARA.palloni, m = conPalloni(P, P[0][1] - 90); m.immortale = true;
  const ev = corri(m, 20); assert.equal(ev.filter((e) => e.tipo === 'comunicato' && e.testo.includes('CAVI')).length, 1);
  for (const [, s] of P) {  // in ogni fila, almeno un varco largo il doppio della navicella
    const xs = [-R.CAMPO.xMax - 2, ...P.filter((q) => Math.abs(q[1] - s) < 4).map((q) => q[0]).sort((a, b) => a - b), R.CAMPO.xMax + 2];
    assert.ok(Math.max(...xs.slice(1).map((x, i) => x - xs[i])) > 14, `fila ${s}`);
  }
  const antenna = Math.max(...FERRARA.siti.map((q) => q.s)); assert.ok(Math.min(...P.map((q) => q[1])) > antenna + 100);
  assert.ok(Math.max(...P.map((q) => q[1])) - R.CAMPO.fMin < FERRARA.durata * R.VELOCITA_TERRENO, 'passano tutti prima della fine');
});

// ---- Il boss di Ferrara (0.18.0), duello a passaggi (0.19.0) ----
const duello = (obiettivi = {}, stato = {}) => { const m = creaMondo({ seme: 4 }); portaAlBoss(m, obiettivi); Object.assign(m.ufo, { invulnerabile: 1e9, rinata: true }); finche(m, () => m.boss?.fase === 'combatte'); Object.assign(m, stato); return m; };
const parte = (m, nome) => m.boss.parti.find((p) => p.nome === nome);
// si va fino al momento in cui quella parte è scoperta: le armi in carica, il reattore nel sorpasso
const finoA = (m, passo_, f) => finche(m, () => m.boss.fase !== 'combatte' || (m.boss.passo === passo_ && (passo_ === 'carica' ? m.boss.f < f : m.boss.f > f)));
const scopri = (m, nome) => (nome === 'reattore' || parte(m, nome).dietro ? finoA(m, 'sorpasso', 36) : finoA(m, 'carica', 95));
const spariA = (m, nome, n = 1, danno = 1) => { for (let i = 0; i < n; i++) { const p = parte(m, nome); p.quando = -9;  // ogni colpo vale come una raffica a sé
  m.colpi.push({ x: p.x, f: p.f, y: p.y, vx: 0, vf: 0, danno }); passo(m, FERMO, 1 / 60); } };
const abbattiBoss = (m) => { scopri(m, 'reattore'); for (let i = 0; i < 200 && !parte(m, 'reattore').giu; i++) spariA(m, 'reattore'); };

test('boss: arriva finita la scaletta, lo schermo si sgombra e chi è in basso risale, anche con la quota bloccata', () => {
  const m = creaMondo({ seme: 2, immortale: true }); portaAlBoss(m);
  Object.assign(m.ufo, { quota: 'bassa', y: R.QUOTA_BASSA, x: 27, bombe: 0 }); m.ufo.danni.applicati = ['scudo', 'quota'];
  m.colpiNemici.push({ x: 0, f: 60, y: 8, vx: 0, vf: 0 }); m.raccolte.push({ tipo: 'bomba', x: 9, f: 60, y: 8, t: 0 });
  davanti(m, { x: 24, f: 40, y: R.QUOTA_ALTA }); passo(m, FERMO, 1 / 60); assert.ok(!m.eventi.some((e) => e.testo?.includes('SCENDI'))); assert.equal(m.nemici[0].lato, -1, 'scappa dalla parte opposta alla navicella'); assert.ok(m.boss && m.eventi.some((e) => e.tipo === 'allarme')); assert.deepEqual([m.colpiNemici.length, m.raccolte.length, m.ufo.bombe], [0, 0, 1]);
  let x = m.ufo.x; finche(m, () => { const salto = Math.abs(m.ufo.x - x); x = m.ufo.x; assert.ok(salto < 0.6, 'niente scatti di lato'); return m.boss.fase === 'combatte'; });
  assert.ok(m.boss.dentro && m.ufo.quota === 'alta' && Math.abs(m.ufo.x) <= R.BOSS.campo.xMax && !m.finita);
  assert.equal(m.nemici.length, 0); corri(m, 10); assert.equal(m.nemici.length, 0, 'è un duello: nessun altro');
  m.ufo.danni.applicati = []; m.ufo.riposoQuota = 0; passo(m, Q, 1 / 60); assert.equal(m.ufo.passaggio, null, 'col boss Z non fa scendere');
});

test('boss: il colpo sul reattore è segnalato come tale, quello sulle altre parti no', () => {
  for (const nome of ['reattore', 'cannone']) {
    const m = duello(), visti = []; scopri(m, nome);
    for (let i = 0; i < 5; i++) { spariA(m, nome); visti.push(...m.eventi.filter((e) => e.tipo === 'ammaccato')); }
    assert.ok(visti.length && visti.every((e) => e.nucleo === (nome === 'reattore')), nome + JSON.stringify(visti));
  }
});
test('boss: il reattore è riparato quando ci viene addosso, scoperto quando ci supera; abbattuto, il livello finisce', () => {
  const m = duello(), r = parte(m, 'reattore'), c = parte(m, 'cannone');
  finoA(m, 'carica', 95); spariA(m, 'reattore', 5); assert.equal(r.hp, r.tutti, 'di fronte il muso lo ripara'); m.colpi = [];
  spariA(m, 'cannone', c.tutti - 1); assert.equal(c.giu, false); spariA(m, 'cannone'); assert.equal(c.giu, true);
  scopri(m, 'reattore'); spariA(m, 'reattore', r.tutti - 1); assert.equal(m.boss.fase, 'combatte'); m.colpiNemici.push({ x: 0, f: 50, y: 35, vx: 0, vy: 0, vf: 0 }); spariA(m, 'reattore'); assert.equal(m.colpiNemici.length, 0, 'i suoi colpi spariscono con lui');
  assert.ok(m.boss.fase === 'cade' && m.eventi.some((e) => e.tipo === 'bossCade')); assert.equal(m.punti, c.punti + r.punti);
  m.ufo.invulnerabile = 0; const ev = corri(m, R.BOSS.dopo + 4); assert.deepEqual([m.finita, m.esito, ev.filter((e) => e.tipo === 'colpito').length], [true, 'compiuta', 0]);
});

test('boss: carica, dietro, sorpasso, virata e di nuovo carica; non salta mai in vista e guarda dove va', () => {
  const m = duello(), visti = []; let p = { ...m.boss };
  for (let i = 0; i < 40 * 60; i++) { passo(m, FERMO, 1 / 60); const b = m.boss;
    if (visti.at(-1) !== b.passo) visti.push(b.passo);
    if (b.passo !== 'dietro' && p.passo !== 'dietro') { assert.ok(Math.hypot(b.x - p.x, b.y - p.y, b.f - p.f) < 1.2, `salto in ${b.passo}`); assert.ok(Math.abs(Math.cos(b.giro) - Math.cos(p.giro)) < 0.1, `giravolta in ${b.passo}`);
      if (Math.abs(b.vf) > 5) assert.ok(b.vf * Math.cos(b.giro) > 0, `va all'indietro in ${b.passo}`); }
    p = { ...b }; }
  assert.deepEqual(visti.slice(0, 6), ['carica', 'dietro', 'sorpasso', 'virata', 'carica', 'dietro']);
});

test('boss: chi non si scansa si scontra, un danno solo a passaggio e si ammacca anche lui; in su o in giù si passa', () => {
  const urti = (y) => { const m = duello(); parte(m, 'cannone').giu = true; for (const n of ['sinistro', 'destro']) parte(m, n).giu = true; let n = 0;
    while (m.boss.passo === 'carica') { if (m.boss.f < 84) m.ufo.y = y(m); Object.assign(m.ufo, { invulnerabile: 0, rinata: false }); passo(m, FERMO, 1 / 60); n += m.eventi.filter((e) => e.tipo === 'colpito' && e.scontro === 'boss').length; } return [n, parte(m, 'reattore').tutti - parte(m, 'reattore').hp, m.attiOstili]; };
  assert.deepEqual(urti((m) => m.boss.y), [1, R.BOSS.urto, 0]); assert.deepEqual(urti(() => R.BOSS.campo.yMax), [0, 0, 0]); assert.deepEqual(urti(() => R.BOSS.campo.yMin), [0, 0, 0]);
});

test('boss: in carica insegue fino a metà strada, poi tira dritto e c\'è il tempo di scansarsi', () => {
  const m = duello(); let quando = 0, t = 0; m.ufo.x = 12; finoA(m, 'carica', R.BOSS.carica.fissa); assert.ok(Math.abs(m.boss.x - 12) < 3, `ha inseguito fino a ${m.boss.x}`);
  const x = m.boss.x; m.ufo.x = -18; while (m.boss.f > m.ufo.f) { passo(m, FERMO, 1 / 60); t += 1 / 60; } assert.ok(Math.abs(m.boss.x - x) < 3 && t > 1.5, `${m.boss.x} dopo ${t}`);
  for (const dove of [-14, 14]) { const g = duello(); g.ufo.x = dove; finche(g, () => g.boss.giri === 2); finoA(g, 'carica', R.BOSS.carica.fissa); assert.ok(Math.abs(g.boss.x - dove) < 3, `al secondo giro, con noi a ${dove}, passa a ${g.boss.x}`); }
  const s = duello({ radar: 3 }); s.ufo.x = 12; finoA(s, 'carica', R.BOSS.carica.fissa); assert.ok(s.boss.x > 2 && s.boss.x < 9, `senza radar insegue, ma piano: ${s.boss.x}`);
});

test('boss: un proiettile preso poco prima non fa passare attraverso l\'aereo; chi è appena tornato invece è protetto', () => {
  const dove = (stato) => { const m = duello(); finoA(m, 'carica', 50); m.colpiNemici = []; Object.assign(m.ufo, stato); m.ufo.y = m.boss.y; let f = null; while (m.boss.passo === 'carica') { m.ufo.y = m.boss.y; m.colpiNemici = []; passo(m, FERMO, 1 / 60); if (m.eventi.some((e) => e.scontro)) f = m.boss.f; } return f; };
  const f = dove({ invulnerabile: 1.5, rinata: false }); assert.ok(f > R.BOSS.campo.f + 8, `scontro col boss a ${f}: deve essere il muso`); assert.equal(dove({ invulnerabile: 3, rinata: true }), null);
  const v = duello(); Object.assign(v.ufo, { invulnerabile: 0, rinata: false, vite: 1 }); v.ufo.danni.applicati = ['scudo', 'stabilizzatori', 'motore', 'arma', 'quota']; v.ufo.y = 35; while (!v.finita) { v.colpiNemici = []; passo(v, FERMO, 1 / 60); }
  assert.equal(v.esito, 'perduta'); const qui = v.boss.f; for (let i = 0; i < 60; i++) passo(v, FERMO, 1 / 60); assert.ok(v.boss.f < qui - 25, 'a partita persa il boss tira dritto, non resta appeso');
});

test('boss: abbattuto non si ferma di colpo', () => {
  const m = duello(); scopri(m, 'reattore'); const r = parte(m, 'reattore'); r.hp = 1; const prima = { vy: m.boss.vy, vf: m.boss.vf }; spariA(m, 'reattore'); passo(m, FERMO, 1 / 60); assert.equal(m.boss.fase, 'cade');
  assert.ok(Math.abs(m.boss.vf - prima.vf) < 3 && Math.abs(m.boss.vy - prima.vy) < 3, `${JSON.stringify(prima)} poi ${m.boss.vf} ${m.boss.vy}`);
});

test('boss: una raffica forte toglie al massimo 3, e il cannone abbattuto ripara la navicella', () => {
  const m = duello(); scopri(m, 'cannone'); const c = parte(m, 'cannone'); m.ufo.danni.applicati = ['scudo'];
  for (const dx of [-1, 0, 1]) m.colpi.push({ x: c.x + dx, f: c.f, y: c.y, vx: 0, vf: 0, danno: 2 }); passo(m, FERMO, 1 / 60); assert.equal(c.tutti - c.hp, 3);
  spariA(m, 'cannone', 20, 2); assert.equal(m.ufo.danni.applicati.length, 0);
});

test('boss: antenna distrutta, tutte le parti il 30% più fragili', () => {
  const hp = (o) => duello(o).boss.parti.map((p) => p.tutti), sano = hp({});
  assert.deepEqual(hp({ antenna: 3 }), sano.map((h) => Math.round(h * 0.7))); assert.deepEqual(hp({ antenna: 2 }), sano); assert.deepEqual(hp({ deposito: 4, radar: 4 }), sano);
});

test('boss: col radar mira e avvisa, senza spara più piano e sbaglia', () => {
  const tiri = (o) => { const m = duello(o, { attiOstili: 1 }); m.boss.parti.forEach((p) => { if (p.nome !== 'cannone' && p.nome !== 'reattore') p.giu = true; }); let n = 0, vicini = 0, avvisi = 0;
    for (let i = 0; i < 150 * 60; i++) { m.ufo.x = 15; const punta = parte(m, 'cannone').punta; passo(m, FERMO, 1 / 60); if (!m.eventi.some((e) => e.tipo === 'sparoNemico')) continue;
      n++; avvisi += punta; assert.ok(m.boss.passo === 'carica' && m.boss.f > R.BOSS.spara.a, 'spara solo venendoci addosso, e da lontano');
      const c = m.colpiNemici.at(-2), t = (c.f - m.ufo.f) / R.BOSS.colpo; assert.ok(t > 0.7, 'c\'è il tempo di schivare'); if (Math.abs(c.x + c.vx * t - 15) < 1.5 && Math.abs(c.y + c.vy * t - m.ufo.y) < 1.5) vicini++; } return { n, vicini, avvisi }; };
  const con = tiri({}), senza = tiri({ radar: 3 });
  assert.ok(con.n > 10 && con.vicini === con.n && con.avvisi === con.n, JSON.stringify(con)); assert.ok(senza.vicini <= senza.n * 0.35 && senza.avvisi === 0, JSON.stringify(senza));
  assert.ok(con.n >= senza.n * 1.2, `${con.n} contro ${senza.n}`);
});

test('boss: chi non ha mai sparato lo vede ritirarsi dopo 3 minuti, mentre si allontana; un solo atto ostile e resta', () => {
  const m = duello(); let t = 0; while (m.boss.fase === 'combatte' && t < 400) { m.colpiNemici.push({ x: 0, f: 60, y: 35, vx: 0, vy: 0, vf: 0 }); passo(m, FERMO, 1 / 60); t += 1 / 60; }
  assert.ok(t >= 180 && t < 180 + 20 && m.boss.fase === 'ritira', `${t}`); assert.equal(m.colpiNemici.length, 0, 'e non lascia colpi in volo'); assert.ok(Math.cos(m.boss.giro) > 0.9 && m.boss.f > 60, 'se ne va di spalle'); corri(m, 8); assert.equal(m.esito, 'compiuta'); assert.equal(m.attiOstili, 0);
  const n = duello(); corri(n, 100); scopri(n, 'cannone'); spariA(n, 'cannone'); corri(n, 400); assert.equal(n.boss.fase, 'combatte', 'resta finché uno dei due muore');
});

test('boss: il mirino prende la parte in linea e i colpi sparati ci arrivano', () => {
  for (const nome of ['cannone', 'sinistro', 'destro', 'reattore', 'torretta sinistra', 'torretta destra', 'razzi sinistri', 'razzi destri']) {
    const m = duello(); scopri(m, nome); const p = parte(m, nome), c = { ...FERMO, fuoco: true };
    for (let i = 0; i < 105 && !p.giu; i++) { m.ufo.x = p.x; passo(m, c, 1 / 60); if (i === 20) assert.equal(m.boss.mira, p); } assert.ok(p.hp < p.tutti - 2 || p.giu, `${nome}: ${p.hp}`);
  }
});

test('boss: all\'arrivo lo schermo dice che cosa gli manca, e poi quanto resiste', () => {
  const arriva = (o) => { const m = creaMondo({ seme: 4 }); portaAlBoss(m, o); finche(m, () => m.boss?.fase === 'arriva'); return avvisoBoss(m).testo; };
  assert.match(arriva({}), /COMPLETO/); assert.equal(arriva({ radar: 3 }), 'MIRA MALE'); assert.equal(arriva({ antenna: 4 }), 'CORAZZA A PEZZI'); assert.equal(arriva({ radar: 3, deposito: 3, antenna: 3 }), 'MIRA MALE\nPOCHE MUNIZIONI\nCORAZZA A PEZZI');
  const m = duello(); scopri(m, 'cannone'); assert.equal(avvisoBoss(m), null); assert.match(statoBoss(m), /^SI RITIRA FRA 2:5/); spariA(m, 'cannone'); assert.match(statoBoss(m), /^CANNONE ■/);
  abbattiBoss(m); assert.equal(statoBoss(m), '');
});

test('boss: l\'ordine sullo schermo dice sempre che cosa fare, e «spara» solo a ciò che si può colpire', () => {
  const m = duello(), visti = [], nomi = { 'SPARA AL CANNONE': 'cannone', 'SPARA AL REATTORE ROSSO': 'reattore' };
  for (let i = 0; i < 60 * 45 && m.boss.giri < 3; i++) {
    const g = bersaglioBoss(m); if (g) m.ufo.x = g.x; passo(m, FERMO, 1 / 60); const o = ordineBoss(m), p = bersaglioBoss(m); assert.ok(o, `niente ordine in ${m.boss.passo}`); if (o.tipo !== 'allinea' && o.testo !== 'SPARA: SEI A SEGNO' && visti.at(-1) !== o.testo) visti.push(o.testo);
    if (o.tipo === 'spara') assert.ok(m.boss.mira && daColpire(m.boss).includes(p) && (!nomi[o.testo] || m.boss.mira.nome === nomi[o.testo]), o.testo); if (o.tipo === 'allinea') assert.ok(!m.boss.mira && p); if (p) assert.ok(!p.giu);
    if (m.boss.passo === 'carica' && m.boss.f < 80 && m.boss.f > m.ufo.f) assert.equal(o.tipo, 'schiva');
  }
  assert.deepEqual(visti.slice(0, 6), ['SPARA AL CANNONE', 'SCHIVA!', 'ASPETTA: STA PASSANDO', 'SPARA AL REATTORE ROSSO', 'RAZZI: ABBATTILI O SCHIVALI', 'SPARA AL CANNONE']);
  const r = duello(); finoA(r, 'virata', -99); r.boss.lanci = []; r.colpiNemici = []; assert.equal(ordineBoss(r).testo, 'STA TORNANDO');
  parte(m, 'cannone').giu = true; finoA(m, 'virata', -99); finoA(m, 'carica', 130); m.ufo.x = 21; passo(m, FERMO, 1 / 60); assert.equal(ordineBoss(m).testo, 'ALLINEATI AI CANNONCINI'); assert.ok(Math.abs(bersaglioBoss(m).x) < 24, 'un pezzo che si può raggiungere'); m.ufo.x = bersaglioBoss(m).x; passo(m, FERMO, 1 / 60); assert.equal(ordineBoss(m).testo, 'SPARA AI CANNONCINI');
  parte(m, 'sinistro').giu = parte(m, 'destro').giu = true; assert.equal(ordineBoss(m).tipo, 'schiva'); assert.equal(bersaglioBoss(m), null);
  const v = duello(); abbattiBoss(v); assert.equal(ordineBoss(v), null);
});
test('palloni: chi vola basso legge un avviso suo, e chi cambia quota li legge tutti e due, una volta', () => {
  const testi = (m, s) => corri(m, s).filter((e) => e.testo?.startsWith('PALLONI')).map((e) => e.testo), P = FERRARA.palloni, nuovo = (quota) => { const m = conPalloni(P, P[0][1] - 90); m.immortale = true; Object.assign(m.ufo, { quota, y: quota === 'alta' ? R.QUOTA_ALTA : R.QUOTA_BASSA }); return m; };
  const b = nuovo('bassa'); assert.deepEqual(testi(b, 5), ['PALLONI SOPRA DI TE: SCHIVA I CAVI']); Object.assign(b.ufo, { quota: 'alta', y: R.QUOTA_ALTA }); const su = testi(b, 4); assert.equal(su.length, 1); assert.match(su[0], /BRUCIA/);
  Object.assign(b.ufo, { quota: 'bassa', y: R.QUOTA_BASSA }); assert.deepEqual(testi(b, 2), []);
});
test('boss: cerchio rosso acceso, il colpo arriva lì, anche mentre ci si sposta; a cerchio spento va dritto', () => {
  for (const arma of [1, 2, 3, 5]) for (const [seme, largo] of [[1, 12], [2, 18]]) {
    const m = duello({}, { immortale: true }), vivi = new Map(); m.ufo.arma = arma; let presi = 0, persi = 0, spenti = 0;
    for (let i = 0; i < 60 * 40; i++) {
      for (const p of m.boss.parti) p.hp = 99; const w = Math.sin(i / 50 + seme) * largo, mira = m.boss.mira, prima = new Set(m.colpi);
      passo(m, { ...FERMO, fuoco: true, dx: Math.abs(w - m.ufo.x) > 1 ? Math.sign(w - m.ufo.x) : 0 }, 1 / 60);
      for (const c of m.colpi) if (!prima.has(c) && !mira) { assert.ok(!c.su); spenti++; }
      for (const c of m.colpi) if (!prima.has(c) && c.su) { assert.equal(c.su, mira); if (!mira.razzo) vivi.set(c, mira); }
      for (const [c] of vivi) if (!m.colpi.includes(c)) { c.usato ? presi++ : persi++; vivi.delete(c); }
    }
    assert.ok(presi > 40 && spenti > 0, `${presi} a segno`); assert.equal(persi, 0, `arma ${arma}: ${persi} colpi persi su ${presi + persi}`);
  }
});
test('boss: un\'arma più alta non è mai più debole', () => {
  const tempi = [1, 2, 3, 4, 5].map((arma) => { const m = duello({}, { immortale: true }), p = parte(m, 'reattore'); m.ufo.arma = arma; let t = 0; while (!p.giu && t < 199) { m.ufo.x = p.x; passo(m, { ...FERMO, fuoco: true }, 1 / 60); t += 1 / 60; } return t; });
  for (let i = 1; i < 5; i++) assert.ok(tempi[i] <= tempi[i - 1] + 0.6, tempi.map((t) => t.toFixed(1)).join(' ')); assert.ok(tempi[4] > 30, 'e con l\'arma 5 non cade al primo passaggio');
});

test('boss: il ventaglio resta aperto: il centro va al reattore, i laterali prendono le torrette; l\'arma 5 è forte ma stretta', () => {
  const prova = (arma) => { const m = duello({}, { immortale: true }); m.ufo.arma = arma; finoA(m, 'sorpasso', 36); let apre = 0; while (m.boss.passo === 'sorpasso') { m.ufo.x = m.boss.x; const n = m.colpi.length, mira = m.boss.mira; passo(m, { ...FERMO, fuoco: true }, 1 / 60); if (mira && m.boss.mira && m.colpi.length > n) { assert.ok(m.colpi.slice(n).every((c) => c.vy), 'tutti i colpi vanno alla sua altezza'); const vx = m.colpi.slice(n).map((c) => c.vx); apre = Math.max(apre, Math.max(...vx) - Math.min(...vx)); } }
    const perso = (n) => parte(m, n).tutti - parte(m, n).hp; return { apre, torrette: perso('torretta sinistra') + perso('torretta destra'), reattore: perso('reattore') }; };
  const tre = prova(3), quattro = prova(4), cinque = prova(5), dice = JSON.stringify({ tre, quattro, cinque });
  for (const q of [tre, quattro]) assert.ok(q.apre > 20 && q.torrette > 0 && q.reattore > 10, dice); assert.ok(cinque.apre < 1 && cinque.torrette === 0 && cinque.reattore > tre.reattore, dice);
});

test('boss: abbattuto si schianta a terra una volta, ben prima della fine', () => {
  const m = duello(); abbattiBoss(m); const ev = []; let quando = 0, t = 0; assert.equal(m.boss.fase, 'cade'); while (!m.finita && t < 20) { passo(m, FERMO, 1 / 60); t += 1 / 60; if (m.eventi.some((e) => e.tipo === 'bossTerra')) quando = t; ev.push(...m.eventi); assert.ok(m.boss.y > 0); }
  assert.equal(ev.filter((e) => e.tipo === 'bossTerra').length, 1); assert.ok(quando > 2 && t - quando > 2);
});

// quanto spara ogni arma in un giro intero, da quando carica a quando ricomincia
const giroDiTiri = (o) => { const m = duello(o, { attiOstili: 1 }), n = { davanti: 0, dietro: 0, razzi: 0 }; for (let i = 0; i < 90 * 60 && m.boss.giri < 4; i++) { passo(m, FERMO, 1 / 60); const q = { carica: 'davanti', sorpasso: 'dietro' }[m.boss.passo]; for (const e of m.eventi) { if (e.tipo === 'sparoNemico') n[q]++; if (e.tipo === 'razzo') n.razzi++; } } return n; };
test('boss: depotenziato, mai disarmato: coi bersagli distrutti ogni arma spara meno ma spara ancora', () => {
  const sano = giroDiTiri({}), senza = giroDiTiri({ deposito: 3 }), tutto = giroDiTiri({ radar: 4, deposito: 4, antenna: 4 }), dice = JSON.stringify({ sano, senza, tutto });
  assert.ok(sano.razzi === 12 && senza.razzi === 6, dice); assert.ok(senza.dietro < sano.dietro && senza.davanti < sano.davanti, dice); assert.ok(tutto.davanti < senza.davanti && tutto.davanti >= 12 && tutto.dietro >= 9 && tutto.razzi === 6, dice);
  const due = giroDiTiri({ deposito: 2 }); assert.deepEqual(due, sano, 'due su quattro non bastano');
});
test('boss: le torrette sparano solo dopo averci superato, mirano e lasciano il tempo di scansarsi', () => {
  const m = duello({}, { attiOstili: 1 }); let n = 0; while (m.boss.passo !== 'sorpasso') passo(m, FERMO, 1 / 60); m.colpiNemici = []; m.ufo.x = 9;
  while (m.boss.passo === 'sorpasso') { passo(m, FERMO, 1 / 60); if (!m.eventi.some((e) => e.tipo === 'sparoNemico')) continue; n++; const c = m.colpiNemici.at(-1), t = (c.f - m.ufo.f) / -c.vf; assert.ok(t > 0.75, `${t}`); assert.ok(Math.abs(c.x + c.vx * t - 9) < 1); } assert.ok(n >= 4, `${n}`);
  const g = duello({}, { attiOstili: 1 }); for (const p of g.boss.parti) if (p.dietro) p.giu = true; while (g.boss.passo !== 'virata') { passo(g, FERMO, 1 / 60); assert.ok(g.boss.passo !== 'sorpasso' || !g.eventi.some((e) => e.tipo === 'sparoNemico'), 'distrutte non sparano'); } const ev = corri(g, 3); assert.ok(!ev.some((e) => e.tipo === 'razzo'));
});
const razzi = (o, guida) => { const m = duello(o, { attiOstili: 1 }); m.ufo.x = 0; while (m.boss.passo !== 'virata') passo(m, FERMO, 1 / 60); m.colpiNemici = m.colpiNemici.filter((c) => c.razzo); let presi = 0, ev = [], lontani = 0; for (let i = 0; i < 5.5 * 60; i++) { guida(m, i); passo(m, FERMO, 1 / 60); ev.push(...m.eventi); presi += m.colpiNemici.filter((c) => c.razzo && Math.abs(c.f - m.ufo.f) < 0.26 && Math.abs(c.x - m.ufo.x) < 2.3 && Math.abs(c.y - m.ufo.y) < 2.2).length; for (const c of m.colpiNemici) if (c.razzo && Math.abs(c.f - m.ufo.f) < 0.26) lontani += Math.abs(c.x - m.ufo.x); } return { m, presi, ev, lontani }; };
test('boss: i razzi inseguono, ma chi si scansa all\'ultimo li evita; senza radar curvano meno', () => {
  const insegue = (m) => { m.ufo.x = 12; }, fuga = (m) => { const q = m.colpiNemici.filter((c) => c.razzo && c.f > m.ufo.f - 1).sort((a, b) => a.f - b.f)[0]; if (q && (q.f - m.ufo.f) / 30 < 0.85) m.ufo.x = Math.max(-21, Math.min(21, m.ufo.x + (q.x + q.vx * (q.f - m.ufo.f) / 30 > m.ufo.x ? -14 : 14) / 60)); };
  assert.ok(razzi({}, insegue).presi >= 3, 'chi sta fermo li prende'); assert.ok(razzi({}, fuga).presi <= 1, `${razzi({}, fuga).presi} presi scansandosi`);
  const rotta = new Map(); razzi({}, (m, i) => { m.ufo.x = i % 120 < 60 ? -12 : 12; for (const c of m.colpiNemici) if (c.razzo && (c.f - m.ufo.f) / 30 < R.BOSS.razzi.fissa - 0.02) { if (rotta.has(c)) assert.equal(c.vx, rotta.get(c), 'negli ultimi istanti tira dritto'); rotta.set(c, c.vx); } }); assert.equal(rotta.size, 4);
  const scatto = (m, i) => { m.ufo.x = i < 100 ? -8 : 8; }, [cieco, vede] = [razzi({ radar: 3 }, scatto).lontani, razzi({}, scatto).lontani]; assert.ok(cieco > vede * 1.3, `senza radar passano più lontano: ${cieco} contro ${vede}`);
});
test('boss: un razzo si aggancia e si abbatte con un colpo, e non è un atto ostile', () => {
  const m = duello({}, { attiOstili: 0 }); while (!m.colpiNemici.some((c) => c.razzo)) passo(m, FERMO, 1 / 60);
  m.colpiNemici = m.colpiNemici.filter((c) => c.razzo); const r = m.colpiNemici[0]; m.ufo.x = r.x; passo(m, FERMO, 1 / 60); assert.equal(m.boss.mira, r); const punti = m.punti;
  m.colpi.push({ x: r.x, f: r.f, y: r.y, vx: 0, vf: 0, danno: 1 }); passo(m, FERMO, 1 / 60); assert.ok(m.eventi.some((e) => e.tipo === 'razzoGiu') && !m.colpiNemici.includes(r) && !m.colpi.length); assert.deepEqual([m.attiOstili, m.punti - punti], [0, R.BOSS.razzi.punti]);
});
test('boss: chi ha un\'arma debole se la rifà distruggendo le armi di coda, fino alla terza', () => {
  const m = duello(); m.ufo.arma = 1; for (const [nome, arma] of [['torretta destra', 2], ['razzi destri', 3], ['torretta sinistra', 3]]) { scopri(m, nome); spariA(m, nome, 8); assert.ok(parte(m, nome).giu); assert.equal(m.ufo.arma, arma); }
});

test('salti dello sviluppatore: N arriva prima dei grattacieli e si entra nel viale, B prima dei palloni e poi c\'è il boss', () => {
  const m = creaMondo({ seme: 3, immortale: true }); salta(m, 'monumento');
  assert.ok(m.scorrimento < 645 && m.ufo.quota === 'bassa' && !m.castello.dentro); let t = 0;
  while (!m.castello.dentro && t < 30) { passo(m, FERMO, 1 / 60); t += 1 / 60; } assert.ok(m.castello.dentro && t > 6 && t < 12, `nel viale dopo ${t}`);
  const b = creaMondo({ seme: 3, immortale: true }); salta(b, 'boss'); assert.ok(b.ufo.quota === 'alta' && b.palloni.length === 10 && !b.boss);
  const ev = corri(b, 4); assert.ok(ev.some((e) => e.testo?.startsWith('PALLONI')), 'i palloni si annunciano'); assert.ok(b.palloni.some((p) => p.f > 40));
  for (t = 0; !b.boss && t < 60; t += 1 / 60) passo(b, FERMO, 1 / 60); assert.ok(b.boss && t < 30, `boss dopo ${t}`);
});

test('mixer: ogni suono sta in un canale solo, e le scelte salvate valgono', () => {
  const voci = Object.values(CANALI).flatMap((c) => c.voci.map(([n]) => n)), s = creaSuoni({ piccioni: 250 });
  assert.deepEqual([...voci].sort(), [...s.nomi, 'motore'].sort());
  assert.equal(s.volumi.piccioni, 250);
  assert.equal(s.volumi.motore, CANALI.motore.livello);
  s.regola('piccioni');
  assert.equal(s.volumi.piccioni, CANALI.piccioni.livello);
});

test('suoni: ogni nome chiesto dal gioco esiste, e ogni registrazione ha il suo file', () => {
  const js = new URL('../js/', import.meta.url), nomi = creaSuoni().nomi;
  const chiesti = readdirSync(js).filter((f) => f.endsWith('.js')).flatMap((f) => [...readFileSync(new URL(f, js), 'utf8').matchAll(/suoni\.push\(([^.]*?)\);/g)].flatMap((r) => [...r[1].matchAll(/'(\w+)'/g)].map((q) => q[1])));
  assert.ok(chiesti.length > 5);
  for (const n of chiesti) assert.ok(nomi.includes(n), `suono inesistente: ${n}`);
  for (const f of Object.values(FILE)) assert.ok(existsSync(new URL('../suoni/' + f, js)), `manca ${f}`);
});
