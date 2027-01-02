// TERRENO: la campagna ferrarese dipinta come una foto aerea, con case, boschi e il fiume in rilievo. Più le nuvole.
// È lunga 480 unità e si ripete. Coordinate: x di traverso, s lungo la rotta.
import * as THREE from 'three';
import { Unione } from './modelli.js';
import { creaCaso } from './regole.js';
import { SPIANATE, CITTA, CAMPANILI } from './livelli.js';
import { creaCitta, inPeriferia } from './citta.js';
import { GENTE } from './persone.js';
import { creaRovine } from './rovine.js';
import { foglio, colture, macchie, dettaglio, rivestimenti, rumore, punti, immagine, batuffolo } from './pitture.js';

const PROFONDO = 40, RIQUADRI = 12, GIRO = PROFONDO * RIQUADRI, META = 64, LARGO = META * 2, COPIE = 5, ORIZZONTE = 380;  // ORIZZONTE: oltre, la foschia copre tutto
const specchio = (x) => { const k = (((x + META) % (LARGO * 2)) + LARGO * 2) % (LARGO * 2); return (k > LARGO ? LARGO * 2 - k : k) - META; };  // il punto vero di cui x è il riflesso
const giro = (s) => ((s % GIRO) + GIRO) % GIRO;

// Curve: tutte tornano uguali dopo un giro
export const strada = (s) => 23 + 6 * Math.sin((s / GIRO) * Math.PI * 2) + 3 * Math.sin((s / GIRO) * Math.PI * 6);
const canale = (s) => -27 + 4 * Math.sin((s / GIRO) * Math.PI * 4 + 1);
const FIUME = 228;
const fiume = (x) => FIUME + 11 * Math.sin(x / 38) + 4 * Math.sin(x / 15 + 2);
const largoFiume = (x) => 12 + 2.2 * Math.sin(x / 21 + 1);
// Altezza della strada: sul ponte del Po si sale.
export const quotaStrada = (s) => { const d = Math.abs(giro(s) - fiume(strada(FIUME))); return 1.5 * Math.max(0, Math.min(1, (20.5 - d) / 2.5)); };
const PAESI = [{ x: -2, s: 105, r: 21, chiesa: true }, { x: 42, s: 335, r: 19, chiesa: true }, { x: -46, s: 410, r: 16, chiesa: false }];

const PIEVI = CAMPANILI.posti.filter((c) => c.pieve), SAGRATO = 7.5;

