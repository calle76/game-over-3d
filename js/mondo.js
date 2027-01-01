// MONDO: la partita vera e propria, senza grafica. Gira uguale nel browser e nei collaudi.
// La grafica e i suoni leggono lo stato e la lista "eventi", che si svuota a ogni passo.
import * as R from './regole.js';
import { FERRARA, POSTI } from './livelli.js';

// seguito: ciò che ci si porta dal giro prima { giro, generazione, punti, vite, arma, bombe }
export function creaMondo({ seme = 1, immortale = false, livello = FERRARA, seguito = {} } = {}) {
  const caso = R.creaCaso(seme);
  let id = 1;
  const terra = livello.siti.flatMap((q) => [
    ...POSTI.map(([x, ds]) => ({ id: id++, tipo: q.tipo, x, s: q.s + ds, f: 999, y: 0, distrutto: false, punti: 200 })),
    ...q.cannoni.map(([x, ds]) => ({ id: id++, tipo: 'cannone', x, s: q.s + ds, f: 999, y: 0, distrutto: false, punti: 300, spara: 1 + caso() * 1.5 })),
  ]);
  return {
    caso, immortale, t: 0, scorrimento: 0, prossimoId: id, finita: false, esito: null,
    livello, terra, fatte: new Set(), obiettivi: { radar: 0, deposito: 0, antenna: 0 }, bersagli: 0,
    bombe: [], aggancio: null, giro: seguito.giro || 1, generazione: seguito.generazione || 0,
    ufo: {
      x: 0, f: 22, y: R.QUOTA_ALTA, vx: 0, vf: 0, quota: 'alta',
      passaggio: null,      // { da, a, t } mentre si cambia quota
      attesa: null,         // secondi mancanti alla partenza, se il cambio è prenotato
      danni: R.creaDanni(caso), vite: seguito.vite || R.VITE, arma: seguito.arma || 1, armaPersa: 0,
      bombe: seguito.bombe || 0, pausaBomba: 0,
      invulnerabile: 2, pausaSparo: 0,
    },
    nemici: [], colpi: [], colpiNemici: [], raccolte: [], eventi: [],
    punti: seguito.punti || 0, abbattuti: 0, attiOstili: 0, base: 3,
  };
}

const evento = (m, tipo, dati = {}) => m.eventi.push({ tipo, ...dati });
const altezza = (quota) => (quota === 'alta' ? R.QUOTA_ALTA : R.QUOTA_BASSA);

// Un passo della partita. comandi: { dx, df, fuoco, quota, bomba } con dx e df fra -1 e 1.
export function passo(m, comandi, dt) {
  m.eventi.length = 0;
  if (m.finita) return;
  m.t += dt;
  m.scorrimento += R.VELOCITA_TERRENO * dt;
  muoviUfo(m, comandi, dt);
  gestisciQuota(m, comandi, dt);
  spara(m, comandi, dt);
  seguiScaletta(m, dt);
  muoviNemici(m, dt);
  muoviTerra(m, dt);
  bombarda(m, comandi, dt);
  muoviColpi(m, dt);
  muoviRaccolte(m, dt);
  controllaUrti(m);
  if (!m.finita && m.t >= m.livello.durata) { m.finita = true; m.esito = 'compiuta'; evento(m, 'compiuta'); }
}

// ---- UFO ----
function muoviUfo(m, c, dt) {
  const u = m.ufo;
  // Contro il bordo quel tasto non conta: altrimenti, tenendo giù sul fondo, di lato si andrebbe più piano.
  const dx = Math.abs(u.x) >= R.CAMPO.xMax && c.dx * u.x > 0 ? 0 : c.dx;
  const df = (u.f <= R.CAMPO.fMin && c.df < 0) || (u.f >= R.CAMPO.fMax && c.df > 0) ? 0 : c.df;
  const lungo = Math.hypot(dx, df);
  const k = lungo > 1 ? 1 / lungo : 1;
  const morbido = 1 - Math.pow(0.82, dt * 60);
  u.vx += (dx * k * R.VELOCITA_UFO - u.vx) * morbido;
  u.vf += (df * k * R.VELOCITA_UFO - u.vf) * morbido;
  // Danni a stabilizzatori e motore: si va piano da un lato solo.
  const lato = u.danni.dettagli.stabilizzatori, verso = u.danni.dettagli.motore;
  const fx = lato && Math.sign(u.vx) === lato ? R.LENTO_SE_ROTTO : 1;
  const ff = verso && Math.sign(u.vf) === verso ? R.LENTO_SE_ROTTO : 1;
  u.x = Math.max(-R.CAMPO.xMax, Math.min(R.CAMPO.xMax, u.x + u.vx * fx * dt));
  u.f = Math.max(R.CAMPO.fMin, Math.min(R.CAMPO.fMax, u.f + u.vf * ff * dt));
  if (u.invulnerabile > 0) u.invulnerabile -= dt;
}

