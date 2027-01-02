// VIALE: la linea di viale Cavour, del giro attorno al castello e della Giovecca, per mezzi e passanti. Senza grafica, gira anche in Node.
import { VIE } from './pianta.js';
import { CASTELLO } from './livelli.js';

export const TRATTO = { da: 752, a: 1143, stretto: 1012 };  // stretto: da qui le case e il fossato sono a filo di strada, nessuno parcheggia; chi accosta per paura può finire col muso sul muro (Ale: va bene)
// Accanto al fossato la strada si stringe e piega a sinistra: sulla pianta è una via più piccola, e senza quei pezzi i mezzi tiravano dritto sull'acqua.
const alFossato = ([x, s]) => x < -29 && x > -35 && s > 1020 && s < 1082;
const linea = VIE.flatMap(([l, p]) => {
  const q = Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2] / 10, p[i * 2 + 1] / 10 + CASTELLO.s]);
  return l > 6 ? q.filter(([x, s]) => s < 1144.5 && (s > 751 || Math.abs(x) < 1)) : l > 4 && q.every(alFossato) ? q : [];
}).sort((a, b) => a[1] - b[1]);

// x del centro della strada a ogni s della rotta, dentro TRATTO.
export function viale(s) {
  let i = 1;
  while (i < linea.length - 1 && linea[i][1] < s) i++;
  const [x0, s0] = linea[i - 1], [x1, s1] = linea[i];
  return s1 - s0 < 0.01 ? x1 : x0 + (x1 - x0) * Math.max(0, Math.min(1, (s - s0) / (s1 - s0)));
}