// ---- Forme dei rilievi ----
export const cubo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
export const falda = (() => {  // tetto a due falde con la gronda sporgente, colmo lungo z
  const a = 0.58, b = 0.54, p = [], uv = [];
  const quad = (q, t) => { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); uv.push(...t[i]); } };
  const t = [[0, 0], [1, 0], [1, 1], [0, 1]];
  quad([[a, 0, b], [a, 0, -b], [0, 1, -b], [0, 1, b]], t);
  quad([[-a, 0, -b], [-a, 0, b], [0, 1, b], [0, 1, -b]], t);
  for (const l of [1, -1]) { p.push(-0.5 * l, 0, 0.5 * l, 0.5 * l, 0, 0.5 * l, 0, 0.9, 0.5 * l); uv.push(0, 0, 1, 0, 0.5, 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
})();
// Un albero: più ciuffi di foglie addossati, rametti che spezzano il contorno, tronco. Sta fra -1 e 1 circa; il suolo è a -0.9.
// grandezza: 0 cespuglio (niente tronco), 1 albero, 2 albero grande.
export function chioma(seme, grandezza) {
  const r = creaCaso(seme * 131 + 7), pos = [], nor = [], col = [], uv = [], V3 = THREE.Vector3;
  const triangolo = (punti, normali, luci) => {
    // ogni faccia prende un suo pezzo dell'immagine, girato a caso: così le foglie non si stirano e non si ripetono
    const a = r() * 6.3, m = 0.17, cu = 0.2 + r() * 0.6, cv = 0.2 + r() * 0.6;
    punti.forEach((p, k) => {
      pos.push(p.x, p.y, p.z); nor.push(normali[k].x, normali[k].y, normali[k].z); col.push(...luci[k]);
      uv.push(cu + Math.cos(a + k * 2.09) * m, cv + Math.sin(a + k * 2.09) * m);
    });
  };
  const ciuffi = [{ c: new V3(0, 0.05, 0), r: grandezza ? 0.62 : 0.72 }], quanti = [1, 4, 7][grandezza], giro = r() * 6.3;
  for (let k = 0; k < quanti; k++) {
    const a = giro + k * 2.4 + (r() - 0.5) * 0.7, su = -0.25 + 0.85 * ((k + 0.5) / quanti) + (r() - 0.5) * 0.25, d = (0.42 + r() * 0.22) * Math.sqrt(Math.max(0.15, 1 - su * su));
    ciuffi.push({ c: new V3(Math.cos(a) * d, su, Math.sin(a) * d), r: (grandezza > 1 ? 0.3 : 0.36) + r() * 0.2 });
  }
  const base = new THREE.IcosahedronGeometry(1, 0).attributes.position, centro = new V3(0, -0.25, 0);
  for (const q of ciuffi) {
    const tono = 0.84 + r() * 0.34, caldo = (r() - 0.5) * 0.14, gira = new THREE.Euler(r() * 6, r() * 6, r() * 6), sporge = new Map();
    const luce = (p) => { const k = tono * (0.5 + 0.34 * Math.min(1, Math.max(0, (p.y + 0.7) / 1.5)) + 0.3 * Math.min(1, p.distanceTo(centro) / 1.1)); return [k * (1 + caldo), k, k * (1 - caldo)]; };
    const normale = (p) => p.clone().sub(q.c).normalize().multiplyScalar(0.7).add(p.clone().sub(centro).normalize()).add(new V3(0, 0.25, 0)).normalize();
    for (let i = 0; i < base.count; i += 3) {
      const punti = [0, 1, 2].map((k) => {
        const v = new V3().fromBufferAttribute(base, i + k), chiave = [v.x, v.y, v.z].map((n) => Math.round(n * 100) + 0).join();
        if (!sporge.has(chiave)) sporge.set(chiave, 0.82 + r() * 0.42);
        return v.applyEuler(gira).multiplyScalar(q.r * sporge.get(chiave)).add(q.c);
      });
      const mezzo = punti[0].clone().add(punti[1]).add(punti[2]).divideScalar(3);
      // ciò che guarda in basso, o sta dentro un altro ciuffo, non si vede mai: via
      const giu = punti[1].clone().sub(punti[0]).cross(punti[2].clone().sub(punti[0])).normalize().y;
      if (giu < -0.36 || mezzo.y < -0.55 || ciuffi.some((o) => o !== q && mezzo.distanceTo(o.c) < o.r * 0.63)) continue;
      triangolo(punti, punti.map(normale), punti.map(luce));
      if (r() < (grandezza ? 0.27 : 0.15) && mezzo.y > -0.3) {  // rametto che spunta, corto e largo
        const fuori = normale(mezzo), lato = punti[0].clone().sub(punti[1]).normalize().multiplyScalar(0.09 + r() * 0.08), radice = mezzo.clone().lerp(punti[Math.floor(r() * 3)], r() * 0.6), punta = radice.clone().addScaledVector(fuori, 0.07 + r() * 0.1).add(new V3((r() - 0.5) * 0.12, (r() - 0.5) * 0.12, (r() - 0.5) * 0.12));
        const t3 = [radice.clone().add(lato), radice.clone().sub(lato), punta], chiaro = luce(punta).map((n) => n * 1.12);
        // una faccia sola, quella verso l'alto: si guarda sempre da sopra
        const su = t3[1].clone().sub(t3[0]).cross(t3[2].clone().sub(t3[0])).y > 0;
        triangolo(su ? t3 : [t3[1], t3[0], t3[2]], [fuori, fuori, fuori], [chiaro, chiaro, chiaro]);
      }
    }
  }
  if (grandezza) for (let k = 0; k < 3; k++) {
    const a = (k / 3) * 6.283, b = ((k + 1) / 3) * 6.283, p = (q, y, l) => new V3(Math.cos(q) * l, y, Math.sin(q) * l), n = [p(a, 0, 1), p(b, 0, 1)], legno = [0.62, 0.43, 0.42], scuro = [0.3, 0.22, 0.22];
    triangolo([p(b, -1, 0.13), p(a, -1, 0.13), new V3(0, 0.2, 0)], [n[1], n[0], n[0]], [legno, legno, scuro]);
  }
  const g = new THREE.BufferGeometry();
  for (const [nome, dati, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(dati, n));
  return g;
}

// Un albero da guardare da vicino (viale Cavour): ventagli di foglie traforate attorno alla chioma, e il tronco. Stesse misure di chioma().
// La stoffa è fronde(): a sinistra le foglie, l'ultima striscia a destra è corteccia.
export function frondoso(seme) {
  const r = creaCaso(seme * 97 + 5), pos = [], nor = [], col = [], uv = [], V3 = THREE.Vector3, N = 15, su = new V3(0, 1, 0);
  const punto = (p, n, k, u, v) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(k, k, k); uv.push(u, v); };
  for (let i = 0; i < N; i++) {
    const y = -0.5 + 1.45 * (i + 0.5) / N, a = i * 2.4 + r(), o = Math.sqrt(Math.max(0, 1 - y * y)), fuori = new V3(Math.cos(a) * o, y, Math.sin(a) * o).normalize();
    const c = fuori.clone().multiplyScalar(0.36 + r() * 0.16).add(new V3(0, 0.12, 0)), g = 0.5 + r() * 0.14;
    const faccia = fuori.clone().add(new V3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.9)).normalize();
    const lato = new V3().crossVectors(Math.abs(faccia.y) > 0.9 ? new V3(1, 0, 0) : su, faccia).normalize(), alto = new V3().crossVectors(faccia, lato), b = r() * 6.3;
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([m, n]) => {
      const p = c.clone().addScaledVector(lato, (m * Math.cos(b) - n * Math.sin(b)) * g).addScaledVector(alto, (m * Math.sin(b) + n * Math.cos(b)) * g);
      const fuoriP = p.clone().sub(new V3(0, -0.15, 0)).normalize();  // luce da palla, non da foglio piatto
      return [p, fuoriP, 0.66 + 0.5 * Math.max(0, Math.min(1, (p.y + 0.6) / 1.5)), (m + 1) / 2 * 0.88, (n + 1) / 2];
    });
    for (const k of [0, 1, 2, 0, 2, 3]) punto(...q[k]);
  }
  for (let k = 0; k < 4; k++) {
    const p = (j, y, l) => new V3(Math.cos(j * 1.571) * l, y, Math.sin(j * 1.571) * l);
    for (const [j, y, l] of [[k + 1, -1, 0.1], [k, -1, 0.1], [k, 0.1, 0.05]]) punto(p(j, y, l), p(j, 0, 1), 0.75, 0.96, 0.5);
  }
  const g = new THREE.BufferGeometry();
  for (const [nome, dati, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(dati, n));
  return g;
}

// ---- Disposizione: divide la pianura in poderi e poi in campi ----
function disponi() {
  const r = creaCaso(2027), campi = [], confini = [];
  const dividi = (x0, s0, x1, s1, piano) => {
    const lx = x1 - x0, ls = s1 - s0, grande = Math.max(lx, ls);
    if (grande < 17 || (grande < 34 && r() < 0.3)) { campi.push({ x0, s0, x1, s1, caso: r() }); return; }
    const k = 0.34 + r() * 0.32, perX = lx * (0.75 + r() * 0.5) > ls;
    if (perX) {
      const x = x0 + lx * k; confini.push({ x0: x, s0, x1: x, s1, piano, caso: r() });
      dividi(x0, s0, x, s1, piano + 1); dividi(x, s0, x1, s1, piano + 1);
    } else {
      const s = s0 + ls * k; confini.push({ x0, s0: s, x1, s1: s, piano, caso: r() });
      dividi(x0, s0, x1, s, piano + 1); dividi(x0, s, x1, s1, piano + 1);
    }
  };
  // tre fasce, così canale e strada restano fra un podere e l'altro
  for (const [a, b] of [[-META, -27], [-27, 23], [23, META]]) dividi(a, 0, b, GIRO, 0);
  return { campi, confini };
}

