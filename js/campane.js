// CAMPANE: i campanili che si possono colpire e il loro scampanio. Regole senza grafica (gira anche in Node); le torri le disegna terreno.js.
// Chi vola basso li sente martellare sempre più forte, a cadenza fissa, finché non passa oltre o non li zittisce con una bomba.
// Non sono obiettivi: è solo una soddisfazione, e la Terra si offende.
import { CAMPANE as C, VELOCITA_TERRENO } from './regole.js';

export const creaCampane = (posti = []) => posti.map((c) => ({ tipo: 'campanile', x: c.x, s: c.s, h: 6.9, f: 999, y: 0, punti: C.punti, distrutto: false, attesa: 0, annunciata: false }));

// Effetto Doppler: nota più acuta mentre le si va incontro, più grave appena superata; chi passa di lato lo sente più dolce.
const doppler = (davanti, lato) => 1 + C.doppler * davanti / Math.hypot(davanti, 12 + Math.abs(lato) * 0.5);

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
  const d = vicina.f - u.f, lato = vicina.x - u.x, k = 1 - Math.min(1, d > 0 ? d / C.davanti : -d / C.dietro);  // 0 lontana, 1 sotto di noi
  vicina.attesa += C.cadenza;
  // poi: la nota fra un secondo, perché il colpo dura e intanto ci si sposta
  evento('rintocco', { vicino: k, x: vicina.x, tono: doppler(d, lato), poi: doppler(d - VELOCITA_TERRENO, lato) });
}
