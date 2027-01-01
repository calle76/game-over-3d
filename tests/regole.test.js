// Collaudo delle regole pure: danni, riparazioni, armi, quota.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/regole.js';
import { creaMondo, passo, colpisciUfo } from '../js/mondo.js';
import { creaTempo } from '../js/tempo.js';

const SEMI = 2000, FERMO = { dx: 0, df: 0, fuoco: false, quota: false };
const Q = { ...FERMO, quota: true };
const corri = (m, secondi, c = FERMO) => { const ev = []; for (let i = 0; i < secondi * 60; i++) { passo(m, c, 1 / 60); ev.push(...m.eventi); } return ev; };
const vuoto = (o) => { const m = creaMondo(o); m.prossimaOndata = 1e9; return m; };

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

test('quota: Q prenota, parte dopo 3 secondi, si arriva in basso e si torna su', () => {
  const m = vuoto();
  passo(m, Q, 1 / 60);
  corri(m, 2.9);
  assert.equal(m.ufo.y, R.QUOTA_ALTA);
  assert.equal(m.ufo.passaggio, null);
  const ev = corri(m, 2.2);
  assert.ok(ev.some((e) => e.tipo === 'arrivoQuota'));
  assert.equal(m.ufo.quota, 'bassa');
  assert.equal(m.ufo.y, R.QUOTA_BASSA);
  passo(m, Q, 1 / 60); corri(m, 5);
  assert.equal(m.ufo.y, R.QUOTA_ALTA);
});

test('quota: Q due volte annulla', () => {
  const m = vuoto();
  passo(m, Q, 1 / 60); corri(m, 1); passo(m, Q, 1 / 60); corri(m, 5);
  assert.equal(m.ufo.quota, 'alta');
});

test('quota: il danno alla quota annulla la prenotazione e blocca Q; la riparazione sblocca', () => {
  const m = vuoto();
  for (let i = 0; i < 4; i++) colpisciUfo(m);
  passo(m, Q, 1 / 60);
  assert.notEqual(m.ufo.attesa, null);
  colpisciUfo(m);
  assert.equal(m.ufo.attesa, null);
  passo(m, Q, 1 / 60); corri(m, 5);
  assert.equal(m.ufo.quota, 'alta');
  m.raccolte.push({ tipo: 'riparazione', x: m.ufo.x, f: m.ufo.f, y: m.ufo.y, t: 0 });
  passo(m, FERMO, 1 / 60);
  passo(m, Q, 1 / 60); corri(m, 5);
  assert.equal(m.ufo.quota, 'bassa');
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
  passo(m, Q, 1 / 60); corri(m, 3.1);
  assert.ok(m.ufo.passaggio);
  m.ufo.invulnerabile = 0;
  for (let i = 0; i < 60; i++) { m.colpiNemici = [{ x: m.ufo.x, f: m.ufo.f, y: m.ufo.y, vx: 0, vf: 0 }]; passo(m, FERMO, 1 / 60); }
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
      assert.ok(Math.abs(strada(lato, true) / strada(lato, false) - 0.4) < 0.01);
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

test('la Terra impara: ogni 40 secondi aerei più moderni, annunciati una volta sola', () => {
  const m = creaMondo({ seme: 5, immortale: true }), visti = [new Set(), new Set(), new Set(), new Set(), new Set()], annunci = [];
  let id = 0;
  for (let i = 0; i < 200 * 60; i++) {
    passo(m, FERMO, 1 / 60);
    for (const e of m.eventi) if (e.tipo === 'evoluzione') annunci.push(Math.round(m.t));
    for (const n of m.nemici) if (n.id > id) { id = n.id; visti[Math.floor(m.t / 40)]?.add(n.aspetto); }
  }
  assert.deepEqual(annunci, [40, 80, 120]);
  assert.deepEqual([...visti[0]], ['elica']);
  R.GENERAZIONI.forEach((g, i) => assert.ok(visti[i].has(g.aspetto), `manca ${g.aspetto}`));
  assert.ok(!visti[3].has('elica') && !visti[3].has('pattuglia'));
  for (let i = 1; i < 4; i++) assert.ok(R.GENERAZIONI[i].velocita > R.GENERAZIONI[i - 1].velocita && R.GENERAZIONI[i].hp >= R.GENERAZIONI[i - 1].hp);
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
