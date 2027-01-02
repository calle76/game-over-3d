// MONDO: la partita vera e propria, senza grafica. Gira uguale nel browser e nei collaudi.
// La grafica e i suoni leggono lo stato e la lista "eventi", che si svuota a ogni passo.
import * as R from './regole.js';
import { FERRARA, POSTI } from './livelli.js';
import { creaPalloni, muoviPalloni } from './palloni.js';
import { creaBoss, muoviBoss, prosegui } from './boss.js';
import { creaCampane, muoviCampane } from './campane.js';

// seguito: ciò che ci si porta dal giro prima { giro, generazione, punti, vite, arma, bombe, castello: parti già crollate }
export function creaMondo({ seme = 1, immortale = false, livello = FERRARA, seguito = {}, volo = 0 } = {}) {
  const caso = R.creaCaso(seme);
  let id = 1;
  const terra = livello.siti.flatMap((q) => [
    ...POSTI.map(([x, ds]) => ({ id: id++, tipo: q.tipo, x: x + (q.dx || 0), s: q.s + ds, f: 999, y: 0, distrutto: false, punti: 200 })),
    ...q.cannoni.map(([x, ds]) => ({ id: id++, tipo: 'cannone', x: x + (q.dx || 0), s: q.s + ds, f: 999, y: 0, distrutto: false, punti: 300, spara: 1 + caso() * 1.5 })),
  ]);
  return {
    caso, immortale, t: 0, scorrimento: 0, prossimoId: id, finita: false, esito: null,
    livello, terra, fatte: new Set(), obiettivi: { radar: 0, deposito: 0, antenna: 0 }, bersagli: 0,
    danni: { cannone: 0, pallone: 0, casa: 0, mezzo: 0, albero: 0 },  // il resto che si rompe: case, mezzi e alberi li conta chi disegna (danneggia)
    castello: livello.castello ? {
      f: 999, dentro: false, fatto: false, annunciato: false, aspetta: null, atteso: false, durata: 0, ondate: 0, respiro: 0, stretta: 0, resta: livello.castello.secondi, chiude: null, mira: null,
      parti: livello.castello.parti.map((p, i) => ({ ...p, giu: !!seguito.castello?.includes(p.nome), spara: 1 + i * 0.65 })),
    } : null,
    palloni: creaPalloni(livello.palloni), avvisoPalloni: {}, boss: null,
    campane: creaCampane(livello.campane), campanili: 0,  // campanili: quanti ne sono stati abbattuti
    bombe: [], aggancio: null, giro: seguito.giro || 1, generazione: seguito.generazione || 0,
    volo,  // modo di volare: posto in R.VOLI
    ufo: {
      x: 0, f: 22, y: R.QUOTA_ALTA, vx: 0, vf: 0, quota: 'alta',
      ala: 0, gas: 0, ariaX: 0, ariaF: 0, orologio: 0,  // inclinazione da -1 a 1, motore, sobbalzi e il loro tempo: solo nei modi di volare col peso
      passaggio: null,      // { da, a, t } mentre si cambia quota
      riposoQuota: 0,       // secondi in cui il cambio di quota non risponde ancora
      esploso: 0,           // secondi che mancano alla navicella nuova, dopo aver perso una vita
      danni: R.creaDanni(caso), vite: seguito.vite || R.VITE, arma: seguito.arma || 1, armaPersa: 0,
      bombe: seguito.bombe || 0, pausaBomba: 0,
      invulnerabile: 2, pausaSparo: 0, rinata: false,  // rinata: protetta perché appena tornata, non perché appena colpita
    },
    nemici: [], colpi: [], colpiNemici: [], raccolte: [], eventi: [],
    punti: seguito.punti || 0, abbattuti: 0, attiOstili: 0, base: 3,
  };
}

const evento = (m, tipo, dati = {}) => m.eventi.push({ tipo, ...dati });
// Visto da dietro: sul viale, al castello e contro il boss.
export const daDietro = (m) => !!(m.castello?.dentro || m.boss?.dentro);
const altezza = (quota) => (quota === 'alta' ? R.QUOTA_ALTA : R.QUOTA_BASSA);

// Un passo della partita. comandi: { dx, df, fuoco, quota, bomba } con dx e df fra -1 e 1.
export function passo(m, comandi, dt) {
  m.eventi.length = 0;
  if (m.finita) { if (m.boss) prosegui(m.boss, dt); return; }
  if (m.ufo.esploso > 0) {  // la navicella non c'è: niente comandi finché non arriva la nuova
    comandi = { dx: 0, df: 0, fuoco: false, quota: false, bomba: false };
    if ((m.ufo.esploso -= dt) <= 0) { m.ufo.esploso = 0; evento(m, 'rinasce'); }
  }
  // Davanti al castello il mondo si ferma, e con lui l'orologio della scaletta: il resto del livello non si perde.
  const k = m.castello, fermo = k && (k.dentro ? k.f <= R.ASSALTO.ferma : k.aspetta !== null);
  const corre = fermo ? 0 : k?.dentro ? dt * R.ASSALTO.corsa : dt;
  m.t += corre;
  m.scorrimento += R.VELOCITA_TERRENO * corre;
  assalto(m, comandi, dt);
  muoviUfo(m, comandi, dt);
  gestisciQuota(m, comandi, dt);
  spara(m, comandi, dt);
  seguiScaletta(m, dt);
  muoviNemici(m, dt);
  muoviTerra(m, dt);
  muoviCampane(m, dt, !!(m.boss || m.castello?.dentro), (tipo, dati) => evento(m, tipo, dati));
  bombarda(m, comandi, dt);
  muoviColpi(m, dt);
  muoviRaccolte(m, dt);
  muoviPalloni(m, dt, { evento: (tipo, dati) => evento(m, tipo, dati), colpisci: (come) => colpisciUfo(m, come) });
  controllaUrti(m);
  if (m.finita) return;
  if (m.boss) muoviBoss(m, dt, { evento: (tipo, dati) => evento(m, tipo, dati), raccogli: (r) => raccogli(m, r), urta: () => colpisciUfo(m, 'boss') });
  else if (m.livello.boss && m.t >= m.livello.durata) chiamaBoss(m);
  if (m.boss ? m.boss.finito : m.t >= m.livello.durata) { m.finita = true; m.esito = 'compiuta'; evento(m, 'compiuta'); }
}

// Finita la scaletta arriva il boss: lo schermo si sgombra e chi è in basso risale da solo, anche con la quota bloccata.
function chiamaBoss(m) {
  const u = m.ufo;
  m.boss = creaBoss(m.obiettivi, m.livello.richiesti);
  sgombra(m);
  if (u.passaggio ? u.passaggio.a === 'bassa' : u.quota === 'bassa') { u.passaggio = { da: 'bassa', a: 'alta', t: 0, y0: u.y }; evento(m, 'passaggio', { a: 'alta' }); }
  evento(m, 'allarme');
  evento(m, 'comunicato', { testo: 'BOMBARDIERE PESANTE IN ARRIVO', tono: 'male' });
}

