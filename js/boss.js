// BOSS DI FERRARA: bombardiere quadrimotore del 1946 col reattore rosso sul dorso, armato dappertutto.
// Un duello a passaggi, come una giostra: carica di fronte sparando, ci sfiora (o ci si scontra), ci risupera da sopra
// col reattore scoperto, si allontana, vira e torna. Qui le regole, senza grafica (gira anche in Node); lo disegna
// boss-disegno.js. Davanti cannone e cannoncini; dietro due torrette e i razzi. Radar, deposito e antenna distrutti a terra
// lo fanno arrivare già indebolito, mai disarmato.
import { BOSS as B, VELOCITA_TERRENO } from './regole.js';

const liscio = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const fra = (v, a, b) => Math.max(a, Math.min(b, v));

// fase: attesa, arriva, combatte, poi cade o ritira. passo, mentre combatte: carica, dietro, sorpasso, virata.
// giro: dove guarda il muso (0 come noi, pi greco verso di noi).
export function creaBoss(obiettivi, richiesti) {
  const senzaRadar = obiettivi.radar >= richiesti, senzaDeposito = obiettivi.deposito >= richiesti, senzaAntenna = obiettivi.antenna >= richiesti, f = B.carica.da + B.carica.velocita * B.annuncia;
  return {
    fase: 'attesa', passo: 'carica', t: 0, tp: 0, giri: 0, dentro: false, finito: false, x: 0, y: 36, f, vx: 0, vy: 0, vf: 0, giro: Math.PI, lato: -1, piega: 0,
    stretta: B.campo.xMax, cadeVerso: 1, aTerra: false, urtato: false, lanci: [], senzaRadar, senzaDeposito, senzaAntenna, ritiro: B.ritiro, mira: null,
    parti: B.parti.map((p) => { const hp = Math.round(p.hp * (senzaAntenna ? B.fragile : 1)); return { ...p, hp, tutti: hp, giu: false, spara: p.prima, punta: false, quando: -9, preso: 0, x: p.dx, y: 36, f, vx: 0, vy: 0, velocita: 0, rotta: 'boss' }; }),
  };
}

// Di fronte si vedono le armi del muso; il reattore e le armi di coda si colpiscono solo quando ci ha superato.
const esposto = (b, p) => (p.nome === 'reattore' || p.dietro ? b.passo === 'sorpasso' && b.f > B.sorpasso.scoperto : b.passo === 'carica' && b.f > B.campo.f + 20);
export const daColpire = (b) => b.parti.filter((p) => !p.giu && esposto(b, p));

// azioni: { evento, raccogli, urta } di chi tiene la partita. b.finito dice che il livello può chiudersi.
export function muoviBoss(m, dt, azioni) {
  const b = m.boss, u = m.ufo, { evento } = azioni;
  b.t += dt;
  if (b.fase === 'attesa') {  // si aspetta che la navicella sia in alto
    if (u.quota !== 'alta' || u.passaggio) return;
    Object.assign(b, { fase: 'arriva', t: 0, dentro: true, stretta: Math.max(B.campo.xMax, Math.abs(u.x)) });
    evento('boss', { senzaRadar: b.senzaRadar, senzaDeposito: b.senzaDeposito, senzaAntenna: b.senzaAntenna });
  }
  b.stretta = Math.max(B.campo.xMax, b.stretta - 18 * dt);
  const prima = { x: b.x, y: b.y, f: b.f };
  if (b.fase === 'arriva') {  // un punto in fondo che cresce
    if (b.t > B.attende) b.f -= B.carica.velocita * dt;
    if (b.f <= B.carica.da) { b.fase = 'combatte'; b.t = 0; cambia(b, 'carica'); }
  } else if (b.fase === 'combatte') {
    if (m.attiOstili === 0) b.ritiro -= dt;
    b.tp += dt;
    PASSI[b.passo](m, b, dt, azioni);
  } else if (b.fase === 'ritira') { b.f += Math.min(45, 12 + b.t * 12) * dt; b.y += 5 * dt; }
  else if (b.aTerra) b.f -= VELOCITA_TERRENO * dt;  // il relitto resta dov'è caduto e scorre col terreno
  else {
    const q = Math.exp(-b.t * 1.5), s = b.slancio;  // lo slancio che aveva si spegne un po' alla volta
    b.y += (s.vy * q - Math.min(14, b.t * 4)) * dt; b.f += (4 + (s.vf - 4) * q) * dt; b.x += (b.cadeVerso * 2.5 * (1 - q) + s.vx * q) * dt;
    if (b.y <= 1.5) { b.aTerra = true; b.t = Math.min(b.t, B.dopo - 3);  // tre secondi per guardarlo bruciare, da qualunque altezza sia caduto
      evento('bossTerra', { x: b.x, f: b.f }); }
  }
  // passando da 'dietro' al sorpasso si sposta mentre non si vede: non è velocità
  const visto = b.passo !== 'dietro' && !(b.passo === 'sorpasso' && b.tp <= dt);
  b.vx = visto ? (b.x - prima.x) / dt : 0; b.vy = visto ? (b.y - prima.y) / dt : 0; b.vf = visto ? (b.f - prima.f) / dt : 0;
  const s = Math.sin(b.giro), c = Math.cos(b.giro);
  for (const p of b.parti) { p.x = b.x + p.dx * c - p.df * s; p.y = b.y + p.dy; p.f = b.f + p.dx * s + p.df * c; p.vx = b.vx; p.vy = b.vy; p.velocita = -b.vf; }
  if (b.fase === 'cade' || b.fase === 'ritira') { if (b.t >= B.dopo) b.finito = true; return; }
  if (b.fase !== 'combatte') return;
  colpisci(m, b, azioni);
  if (b.fase !== 'combatte') return;
  muoviRazzi(m, b, dt, evento);
  scegliMira(m, b);
  const davanti = b.passo === 'carica' && b.f < B.spara.da && b.f > B.spara.a, dietro = b.passo === 'sorpasso' && b.f > B.coda.da;
  for (const p of b.parti) { if ((p.dietro ? dietro : davanti) && p.pausa && !p.giu) spara(m, b, p, dt, evento); else p.punta = false; }
}