// ---- Cambio di quota: Q prenota, dopo 3 secondi si parte; Q di nuovo annulla ----
function gestisciQuota(m, c, dt) {
  const u = m.ufo;
  if (c.quota && !u.passaggio) {
    if (R.haDanno(u.danni, 'quota')) evento(m, 'quotaBloccata');
    else if (u.attesa !== null) { u.attesa = null; evento(m, 'quotaAnnullata'); }
    else { u.attesa = R.ATTESA_QUOTA; evento(m, 'quotaPrenotata'); }
  }
  if (u.attesa !== null) {
    u.attesa -= dt;
    if (u.attesa <= 0) {
      u.attesa = null;
      const a = u.quota === 'alta' ? 'bassa' : 'alta';
      u.passaggio = { da: u.quota, a, t: 0 };
      evento(m, 'passaggio', { a });
    }
  }
  if (u.passaggio) {
    const p = u.passaggio;
    p.t = Math.min(1, p.t + dt / R.DURATA_PASSAGGIO);
    const s = p.t * p.t * (3 - 2 * p.t);
    u.y = altezza(p.da) + (altezza(p.a) - altezza(p.da)) * s;
    if (p.t >= 1) { u.quota = p.a; u.passaggio = null; evento(m, 'arrivoQuota', { quota: p.a }); }
  }
}

function spara(m, c, dt) {
  const u = m.ufo;
  u.pausaSparo -= dt;
  if (!c.fuoco || u.pausaSparo > 0) return;
  u.pausaSparo = R.PAUSA_SPARO;
  for (const r of R.raffica(u.arma)) {
    m.colpi.push({
      x: u.x + r.dx, f: u.f + 2.4, y: u.y, danno: r.danno,
      vx: Math.sin(r.angolo) * R.VELOCITA_COLPO, vf: Math.cos(r.angolo) * R.VELOCITA_COLPO,
    });
  }
  evento(m, 'sparo', { livello: u.arma });
}

// ---- La trama: le ondate del livello, più uno strato leggero che non lascia mai vuota la quota del giocatore ----
const quotaDi = (u) => (u.passaggio ? u.passaggio.a : u.quota);

const ONDATE = {
  cuneo(m, o) { nasce(m, { x: o.x }); nasce(m, { x: o.x - 5.5, f: 5 }); nasce(m, { x: o.x + 5.5, f: 5 }); },
  coppia(m, o) { nasce(m, { x: o.x - 5 }); nasce(m, { x: o.x + 5 }); },
  fila(m, o) { for (let i = 0; i < 4; i++) nasce(m, { x: o.x, f: i * 6, rotta: 'onda' }); },
  taglio(m, o) { nasce(m, { x: o.lato * 37, f: -9, rotta: 'taglio', lato: o.lato }); nasce(m, { x: o.lato * 42, f: -6, rotta: 'taglio', lato: o.lato }); },
  convoglio(m, o) {
    const capo = nasce(m, { x: o.x, f: 7, rotta: 'convoglio' });
    Object.assign(capo, { aspetto: 'trasportatore', hp: 6, punti: 500, velocita: 6.5, pausa: 1e9, spara: 1e9, largo: 6, lungo: 4 });
    for (const ox of [-9, 0, 9]) Object.assign(nasce(m, { x: o.x + ox, f: 0, rotta: 'scorta' }), { capo, ox });
    evento(m, 'comunicato', { testo: 'TRASPORTATORE IN ARRIVO: PORTA BOMBE', tono: 'avviso' });
  },
  elicottero(m, o) {
    const n = nasce(m, { x: o.lato * 36, rotta: 'elicottero', lato: o.lato });
    Object.assign(n, { aspetto: 'elicottero', f: 34 + m.caso() * 18, hp: 3, punti: 200, pausa: 2.4, spara: 1.6 });
  },
};