// I bonus in giro vanno a bordo, i colpi spariscono, chi volava si allontana senza più sparare.
function sgombra(m) {
  m.colpiNemici = [];
  for (const q of m.raccolte.splice(0)) if (q.tipo !== 'riparazione' || m.ufo.danni.applicati.length) raccogli(m, q);
  for (const n of m.nemici) { n.rotta = 'via'; n.lato = n.x < m.ufo.x ? -1 : 1; n.spara = 1e9; }
}

// ---- UFO ----
function muoviUfo(m, c, dt) {
  const u = m.ufo;
  const B = m.boss?.dentro, A = B ? R.BOSS.campo : m.castello?.dentro ? R.ASSALTO : null, xMax = A ? (B ? m.boss : m.castello).stretta : R.CAMPO.xMax;
  const [asse, min, max] = A ? ['y', A.yMin, A.yMax] : ['f', R.CAMPO.fMin, R.CAMPO.fMax];  // nell'assalto avanti e indietro diventano su e giù
  // Contro il bordo quel tasto non conta: altrimenti, tenendo giù sul fondo, di lato si andrebbe più piano.
  const dx = Math.abs(u.x) >= xMax && c.dx * u.x > 0 ? 0 : c.dx;
  const df = (u[asse] <= min && c.df < 0) || (u[asse] >= max && c.df > 0) ? 0 : c.df;
  const lungo = Math.hypot(dx, df);
  const k = lungo > 1 ? 1 / lungo : 1;
  const V = R.VELOCITA_UFO, volo = R.VOLI[m.volo], quanto = (tempo) => 1 - Math.exp(-dt / tempo);
  if (!volo.ala) {
    u.vx += (dx * k * V - u.vx) * quanto(R.INERZIA_UFO);
    u.vf += (df * k * V - u.vf) * quanto(R.INERZIA_UFO);
  } else {
    u.ala += (dx * k - u.ala) * quanto(volo.ala);
    u.gas = df * k;
    u.vx += (u.ala * V - u.vx) * quanto(volo.slancio);
    u.vf += (u.gas * V - u.vf) * quanto(volo.spinta);
    // l'aria non è mai ferma: in basso balla di più
    // Ha un tempo suo: m.t corre sul viale e si ferma davanti al castello. Visto da dietro, solo onde lente: quelle fitte sembrano una vibrazione.
    u.orologio += dt;
    const forza = volo.aria * (A ? 0.5 : u.quota === 'bassa' ? 1 : 0.55), fitte = A ? 0 : 0.3, t = u.orologio;
    u.ariaX = forza * (Math.sin(t * 2.1) + Math.sin(t * 5.3 + 1) * 0.6 + Math.sin(t * 11.7 + 2) * fitte);
    u.ariaF = forza * 0.6 * (Math.sin(t * 1.7 + 3) + Math.sin(t * 6.1) * 0.5);
  }
  // Danni a stabilizzatori e motore: si va piano da un lato solo.
  const lato = u.danni.dettagli.stabilizzatori, spinge = u.danni.dettagli.motore;
  const fx = lato && Math.sign(u.vx) === lato ? R.LENTO_SE_ROTTO : 1;
  const ff = spinge && Math.sign(u.vf) === spinge ? R.LENTO_SE_ROTTO : 1;
  u.x = Math.max(-xMax, Math.min(xMax, u.x + (u.vx * fx + u.ariaX) * dt));
  const viale = A && !B;
  if (viale && m.castello.f <= A.planata.da && c.df) m.castello.libero = true;  // passati i grattacieli, al primo tocco comanda il giocatore
  const guida = viale && !m.castello.libero && planata(m.castello.f);
  const tetto = viale ? Math.max(max, planata(m.castello.f + 4) || 0, u.y - 6 * dt) : max;  // il soffitto cala con la planata: niente salti, e chi preme su non scende più in fretta di chi non tocca niente
  if (guida) u.y += Math.max(-9 * dt, Math.min(11 * dt, (guida - u.y) * dt * 2.5));  // sull'imbocco del viale l'altezza la tiene il mezzo
  else u[asse] = Math.max(min, Math.min(tetto, u[asse] + (u.vf * ff + u.ariaF) * dt * (A ? 0.6 : 1)));
  if (A) u.f += (A.f - u.f) * Math.min(1, dt * 2);
  if (u.invulnerabile > 0) u.invulnerabile -= dt;
}

// ---- Cambio di quota: Z parte subito; dopo l'arrivo riposa un po' ----
function gestisciQuota(m, c, dt) {
  const u = m.ufo;
  if (u.riposoQuota > 0) u.riposoQuota -= dt;
  if (m.castello?.dentro) return;
  if (c.quota && !u.passaggio && m.boss) evento(m, 'comunicato', { testo: 'COL BOMBARDIERE ADDOSSO NON SI CAMBIA QUOTA', tono: 'male' });
  else if (c.quota && !u.passaggio) {
    if (u.quota === 'alta' && m.castello && (m.castello.fatto || castelloGiu(m)) && m.castello.f > 5 && m.castello.f < 90) evento(m, 'comunicato', { testo: 'CASTELLO QUI SOTTO: SCENDI FRA POCO', tono: 'male' });
    else if (R.haDanno(u.danni, 'quota')) evento(m, 'quotaBloccata');
    else if (u.riposoQuota > 0) evento(m, 'quotaPresto');
    else if (u.quota === 'alta' && vialeSotto(m)) { entraNelCastello(m); return; }  // qui la discesa è la planata
    else {
      const a = u.quota === 'alta' ? 'bassa' : 'alta';
      u.passaggio = { da: u.quota, a, t: 0, y0: u.y };
      evento(m, 'passaggio', { a });
    }
  }
  if (u.passaggio) {
    const p = u.passaggio;
    p.t = Math.min(1, p.t + dt / R.DURATA_PASSAGGIO);
    const s = p.t * p.t * (3 - 2 * p.t);
    u.y = p.y0 + (altezza(p.a) - p.y0) * s;
    if (p.t >= 1) { u.quota = p.a; u.passaggio = null; u.riposoQuota = R.RIPOSO_QUOTA; evento(m, 'arrivoQuota', { quota: p.a }); }
  }
}

// ---- Il castello ----
// L'avviso grande da mostrare sopra il gioco, o null. Solo per ciò che non si può perdere.
export function allarmeDi(m) {
  const c = m.castello, u = m.ufo, di = (testo) => ({ titolo: 'CASTELLO ESTENSE', testo });
  if (m.finita || !c?.annunciato || c.dentro || c.fatto || castelloGiu(m)) return null;
  if (u.quota === 'bassa' && !u.passaggio) return c.avviso > 0 ? di('RESTA IN QUOTA BASSA') : null;
  if (u.passaggio) return null;
  if (c.atteso && c.f > R.ASSALTO.ultima + 50) return null;  // ha scelto di restare su: si riavvisa solo in fondo al viale
  if (R.haDanno(u.danni, 'quota')) return di('QUOTA BLOCCATA: PRENDI UNA RIPARAZIONE');
  return di(c.atteso ? 'ULTIMA OCCASIONE: PREMI Z' : c.aspetta === null ? 'SCENDI: PREMI Z' : `SCENDI: PREMI Z   ${Math.max(0, Math.ceil(c.aspetta))}`);
}