const libero = (x, s, margine = 0) => {
  s = giro(s);
  return Math.abs(s - fiume(x)) > largoFiume(x) + 4 + margine && Math.abs(x - strada(s)) > 2.6 + margine && Math.abs(x - canale(s)) > 3 + margine &&
    !(x > -25 && x < 18 && SPIANATE.some((q) => Math.abs(s - q.s) < q.lungo + margine)) && PAESI.every((p) => Math.hypot(x - p.x, s - p.s) > p.r + margine);
};

export const inAcqua = (x, s) => !(s > CITTA.da && s < CITTA.a) && Math.abs(giro(s) - fiume(x)) < largoFiume(x) - 0.5;

// ---- Il suolo dipinto: un foglio per riquadro ----
function dipingi(i, k, { campi, confini }, tinte, velo) {
  const c = foglio(Math.round(LARGO * k), Math.round(PROFONDO * k)), t = c.getContext('2d', { willReadFrequently: true }), s1 = (i + 1) * PROFONDO, s0 = i * PROFONDO;
  const base = () => t.setTransform(k, 0, 0, -k, META * k, s1 * k);
  const trame = {};
  for (const [nome, disegno] of Object.entries(tinte)) trame[nome] = t.createPattern(disegno, 'repeat');
  const stendi = (nome, gira = 0, passo = 20) => { trame[nome].setTransform(new DOMMatrix().rotate(gira).scale(passo / 512)); return trame[nome]; };
  const tocca = (a, b) => b > s0 - 3 && a < s1 + 3;
  base();
  t.fillStyle = stendi('prato'); t.fillRect(-META, s0, LARGO, PROFONDO);

  for (const q of campi) {
    if (!tocca(q.s0, q.s1)) continue;
    const r = creaCaso((q.caso * 1e9) | 0), b = 0.45 + r() * 0.3, storto = () => (r() - 0.5) * 0.9;
    const nome = ['grano', 'grano', 'stoppie', 'mais', 'mais', 'prato', 'medica', 'medica', 'arato', 'terra', 'vigna'][Math.floor(r() * 11)];
    const lungoX = q.x1 - q.x0 > q.s1 - q.s0, gira = (lungoX ? 90 : 0) + (r() - 0.5) * 3;
    const angoli = [[q.x0 + b + storto(), q.s0 + b + storto()], [q.x1 - b + storto(), q.s0 + b + storto()], [q.x1 - b + storto(), q.s1 - b + storto()], [q.x0 + b + storto(), q.s1 - b + storto()]];
    t.save();
    t.beginPath(); angoli.forEach(([x, s], n) => (n ? t.lineTo(x, s) : t.moveTo(x, s))); t.closePath();
    t.fillStyle = stendi(nome, gira, 17 + r() * 6); t.fill();
    t.strokeStyle = 'rgba(38,42,18,0.5)'; t.lineWidth = 0.5; t.stroke();
    t.clip();
    t.fillStyle = `rgba(${r() < 0.5 ? '255,232,180' : '30,40,16'},${r() * 0.16})`; t.fillRect(q.x0, q.s0, q.x1 - q.x0, q.s1 - q.s0);
    // passate del trattore
    if (nome !== 'prato' && nome !== 'vigna') {
      t.strokeStyle = nome === 'mais' ? 'rgba(120,104,66,0.45)' : 'rgba(84,66,40,0.38)'; t.lineWidth = 0.16;
      for (let d = 2 + r() * 2; d < (lungoX ? q.s1 - q.s0 : q.x1 - q.x0); d += 5.2) for (const e of [0, 0.62]) {
        t.beginPath();
        if (lungoX) { t.moveTo(q.x0, q.s0 + d + e); t.lineTo(q.x1, q.s0 + d + e); } else { t.moveTo(q.x0 + d + e, q.s0); t.lineTo(q.x0 + d + e, q.s1); }
        t.stroke();
      }
    }
    t.restore();
  }
  // macchie larghe, per togliere l'effetto piastrella
  t.globalAlpha = 0.8;
  for (let x = -META; x < META; x += 96) for (let s = 0; s < GIRO; s += 96) if (tocca(s, s + 96)) t.drawImage(velo, x, s, 96, 96);
  t.globalAlpha = 1;
  // confini: capezzagne, fossi
  for (const q of confini) {
    if (!tocca(q.s0, q.s1)) continue;
    const linea = (colore, largo, scarto = 0) => { t.strokeStyle = colore; t.lineWidth = largo; t.beginPath(); t.moveTo(q.x0 + (q.x0 === q.x1 ? scarto : 0), q.s0 + (q.s0 === q.s1 ? scarto : 0)); t.lineTo(q.x1 + (q.x0 === q.x1 ? scarto : 0), q.s1 + (q.s0 === q.s1 ? scarto : 0)); t.stroke(); };
    if (q.piano < 3 || q.caso < 0.2) { linea('#6f7440', 2); linea('#a8946a', 1.15); linea('rgba(110,112,62,0.75)', 0.3); }
    else if (q.caso < 0.55) { linea('#5d6a34', 1.5); linea('#33443a', 0.5); }
  }
  consuma(c, k, s0);  // prima delle strade: i campi sono storti, l'asfalto no
  // curve larghe: canale e strada
  const curva = (f, largo, colore) => {
    t.fillStyle = colore; t.beginPath();
    for (let s = s0 - 1; s <= s1 + 1; s++) t.lineTo(f(s) - largo / 2, s);
    for (let s = s1 + 1; s >= s0 - 1; s--) t.lineTo(f(s) + largo / 2, s);
    t.fill();
  };
  curva(canale, 6, '#7f7c4b'); curva(canale, 4.6, '#56612f'); curva(canale, 3.3, '#2c4544'); curva((s) => canale(s) + 0.5, 1.4, 'rgba(96,128,134,0.5)');
  curva(strada, 4.4, '#8b845c'); curva(strada, 3, '#77746d'); curva(strada, 2.8, '#64635f');
  t.fillStyle = '#d6d2c4';
  for (const l of [-1.25, 1.25]) curva((s) => strada(s) + l, 0.1, '#c9c5b6');
  for (let s = s0; s < s1; s += 2.5) curva2(t, strada, s, 1.1);

  // paesi: cortili, orti e vie
  for (const p of PAESI) {
    if (!tocca(p.s - p.r - 6, p.s + p.r + 6)) continue;
    const r = creaCaso(p.x * 7 + 999);
    for (let n = 0; n < 70; n++) {
      const a = r() * 6.3, d = Math.sqrt(r()) * p.r * 1.05, l = 3 + r() * 5;
      t.fillStyle = [`rgba(150,138,112,0.8)`, stendi('prato'), 'rgba(122,126,80,0.9)', 'rgba(170,156,128,0.7)'][n % 4];
      t.save(); t.translate(p.x + Math.cos(a) * d, p.s + Math.sin(a) * d); t.rotate((r() - 0.5) * 0.3); t.fillRect(-l / 2, -l / 2, l, l * 0.8); t.restore();
    }
    t.strokeStyle = '#7b7871'; t.lineWidth = 1.7;
    for (let j = -2; j <= 2; j++) { const d = Math.sqrt(Math.max(0, p.r ** 2 - (j * 9) ** 2)); t.beginPath(); t.moveTo(p.x - d, p.s + j * 9); t.lineTo(p.x + d, p.s + j * 9); t.stroke(); }
    for (const j of [-1, 1]) { t.beginPath(); t.moveTo(p.x + j * 10.5, p.s - p.r * 0.9); t.lineTo(p.x + j * 10.5, p.s + p.r * 0.9); t.stroke(); }
    if (p.chiesa) { t.fillStyle = '#b7ad98'; t.fillRect(p.x - 7, p.s - 7, 14, 13); }
  }
  // i sagrati delle pievi: ghiaia chiara consumata, e il vialetto
  for (const p of PIEVI) {
    if (!tocca(p.s - 12, p.s + 12)) continue;
    const r = creaCaso(p.s);
    for (let n = 0; n < 26; n++) { const a = r() * 6.3, d = Math.sqrt(r()) * 5.5; t.fillStyle = `rgba(${178 + r() * 20 | 0},${166 + r() * 18 | 0},138,0.5)`; t.beginPath(); t.ellipse(p.x + Math.cos(a) * d, p.s + Math.sin(a) * d, 1.6 + r() * 1.8, 1.2 + r() * 1.6, r() * 3, 0, 6.3); t.fill(); }
    t.strokeStyle = 'rgba(176,164,136,0.85)'; t.lineWidth = 1.1; t.beginPath(); t.moveTo(p.x, p.s - 4); t.quadraticCurveTo(p.x + 1, p.s - 8, p.x + 2.5, p.s - 11.5); t.stroke();
  }
  // il Po: golene, sabbia e fondo
  if (tocca(FIUME - 38, FIUME + 38)) {
    const fascia = (d, colore) => {
      t.fillStyle = colore; t.beginPath();
      for (let x = -META; x <= META; x += 1) t.lineTo(x, fiume(x) - largoFiume(x) - d + (Math.sin(x * 0.31) + Math.sin(x * 0.13 + d)) * Math.min(1, d * 0.25));
      for (let x = META; x >= -META; x -= 1) t.lineTo(x, fiume(x) + largoFiume(x) + d + (Math.sin(x * 0.27 + 2) + Math.sin(x * 0.11 + d)) * Math.min(1, d * 0.25));
      t.fill();
    };
    fascia(7, '#8d8a58'); fascia(5.6, stendi('bosco')); fascia(2.2, '#a9966c'); fascia(1.1, '#c2b085'); fascia(0, '#4c5f4e');
  }
  return c;
}
// Storta i bordi dei campi e ci mette chiazze secche e fangose.
const onde = {};
function consuma(c, k, s0) {
  const N = 256, P = 40;  // P: lunghezza di un riquadro, così le chiazze combaciano
  onde.x ||= rumore(N, 8, 5, 801); onde.y ||= rumore(N, 8, 5, 802); onde.chiazze ||= rumore(N, 6, 6, 803);
  const t = c.getContext('2d', { willReadFrequently: true }), w = c.width, h = c.height, prima = t.getImageData(0, 0, w, h), dopo = t.createImageData(w, h), D = prima.data, A = dopo.data;
  for (let y = 0; y < h; y++) {
    const s = (h - y) / k, amp = 1.3 * k * Math.min(1, Math.min(y, h - 1 - y) / k / 1.5), riga = (Math.floor((s / P) * N) % N) * N, rigaC = (Math.floor(((s0 + s) / 80) * N) % N) * N;
    for (let x = 0; x < w; x++) {
      const i = riga + Math.floor(((x / k / P) % 1) * N), o = (y * w + x) * 4;
      const sx = Math.max(0, Math.min(w - 1, Math.round(x + (onde.x[i] - 0.5) * amp))), sy = Math.max(0, Math.min(h - 1, Math.round(y + (onde.y[i] - 0.5) * amp))), q = (sy * w + sx) * 4;
      const z = onde.chiazze[rigaC + Math.floor(((x / k / 64) % 1) * N)], secco = Math.min(0.42, Math.max(0, z - 0.56) * 2), fango = Math.min(0.36, Math.max(0, 0.37 - z) * 2);
      A[o] = tinta(D[q], 176, 74, secco, fango); A[o + 1] = tinta(D[q + 1], 158, 64, secco, fango); A[o + 2] = tinta(D[q + 2], 116, 48, secco, fango); A[o + 3] = 255;
    }
  }
  t.putImageData(dopo, 0, 0);
}
const tinta = (v, chiaro, scuro, secco, fango) => { v += (chiaro - v) * secco; return v + (scuro - v) * fango; };
function curva2(t, f, s, lungo) { t.beginPath(); t.fillStyle = '#d6d2c4'; t.fillRect(f(s) - 0.07, s, 0.14, lungo); }