function seguiScaletta(m, dt) {
  const qui = quotaDi(m.ufo);
  m.livello.scaletta.forEach((o, i) => {
    if (m.fatte.has(i) || m.t < o.t) return;
    if (m.t > o.t + (o.finestra || 4)) m.fatte.add(i);       // persa: il giocatore era altrove
    else if (o.quota === qui) { m.fatte.add(i); ONDATE[o.cosa](m, o); }
  });
  // strato di base: «dove sto, gioco»
  m.base -= dt;
  if (m.base > 0) return;
  m.base = 2.6;
  if (m.nemici.filter((n) => n.y === altezza(qui)).length >= (qui === 'alta' ? 2 : 1)) return;
  const x = (m.caso() * 2 - 1) * 18, lato = m.caso() < 0.5 ? -1 : 1;
  if (qui === 'alta') nasce(m, { x }); else ONDATE.elicottero(m, { lato });
}

function nasce(m, { x, f = 0, rotta = 'dritta', lato = 1 }) {
  const quota = quotaDi(m.ufo), g = R.GENERAZIONI[m.generazione];
  const n = {
    id: m.prossimoId++, tipo: 'caccia', x, x0: x, f: R.CAMPO.fNascita + f, y: altezza(quota),
    vx: 0, vf: -g.velocita, velocita: g.velocita, pausa: g.pausa, aspetto: g.aspetto, hp: g.hp, punti: g.punti, rotta, lato, t: 0, spara: 0.7 + m.caso() * 0.9, morto: false,
  };
  m.nemici.push(n);
  return n;
}

// ---- A terra: bersagli e cannoni scorrono col terreno, che il giocatore sia in alto o in basso ----
function muoviTerra(m, dt) {
  const u = m.ufo, sotto = u.quota === 'bassa' && !u.passaggio;
  for (const b of m.terra) {
    b.f = b.s - m.scorrimento;
    if (b.tipo !== 'cannone' || b.distrutto || !sotto || b.f > 70 || b.f < u.f + 4) continue;
    b.spara -= dt;
    if (b.spara > 0) continue;
    b.spara = 3.2;
    const ang = Math.max(-R.MIRA_MAX, Math.min(R.MIRA_MAX, Math.atan2(u.x - b.x, b.f - u.f)));
    for (const k of [-0.2, 0, 0.2]) m.colpiNemici.push({ x: b.x, f: b.f - 1.5, y: 2, sale: R.QUOTA_BASSA, vx: Math.sin(ang + k) * R.VELOCITA_COLPO_NEMICO * 0.8, vf: -Math.cos(ang + k) * R.VELOCITA_COLPO_NEMICO * 0.8 });
    evento(m, 'sparoNemico', { x: b.x });
  }
}

// ---- Bombe ----
function cercaAggancio(m) {
  const u = m.ufo;
  if (u.quota !== 'bassa' || u.passaggio) return null;
  const presi = new Set(m.bombe.map((b) => b.su)), { lato, da, a } = R.MIRA_BOMBA;
  const scelti = m.terra.filter((b) => !b.distrutto && !presi.has(b) && Math.abs(b.x - u.x) < lato && b.f - u.f > da && b.f - u.f < a);
  return scelti.sort((p, q) => p.f - q.f)[0] || null;
}

function bombarda(m, c, dt) {
  const u = m.ufo;
  m.aggancio = cercaAggancio(m);
  u.pausaBomba -= dt;
  if (c.bomba && u.pausaBomba <= 0 && !u.passaggio) {
    if (u.quota === 'alta') evento(m, 'comunicato', { testo: 'LE BOMBE SI SGANCIANO IN QUOTA BASSA', tono: 'male' });
    else if (!u.bombe) evento(m, 'comunicato', { testo: 'NIENTE BOMBE: LE PORTA IL TRASPORTATORE, IN ALTO', tono: 'male' });
    else {
      u.bombe--; u.pausaBomba = 0.35;
      const su = m.aggancio, lontano = su ? su.f - u.f : 26;
      m.bombe.push({ x: u.x, f: u.f, y: u.y, x0: u.x, f0: u.f, y0: u.y, su, fuori: u.f + lontano, t: 0, durata: Math.max(0.5, lontano / 38) });
      m.aggancio = cercaAggancio(m);
      evento(m, 'bomba');
      if (!u.bombe) evento(m, 'comunicato', { testo: 'BOMBE FINITE: RISALI CON Q', tono: 'avviso' });
    }
  }
  for (const b of m.bombe) {
    b.t += dt; b.fuori -= R.VELOCITA_TERRENO * dt;
    const k = Math.min(1, b.t / b.durata), xA = b.su ? b.su.x : b.x0, fA = b.su ? b.su.f : b.fuori;
    b.x = b.x0 + (xA - b.x0) * k; b.f = b.f0 + (fA - b.f0) * k; b.y = b.y0 * (1 - k * k);
    if (k < 1) continue;
    b.finita = true;
    if (b.su) distruggi(m, b.su); else evento(m, 'scoppio', { x: b.x, f: b.f });
  }
  m.bombe = m.bombe.filter((b) => !b.finita);
}