// Partono a turno dalle due ali, curvano verso la navicella, negli ultimi istanti tirano dritto. Un colpo solo li abbatte, e non è un atto ostile.
function muoviRazzi(m, b, dt, evento) {
  const u = m.ufo, Z = B.razzi;
  while (b.passo === 'virata' && b.lanci.length && b.tp >= b.lanci[0].quando) {
    const { p } = b.lanci.shift();
    if (b.giri === 1 && !b.visti) { b.visti = true; evento('comunicato', { testo: 'RAZZI! ABBATTILI O SCANSATI ALL\'ULTIMO', tono: 'male' }); }
    m.colpiNemici.push({ razzo: true, rotta: 'boss', nome: 'razzo', largo: Z.largo, velocita: Z.velocita, x: p.x, y: p.y, f: p.f - 2, vx: Math.sign(p.dx) * 7, vy: 3, vf: -Z.velocita });
    evento('razzo', { x: p.x });
  }
  const forza = Z.sterza * (b.senzaRadar ? B.cieco : 1) * dt;
  for (const c of m.colpiNemici) {
    if (!c.razzo) continue;
    const resta = (c.f - u.f) / Z.velocita;
    if (resta > Z.fissa) { c.vx += fra((u.x - c.x) / resta - c.vx, -forza, forza); c.vy += fra((u.y - c.y) / resta - c.vy, -forza, forza); }
    const k = m.colpi.find((q) => !q.usato && Math.abs(q.x - c.x) < Z.largo && Math.abs(q.y - c.y) < 2 && Math.abs(q.f - c.f) < 2);
    if (k) { k.usato = c.usato = true; m.punti += Z.punti; evento('razzoGiu', { x: c.x, y: c.y, f: c.f }); }
  }
  m.colpi = m.colpi.filter((c) => !c.usato); m.colpiNemici = m.colpiNemici.filter((c) => !c.usato);
}

// A partita persa tutto si ferma, ma un aereo che riempie lo schermo non può restare appeso: tira dritto e passa.
export function prosegui(b, dt) { b.mira = null; for (const p of b.parti) p.punta = false; if (b.fase === 'combatte') { b.x += b.vx * dt; b.y += b.vy * dt; b.f += b.vf * dt; } }

function cambia(b, passo) {
  b.passo = passo; b.tp = 0;
  if (passo === 'carica') { b.urtato = false; b.giri++; }
  if (passo === 'carica' || passo === 'sorpasso') for (const p of b.parti) p.spara = p.prima;
  // i primi della lista partono subito, da un'ala e dall'altra
  if (passo === 'virata') { b.lanci = []; for (let i = 0; i < (b.senzaDeposito ? 1 : B.razzi.colonna); i++) for (const p of b.parti) if (p.nome.startsWith('razzi') && !p.giu) b.lanci.push({ p, quando: b.lanci.length * B.razzi.ogni }); }
}