export const castelloGiu = (m) => !!m.castello && m.castello.parti.every((p) => p.giu);

// Altezza della planata a questa distanza dal castello; null quando comanda il giocatore.
function planata(f) {
  const P = R.ASSALTO.planata, k = Math.max(0, Math.min(1, (P.da - f) / (P.da - P.a)));
  return f > P.a ? P.alta + (P.bassa - P.alta) * k * k * (3 - 2 * k) : null;
}
// Da in alto, qui Z porta sul viale invece che nella solita quota bassa.
const vialeSotto = (m) => { const c = m.castello; return !!c && !c.fatto && c.f <= R.ASSALTO.entra + R.ASSALTO.anticipo && c.f > 0; };

function assalto(m, comandi, dt) {
  const c = m.castello, u = m.ufo, A = R.ASSALTO;
  if (!c) return;
  c.f = m.livello.castello.s - m.scorrimento;
  if (c.fatto) return;
  const inBasso = u.quota === 'bassa' && !u.passaggio, macerie = castelloGiu(m);
  // l'avviso arriva 8 secondi prima dei grattacieli
  if (!c.annunciato && !macerie && c.f < A.entra + 8 * R.VELOCITA_TERRENO) {
    c.annunciato = true; c.avviso = inBasso ? 4 : 0;
    evento(m, 'allarme');
    evento(m, 'comunicato', { testo: inBasso ? 'VIALE CAVOUR IN VISTA: RESTA BASSO' : 'VIALE CAVOUR IN VISTA: SCENDI CON Z', tono: 'avviso' });
  }
  if (c.avviso > 0) c.avviso -= dt;
  if (!c.dentro) {
    if (inBasso && c.f <= A.entra) { entraNelCastello(m); return; }
    if (c.f <= A.ultima) {
      c.fatto = true;
      if (!macerie) evento(m, 'comunicato', { testo: 'CASTELLO SORVOLATO' });
      return;
    }
    if (c.f > A.entra || c.atteso || macerie) return;
    // Il mondo si ferma davanti ai grattacieli e aspetta chi è ancora in alto. Chi ha già premuto Z finisce di scendere.
    if (c.aspetta === null) { c.aspetta = A.pazienza; c.sirena = 5; evento(m, 'allarme'); evento(m, 'comunicato', { testo: 'GRATTACIELI SOTTO DI TE: SCENDI CON Z', tono: 'avviso' }); }
    c.aspetta -= dt; c.sirena -= dt;
    if (c.sirena <= 0 && c.aspetta > 1 && !u.passaggio) { c.sirena = 5; evento(m, 'allarme'); }  // finché non ci si decide
    if (c.aspetta <= 0 && !u.passaggio) { c.aspetta = null; c.atteso = true; evento(m, 'comunicato', { testo: 'SI SORVOLA IL VIALE: Z PER SCENDERE, FINO AL CASTELLO' }); }
    return;
  }
  // fra i grattacieli si passa stretti, poi il campo si allarga
  const P = A.planata;
  c.stretta = Math.max(c.f > P.da ? P.stretto : 0, Math.min(A.xMax, c.stretta + (c.f > P.da ? -18 : 40) * dt));
  c.durata += dt;
  c.respiro -= dt;
  if (!macerie && c.ondate < A.difesa.length && c.f <= A.difesa[c.ondate] && c.respiro <= 0 && c.chiude === null) {
    const aerei = c.ondate % 2 === 1 && c.f > 120;  // lungo il viale elicotteri e aerei si alternano; al castello elicotteri
    c.ondate++; c.respiro = A.respiro;
    for (const x of aerei ? [-7, 7] : [-9, 0, 9]) Object.assign(nasce(m, { x, rotta: 'difesa' }), { f: Math.min(c.f - 8, 125), y: 17, verso: x + (m.caso() - 0.5) * 6, aspetto: aerei ? 'elica' : 'elicottero', hp: 2, punti: 200, velocita: aerei ? 20 : 15, pausa: 2.2, spara: 1.4 + m.caso() });
  }
  if (c.chiude !== null) { c.chiude -= dt; if (c.chiude <= 0) lasciaCastello(m); return; }
  if (comandi.quota && u.riposoQuota <= 0) { lasciaCastello(m); return; }
  if (macerie) { if (c.f <= A.ferma + 12) lasciaCastello(m); return; }  // già distrutto: lo si sorvola e basta
  const nemico = inquadra(m);
  const vivi = c.parti.filter((p) => !p.giu), bersagli = vivi.filter((p) => p.nome !== 'corpo');
  const presa = c.mira;  // al confine d'altezza chi è già preso si tiene un po' di più, se no il cerchio lampeggia
  c.mira = (bersagli.length ? bersagli : vivi).find((p) => Math.abs(p.x - u.x) < R.ASSALTO.largo && !coperta(p, u.y + (p === presa ? R.ASSALTO.tiene : 0))) || null;
  if (c.f > R.ASSALTO.ferma + 30) c.mira = null;  // mura ancora fuori tiro
  if (nemico && (!c.mira || Math.abs(nemico.x - u.x) < A.largo)) c.mira = nemico;  // di fronte a una torre, un aereo di lato non ruba la mira
  if (c.f > R.ASSALTO.ferma + 14 || c.durata < R.ASSALTO.torri) return;
  for (const p of vivi) {
    if (p.nome === 'corpo' && bersagli.length) continue;  // il corpo si sveglia quando le torri sono a terra
    p.spara -= dt;
    if (p.spara > 0) continue;
    const corpo = p.nome === 'corpo';
    p.spara = corpo ? 1.5 : 2.8;
    const { x, y, f } = cannoneCastello(m, p).bocca, t = Math.max(R.ASSALTO.cannone.arriva, (f - u.f) / R.VELOCITA_COLPO_NEMICO);
    for (const k of corpo ? [-7, 0, 7] : [0]) m.colpiNemici.push({ x, f, y, vx: (u.x + k - x) / t, vy: (u.y - y) / t, vf: (u.f - f) / t });
    evento(m, 'sparoNemico', { x: p.x, grosso: true, bocca: { x, y, f } });
  }
  if (c.f <= R.ASSALTO.ferma) { if (!u.esploso) c.resta -= dt; if (c.resta <= 0) lasciaCastello(m); }
}

// Il cannone di una parte del castello: dove sta il perno, dov'è la bocca (sempre puntata sulla navicella) e quanto è carico, da 0 a 1, un attimo prima di sparare.
export function cannoneCastello(m, p) {
  const c = m.castello, u = m.ufo, A = R.ASSALTO.cannone, q = p.nome === 'corpo' ? A.corpo : A.torre, x = p.x + q.dx, y = q.y, f = c.f + p.avanti - q.davanti;
  const lungo = A.lungo / Math.hypot(u.x - x, u.y - y, u.f - f);
  const sveglio = c.dentro && !p.giu && c.chiude === null && !m.finita && c.durata >= R.ASSALTO.torri && c.f <= R.ASSALTO.ferma + 14 && (p.nome !== 'corpo' || c.parti.every((k) => k.giu || k === p));
  return { x, y, f, bocca: { x: x + (u.x - x) * lungo, y: y + (u.y - y) * lungo, f: f + (u.f - f) * lungo }, carico: sveglio ? Math.max(0, Math.min(1, 1 - p.spara / A.avvisa)) : 0 };
}