// ---- Case, alberi, covoni: una forma sola per riquadro ----
function rilievi({ campi, confini }) {
  const tutti = Array.from({ length: RIQUADRI }, () => new Unione()), voci = tutti.map(() => []), ingombri = [];  // ingombri: dove non si cammina
  const occupati = new Map();  // dove arriva la periferia della città, niente cose di campagna
  const occupato = (x, s) => { const k = Math.round(x) + ',' + Math.round(s); if (!occupati.has(k)) occupati.set(k, [GIRO, GIRO * 2].some((g) => inPeriferia(x, s + g, 4))); return occupati.get(k); };
  const r = creaCaso(77), scegli = (l) => l[Math.floor(r() * l.length)];
  const cella = (n, ripeti = 1) => { const ou = n % 2 ? 0.5 : 0, ov = n < 2 ? 0.5 : 0; return (x, y, z, u, v) => [ou + 0.01 + 0.48 * ((u * ripeti) % 1.0001), ov + 0.01 + 0.48 * v]; };
  const FOGLIE = cella(0);
  const chiome = [1, 2, 3, 8, 9].map((n) => chioma(n, 1)), cespugli = [chioma(4, 0), chioma(5, 0)], grandi = [6, 7, 10].map((n) => chioma(n, 2));
  let pieve = false;  // vero mentre se ne costruisce una: il resto sta fuori dal sagrato
  const metti = (x, s, forma, colore, posto, pelle) => {
    s = giro(s);
    if (!pieve && x > -24 && x < 17 && SPIANATE.some((q) => Math.abs(s - q.s) < q.lungo - 3)) return;  // qui sorgono i siti
    if (occupato(x, s) || (!pieve && PIEVI.some((p) => Math.hypot(x - p.x, s - p.s) < SAGRATO))) return;
    const i = Math.floor(s / PROFONDO);
    ingombri.push({ x: x + (posto.x || 0), s: s - (posto.z || 0), r: pelle === FOGLIE ? 0.5 : Math.hypot(posto.sx || 1.1, posto.sz || 1.1) / 2 });
    tutti[i].aggiungi(forma, colore, { ...posto, x: x + (posto.x || 0), z: (i + 0.5) * PROFONDO - s + (posto.z || 0) }, pelle);
  };
  // ricorda quali vertici formano questa casa o quest'albero, perché possa crollare
  const ricorda = (tipo, x, s, r, h, fai, altro) => {
    s = giro(s);
    const i = Math.floor(s / PROFONDO), da = tutti[i].pos.length / 3;
    fai();
    const a = tutti[i].pos.length / 3;
    if (a > da) voci[i].push({ tipo, x, z: (i + 0.5) * PROFONDO - s, r, h, da, a, ...altro });
  };
  const VERDI = [0x66774a, 0x748150, 0x596c42, 0x828659, 0x52633e];
  const albero = (x, s, h = 1.5 + r() * 1.5) => {
    const verde = scegli(VERDI);
    ricorda('albero', x, s, h * 0.8, h * 1.5, () => metti(x, s, scegli(h > 2.3 ? grandi : h > 1.1 ? chiome : cespugli), verde, { y: h * 0.75, sx: h * 0.85, sy: h * 0.85, sz: h * 0.8, ry: r() * 6 }, (r(), FOGLIE)));
  };
  const pioppo = (x, s) => { const h = 4.2 + r() * 1.8; ricorda('albero', x, s, 1, h, () => metti(x, s, chiome[1], scegli([0x566a42, 0x61744a]), { y: h * 0.5, sx: 0.85, sy: h * 0.62, sz: 0.85, ry: r() * 6 }, (r(), FOGLIE))); };
  const MURI = [0xe0cba4, 0xd2b189, 0xe8dec6, 0xc4906c, 0xd8c0a0], TEGOLE = [0xb47c60, 0x94644f, 0xbd9076, 0x845c4c, 0xa67a64, 0x9c6c56];
  const casa = (x, s, lx, lz, h, ry = 0, muro = scegli(MURI), tegole = scegli(TEGOLE)) => {
    const inZ = lz >= lx, a = inZ ? lx : lz, b = inZ ? lz : lx, gira = ry + (inZ ? 0 : Math.PI / 2);
    ricorda('casa', x, s, (a + b) * 0.3, h + a * 0.4, () => {
      metti(x, s, cubo, muro, { sx: a, sz: b, sy: h, ry: gira }, cella(2));
      metti(x, s, falda, tegole, { y: h, sx: a, sz: b, sy: a * 0.36, ry: gira }, cella(1));
      if (r() < 0.6) metti(x, s, cubo, 0x9a6a50, { x: 0.2 * a, y: h + a * 0.1, sx: 0.3, sz: 0.36, sy: a * 0.36 }, cella(3));
    });
  };
  // Campanile: canna di mattoni con le lesene e i marcapiani, cella aperta con la campana, guglia e croce. Dall'alto si riconosce da guglia di rame, pietra chiara e ombra lunga
  const campanile = (x, s, h) => ricorda('casa', x, s, 1, h, () => {
    const l = 1.25 + h * 0.055, canna = h * 0.52, cella_ = h * 0.14, cima = h - canna - cella_ - 0.3, M = 0xc98a66, P = 0xf4ead0, pezzo = (forma, colore, posto, pelle = cella(3)) => metti(x, s, forma, colore, posto, pelle);
    pezzo(cubo, 0x9c8a76, { sx: l * 1.14, sz: l * 1.14, sy: h * 0.06 });
    pezzo(cubo, M, { sx: l, sz: l, sy: canna });
    for (const i of [-1, 1]) for (const j of [-1, 1]) pezzo(cubo, 0xc68a6a, { x: i * l * 0.46, z: j * l * 0.46, sx: l * 0.16, sz: l * 0.16, sy: canna });
    for (const k of [0.34, 0.67, 1]) pezzo(cubo, P, { y: canna * k - 0.08, sx: l * 1.12, sz: l * 1.12, sy: 0.16 });
    for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      pezzo(new THREE.CylinderGeometry(l * 0.24, l * 0.24, 0.06, 10), 0xf2ead6, { x: i * l * 0.51, z: j * l * 0.51, y: canna * 0.84, rx: j ? Math.PI / 2 : 0, rz: i ? Math.PI / 2 : 0 });  // l'orologio
      pezzo(cubo, 0x2b2320, { x: i * l * 0.49, z: j * l * 0.49, y: canna * 0.45, sx: i ? 0.06 : l * 0.13, sz: j ? 0.06 : l * 0.13, sy: canna * 0.1 });
    }
    for (const i of [-1, 1]) for (const j of [-1, 1]) pezzo(cubo, M, { x: i * l * 0.38, z: j * l * 0.38, y: canna, sx: l * 0.22, sz: l * 0.22, sy: cella_ });
    pezzo(new THREE.CylinderGeometry(l * 0.1, l * 0.25, cella_ * 0.66, 8), 0x8a6a2c, { y: canna + cella_ * 0.55 });
    pezzo(cubo, P, { y: canna + cella_, sx: l * 1.22, sz: l * 1.22, sy: 0.22 });
    for (const i of [-1, 1]) for (const j of [-1, 1]) pezzo(new THREE.ConeGeometry(l * 0.13, h * 0.09, 4), P, { x: i * l * 0.47, z: j * l * 0.47, y: canna + cella_ + 0.22 + h * 0.045, ry: Math.PI / 4 });  // pinnacoli
    pezzo(new THREE.ConeGeometry(l * 0.47, cima, 8), 0x86b3a0, { y: canna + cella_ + 0.22 + cima / 2 });
    pezzo(cubo, 0x3a3632, { y: h - 0.35, sx: 0.07, sz: 0.07, sy: 0.7 }); pezzo(cubo, 0x3a3632, { y: h + 0.08, sx: 0.36, sz: 0.07, sy: 0.07 });
  }, { campana: true });
  const cascina = (x, s) => {
    const ry = (r() - 0.5) * 0.3;
    casa(x - 2, s + 2, 5.2, 2.5, 1.9, ry); casa(x + 2.6, s - 0.6, 2.3, 4.4, 1.5, ry);
    if (r() < 0.6) metti(x + 5.2, s + 2, cubo, 0x9ba1a3, { sx: 3.0, sz: 6, sy: 1.5, ry }, cella(3));
    if (r() < 0.6) { metti(x - 5.6, s + 1, new THREE.CylinderGeometry(0.75, 0.75, 3.4, 12), 0xb8bdbf, { y: 1.7 }, cella(3)); metti(x - 5.6, s + 1, new THREE.SphereGeometry(0.75, 12, 5, 0, 6.3, 0, 1.57), 0xcfd3d4, { y: 3.4, sy: 0.6 }, cella(3)); }
    for (let i = 0; i < 5; i++) albero(x + (r() - 0.5) * 13, s - 3.4 - r() * 2.5, 1.1 + r());
  };
  for (const q of campi) {
    const cx = (q.x0 + q.x1) / 2, cs = (q.s0 + q.s1) / 2, lx = q.x1 - q.x0, ls = q.s1 - q.s0;
    if (Math.abs(cx) > 56 || !libero(cx, cs, 6)) continue;
    const r2 = r();
    if (r2 < 0.3) cascina(cx, cs);
    else if (r2 < 0.42) for (let n = 0; n < 9; n++) metti(cx + (r() - 0.5) * lx * 0.8, cs + (r() - 0.5) * ls * 0.8, new THREE.CylinderGeometry(0.5, 0.5, 0.95, 10), 0xc9a964, { y: 0.48, rz: Math.PI / 2, ry: r() * 3 }, cella(3));
    else if (r2 < 0.56) for (let n = 0; n < 13; n++) albero(cx + (r() - 0.5) * lx * 0.7, cs + (r() - 0.5) * ls * 0.7, 1.7 + r() * 1.6);  // boschetto
  }
  for (const q of confini) {
    const lungo = Math.max(q.x1 - q.x0, q.s1 - q.s0);
    if (q.caso < 0.55 || lungo < 8) continue;
    const alti = q.caso > 0.82, passo = alti ? 2 : 2.4;
    for (let d = 1; d < lungo; d += passo * (0.8 + r() * 0.5)) {
      const x = q.x0 === q.x1 ? q.x0 : q.x0 + d, s = q.x0 === q.x1 ? q.s0 + d : q.s0;
      if (Math.abs(x) > 54 || !libero(x, s, 0.5) || r() < 0.2) continue;
      alti ? pioppo(x, s) : albero(x + (r() - 0.5), s, 0.8 + r() * 1.1);
    }
  }
  for (const p of PAESI) {
    for (let j = -2; j < 2; j++) for (let x = -p.r; x < p.r; x += 4.3 + r()) for (const l of [2.6, 6.4]) {
      const s = j * 9 + l;
      if (Math.hypot(x, s) > p.r || (p.chiesa && Math.hypot(x, s) < 9) || Math.abs(Math.abs(x) - 10.5) < 2.4 || Math.abs(x + p.x - strada(p.s + s)) < 4 || Math.abs(x + p.x - canale(p.s + s)) < 5) continue;
      if (r() < 0.14) { albero(p.x + x, p.s + s, 1.2 + r()); continue; }
      casa(p.x + x, p.s + s, 2.9 + r() * 1.2, 2.3 + r() * 0.8, 1.5 + r() * 1.5, (r() - 0.5) * 0.12);
      if (r() < 0.3) albero(p.x + x + 1.9, p.s + s - 1.4, 0.8 + r() * 0.7);
    }
    if (p.chiesa) {
      casa(p.x, p.s, 3.6, 8, 3.2, 0, 0xd9b795, 0xa57a64);
      campanile(p.x + 3, p.s - 4.4, CAMPANILI.posti.find((c) => c.x === p.x + 3).h);
    }
  }
  // golena del Po, ponte e chiatta
  for (let x = -54; x < 54; x += 2.6) for (const l of [-1, 1]) if (r() < 0.6) {
    const s = fiume(x) + l * (largoFiume(x) + 3.4 + r() * 3);
    if (Math.abs(x - strada(s)) > 4) albero(x, s, 1.2 + r() * 1.7);
  }
  const xp = strada(FIUME), sp = fiume(xp);
  for (let d = -16; d <= 16; d += 4) metti(strada(sp + d), sp + d, cubo, 0xa09a8d, { y: 1.1, sx: 3.5, sy: 0.4, sz: 4.15, ry: -Math.atan((strada(sp + d + 2) - strada(sp + d - 2)) / 4) }, cella(3));
  for (const d of [-9, -3, 3, 9]) metti(strada(sp + d), sp + d, cubo, 0x8b8579, { sx: 2.7, sz: 0.9, sy: 1.1 }, cella(3));
  metti(-16, fiume(-16) + 2, cubo, 0x4b3a33, { y: 0.1, sx: 10, sz: 2.3, sy: 0.7, ry: 0.25 }, cella(3));
  metti(-12.4, fiume(-13) + 2.6, cubo, 0xd9d5c8, { y: 0.8, sx: 1.7, sz: 1.6, sy: 1, ry: 0.25 }, cella(3));
  // per ultime, così il resto della campagna resta dov'era
  pieve = true;
  for (const p of PIEVI) {
    campanile(p.x, p.s, p.h);
    casa(p.x - 2.8, p.s + 3, 2.9, 5.6, 2.3, 0, 0xdcc09a, 0xa57a64); casa(p.x - 5, p.s + 4, 1.7, 2.2, 1.3, 0, 0xd2b189, 0x94644f);
    for (const [dx, ds] of [[2.6, 4.6], [-5.6, -1], [-3.4, -3.6]]) pioppo(p.x + dx, p.s + ds);
  }
  return { tutti, voci, ingombri };
}