function distruggi(m, b) {
  b.distrutto = true;
  m.punti += b.punti; m.attiOstili++;
  evento(m, 'distrutto', { cosa: b.tipo, x: b.x, f: b.f });
  if (b.tipo === 'cannone') return;
  m.bersagli++;
  if (++m.obiettivi[b.tipo] === m.livello.richiesti) evento(m, 'obiettivo', { cosa: b.tipo });
}

function muoviNemici(m, dt) {
  const u = m.ufo;
  for (const n of m.nemici) {
    n.t += dt;
    const xPrima = n.x;
    if (n.rotta === 'onda') n.x = n.x0 + Math.sin(n.t * 1.6) * 7;
    else if (n.rotta === 'taglio') n.x -= n.lato * 15 * dt;
    else if (n.rotta === 'elicottero') n.x -= n.lato * 8 * dt;
    else if (n.rotta === 'scorta') {
      if (n.capo.morto || n.capo.f <= R.CAMPO.fUscita) n.rotta = 'dritta';  // senza capo attaccano da sole
      else n.x = n.capo.x + n.ox;
    }
    n.vx = (n.x - xPrima) / dt;
    n.vf = { taglio: -12.5, elicottero: -2, scorta: -6.5 }[n.rotta] ?? -n.velocita;
    n.f += n.vf * dt;
    n.spara -= dt;
    const inCampo = n.f < R.CAMPO.fVisibile && Math.abs(n.x) < 29;
    if (n.spara <= 0 && inCampo && Math.abs(n.y - u.y) < 2 && n.f > u.f + 4) {
      n.spara = n.pausa;
      // angolo 0 = dritto verso il giocatore in basso; oltre il cono si spara sul bordo
      const ang = Math.max(-R.MIRA_MAX, Math.min(R.MIRA_MAX, Math.atan2(u.x - n.x, n.f - u.f)));
      m.colpiNemici.push({
        x: n.x, f: n.f - 2.6, y: n.y,
        vx: Math.sin(ang) * R.VELOCITA_COLPO_NEMICO, vf: -Math.cos(ang) * R.VELOCITA_COLPO_NEMICO,
      });
      evento(m, 'sparoNemico', { x: n.x });
    }
  }
  m.nemici = m.nemici.filter((n) => n.f > R.CAMPO.fUscita && Math.abs(n.x) < 46);
}

function muoviColpi(m, dt) {
  for (const lista of [m.colpi, m.colpiNemici]) {
    for (const c of lista) { c.x += c.vx * dt; c.f += c.vf * dt; if (c.sale > c.y) c.y = Math.min(c.sale, c.y + 9 * dt); }
  }
  const dentro = (c) => c.f > 0 && c.f < 78 && Math.abs(c.x) < 45;
  m.colpi = m.colpi.filter(dentro);
  m.colpiNemici = m.colpiNemici.filter(dentro);
}

function muoviRaccolte(m, dt) {
  for (const r of m.raccolte) { r.f -= 5.5 * dt; r.t += dt; }
  m.raccolte = m.raccolte.filter((r) => r.f > R.CAMPO.fUscita);
}

// ---- Urti: contano solo fra cose alla stessa altezza ----
const vicini = (a, b, lx, lf) =>
  Math.abs(a.x - b.x) < lx && Math.abs(a.f - b.f) < lf && Math.abs(a.y - b.y) < 2;

function controllaUrti(m) {
  const u = m.ufo;
  for (const c of m.colpi) {
    const n = m.nemici.find((k) => !k.morto && k.f < R.CAMPO.fVisibile && vicini(c, k, k.largo || 2.3, k.lungo || 2));
    if (!n) continue;
    c.usato = true;
    n.hp -= c.danno;
    m.attiOstili++;
    if (n.hp <= 0) abbatti(m, n);
    else evento(m, 'ammaccato', { id: n.id, x: n.x, f: n.f, y: n.y });
  }
  m.colpi = m.colpi.filter((c) => !c.usato);

  for (const r of m.raccolte) {
    if (!vicini(r, u, 3.2, 3.2)) continue;
    r.presa = true;
    raccogli(m, r);
  }
  m.raccolte = m.raccolte.filter((r) => !r.presa);

  if (u.passaggio || u.invulnerabile > 0) { togliMorti(m); return; }
  const colpo = m.colpiNemici.find((c) => vicini(c, u, 1.2, 1.1));
  if (colpo) {
    colpo.usato = true;
    m.colpiNemici = m.colpiNemici.filter((c) => !c.usato);
    colpisciUfo(m);
  } else {
    const n = m.nemici.find((k) => !k.morto && vicini(k, u, (k.largo || 2) + 0.7, (k.lungo || 1.7) + 0.7));
    if (n) { if (!n.largo) abbatti(m, n, true); colpisciUfo(m); }  // il Trasportatore è troppo grosso: resta in volo
  }
  togliMorti(m);
}

