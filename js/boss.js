// BOSS DI FERRARA: bombardiere quadrimotore del 1946 col reattore rosso sul dorso. Facile apposta, con poche armi.
// Ci supera, si mette davanti e spara all'indietro; lo si combatte visto da dietro. Qui le regole, senza grafica
// (gira anche in Node); lo disegna boss-disegno.js. Radar e antenna distrutti a terra lo fanno arrivare già indebolito.
import { BOSS as B, VELOCITA_COLPO_NEMICO, VELOCITA_TERRENO } from './regole.js';

const liscio = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

// Che cosa gli manca quando arriva, secondo i siti distrutti.
export function creaBoss(obiettivi, richiesti) {
  const senzaRadar = obiettivi.radar >= richiesti, senzaAntenna = obiettivi.antenna >= richiesti;
  return {
    fase: 'attesa', t: 0, dentro: false, finito: false, x: 0, y: 60, f: B.nasce, vx: 0, vy: 0, stretta: B.campo.xMax, cadeVerso: 1, aTerra: false,
    senzaRadar, senzaAntenna, ritiro: B.ritiro, mira: null,
    parti: B.parti.map((p) => { const hp = Math.round(p.hp * (senzaAntenna ? B.fragile : 1)); return { ...p, hp, tutti: hp, giu: false, spara: p.prima, punta: false, quando: -9, preso: 0, x: p.dx, y: 60, f: B.nasce, vx: 0, vy: 0, velocita: 0, rotta: 'boss' }; }),
  };
}

// Il cannone di coda copre il reattore: finché c'è, da dietro non ci si arriva.
const coperto = (b, p) => p.nome === 'reattore' && b.parti.some((q) => q.nome === 'cannone' && !q.giu);

export const daColpire = (b) => b.parti.filter((p) => !p.giu && !coperto(b, p));

// azioni: { evento, raccogli } di chi tiene la partita. b.finito dice che il livello può chiudersi.
export function muoviBoss(m, dt, azioni) {
  const b = m.boss, u = m.ufo, { evento } = azioni;
  b.t += dt;
  if (b.fase === 'attesa') {  // si aspetta che la navicella sia in alto
    if (u.quota !== 'alta' || u.passaggio) return;
    Object.assign(b, { fase: 'arriva', t: 0, dentro: true, stretta: Math.max(B.campo.xMax, Math.abs(u.x)) });
    evento('boss', { senzaRadar: b.senzaRadar, senzaAntenna: b.senzaAntenna });
  }
  b.stretta = Math.max(B.campo.xMax, b.stretta - 18 * dt);
  const xPrima = b.x, yPrima = b.y;
  if (b.fase === 'arriva') {  // passa sopra la navicella e le si mette davanti
    const k = (b.t - B.attende) / B.arriva;
    b.f = B.nasce + (B.posto.f - B.nasce) * liscio(k); b.y = 60 + (B.posto.y - 60) * liscio(k * 1.5 - 0.5);
    if (k >= 1) { b.fase = 'combatte'; b.t = 0; }
  } else if (b.fase === 'combatte') {
    b.x = Math.sin(b.t * 2 * Math.PI / B.periodo) * B.ondeggia * Math.min(1, b.t / 3); b.y = B.posto.y + Math.sin(b.t * 0.7) * 1.5;
    if (m.attiOstili === 0 && (b.ritiro -= dt) <= 0) {
      b.fase = 'ritira'; b.t = 0; b.mira = null; m.colpiNemici = [];  // se ne va davvero: nessun colpo di coda
      evento('bossRitira'); evento('comunicato', { testo: 'IL BOMBARDIERE SI RITIRA: NESSUN ATTO OSTILE', tono: 'bene' });
    }
  } else if (b.fase === 'ritira') { b.f += Math.min(45, 10 + b.t * 12) * dt; b.y += 5 * dt; }
  else if (b.aTerra) b.f -= VELOCITA_TERRENO * dt;  // il relitto resta dov'è caduto e scorre col terreno
  else {
    b.y -= Math.min(14, b.t * 4) * dt; b.f += 4 * dt; b.x += b.cadeVerso * 2.5 * dt;
    if (b.y <= 1.5) { b.aTerra = true; evento('bossTerra', { x: b.x, f: b.f }); }
  }
  b.vx = (b.x - xPrima) / dt; b.vy = (b.y - yPrima) / dt;
  for (const p of b.parti) { p.x = b.x + p.dx; p.y = b.y + p.dy; p.f = b.f + p.df; p.vx = b.vx; p.vy = b.vy; }
  if (b.fase === 'cade' || b.fase === 'ritira') { if (b.t >= B.dopo) b.finito = true; return; }
  if (b.fase !== 'combatte') return;
  colpisci(m, b, azioni);
  if (b.fase !== 'combatte') return;
  scegliMira(b, u);
  for (const p of b.parti) if (p.pausa && !p.giu) spara(m, b, p, dt, evento);
}