// ---- Dove stanno le persone in campagna: si cammina lontano da case, tronchi, acqua e siti ----
function creaPassi({ campi }, ingombri) {
  const celle = new Map(), L = 8, chiave = (x, s) => Math.floor(x / L) + ',' + Math.floor(s / L);
  for (const q of ingombri) { const k = chiave(q.x, q.s); if (!celle.has(k)) celle.set(k, []); celle.get(k).push(q); }
  const passa = (x, s, margine = 0.35) => {
    s = giro(s);
    if (Math.abs(s - fiume(x)) < largoFiume(x) + 1.5 + margine || Math.abs(x - canale(s)) < 2.8 + margine || Math.abs(x - strada(s)) < 2 + margine) return false;
    if (x > -25 && x < 18 && SPIANATE.some((q) => Math.abs(s - q.s) < q.lungo)) return false;
    for (const dx of [-L, 0, L]) for (const ds of [-L, 0, L]) for (const q of celle.get(chiave(x + dx, giro(s + ds))) || []) if (Math.hypot(q.x - x, q.s - s) < q.r + margine) return false;
    return true;
  };
  const fuori = (s) => s < CITTA.da - 48 || s > CITTA.a + 48, r = creaCaso(1946), tutti = (l) => [0, 1, 2, 3].flatMap((k) => l.map((q) => ({ ...q, s: q.s + k * GIRO }))).filter((q) => fuori(q.s));
  const lavoro = campi.map((q) => ({ x: (q.x0 + q.x1) / 2 + (r() - 0.5) * 3, s: (q.s0 + q.s1) / 2 + (r() - 0.5) * 3 })).filter((q) => Math.abs(q.x) < 30 && libero(q.x, q.s, 1) && passa(q.x, q.s, 2.5) && r() < 0.65);  // non in tutti i campi: sarebbe una folla
  // un plotone ha bisogno di un ciglio sgombro: la colonna e trenta passi davanti
  const marce = [];
  for (let s = 0; s < GIRO; s += 4) for (const lato of [-1, 1]) {
    const sgombro = (d) => [0, 1].every((k) => passa(strada(s + d) + lato * (GENTE.fila + k * GENTE.colonna), s + d, 0.4));
    if (marce.some((q) => Math.min(giro(q.s - s), giro(s - q.s)) < 110)) continue;
    let bene = true;
    for (let d = -2; d <= 36 && bene; d += 0.5) bene = sgombro(d);
    if (bene) marce.push(r() < 0.5 ? { s: s + 5, lato, verso: 1 } : { s: s + 31, lato, verso: -1 });
  }
  return { passa, campi: tutti(lavoro), marce: tutti(marce) };
}

