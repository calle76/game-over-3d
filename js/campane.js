// CAMPANE: i campanili che si possono colpire e il loro scampanio. Regole senza grafica (gira anche in Node); le torri le disegna terreno.js.
// Chi vola basso li sente martellare sempre più forte e più in fretta, finché non passa oltre o non li zittisce con una bomba.
// Non sono obiettivi: è solo una soddisfazione, e la Terra si offende.
import { CAMPANE as C } from './regole.js';

export const creaCampane = (posti = []) => posti.map((c) => ({ tipo: 'campanile', x: c.x, s: c.s, h: 6.9, f: 999, y: 0, punti: C.punti, distrutto: false, attesa: 0, annunciata: false }));

// zitte: durante il castello e il boss
export function muoviCampane(m, dt, zitte, evento) {
  const u = m.ufo;
  let vicina = null;
  for (const c of m.campane) {
    c.f = c.s - m.scorrimento;
    if (!c.distrutto && c.f > u.f - C.dietro && c.f < u.f + C.davanti && (!vicina || Math.abs(c.f - u.f) < Math.abs(vicina.f - u.f))) vicina = c;
  }
  if (!vicina || zitte) return;
  if (u.quota === 'alta') {  // da lassù arriva solo un'eco, una volta
    if (!vicina.annunciata && !u.passaggio) { vicina.annunciata = true; evento('campaneLontane'); }
    return;
  }
  vicina.annunciata = true;
  if ((vicina.attesa -= dt) > 0) return;
  const k = 1 - Math.min(1, Math.abs(vicina.f - u.f) / C.davanti);  // 0 lontana, 1 sotto di noi
  vicina.attesa = C.piano + (C.fitto - C.piano) * k;
  evento('rintocco', { vicino: k, x: vicina.x });
}