// Dove vanno i colpi su una parte del castello: lì sta il cerchio.
export const puntoCastello = (m, p) => ({ x: p.x, y: p.nome === 'corpo' ? R.ASSALTO.basso : R.ASSALTO.cima, f: m.castello.f + p.avanti - 3.4 });
const coperta = (p, y) => p.avanti > 0 && y < R.ASSALTO.sopra;  // le torri dietro stanno al riparo delle mura per chi vola basso

// La parte del castello da cercare quando il cerchio rosso è spento: prima quelle davanti, poi la più vicina di lato. Null se non è il momento.
export function bersaglioCastello(m) {
  const c = m.castello, A = R.ASSALTO;
  if (!c?.dentro || c.chiude !== null || c.mira || c.f > A.ferma + 30 || m.finita) return null;
  const vivi = c.parti.filter((p) => !p.giu), torri = vivi.filter((p) => p.nome !== 'corpo');
  return (torri.length ? torri : vivi).sort((p, q) => (p.avanti > 0) - (q.avanti > 0) || Math.abs(p.x - m.ufo.x) - Math.abs(q.x - m.ufo.x))[0] || null;
}
export function ordineCastello(m) {
  const c = m.castello, p = bersaglioCastello(m);
  if (p) return { testo: Math.abs(p.x - m.ufo.x) < R.ASSALTO.largo && coperta(p, m.ufo.y) ? 'FRECCIA GIÙ: ALZATI' : p.nome === 'corpo' ? 'ALLINEATI AL CORPO CENTRALE' : 'ALLINEATI ALLA TORRE', tipo: 'allinea' };
  if (!c?.dentro || !c.mira || c.chiude !== null || m.finita || c.f > R.ASSALTO.ferma + 30) return null;
  return { testo: c.mira.rotta ? 'SPARA: SEI A SEGNO' : c.mira.nome === 'corpo' ? 'SPARA AL CORPO CENTRALE' : 'SPARA ALLA TORRE', tipo: 'spara' };
}

// Il difensore da agganciare: quello più in linea col muso. La finestra si apre con la distanza, e chi è già preso si tiene un po' di più.
function inquadra(m) {
  const u = m.ufo, M = R.ASSALTO.mira, storto = (n) => Math.abs(n.x - u.x) / ((M.da + (n.f - u.f) * M.apre) * (n === m.castello.mira ? M.tiene : 1));
  return m.nemici.filter((n) => n.rotta === 'difesa' && n.f > u.f + 4 && n.f < 95 && storto(n) < 1).sort((a, b) => storto(a) - storto(b))[0];
}

// Comincia la scena: lo schermo si sgombra. I bonus in giro vanno a bordo, chi volava già si allontana.
function entraNelCastello(m) {
  const c = m.castello;
  c.dentro = true; c.libero = false; c.aspetta = null; c.atteso = true; c.durata = 0; c.respiro = R.ASSALTO.respiro; c.stretta = Math.max(R.ASSALTO.xMax, Math.abs(m.ufo.x));
  // chi arriva a metà viale trova comunque gli ultimi due gruppi
  c.ondate = Math.min(R.ASSALTO.difesa.length - 2, R.ASSALTO.difesa.filter((d) => d > c.f).length);
  Object.assign(m.ufo, { quota: 'bassa', passaggio: null, riposoQuota: R.RIPOSO_QUOTA });
  sgombra(m);
  evento(m, 'assalto');
}

// Si risale da soli, passando sopra il castello. Vale anche con la quota bloccata.
function lasciaCastello(m) {
  const c = m.castello, u = m.ufo;
  c.dentro = false; c.mira = null; c.chiude = null;
  c.fatto = c.f <= R.ASSALTO.ultima + 15;  // chi se ne va a metà viale può ancora tornare giù, anche sulle rovine: di lì si scende solo planando
  m.colpiNemici = []; m.nemici = [];
  u.passaggio = { da: 'bassa', a: 'alta', t: 0, y0: u.y };
  evento(m, 'passaggio', { a: 'alta' });
  evento(m, 'comunicato', c.fatto && castelloGiu(m) ? { testo: 'CASTELLO ESTENSE ELIMINATO', tono: 'bene' } : { testo: c.fatto ? 'IL CASTELLO RESISTE: SI RISALE' : 'SI RISALE: Z PER TORNARE SUL VIALE' });
}

// I colpi arrivati alle mura.
function colpisciCastello(m) {
  const c = m.castello;
  if (!c?.dentro || c.chiude !== null) return;
  for (const k of m.colpi) {
    const torri = c.parti.filter((p) => !p.giu && p.nome !== 'corpo');
    const p = (torri.length ? torri : c.parti.filter((q) => !q.giu)).find((q) => (k.su ? k.su === q : Math.abs(k.x - q.x) < R.ASSALTO.largo) && k.f >= c.f + q.avanti - 3.4);
    if (!p) {  // tirato basso e fuori bersaglio: si ferma sul muro, e si vede
      if (!k.su && k.y < R.ASSALTO.sopra && Math.abs(k.x) < R.ASSALTO.lato && k.f >= c.f - R.ASSALTO.muro) { k.usato = true; evento(m, 'ammaccato', { x: k.x, f: c.f - R.ASSALTO.muro, y: k.y }); }
      continue;
    }
    k.usato = true; m.attiOstili++;
    p.hp -= k.danno;
    const dove = { x: k.x, f: c.f + p.avanti - 3.4, y: k.y };
    if (p.hp > 0) { evento(m, 'ammaccato', dove); continue; }
    p.giu = true;
    m.punti += p.punti;
    evento(m, 'crollo', { nome: p.nome, x: p.x, f: c.f + p.avanti });
    if (torri.length === 1) evento(m, 'comunicato', { testo: 'TORRI A TERRA: ORA IL CORPO CENTRALE', tono: 'avviso' });
    if (torri.length === 3 && m.ufo.danni.applicati.length) raccogli(m, { tipo: 'riparazione' });
    if (castelloGiu(m)) {  // vinto: il mirino si spegne, chi era in volo se ne va senza più sparare
      c.chiude = R.ASSALTO.dopo; c.mira = null; m.colpiNemici = [];
      for (const n of m.nemici) { n.rotta = 'via'; n.lato = n.x < m.ufo.x ? -1 : 1; n.spara = 1e9; }
    }
  }
}