// La parte più in linea col muso; chi è già agganciato si tiene un po' di più.
function scegliMira(b, u) {
  const storto = (p) => Math.abs(p.x - u.x) / ((p.largo + 1) * (p === b.mira ? 1.3 : 1));
  b.mira = daColpire(b).filter((p) => storto(p) < 1).sort((p, q) => storto(p) - storto(q))[0] || null;
}

function spara(m, b, p, dt, evento) {
  const u = m.ufo, centrale = p.nome === 'cannone';
  p.spara -= dt;
  // Col radar prende la mira, e si vede: la spia si accende prima del colpo.
  p.punta = centrale && !b.senzaRadar && p.spara < B.avviso;
  if (p.spara > 0) return;
  p.spara = p.pausa * (centrale && b.senzaRadar ? B.lento : 1) * (m.attiOstili ? 1 : 1 + B.calma * (1 - b.ritiro / B.ritiro));
  const f = p.f - 2, t = (f - u.f) / VELOCITA_COLPO_NEMICO;
  // Senza radar tira a caso dietro di sé. I cannoncini tirano sempre dritto.
  const meta = b.senzaRadar ? { x: p.x + (centrale ? (m.caso() - 0.5) * 16 : 0), y: B.campo.yMin + m.caso() * (B.campo.yMax - B.campo.yMin) } : { x: centrale ? u.x : p.x, y: u.y };
  for (const k of centrale ? [-B.ventaglio, 0, B.ventaglio] : [0]) m.colpiNemici.push({ x: p.x, f, y: p.y, vx: (meta.x + k - p.x) / t, vy: (meta.y - p.y) / t, vf: -VELOCITA_COLPO_NEMICO });
  evento('sparoNemico', { x: p.x });
}

function colpisci(m, b, { evento, raccogli }) {
  for (const c of m.colpi) {
    const p = b.parti.find((q) => !q.giu && !coperto(b, q) && Math.abs(c.x - q.x) < q.largo && Math.abs(c.y - q.y) < q.alto && c.f > q.f - 1.3 && c.f < q.f + 2);
    if (!p) continue;
    c.usato = true; m.attiOstili++;
    // i colpi della stessa raffica arrivano quasi insieme: insieme contano al massimo B.raffica
    if (b.t - p.quando > 0.1) { p.quando = b.t; p.preso = 0; }
    const danno = Math.min(c.danno, B.raffica - p.preso);
    p.preso += danno; p.hp -= danno;
    if (p.hp > 0) { evento('ammaccato', { x: c.x, f: p.f - 1.2, y: p.y }); continue; }
    p.giu = true; p.punta = false; m.punti += p.punti;
    evento('bossPezzo', { nome: p.nome, x: p.x, y: p.y, f: p.f });
    if (p.nome === 'cannone') { evento('comunicato', { testo: 'CANNONE DISTRUTTO: ORA IL REATTORE ROSSO', tono: 'avviso' }); if (m.ufo.danni.applicati.length) raccogli({ tipo: 'riparazione' }); }
    if (p.nome === 'reattore') {
      Object.assign(b, { fase: 'cade', t: 0, mira: null, cadeVerso: b.x < 0 ? 1 : -1 }); m.colpiNemici = [];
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
  if (b.fase !== 'arriva' && !(b.fase === 'combatte' && b.t < 2)) return null;
  const manca = [b.senzaRadar && 'RADAR DISTRUTTO: SPARA A CASO', b.senzaAntenna && 'ANTENNA DISTRUTTA: CORAZZA A PEZZI'].filter(Boolean);
  return { titolo: 'BOMBARDIERE PESANTE', testo: manca.join('\n') || 'RADAR E ANTENNA FUNZIONANO: È AL COMPLETO' };
}
export function statoBoss(m) {
  const b = m.boss;
  if (b?.fase !== 'combatte') return '';
  if (m.attiOstili === 0) return `SI RITIRA FRA ${Math.floor(b.ritiro / 60)}:${String(Math.floor(b.ritiro % 60)).padStart(2, '0')}`;
  const p = b.parti.find((q) => q.nome === 'cannone' && !q.giu) || b.parti.find((q) => q.nome === 'reattore');
  return `${p.nome.toUpperCase()} ${'■'.repeat(Math.ceil(p.hp / p.tutti * 8)).padEnd(8, '□')}`;
}
