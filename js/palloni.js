// PALLONI DI SBARRAMENTO: il cavo d'acciaio si schiva, il pallone è pieno di idrogeno e si incendia.
// Qui c'è come si comportano, senza grafica (gira anche in Node); li disegna palloni-disegno.js.
import { PALLONE as P, QUOTA_ALTA } from './regole.js';

// posti: [x, s] lungo la rotta. Sono legati a terra: scorrono con lei.
export const creaPalloni = (posti = []) => posti.map(([x, s], i) => ({ id: i, x, s, f: 999, vento: 0, hp: P.hp, stato: null, da: 0 }));

// Dove sta il cavo a una certa altezza: in cima il vento lo sposta, a terra è fermo.
export const cavoA = (p, y) => p.x + p.vento * (y / P.alto);

// azioni: { evento, colpisci } di chi tiene la partita.
export function muoviPalloni(m, dt, { evento, colpisci }) {
  const u = m.ufo;
  for (const p of m.palloni) {
    p.f = p.s - m.scorrimento;
    if (p.f > 130) continue;
    p.vento = Math.sin(m.t * 0.55 + p.id * 1.9) * P.vento;
    if (p.stato) { p.da += dt; continue; }
    // da bassi i palloni stanno sopra, fuori dalla vista: l'avviso è un altro. Ognuno una volta sola
    const quota = u.passaggio?.a || u.quota;
    if (!m.avvisoPalloni[quota] && p.f < 78 && p.f > u.f) { m.avvisoPalloni[quota] = true; evento('comunicato', { testo: quota === 'bassa' ? 'PALLONI SOPRA DI TE: SCHIVA I CAVI' : 'PALLONI DI SBARRAMENTO: SCHIVA I CAVI, IL PALLONE BRUCIA', tono: 'avviso' }); }
    // Il pallone sta sopra la navicella: visto dall'alto appare un po' più avanti, e lì lo si colpisce.
    const fVisto = p.f * P.scarto;
    const c = fVisto < 72 && m.colpi.find((k) => !k.usato && Math.abs(k.y - QUOTA_ALTA) < 2 && Math.abs(k.x - p.x - p.vento) < P.largo && Math.abs(k.f - fVisto) < P.lungo);
    if (c) {
      c.usato = true; m.attiOstili++;
      p.hp -= c.danno;
      if (p.hp > 0) evento('ammaccato', { x: c.x, f: c.f, y: P.alto - 1 });
      else { p.stato = 'brucia'; m.danni.pallone++; m.punti += P.punti; evento('pallone', { come: 'brucia', x: p.x + p.vento, f: p.f }); continue; }
    }
    // Il cavo taglia a ogni altezza. Toccato si spezza, e il pallone se ne va: un danno solo.
    if (u.passaggio || u.esploso || Math.abs(u.f - p.f) > P.cavo.lungo || Math.abs(u.x - cavoA(p, u.y)) > P.cavo.lato) continue;
    p.stato = 'via';
    evento('pallone', { come: 'cavo', x: u.x, f: p.f });
    if (u.invulnerabile > 0) evento('parato'); else colpisci('cavo');
  }
  m.colpi = m.colpi.filter((c) => !c.usato);
  m.palloni = m.palloni.filter((p) => p.f > -8 && p.da < P.finito);
}