const PASSI = {
  // viene addosso: corregge la rotta fino a 'fissa', poi tira dritto. Senza radar insegue piano, e si scansa meglio.
  carica(m, b, dt, { evento, urta }) {
    const u = m.ufo, C = B.carica, prima = b.f, insegue = b.f > C.fissa;
    b.f -= C.velocita * dt; b.giro = -b.lato * Math.PI;
    if (insegue && b.f <= C.fissa && b.giri < 3) evento('comunicato', { testo: b.senzaRadar ? 'SENZA RADAR TI INSEGUE MALE: SPOSTATI' : 'TI VIENE ADDOSSO: SPOSTATI, MEGLIO IN SU O IN GIÙ', tono: 'male' });
    const mx = fra(u.x, -C.x, C.x), my = fra(u.y, C.yMin, C.yMax), cieco = b.senzaRadar ? B.cieco : 1, lx = C.laterale * cieco, ly = 5 * cieco, molla = 1 - Math.exp(-dt * 5);
    b.sx = (b.sx || 0) + ((insegue ? fra((mx - b.x) * 2, -lx, lx) : 0) - (b.sx || 0)) * molla;
    b.sy = (b.sy || 0) + ((insegue ? fra((my - b.y) * 2, -ly, ly) : 0) - (b.sy || 0)) * molla;
    b.x += b.sx * dt; b.y += b.sy * dt; b.piega = b.sx * 0.03;
    const dx = Math.abs(b.x - u.x), dy = Math.abs(b.y - u.y), df = Math.abs(b.f - u.f);
    // fusoliera lunga e stretta, ali larghe e sottili
    // la protezione dopo un proiettile non ferma trenta metri di aereo; quella di chi è appena tornato sì
    if (!b.urtato && !(u.rinata && u.invulnerabile > 0) && u.esploso <= 0 && ((dx < 2.8 && dy < 2.8 && df < 13) || (dx < 15 && dy < 1.7 && df < 4.5))) {
      b.urtato = true; urta();
      // anche lui si ammacca, ma non si abbatte così: non è un atto ostile
      const p = b.parti.find((q) => q.nome === 'cannone' && !q.giu) || b.parti.find((q) => q.nome === 'reattore');
      p.hp = Math.max(1, p.hp - B.urto);
    }
    if (prima > u.f && b.f <= u.f) evento('bossPassa', { x: b.x, y: b.y });
    if (b.f <= C.a) cambia(b, 'dietro');
  },
  dietro(m, b) {
    if (b.tp < B.dietro) return;
    cambia(b, 'sorpasso');
    Object.assign(b, { f: B.sorpasso.da, y: B.sorpasso.alto, x: m.ufo.x * 0.5, sx: 0, sy: 0, giro: 0, piega: 0, xS: m.ufo.x * 0.5 });
  },
  sorpasso(m, b, dt, { evento }) {
    const S = B.sorpasso, prima = b.f;
    b.f += (S.svelto + (S.piano - S.svelto) * liscio(b.tp / S.rallenta)) * dt;
    b.y = S.y + (S.alto - S.y) * (1 - liscio((b.tp - 0.9) / 2));
    const onda = b.tp * 0.9; b.x = b.xS * (1 - liscio(b.tp / 6)) + Math.sin(onda) * 6 * liscio(b.tp / 3); b.piega = -b.vx * 0.03;
    if (prima <= S.scoperto && b.f > S.scoperto && b.giri < 3) evento('comunicato', { testo: 'TI HA SUPERATO: SPARA AL REATTORE ROSSO', tono: 'avviso' });
    if (b.f < S.a) return;
    if (m.attiOstili === 0 && b.ritiro <= 0) {  // se ne va mentre si allontana: non si gira più
      b.fase = 'ritira'; b.t = 0; b.mira = null; m.colpiNemici = [];  // se ne va davvero: nessun colpo di coda
      evento('bossRitira'); evento('comunicato', { testo: 'IL BOMBARDIERE SI RITIRA: NESSUN ATTO OSTILE', tono: 'bene' });
      return;
    }
    cambia(b, 'virata'); b.lato = Math.abs(m.ufo.x) < 4 ? (m.caso() < 0.5 ? -1 : 1) : Math.sign(m.ufo.x);  // torna dal lato dove siamo, se no non farebbe in tempo a raggiungerci
    b.corsa = S.piano; b.arco = 0;
  },
  // dritto fino in fondo, poi mezzo cerchio inclinato: si vede tutta la pianta dell'ala
  virata(m, b, dt) {
    const V = B.virata;
    b.y += (36 - b.y) * (1 - Math.exp(-dt));
    if (b.f < V.da && !b.arco) { b.corsa = Math.min(V.velocita, b.corsa + 22 * dt); b.f += b.corsa * dt; b.piega = 0; return; }
    b.arco = Math.min(Math.PI, b.arco + Math.PI / V.secondi * dt);
    const v = V.raggio * Math.PI / V.secondi;
    b.x += b.lato * Math.sin(b.arco) * v * dt; b.f += Math.cos(b.arco) * v * dt;
    b.giro = -b.lato * b.arco; b.piega = -b.lato * 0.85 * Math.sin(b.arco);
    if (b.arco >= Math.PI) cambia(b, 'carica');
  },
};