// Porta la partita dritta all'inizio dell'assalto: per la misura e per i collaudi.
// f: a che distanza dalle mura; senza, a metà viale.
export function portaAlCastello(m, f = 150) {
  m.t = (m.livello.castello.s - f) / R.VELOCITA_TERRENO;
  m.scorrimento = m.t * R.VELOCITA_TERRENO;
  m.livello.scaletta.forEach((o, i) => { if (o.t < m.t - 3) m.fatte.add(i); });
  Object.assign(m.ufo, { quota: 'bassa', y: R.QUOTA_BASSA, passaggio: null, riposoQuota: 0 });
  m.nemici = []; m.colpiNemici = []; m.castello.annunciato = true;
}

// I salti dello sviluppatore, a partita nuova. 'monumento': in basso, nove secondi prima che cominci la scena dei grattacieli. 'boss': in alto, poco prima dei palloni.
export function salta(m, dove) {
  if (dove === 'monumento') { portaAlCastello(m, R.ASSALTO.entra + 50); m.castello.annunciato = false; return; }
  m.scorrimento = Math.min(...m.palloni.map((p) => p.s)) - 85; m.t = m.scorrimento / R.VELOCITA_TERRENO;
  m.livello.scaletta.forEach((o, i) => { if (o.t < m.t) m.fatte.add(i); });
  m.castello.fatto = true;
}

// Lo stesso per il boss: alla fine della scaletta, coi siti distrutti che si vogliono.
export function portaAlBoss(m, obiettivi = {}) {
  m.t = m.livello.durata; m.scorrimento = m.t * R.VELOCITA_TERRENO;
  m.livello.scaletta.forEach((o, i) => m.fatte.add(i));
  Object.assign(m.obiettivi, obiettivi); Object.assign(m.ufo, { quota: 'alta', y: R.QUOTA_ALTA, passaggio: null });
  m.castello.dentro = false; m.castello.fatto = true; m.nemici = []; m.colpiNemici = []; m.palloni = [];
}

function spara(m, c, dt) {
  const u = m.ufo;
  u.pausaSparo -= dt;
  if (!c.fuoco || u.pausaSparo > 0) return;
  u.pausaSparo = R.PAUSA_SPARO;
  // nell'assalto il colpo va da solo dove sarà il difensore agganciato dal mirino; poi lo segue, come le torri e il boss (segui)
  const a = m.boss?.mira || (m.castello?.dentro && m.castello.mira?.rotta ? m.castello.mira : null), arrivo = a ? Math.max(0.15, (a.f - u.f - 2.4) / (R.VELOCITA_COLPO + a.velocita)) : 1;
  const vy = a ? (a.y + (a.vy || 0) * arrivo - u.y) / arrivo : 0, vx = a ? (a.x + a.vx * arrivo - u.x) / arrivo : 0;
  // contro il boss il ventaglio resta aperto: il centro va al mirino e picchia di più, i laterali prendono torrette e razzi
  const colpi = R.raffica(u.arma), ventaglio = !!m.boss?.mira && colpi.some((r) => r.angolo);
  for (const r of colpi) {
    const centro = ventaglio && !r.angolo;
    m.colpi.push({
      x: u.x + r.dx, f: u.f + 2.4, y: u.y, vy, danno: centro ? R.BOSS.centro : r.danno, centro,
      su: r.angolo ? null : m.boss?.mira || m.castello?.dentro && m.castello.mira || null, scarto: r.dx,  // cerchio rosso acceso: questo colpo ci arriva (regola di Ale)
      vx: Math.sin(r.angolo) * R.VELOCITA_COLPO + vx, vf: Math.cos(r.angolo) * R.VELOCITA_COLPO,
    });
  }
  evento(m, 'sparo', { livello: u.arma });
}

// ---- La trama: le ondate del livello, più uno strato leggero che non lascia mai vuota la quota del giocatore ----
const quotaDi = (u) => (u.passaggio ? u.passaggio.a : u.quota);

const ONDATE = {
  cuneo(m, o) { nasce(m, { x: o.x }); nasce(m, { x: o.x - 5.5, f: 5 }); nasce(m, { x: o.x + 5.5, f: 5 }); },
  // arrivano affiancati, sparano e si aprono, uno per parte
  coppia(m, o) { for (const l of [-1, 1]) nasce(m, { x: o.x + l * 5, rotta: 'apertura', lato: l }); },
  pazzo(m, o) { Object.assign(nasce(m, { x: o.x, rotta: 'punta' }), { aspetto: 'pazzo', hp: R.PAZZO.hp + m.generazione, punti: 150, velocita: 19, spara: 1e9 }); },
  asso(m, o) { Object.assign(nasce(m, { x: o.x, rotta: 'asso' }), { aspetto: 'asso', hp: 4 + m.generazione, punti: 400, velocita: 18, pausa: 1.9, spara: 2, resta: R.ASSO.resta, schiva: 0, coppia: false }); },
  cacciatore(m, o) {
    Object.assign(nasce(m, { x: o.lato * 36, rotta: 'cacciatore', lato: o.lato }), { aspetto: 'elicottero', f: 46 + m.caso() * 6, hp: 3 + m.generazione, punti: 250, pausa: R.CACCIATORE.pausa, spara: 2.2, resta: R.CACCIATORE.resta, raffica: 0 });
  },
  fila(m, o) { for (let i = 0; i < 4; i++) nasce(m, { x: o.x, f: i * 6, rotta: 'onda' }); },
  taglio(m, o) { nasce(m, { x: o.lato * 37, f: -9, rotta: 'taglio', lato: o.lato }); nasce(m, { x: o.lato * 42, f: -6, rotta: 'taglio', lato: o.lato }); },
  convoglio(m, o) {
    const capo = nasce(m, { x: o.x, f: 7, rotta: 'convoglio' });
    Object.assign(capo, { aspetto: 'trasportatore', hp: 8 + m.generazione * 2, punti: 500, velocita: 6.5, pausa: 1e9, spara: 1e9, largo: 6, lungo: 4 });
    // dietro al capo, non davanti: cadrebbero prima di poter reagire
    for (const ox of [-9, 0, 9]) Object.assign(nasce(m, { x: o.x + ox, f: ox ? 10 : 15, rotta: 'scorta' }), { capo, ox, hp: R.SCORTA.hp + m.generazione, punti: 150, reagisce: R.SCORTA.parte[Math.sign(ox) + 1] });
    evento(m, 'comunicato', { testo: 'TRASPORTATORE IN ARRIVO: PORTA BOMBE', tono: 'avviso' });
  },
  elicottero(m, o) {
    const n = nasce(m, { x: o.lato * 36, rotta: 'elicottero', lato: o.lato });
    Object.assign(n, { aspetto: 'elicottero', f: 34 + m.caso() * 18, hp: 3, punti: 200, pausa: 2.4, spara: 1.6 });
  },
};

function seguiScaletta(m, dt) {
  if (m.castello?.dentro || m.boss) return;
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
    evento(m, 'sparoNemico', { x: b.x, grosso: true });
  }
}