const togliMorti = (m) => { m.nemici = m.nemici.filter((n) => !n.morto); };

function abbatti(m, n, perScontro = false) {
  n.morto = true;
  evento(m, 'abbattuto', { id: n.id, x: n.x, f: n.f, y: n.y, vx: n.vx, vf: n.vf, aspetto: n.aspetto });
  if (perScontro) return;
  m.abbattuti++;
  m.punti += n.punti;
  const qui = { x: Math.max(-23, Math.min(23, n.x)), f: n.f, y: n.y, t: 0 };
  if (n.aspetto === 'trasportatore') {
    for (let i = 0; i < R.BOMBE_PER_CONVOGLIO; i++) m.raccolte.push({ tipo: 'bomba', ...qui, x: qui.x + (i - 2) * 1.5, f: n.f + (i % 2) * 2 });
    return;
  }
  if (m.abbattuti % 10 === 0) m.raccolte.push({ tipo: 'arma', ...qui });
  else if (m.caso() < R.probabilitaRiparazione(m.ufo.danni)) m.raccolte.push({ tipo: 'riparazione', ...qui });
}

function raccogli(m, r) {
  const u = m.ufo;
  if (r.tipo === 'bomba') {
    const prima = u.bombe;
    u.bombe = Math.min(R.BOMBE_MAX, u.bombe + 1);
    evento(m, 'raccolta', { cosa: 'bomba' });
    if (!prima) evento(m, 'comunicato', { testo: 'BOMBE A BORDO: SCENDI CON Q', tono: 'bene' });
    return;
  }
  if (r.tipo === 'arma' && u.arma < R.LIVELLO_ARMA_MAX) {
    u.arma++;
    evento(m, 'raccolta', { cosa: 'arma' });
    return;
  }
  const nome = R.ripara(u.danni);
  if (nome === 'arma') { u.arma = Math.min(R.LIVELLO_ARMA_MAX, u.arma + u.armaPersa); u.armaPersa = 0; }
  if (!nome) m.punti += 300;
  evento(m, 'raccolta', { cosa: nome ? 'riparazione' : 'medaglia', riparato: nome });
}

export function colpisciUfo(m) {
  const u = m.ufo;
  if (m.immortale) { u.invulnerabile = R.INVULNERABILE; evento(m, 'colpito', { danno: 'scudo' }); return; }
  const danno = R.subisci(u.danni, m.caso);
  u.invulnerabile = R.INVULNERABILE;
  if (danno === 'arma') { u.armaPersa = u.arma > 1 ? 1 : 0; u.arma -= u.armaPersa; }
  if (danno === 'quota' && u.attesa !== null) { u.attesa = null; evento(m, 'quotaAnnullata'); }
  if (danno === 'nucleo') {
    u.vite--;
    u.danni = R.creaDanni(m.caso);
    u.armaPersa = 0;  // il livello d'arma perso con la vita non torna più, come nel 2D
    u.invulnerabile = 2.5;
    m.colpiNemici = [];
  }
  evento(m, 'colpito', { danno, lato: u.danni.dettagli[danno] });
  if (u.vite <= 0) { m.finita = true; m.esito = 'perduta'; evento(m, 'fine'); }
}

export const allertaDi = (m) => R.allerta(m.bersagli, m.abbattuti);

// Che cosa ci si porta nel giro dopo, premio compreso.
export function seguitoDi(m) {
  const premio = R.premio(m.bersagli), u = m.ufo;
  return {
    giro: m.giro + 1, generazione: R.generazioneDopo(m.generazione, allertaDi(m)), punti: m.punti, arma: u.arma,
    vite: Math.min(5, u.vite + (premio === 'vita' ? 1 : 0)),
    bombe: Math.min(R.BOMBE_MAX, u.bombe + ({ vita: 10, bombe10: 10, bombe5: 5 }[premio] || 0)),
  };
}