// La parte più in linea col muso; chi è già agganciato si tiene un po' di più.
// Mentre vira, senza niente di scoperto, si agganciano i suoi razzi.
function scegliMira(m, b) {
  const u = m.ufo, parti = daColpire(b), scelte = parti.length ? parti : m.colpiNemici.filter((c) => c.razzo && c.f > u.f + 6);
  const storto = (p) => Math.abs(p.x - u.x) / ((p.largo + 1) * (p === b.mira ? 1.3 : 1));
  b.mira = scelte.filter((p) => storto(p) < 1).sort((p, q) => storto(p) - storto(q))[0] || null;
}

function spara(m, b, p, dt, evento) {
  const u = m.ufo, centrale = p.nome === 'cannone';
  p.spara -= dt;
  // Col radar prende la mira, e si vede: la spia si accende prima del colpo.
  p.punta = centrale && !b.senzaRadar && p.spara < B.avviso;
  if (p.spara > 0) return;
  p.spara = p.pausa * (centrale && b.senzaRadar ? B.lento : 1) * (!centrale && b.senzaDeposito ? B.scarso : 1) * (m.attiOstili ? 1 : 1 + B.calma * (1 - Math.max(0, b.ritiro) / B.ritiro));
  const colpo = p.dietro ? B.coda.colpo : B.colpo, f = p.f - 2, t = (f - u.f) / colpo, errore = (k) => (centrale && b.senzaRadar ? (m.caso() - 0.5) * B.sbaglia[k] : 0);
  // Senza radar il cannone tira verso di noi ma sbaglia. Nelle torrette c'è un mitragliere, che vede da sé. I cannoncini tirano sempre dritto.
  const meta = { x: (centrale || p.dietro ? u.x : p.x) + errore(0), y: u.y + errore(1) };
  for (const k of centrale ? [-B.ventaglio, 0, B.ventaglio] : [0]) m.colpiNemici.push({ x: p.x, f, y: p.y, vx: (meta.x + k - p.x) / t, vy: (meta.y - p.y) / t, vf: -colpo });
  evento('sparoNemico', { x: p.x, grosso: centrale });
}

function colpisci(m, b, { evento, raccogli }) {
  for (const c of m.colpi) {
    const p = b.parti.find((q) => !q.giu && (c.su === q || esposto(b, q)) && Math.abs(c.x - q.x) < q.largo && Math.abs(c.y - q.y) < q.alto && c.f > q.f - 1.3 && c.f < q.f + 2);
    if (!p) continue;
    c.usato = true; m.attiOstili++;
    // i colpi della stessa raffica arrivano quasi insieme: insieme contano al massimo B.raffica
    if (b.t - p.quando > 0.1) { p.quando = b.t; p.preso = 0; }
    const danno = Math.min(c.danno, B.raffica - p.preso);
    p.preso += danno; p.hp -= danno;
    if (p.hp > 0) { evento('ammaccato', { x: c.x, f: p.f - 1.2, y: p.y, nucleo: p.nome === 'reattore' }); continue; }
    p.giu = true; p.punta = false; m.punti += p.punti;
    evento('bossPezzo', { nome: p.nome, x: p.x, y: p.y, f: p.f });
    if (p.nome === 'cannone') { evento('comunicato', { testo: 'CANNONE DISTRUTTO: ORA LA CARICA FA MENO PAURA', tono: 'avviso' }); if (m.ufo.danni.applicati.length) raccogli({ tipo: 'riparazione' }); }
    if (p.nome.startsWith('torretta') || p.nome.startsWith('razzi')) evento('comunicato', { testo: p.nome.startsWith('torretta') ? 'TORRETTA DISTRUTTA' : 'LANCIARAZZI DISTRUTTO', tono: 'avviso' });
    if (p.dietro && m.ufo.arma < 3) raccogli({ tipo: 'arma' });  // chi è arrivato con un'arma debole se la rifà qui, se no il duello non finisce più
    if (p.nome === 'reattore') {
      Object.assign(b, { fase: 'cade', t: 0, mira: null, slancio: { vx: b.vx, vy: b.vy, vf: b.vf }, cadeVerso: b.x < 0 ? 1 : -1 }); m.colpiNemici = [];
      evento('bossCade', { x: b.x, y: b.y, f: b.f }); evento('comunicato', { testo: 'BOMBARDIERE ABBATTUTO', tono: 'bene' });
      break;
    }
  }
  m.colpi = m.colpi.filter((c) => !c.usato);
}