export function creaTerreno(scena, qualita) {
  const gruppo = new THREE.Group();
  scena.add(gruppo);
  const mappa = disponi(), tinte = colture(), velo = macchie(), grana = dettaglio();
  const fitto = { bassa: 8, media: 16, alta: 24 }[qualita];
  const { tutti: casette, voci, ingombri } = rilievi(mappa), rovine = creaRovine(), passi = creaPassi(mappa, ingombri);
  const matRilievi = new THREE.MeshLambertMaterial({ vertexColors: true, map: rivestimenti(), shadowSide: THREE.FrontSide });  // gli alberi sotto sono aperti: l'ombra la fa la parte di sopra
  // Da dietro si vede ben oltre il campo di gioco: ogni riquadro continua ai lati col suo disegno specchiato, senza giunte e senza triangoli in più
  const piano = new THREE.PlaneGeometry(LARGO * COPIE, PROFONDO).rotateX(-Math.PI / 2), uvPiano = piano.attributes.uv;
  for (let i = 0; i < uvPiano.count; i++) uvPiano.setX(i, (uvPiano.getX(i) - 0.5) * COPIE + 0.5);
  const pezzi = [];
  for (let i = 0; i < RIQUADRI; i++) {
    const mat = new THREE.MeshLambertMaterial({ map: immagine(dipingi(i, fitto, mappa, tinte, velo)) });
    mat.onBeforeCompile = (s) => {  // grana fitta: nitido anche da vicino
      s.uniforms.grana = { value: grana };
      s.fragmentShader = 'uniform sampler2D grana;\n' + s.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.rgb *= 0.35 + 1.3 * texture2D(grana, vMapUv * vec2(13.0, 4.0)).r;');
    };
    mat.map.wrapS = THREE.MirroredRepeatWrapping;
    const p = new THREE.Group(), pSuolo = new THREE.Group(), suolo = new THREE.Mesh(piano, mat), sopra = new THREE.Mesh(casette[i].geometria(), matRilievi);
    suolo.receiveShadow = sopra.receiveShadow = sopra.castShadow = true;
    pSuolo.add(suolo); p.add(sopra);
    gruppo.add(pSuolo, p);
    pezzi.push({ p: pSuolo, s: (i + 0.5) * PROFONDO, meta: PROFONDO / 2, suolo: true });
    pezzi.push({ p, sopra, s: (i + 0.5) * PROFONDO, meta: PROFONDO / 2 });
    rovine.aggiungi(sopra, voci[i], p);
  }
  // l'acqua del Po: increspata, riflette il cielo
  const a = rumore(128, 8, 4, 91), onde = immagine(punti(128, 128, (x, y) => {
    const q = (i, j) => a[((j + 128) % 128) * 128 + ((i + 128) % 128)];
    return [128 + (q(x - 1, y) - q(x + 1, y)) * 420, 128 + (q(x, y - 1) - q(x, y + 1)) * 420, 255];
  }), { colore: false, ripeti: true });
  const pos = [], uv = [], ind = [];
  for (let n = 0, x = -META * COPIE; x <= META * COPIE; x += Math.abs(x + 2) > META + 2 ? 8 : 4, n++) {
    for (const l of [-1, 1]) { const v = specchio(x), s = fiume(v) + l * largoFiume(v); pos.push(x, 0.06, FIUME - s); uv.push(x / 14, s / 14); }
    if (n) { const k = n * 2; ind.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  }
  const gAcqua = new THREE.BufferGeometry();
  gAcqua.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gAcqua.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  gAcqua.setIndex(ind); gAcqua.computeVertexNormals();
  const acqua = new THREE.Mesh(gAcqua, new THREE.MeshStandardMaterial({ color: 0x4d6a63, roughness: 0.16, metalness: 0.35, normalMap: onde, normalScale: new THREE.Vector2(0.35, 0.35) }));
  acqua.receiveShadow = true;
  const pAcqua = new THREE.Group(); pAcqua.add(acqua); gruppo.add(pAcqua);
  pezzi.push({ p: pAcqua, s: FIUME, meta: 32, suolo: true });

  const citta = creaCitta(gruppo, matRilievi, grana, rovine);

  return {
    rovine, gruppo,
    campi: passi.campi, marce: passi.marce,
    libero: (x, s) => (s > CITTA.da && s < CITTA.a ? citta.userData.tronchi.every((t) => Math.hypot(t.x - x, t.s - s) > 0.7) : passi.passa(x, s)),  // dove si può camminare
    torri: voci.flatMap((v, i) => v.filter((q) => q.campana).map((q) => ({ x: q.x, s: (i + 0.5) * PROFONDO - q.z }))),  // per i collaudi: i campanili costruiti davvero
    // per i collaudi: fin dove arriva la campagna disegnata adesso, di lato e in fondo
    esteso() { piano.computeBoundingBox(); return [piano.boundingBox.max.x, Math.max(0, ...pezzi.filter((q) => q.suolo && q.p.visible).map((q) => q.meta - q.p.position.z))]; },
    tutti(si) { for (const { p } of pezzi) p.visible = si; citta.visible = si; },
    // lontano: fin dove si vede (di più quando si guarda da dietro la navicella)
    aggiorna(scorrimento, tempo = 0, lontano = 122, ombre = 1e9) {  // ombre: oltre, case e alberi non ne fanno
      const fc = (CITTA.da + CITTA.a) / 2 - scorrimento, mezza = (CITTA.a - CITTA.da) / 2;
      citta.position.z = -fc;
      citta.visible = fc + mezza > -32 && fc - mezza < lontano + 32;
      for (const c of citta.children) if (c.userData.meta) { const f = fc + c.userData.s; c.visible = f + c.userData.meta > 2 && f - c.userData.meta < lontano; }
      const fondo = lontano > 150 ? ORIZZONTE : lontano;  // guardando avanti il suolo arriva alla foschia, case e alberi si fermano prima
      for (const { p, sopra, s, meta, suolo } of pezzi) {
        const f = giro(s - scorrimento + 60) - 60;
        p.position.z = -f;
        if (sopra) sopra.castShadow = f - meta < ombre;
        const vero = scorrimento + f;
        p.visible = f + meta > 2 && f - meta < (suolo ? fondo : lontano) && !(vero > CITTA.da && vero < CITTA.a);
      }
      rovine.ripristina();
      onde.offset.set(tempo * 0.035, tempo * 0.012);
    },
  };
}

// ---- Nuvole: fra il suolo e la navicella quando si vola alti, con la loro ombra a terra ----
export function creaNuvole(scena, inclinazione) {
  const r = creaCaso(77), LUNGO = 225, TIPI = 3, gruppi = [];
  const quadro = new THREE.PlaneGeometry(1, 1).rotateX(-inclinazione), ombra = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  for (let k = 0; k < TIPI; k++) {
    const img = immagine(batuffolo(256, 300 + k * 7, 1.9, 0.9)), sbuffi = [];
    for (let n = 0; n < 5; n++) {
      const x = (r() * 2 - 1) * 50, f = (n * TIPI + k) * 14 + r() * 8, y = 15 + r() * 4, g = 15 + r() * 12;
      sbuffi.push({ x, f, y, g }, { x: x + (r() - 0.5) * g * 0.9, f: f + (r() - 0.5) * 7, y: y + 2 + r() * 2, g: g * (0.45 + r() * 0.3) });
    }
    const rete = (forma, mat) => { const m = new THREE.InstancedMesh(forma, mat, sbuffi.length); m.frustumCulled = false; scena.add(m); return m; };
    const su = rete(quadro, new THREE.MeshBasicMaterial({ map: img, transparent: true, depthWrite: false }));
    const giu = rete(ombra, new THREE.MeshBasicMaterial({ map: img, color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
    giu.renderOrder = 1; su.renderOrder = 2 + k;
    gruppi.push({ su, giu, sbuffi });
  }
  const m = new THREE.Matrix4();
  return {
    // alta: 1 = si vola sopra le nuvole, 0 = si è scesi sotto
    aggiorna(scorrimento, alta, avanti = false) {  // avanti: si guarda l'orizzonte, le ombre di taglio sarebbero righe
      for (const { su, giu, sbuffi } of gruppi) {
        su.visible = alta > 0.02;
        giu.visible = !avanti;
        su.material.opacity = 0.9 * Math.min(1, alta * 1.4);
        sbuffi.forEach((s, i) => {
          const f = giro2(s.f - scorrimento * 1.08, LUNGO) - 25;
          m.makeScale(s.g * 1.3, s.g * 0.8, s.g * 0.8);
          // scendendo le nuvole corrono incontro alla telecamera
          m.setPosition(s.x, s.y + (1 - alta) * 70, -f); su.setMatrixAt(i, m);
          m.setPosition(s.x + 16, 7.2, -f); giu.setMatrixAt(i, m);
        });
        su.instanceMatrix.needsUpdate = giu.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
const giro2 = (v, n) => ((v % n) + n) % n;