// ---- Bombe ----
function cercaAggancio(m) {
  const u = m.ufo;
  if (u.quota !== 'bassa' || u.passaggio) return null;
  const presi = new Set(m.bombe.map((b) => b.su)), { lato, da, a } = R.MIRA_BOMBA;
  const scelti = [...m.terra, ...m.campane].filter((b) => !b.distrutto && !presi.has(b) && Math.abs(b.x - u.x) < lato && b.f - u.f > da && b.f - u.f < a && b.f < R.MIRA_BOMBA.fino);
  // gli obiettivi prima di tutto: un campanile non deve rubare la bomba a un radar
  return scelti.sort((p, q) => (p.tipo === 'campanile') - (q.tipo === 'campanile') || p.f - q.f)[0] || null;
}

function bombarda(m, c, dt) {
  const u = m.ufo;
  m.aggancio = cercaAggancio(m);
  u.pausaBomba -= dt;
  if (c.bomba && u.pausaBomba <= 0 && !u.passaggio) {
    if (m.boss) evento(m, 'comunicato', { testo: 'CONTRO IL BOMBARDIERE LE BOMBE NON SERVONO: SPARA', tono: 'male' });
    else if (m.castello?.dentro) evento(m, 'comunicato', { testo: 'BOMBE INUTILI QUI: IL CASTELLO SI ABBATTE SPARANDO', tono: 'male' });
    else if (u.quota === 'alta') evento(m, 'comunicato', { testo: 'LE BOMBE SI SGANCIANO IN QUOTA BASSA', tono: 'male' });
    else if (!u.bombe) evento(m, 'comunicato', { testo: 'NIENTE BOMBE: LE PORTA IL TRASPORTATORE, IN ALTO', tono: 'male' });
    else {
      u.bombe--; u.pausaBomba = 0.35;
      const su = m.aggancio, lontano = su ? su.f - u.f : 26;
      m.bombe.push({ x: u.x, f: u.f, y: u.y, x0: u.x, f0: u.f, y0: u.y, su, fuori: u.f + lontano, t: 0, durata: Math.max(0.5, lontano / 38) });
      m.aggancio = cercaAggancio(m);
      evento(m, 'bomba', { durata: m.bombe.at(-1).durata });
      if (!u.bombe) evento(m, 'comunicato', { testo: m.castello && !m.castello.fatto && !castelloGiu(m) && m.castello.f < R.ASSALTO.entra + 100 ? 'BOMBE FINITE: RESTA BASSO PER IL CASTELLO' : 'BOMBE FINITE: RISALI CON Z', tono: 'avviso' });
    }
  }
  for (const b of m.bombe) {
    b.t += dt; b.fuori -= R.VELOCITA_TERRENO * dt;
    const k = Math.min(1, b.t / b.durata), xA = b.su ? b.su.x : b.x0, fA = b.su ? b.su.f : b.fuori;
    b.x = b.x0 + (xA - b.x0) * k; b.f = b.f0 + (fA - b.f0) * k; b.y = b.y0 * (1 - k * k);
    if (k < 1) continue;
    b.finita = true;
    const colto = b.su || m.campane.find((c) => !c.distrutto && Math.hypot(c.x - b.x, c.f - b.f) < 3.5);  // anche a occhio, senza aggancio
    if (colto && !colto.distrutto) distruggi(m, colto); else evento(m, 'scoppio', { x: b.x, f: b.f });
  }
  m.bombe = m.bombe.filter((b) => !b.finita);
}

function distruggi(m, b) {
  b.distrutto = true;
  m.punti += b.punti; m.attiOstili++;
  evento(m, 'distrutto', { cosa: b.tipo, x: b.x, f: b.f });
  if (b.tipo === 'cannone') { m.danni.cannone++; return; }
  if (b.tipo === 'campanile') { m.campanili++; evento(m, 'comunicato', { testo: 'CAMPANILE ZITTITO. LA TERRA SI OFFENDE', tono: 'avviso' }); return; }
  m.bersagli++;
  if (++m.obiettivi[b.tipo] === m.livello.richiesti) evento(m, 'obiettivo', { cosa: b.tipo });
}

// ---- I caratteri. Ognuno sposta n.x e restituisce la velocità in avanti (undefined: vola come prima) ----
const verso = (da, a, passo) => da + Math.max(-passo, Math.min(passo, a - da));
const CARATTERI = {
  apertura(m, n, u, dt) { if (n.f > 48) return undefined; n.x += n.lato * Math.min(26, (48 - n.f) * 2) * dt; return -n.velocita * 0.75; },
  fuga(m, n, u, dt) { n.x += n.lato * Math.min(30, n.t * 4) * dt; return -6; },
  punta(m, n, u, dt) {
    if (n.aspetta === undefined) {
      if (n.f > R.PAZZO.da) return undefined;
      n.aspetta = R.PAZZO.mira; evento(m, 'mira', { x: n.x });
    }
    n.aspetta -= dt;
    if (n.aspetta > 0) return -3;
    const ang = Math.max(-R.MIRA_MAX, Math.min(R.MIRA_MAX, Math.atan2(u.x - n.x, Math.max(1, n.f - u.f)))), v = R.PAZZO.velocita + m.generazione * 3;
    n.rotta = 'picchiata'; n.tuffo = [Math.sin(ang) * v, -Math.cos(ang) * v]; n.slancio = 0;
    evento(m, 'picchiata', { x: n.x });
    return -3;
  },
  // prende velocità nelle due direzioni insieme: la traiettoria resta quella che ha scelto
  picchiata(m, n, u, dt) { n.slancio = Math.min(1, n.slancio + dt / R.PAZZO.slancio); n.x += n.tuffo[0] * n.slancio * dt; return n.tuffo[1] * n.slancio; },
  // arriva di lato e vira verso il basso, come un aereo vero: la velocità è sempre la stessa, cambia la direzione
  taglio(m, n, u, dt) { const a = Math.min(1.4, 0.3 + n.t * 0.34), v = n.velocita * 1.35; n.x -= n.lato * Math.cos(a) * v * dt; return -Math.sin(a) * v; },
  // la scorta che molla il convoglio: si allarga, poi rientra puntando la navicella
  attacco(m, n, u, dt) { n.x += (n.t < 0.9 ? n.lato * 15 : Math.max(-12, Math.min(12, (u.x - n.x) * 1.5))) * dt; return -n.velocita * Math.min(1, 0.5 + n.t * 0.4); },
  asso(m, n, u, dt) {
    const A = R.ASSO;
    if (n.resta > 0 && n.f > A.lontano + 8) return undefined;
    n.resta -= dt; n.schiva -= dt;
    if (n.resta <= 0) { n.x += (n.x < u.x ? -1 : 1) * 20 * dt; n.spara = 1e9; return 14; }  // se ne va risalendo: tornerà
    // un colpo in arrivo: scarta di lato, ma non due volte di fila
    const c = n.schiva <= 0 && m.colpi.find((k) => k.f < n.f && n.f - k.f < 16 && Math.abs(k.x - n.x) < 2.6);
    if (c) { n.schiva = A.pausaSchivata; n.lato = Math.abs(n.x) > 20 ? -Math.sign(n.x) : c.x > n.x ? -1 : 1; }
    if (n.schiva > A.pausaSchivata - 0.35) n.x += n.lato * A.schiva * dt;
    else n.x = verso(n.x, Math.max(-24, Math.min(24, u.x + Math.sin(n.t * 1.1) * 6)), A.segue * dt);
    return (A.lontano + Math.sin(n.t * 0.9) * 4 - n.f) * 1.5;
  },
  cacciatore(m, n, u, dt) {
    const C = R.CACCIATORE;
    n.resta -= dt;
    if (n.hp <= 1 && n.resta > 0) { n.resta = 0; n.spara = 1e9; }
    if (n.resta <= 0) { n.x += n.lato * 17 * dt; return -2; }
    n.x = verso(n.x, Math.max(-22, Math.min(22, u.x)), (Math.abs(n.x) > 24 ? 16 : C.segue) * dt);
    return (C.lontano - n.f) * 0.8;
  },
};

