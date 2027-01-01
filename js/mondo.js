// MONDO: la partita vera e propria, senza grafica. Gira uguale nel browser e nei collaudi.
// La grafica e i suoni leggono lo stato e la lista "eventi", che si svuota a ogni passo.
import * as R from './regole.js';

export function creaMondo({ seme = 1, immortale = false } = {}) {
  const caso = R.creaCaso(seme);
  return {
    caso, immortale, t: 0, scorrimento: 0, prossimoId: 1, finita: false,
    ufo: {
      x: 0, f: 22, y: R.QUOTA_ALTA, vx: 0, vf: 0, quota: 'alta',
      passaggio: null,      // { da, a, t } mentre si cambia quota
      attesa: null,         // secondi mancanti alla partenza, se il cambio è prenotato
      danni: R.creaDanni(caso), vite: R.VITE, arma: 1, armaPersa: 0,
      invulnerabile: 2, pausaSparo: 0,
    },
    nemici: [], colpi: [], colpiNemici: [], raccolte: [], eventi: [],
    punti: 0, abbattuti: 0, attiOstili: 0, prossimaOndata: 1.5, generazione: 0,
  };
}

const evento = (m, tipo, dati = {}) => m.eventi.push({ tipo, ...dati });
const altezza = (quota) => (quota === 'alta' ? R.QUOTA_ALTA : R.QUOTA_BASSA);

// Un passo della partita. comandi: { dx, df, fuoco, quota } con dx e df fra -1 e 1.
export function passo(m, comandi, dt) {
  m.eventi.length = 0;
  if (m.finita) return;
  m.t += dt;
  m.scorrimento += R.VELOCITA_TERRENO * dt;
  muoviUfo(m, comandi, dt);
  gestisciQuota(m, comandi, dt);
  spara(m, comandi, dt);
  mandaOndate(m, dt);
  muoviNemici(m, dt);
  muoviColpi(m, dt);
  muoviRaccolte(m, dt);
  controllaUrti(m);
}

// ---- UFO ----
function muoviUfo(m, c, dt) {
  const u = m.ufo;
  const lungo = Math.hypot(c.dx, c.df);
  const k = lungo > 1 ? 1 / lungo : 1;
  const morbido = 1 - Math.pow(0.82, dt * 60);
  u.vx += (c.dx * k * R.VELOCITA_UFO - u.vx) * morbido;
  u.vf += (c.df * k * R.VELOCITA_UFO - u.vf) * morbido;
  // Danni a stabilizzatori e motore: si va piano da un lato solo.
  const lato = u.danni.dettagli.stabilizzatori, verso = u.danni.dettagli.motore;
  const fx = lato && Math.sign(u.vx) === lato ? 0.4 : 1;
  const ff = verso && Math.sign(u.vf) === verso ? 0.4 : 1;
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

// ---- Ondate: arrivano sempre nella quota dove si trova (o sta andando) il giocatore ----
function mandaOndate(m, dt) {
  const g = R.generazione(m.t);
  if (g !== m.generazione) { m.generazione = g; evento(m, 'evoluzione', { nome: R.GENERAZIONI[g].nome }); }
  m.prossimaOndata -= dt;
  if (m.prossimaOndata > 0) return;
  const r = m.caso;
  m.prossimaOndata = Math.max(1.5, 2.5 - m.t / 120) + r() * 0.6;
  if (m.nemici.length >= 8) return;
  const x = (r() * 2 - 1) * 20;
  const scelta = r();
  if (scelta < 0.3) nasce(m, { x, rotta: 'dritta' });
  else if (scelta < 0.5) {
    nasce(m, { x: x * 0.6 - 5, rotta: 'dritta' });
    nasce(m, { x: x * 0.6 + 5, rotta: 'dritta' });
  } else if (scelta < 0.7) {
    const c = x * 0.7;
    nasce(m, { x: c, rotta: 'dritta' });
    nasce(m, { x: c - 5.5, f: 5, rotta: 'dritta' });
    nasce(m, { x: c + 5.5, f: 5, rotta: 'dritta' });
  } else if (scelta < 0.87) {
    for (let i = 0; i < 3; i++) nasce(m, { x: x * 0.6, f: i * 6, rotta: 'onda' });
  } else {
    const lato = r() < 0.5 ? -1 : 1;
    nasce(m, { x: lato * 37, f: -9, rotta: 'taglio', lato });
    nasce(m, { x: lato * 42, f: -6, rotta: 'taglio', lato });
  }
}

function nasce(m, { x, f = 0, rotta, lato = 1 }) {
  const u = m.ufo;
  const quota = u.passaggio ? u.passaggio.a : u.quota;
  // una su cinque è ancora della generazione prima: il ricambio non è di colpo
  const g = R.GENERAZIONI[Math.max(0, m.generazione - (m.caso() < 0.2 ? 1 : 0))];
  m.nemici.push({
    id: m.prossimoId++, tipo: 'caccia', x, x0: x, f: R.CAMPO.fNascita + f, y: altezza(quota),
    vx: 0, vf: -g.velocita, velocita: g.velocita, pausa: g.pausa, aspetto: g.aspetto, hp: g.hp, punti: g.punti, rotta, lato, t: 0, spara: 0.7 + m.caso() * 0.9, morto: false,
  });
}

function muoviNemici(m, dt) {
  const u = m.ufo;
  for (const n of m.nemici) {
    n.t += dt;
    const xPrima = n.x;
    if (n.rotta === 'onda') n.x = n.x0 + Math.sin(n.t * 1.6) * 7;
    else if (n.rotta === 'taglio') n.x -= n.lato * 15 * dt;
    n.vx = (n.x - xPrima) / dt;
    n.vf = n.rotta === 'taglio' ? -12.5 : -n.velocita;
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
    for (const c of lista) { c.x += c.vx * dt; c.f += c.vf * dt; }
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
    const n = m.nemici.find((k) => !k.morto && k.f < R.CAMPO.fVisibile && vicini(c, k, 2.3, 2));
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
    const n = m.nemici.find((k) => !k.morto && vicini(k, u, 2.7, 2.4));
    if (n) { abbatti(m, n, true); colpisciUfo(m); }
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
  if (m.abbattuti % 10 === 0) m.raccolte.push({ tipo: 'arma', ...qui });
  else if (m.caso() < R.probabilitaRiparazione(m.ufo.danni)) m.raccolte.push({ tipo: 'riparazione', ...qui });
}

function raccogli(m, r) {
  const u = m.ufo;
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
  evento(m, 'colpito', { danno });
  if (u.vite <= 0) { m.finita = true; evento(m, 'fine'); }
}