// Ciò che lo schermo deve dire: all'arrivo che cosa gli manca, poi quanto resiste o quanto manca al ritiro.
export function avvisoBoss(m) {
  const b = m.boss;
  if (!b || m.finita) return null;
  if (b.fase === 'attesa') return { titolo: 'BOMBARDIERE PESANTE', testo: 'TI STA PIOMBANDO ADDOSSO: SI SALE' };
  if (b.fase !== 'arriva' && !(b.fase === 'combatte' && b.t < 0.5)) return null;
  const manca = [b.senzaRadar && 'MIRA MALE', b.senzaDeposito && 'POCHE MUNIZIONI', b.senzaAntenna && 'CORAZZA A PEZZI'].filter(Boolean);
  return { titolo: manca.length ? 'BOMBARDIERE INDEBOLITO' : 'BOMBARDIERE PESANTE', testo: manca.join('\n') || 'È AL COMPLETO' };
}
// La parte più importante fra quelle scoperte adesso: il cannone, poi il cannoncino più vicino, o il reattore. Null se non si colpisce niente.
export function bersaglioBoss(m) {
  const b = m.boss;
  if (b?.fase !== 'combatte') return null;
  const parti = daColpire(b), u = m.ufo;
  return parti.find((p) => p.nome === 'cannone' || p.nome === 'reattore') || parti.filter((p) => Math.abs(p.x) < B.campo.xMax + p.largo /* solo dove si può arrivare */).sort((p, q) => Math.abs(p.x - u.x) - Math.abs(q.x - u.x))[0] || null;
}
// Cerchio rosso acceso: si spara. Spento: prima ci si allinea.
const inLinea = (b, p, cosa) => (!b.mira ? { testo: 'ALLINEATI ' + cosa, tipo: 'allinea' } : { testo: b.mira === p ? 'SPARA ' + cosa : 'SPARA: SEI A SEGNO', tipo: 'spara' });
// Che cosa fare in questo momento, in due parole: { testo, tipo: 'spara' | 'allinea' | 'schiva' | 'aspetta' }.
export function ordineBoss(m) {
  const b = m.boss;
  if (b?.fase !== 'combatte' || m.finita) return null;
  const p = bersaglioBoss(m);
  if (b.passo === 'carica') {
    if (b.f <= B.carica.fissa || !p) return b.f > m.ufo.f ? { testo: 'SCHIVA!', tipo: 'schiva' } : { testo: 'ASPETTA: STA PASSANDO', tipo: 'aspetta' };
    return inLinea(b, p, p.nome === 'cannone' ? 'AL CANNONE' : 'AI CANNONCINI');
  }
  if (p) return inLinea(b, p, 'AL REATTORE ROSSO');
  if (b.passo !== 'virata') return { testo: 'ASPETTA: STA PASSANDO', tipo: 'aspetta' };
  return b.lanci.length || m.colpiNemici.some((c) => c.razzo) ? { testo: 'RAZZI: ABBATTILI O SCHIVALI', tipo: 'schiva' } : { testo: 'STA TORNANDO', tipo: 'aspetta' };
}
export function statoBoss(m) {
  const b = m.boss;
  if (b?.fase !== 'combatte') return '';
  if (m.attiOstili === 0) { const q = Math.max(0, b.ritiro); return q ? `SI RITIRA FRA ${Math.floor(q / 60)}:${String(Math.floor(q % 60)).padStart(2, '0')}` : 'STA PER RITIRARSI'; }
  const p = (b.passo === 'carica' && b.parti.find((q) => q.nome === 'cannone' && !q.giu)) || b.parti.find((q) => q.nome === 'reattore');
  return `${p.nome.toUpperCase()} ${'■'.repeat(Math.ceil(p.hp / p.tutti * 8)).padEnd(8, '□')}`;
}