function muoviNemici(m, dt) {
  const u = m.ufo;
  for (const n of m.nemici) {
    n.t += dt;
    const xPrima = n.x;
    const mossa = CARATTERI[n.rotta]?.(m, n, u, dt);  // i caratteri decidono da soli x e velocità
    if (mossa !== undefined) { /* già mosso */ }
    else if (n.rotta === 'onda') n.x = n.x0 + Math.sin(n.t * 1.6) * 7;
    else if (n.rotta === 'dritta') n.x += Math.sin(n.t * 0.9) * 2.4 * dt;  // nessuno vola su un righello; il gruppo ondeggia insieme
    else if (n.rotta === 'elicottero') n.x -= n.lato * 8 * dt;
    else if (n.rotta === 'via') n.x += n.lato * 45 * dt;
    else if (n.rotta === 'difesa') {  // si alzano sopra le torri, contro il cielo, poi scendono verso la navicella
      const passo = (da, a, v) => da + Math.max(-v * dt, Math.min(v * dt, a - da));
      const y = n.y;
      n.x = passo(n.x, n.verso + Math.sin(n.t * 1.3 + n.id) * 4, 5); n.y = passo(n.y, n.f > 70 ? 24 : u.y, 6); n.vy = (n.y - y) / dt;
    } else if (n.rotta === 'scorta') {
      if (n.capo.morto) {  // abbattuto il capo: quella di mezzo lo vendica, le altre scappano di lato
        if (n.ox) { n.rotta = 'fuga'; n.lato = Math.sign(n.ox); } else { n.rotta = 'punta'; n.aspetta = R.PAZZO.mira; n.spara = 1e9; evento(m, 'mira', { x: n.x }); }
      } else if (n.capo.f <= R.CAMPO.fUscita) n.rotta = 'dritta';
      else if (n.capo.allarme && (n.reagisce -= dt) <= 0) {  // colpito il convoglio: una alla volta si staccano e attaccano
        if (n.ox) { n.rotta = 'attacco'; n.lato = Math.sign(n.ox); n.t = 0; n.spara = 1.1; } else { n.rotta = 'punta'; n.aspetta = R.PAZZO.mira; n.spara = 1e9; evento(m, 'mira', { x: n.x }); }
      }
      else n.x = n.capo.x + n.ox;
    }
    // un aereo ha un peso: di lato accelera e frena, non scatta
    const voluta = (n.x - xPrima) / dt, scatto = (n.rotta === 'asso' ? 1.6 : 1) * R.SPINTA_NEMICI * dt;
    n.vx = ['onda', 'picchiata', 'taglio', 'elicottero'].includes(n.rotta) ? voluta : verso(n.vx, voluta, scatto);
    n.x = xPrima + n.vx * dt;
    n.vf = mossa ?? { elicottero: -2, scorta: -6.5 }[n.rotta] ?? -n.velocita;
    n.f += n.vf * dt;
    n.spara -= dt;
    const difesa = n.rotta === 'difesa', inCampo = n.f < (difesa ? 90 : R.CAMPO.fVisibile) && Math.abs(n.x) < 29;
    if (n.spara <= 0 && inCampo && (difesa || Math.abs(n.y - u.y) < 2) && n.f > u.f + 4) {
      n.spara = n.pausa;
      if (n.rotta === 'asso') { n.coppia = !n.coppia; if (n.coppia) n.spara = 0.22; }
      if (n.rotta === 'cacciatore') { n.raffica = (n.raffica + 1) % 3; if (n.raffica) n.spara = 0.2; }
      // angolo 0 = dritto verso il giocatore in basso; oltre il cono si spara sul bordo
      const ang = Math.max(-R.MIRA_MAX, Math.min(R.MIRA_MAX, Math.atan2(u.x - n.x, n.f - u.f)));
      m.colpiNemici.push({
        x: n.x, f: n.f - 2.6, y: n.y, vy: difesa ? (u.y - n.y) / Math.max(0.5, (n.f - u.f) / R.VELOCITA_COLPO_NEMICO) : 0,
        vx: Math.sin(ang) * R.VELOCITA_COLPO_NEMICO, vf: -Math.cos(ang) * R.VELOCITA_COLPO_NEMICO,
      });
      evento(m, 'sparoNemico', { x: n.x });
    }
  }
  m.nemici = m.nemici.filter((n) => n.f > R.CAMPO.fUscita && n.f < 130 && Math.abs(n.x) < 46);
}

// Un colpo sparato col cerchio rosso acceso segue quel pezzo del boss, quella torre o quell'aereo, anche se intanto ci si sposta: il cerchio non mente mai.
function segui(c, m, dt) {
  const torre = !!m.castello?.parti.includes(c.su), aereo = !torre && c.su.rotta !== 'boss';
  if (c.su.giu || c.su.usato || c.su.morto || (torre || aereo ? !m.castello?.dentro : m.boss?.fase !== 'combatte') || (aereo && (c.su.rotta !== 'difesa' || c.su.f < c.f - 2))) { c.su = null; return; }
  const p = torre ? puntoCastello(m, c.su) : c.su, t = Math.max(dt, (p.f - c.f) / Math.max(10, c.vf + (p.velocita || 0)));
  c.vx = (p.x + c.scarto + (p.vx || 0) * t - c.x) / t; c.vy = (p.y + (p.vy || 0) * t - c.y) / t;
}

function muoviColpi(m, dt) {
  for (const c of m.colpi) if (c.su) segui(c, m, dt);
  for (const lista of [m.colpi, m.colpiNemici]) {
    for (const c of lista) { c.x += c.vx * dt; c.f += c.vf * dt; if (c.vy) c.y += c.vy * dt; if (c.sale > c.y) c.y = Math.min(c.sale, c.y + 9 * dt); }
  }
  const dentro = (lungi) => (c) => c.f > 0 && c.f < lungi && Math.abs(c.x) < 45, qui = daDietro(m) ? 100 : 78;
  m.colpi = m.colpi.filter((c) => dentro(c.su ? 190 : qui)(c));
  m.colpiNemici = m.colpiNemici.filter(dentro(m.boss ? 150 : qui));  // il boss spara mentre arriva da lontano
}

function muoviRaccolte(m, dt) {
  for (const r of m.raccolte) { r.f -= 5.5 * dt; r.t += dt; }
  m.raccolte = m.raccolte.filter((r) => r.f > R.CAMPO.fUscita);
}

// ---- Urti: contano solo fra cose alla stessa altezza ----
// ly: nell'assalto i nostri colpi perdonano qualche metro di altezza
const vicini = (a, b, lx, lf, ly = 2) =>
  Math.abs(a.x - b.x) < lx && Math.abs(a.f - b.f) < lf && Math.abs(a.y - b.y) < ly;

function controllaUrti(m) {
  const u = m.ufo;
  colpisciCastello(m);
  for (const c of m.colpi) {
    if (c.usato) continue;
    const n = m.nemici.find((k) => !k.morto && (k.rotta === 'difesa' ? k.f < 95 && vicini(c, k, 3, 2, 5) : k.f < R.CAMPO.fVisibile && vicini(c, k, k.largo || 2.3, k.lungo || 2)));
    if (!n) continue;
    c.usato = true;
    n.hp -= c.danno;
    m.attiOstili++;
    if (n.capo) n.capo.allarme = true; else if (n.aspetto === 'trasportatore') n.allarme = true;
    if (n.rotta === 'punta' && n.aspetta > 0.1) n.aspetta = 0.1;  // colpito mentre prende la mira: si butta subito
    if (n.hp <= 0) abbatti(m, n);
    else evento(m, 'ammaccato', { id: n.id, x: n.x, f: n.f, y: n.y });
  }
  m.colpi = m.colpi.filter((c) => !c.usato);

  for (const r of m.raccolte) {
    if (u.esploso || !vicini(r, u, 3.2, 3.2)) continue;
    r.presa = true;
    raccogli(m, r);
  }
  m.raccolte = m.raccolte.filter((r) => !r.presa);

  const addosso = (k) => !k.morto && vicini(k, u, (k.largo || 2) + R.URTO.lato, (k.lungo || 1.7) + R.URTO.lungo);
  if (u.passaggio || u.invulnerabile > 0) {
    // protetti: l'urto non fa danno, ma si deve capire che c'è stato. Una volta sola per aereo
    const n = !u.passaggio && !u.esploso && m.nemici.find((k) => !k.parato && addosso(k));
    if (n) { n.parato = true; evento(m, 'parato'); }
    togliMorti(m); return;
  }
  const colpo = m.colpiNemici.find((c) => vicini(c, u, 1.2, 1.1));
  if (colpo) {
    colpo.usato = true;
    m.colpiNemici = m.colpiNemici.filter((c) => !c.usato);
    colpisciUfo(m);
  } else {
    const n = m.nemici.find(addosso);
    if (n) { if (!n.largo) abbatti(m, n, true); colpisciUfo(m, true); }  // il Trasportatore è troppo grosso: resta in volo
  }
  togliMorti(m);
}

const togliMorti = (m) => { m.nemici = m.nemici.filter((n) => !n.morto); };

function abbatti(m, n, perScontro = false) {
  n.morto = true;
  evento(m, 'abbattuto', { id: n.id, x: n.x, f: n.f, y: n.y, vx: n.vx, vf: n.vf, aspetto: n.aspetto, castello: !!m.castello?.dentro });
  if (perScontro) return;
  m.abbattuti++;
  m.punti += n.punti;
  const qui = { x: Math.max(-23, Math.min(23, n.x)), f: n.f, y: n.y, t: 0 };
  if (n.aspetto === 'trasportatore') {
    for (let i = 0; i < R.BOMBE_PER_CONVOGLIO; i++) m.raccolte.push({ tipo: 'bomba', ...qui, x: qui.x + (i - 2) * 1.5, f: n.f + (i % 2) * 2 });
    return;
  }
  if (m.castello?.dentro) { if (m.abbattuti % 10 === 0) raccogli(m, { tipo: 'arma' }); return; }  // niente casse in mezzo alla scena
  if (m.abbattuti % 10 === 0) m.raccolte.push({ tipo: 'arma', ...qui });
  else if (m.caso() < R.probabilitaRiparazione(m.ufo.danni)) m.raccolte.push({ tipo: 'riparazione', ...qui });
}

function raccogli(m, r) {
  const u = m.ufo;
  if (r.tipo === 'bomba') {
    const prima = u.bombe;
    u.bombe = Math.min(R.BOMBE_MAX, u.bombe + 1);
    evento(m, 'raccolta', { cosa: 'bomba' });
    if (!prima && !m.boss) evento(m, 'comunicato', { testo: 'BOMBE A BORDO: SCENDI CON Z', tono: 'bene' });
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

// scontro: un aereo addosso, 'boss' il bombardiere, 'cavo' di un pallone; non un proiettile. Stesso danno, ma si deve riconoscere
export function colpisciUfo(m, scontro = false) {
  const u = m.ufo;
  if (m.immortale) { u.invulnerabile = R.INVULNERABILE; evento(m, 'parato'); return; }
  const danno = R.subisci(u.danni, m.caso);
  u.invulnerabile = R.INVULNERABILE; u.rinata = danno === 'nucleo';
  if (danno === 'arma') { u.armaPersa = u.arma > 1 ? 1 : 0; u.arma -= u.armaPersa; }
  if (danno === 'nucleo') {
    u.vite--;
    u.danni = R.creaDanni(m.caso);
    u.armaPersa = 0;  // il livello d'arma perso con la vita non torna più, come nel 2D
    u.esploso = R.RINASCITA;
    u.invulnerabile = R.RINASCITA + 2.5;
    m.colpiNemici = [];
  }
  evento(m, 'colpito', { danno, lato: u.danni.dettagli[danno], scontro });
  if (u.vite <= 0) { m.finita = true; m.esito = 'perduta'; evento(m, 'fine'); }
}

export const allertaDi = (m) => R.allerta({ ...m.danni, bersaglio: m.bersagli, aereo: m.abbattuti, campanile: m.campanili, castello: +castelloGiu(m), boss: +(m.boss?.fase === 'cade') });
// Case, mezzi e alberi sono solo disegno: chi disegna dice qui che cosa si è rotto, e la Terra ne tiene conto.
export function danneggia(m, rotti) { for (const cosa of rotti) m.danni[cosa]++; }

// Che cosa ci si porta nel giro dopo, premio compreso.
export function seguitoDi(m) {
  const premio = R.premio(m.bersagli), u = m.ufo;
  return {
    giro: m.giro + 1, generazione: R.generazioneDopo(m.generazione, allertaDi(m)), punti: m.punti, arma: Math.min(R.LIVELLO_ARMA_MAX, u.arma + u.armaPersa),  // il mezzo si ripara fra un giro e l'altro, arma compresa
   
    castello: m.castello?.parti.filter((p) => p.giu).map((p) => p.nome) || [],
    vite: Math.min(5, u.vite + (premio === 'vita' ? 1 : 0)),
    bombe: Math.min(R.BOMBE_MAX, u.bombe + ({ vita: 10, bombe10: 10, bombe5: 5 }[premio] || 0)),
  };
}
