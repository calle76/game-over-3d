// MODELLI: navicella, jet nemici, oggetti da raccogliere. Costruiti qui, sui disegni del gioco 2D.
import * as THREE from 'three';
import { Livrea } from './pitture.js';

// Unisce tante forme in una sola: meno lavoro per la scheda video.
export class Unione {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; }
  // forma: geometria; colore: esadecimale; posto: {x,y,z, rx,ry,rz, sx,sy,sz};
  // pelle: come si stende l'immagine. (x, y, z, u, v) -> [u, v]
  aggiungi(forma, colore = 0xffffff, posto = {}, pelle = null) {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = posto;
    const matrice = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz));
    const g = forma.index ? forma.toNonIndexed() : forma.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(matrice);
    const p = g.attributes.position.array, n = g.attributes.normal.array, t = g.attributes.uv?.array;
    const sfuma = g.attributes.color?.array, c = new THREE.Color(colore);
    for (let i = 0, k = 0; i < p.length; i += 3, k += 2) {
      const s = sfuma ? sfuma[i] : 1, u = t ? t[k] : 0.5, v = t ? t[k + 1] : 0.5;
      this.pos.push(p[i], p[i + 1], p[i + 2]);
      this.nor.push(n[i], n[i + 1], n[i + 2]);
      this.col.push(c.r * s, c.g * s, c.b * s);
      this.uv.push(...(pelle ? pelle(p[i], p[i + 1], p[i + 2], u, v) : [u, v]));
    }
    g.dispose();
    return this;
  }
  geometria() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

function maglia(righe, colonne, punto, gira = false, altro = null) {
  const pos = [], ind = [];
  for (let i = 0; i < righe; i++) for (let j = 0; j < colonne; j++) pos.push(...punto(i, j));
  for (let i = 0; i < righe - 1; i++) for (let j = 0; j < colonne; j++) {
    const k = (j + 1) % colonne, a = i * colonne + j, b = i * colonne + k, c = a + colonne, d = b + colonne;
    ind.push(...(gira ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));  // facce verso fuori: al contrario si vedrebbe l'interno, come un guscio cavo
  }
  altro?.(pos, ind);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ind);
  g.computeVertexNormals();
  return g;
}

// Corpo affusolato: anelli [z, larghezza, altezza, y, x] dal muso (z negativo) alla coda. tondo 2 = ellisse, di più = squadrato
// Dove finisce largo è un tubo: si chiude con un fondo, rientrato in coda e piatto davanti (costa un terzo), se no ci si vede attraverso.
export function fusoliera(anelli, lati = 18, tondo = 2.3) {
  const tappi = (pos, ind) => {
    for (const fine of [false, true]) {
      const [z, l, h, y = 0, x = 0] = fine ? anelli.at(-1) : anelli[0], n = pos.length / 3, r = (fine ? anelli.length - 1 : 0) * lati * 3, dentro = fine ? z - 0.6 * Math.min(l, h) : z;
      if (Math.min(l, h) < 0.06) continue;
      const bordo = pos.slice(r, r + lati * 3);
      for (const [k, zk] of fine ? [[1, z], [0.8, dentro], [0.8, dentro]] : [[1, z]]) for (let j = 0; j < lati; j++) pos.push(x + (bordo[j * 3] - x) * k, y + (bordo[j * 3 + 1] - y) * k, zk);
      pos.push(x, y, dentro);
      for (let j = 0; j < lati; j++) { const k = (j + 1) % lati, o = n + j, p = n + k; if (!fine) { ind.push(n + lati, p, o); continue; } ind.push(o, p, o + lati, p, p + lati, o + lati, n + lati * 3, o + lati * 2, p + lati * 2); }
    }
  };
  return maglia(anelli.length, lati, (i, j) => {
    const [z, l, h, y = 0, x = 0] = anelli[i], a = (j / lati) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    return [x + Math.sign(c) * Math.pow(Math.abs(c), 2 / tondo) * l, y + Math.sign(s) * Math.pow(Math.abs(s), 2 / tondo) * h, z];
  }, false, tappi);
}

// Ala con profilo vero: sezioni [x, z davanti, z dietro, spessore, y] dalla radice alla punta. lato 1 destra, -1 sinistra
const FILO = [[0, 0], [0.04, 0.55], [0.18, 1], [0.5, 0.85], [0.8, 0.4], [1, 0.04], [0.8, -0.25], [0.5, -0.5], [0.18, -0.6], [0.04, -0.4]];
export function ala(sezioni, lato) {
  const s = sezioni.concat([[...sezioni.at(-1)]]);
  s[s.length - 1][3] = 0.001;  // chiude la punta
  return maglia(s.length, FILO.length, (i, j) => {
    const [x, z0, z1, spesso, y = 0] = s[i], [t, h] = FILO[j];
    return [x * lato, y + h * spesso, z0 + (z1 - z0) * t];
  }, lato < 0);
}

// Fiamma del motore: chiara all'ugello, svanisce in punta (si somma alla luce)
function fiamma(dentro, fuori) {
  const u = new Unione();
  for (const [r, lungo, tinta] of [[0.2, 1.0, dentro], [0.34, 1.9, fuori]]) {
    const g = maglia(5, 10, (i, j) => {
      const t = i / 4, a = (j / 10) * Math.PI * 2, q = r * (1 - t * t) * (i ? 1.05 : 0.85);
      return [Math.cos(a) * q, Math.sin(a) * q, t * lungo];
    });
    const c = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++) c.push(...Array(3).fill(Math.pow(1 - i / 4, 1.6)));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    u.aggiungi(g, tinta);
  }
  return u.geometria();
}
const materialeFiamma = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

const dallAlto = (L) => (x, y, z) => [(x + L) / (2 * L), 1 - (z + L) / (2 * L)];
const tintaFissa = (L, x, z) => () => dallAlto(L)(x, 0, z);

// ---- La navicella del giocatore: bianca, striscia rossa, ali a freccia, due motori a fiamma blu ----
export function creaUfo() {
  const L = 3, pelle = dallAlto(L), ROSSO = '#b3161a', BIANCO = '#d9dcdf', GRIGIO = '#8a9097', SCURO = '#2b2f35';
  const v = new Livrea(1024, L, BIANCO, 5);
  // parti scure sotto e giunti
  v.area([[0.5, -0.95], [1.25, -0.95], [1.3, 0.1], [0.5, 0.1]], SCURO, { metallo: 0.7, ruvido: 0.5, specchia: true });
  // gondole dei motori: bianche davanti, metallo dietro, anello rosso, ugello
  v.area([[0.5, -0.25], [1.26, -0.25], [1.26, 0.62], [0.5, 0.62]], BIANCO, { specchia: true });
  v.area([[0.5, -0.3], [1.0, -0.3], [0.5, 0.12]], ROSSO, { ruvido: 0.3, specchia: true });
  v.area([[0.48, 0.62], [1.27, 0.62], [1.27, 1.25], [0.48, 1.25]], '#6c7178', { metallo: 0.85, ruvido: 0.38, specchia: true });
  v.area([[0.48, 1.25], [1.27, 1.25], [1.27, 1.52], [0.48, 1.52]], ROSSO, { ruvido: 0.3, specchia: true });
  v.area([[0.48, 1.52], [1.27, 1.52], [1.27, 2.1], [0.48, 2.1]], '#33322f', { metallo: 0.9, ruvido: 0.45, specchia: true });
  // ali: bordo d'attacco e punta rossi, flap grigi
  v.area([[1.3, 0.72], [2.5, 1.0], [2.5, 1.6], [1.3, 1.22]], '#b4b9be', { specchia: true });
  v.area([[1.3, -0.25], [2.62, 0.62], [2.62, 0.86], [1.3, 0.02]], ROSSO, { ruvido: 0.3, specchia: true });
  v.area([[2.42, 0.45], [2.85, 0.6], [2.85, 1.7], [2.42, 1.7]], ROSSO, { ruvido: 0.3, specchia: true });
  // pinne in avanti
  v.area([[1.2, -1.4], [1.62, -1.4], [1.62, -0.45], [1.2, -0.35]], ROSSO, { ruvido: 0.3, specchia: true });
  // fusoliera: striscia rossa e croce
  v.area([[-0.5, -3], [0.5, -3], [0.5, -2.35], [-0.5, -2.35]], '#3a3e44', { ruvido: 0.5 });
  v.area([[-0.13, -2.35], [0.13, -2.35], [0.15, -1.75], [-0.15, -1.75]], ROSSO, { ruvido: 0.3 });
  v.area([[-0.14, -0.2], [0.14, -0.2], [0.14, 2.3], [-0.14, 2.3]], ROSSO, { ruvido: 0.3 });
  v.area([[-0.34, 0.66], [0.34, 0.66], [0.34, 0.9], [-0.34, 0.9]], ROSSO, { ruvido: 0.3 });
  v.area([[-0.34, 1.95], [0.34, 1.95], [0.34, 2.4], [-0.34, 2.4]], '#4b2224', { metallo: 0.6, ruvido: 0.5 });
  // abitacolo
  v.area([[-0.36, -1.72], [0.36, -1.72], [0.4, -0.25], [-0.4, -0.25]], SCURO, { metallo: 0.5, ruvido: 0.5 });
  v.area([[-0.2, -1.66], [0.2, -1.66], [0.34, -1.3], [0.34, -0.72], [0.28, -0.52], [-0.28, -0.52], [-0.34, -0.72], [-0.34, -1.3]], '#0b62b4', { metallo: 0.75, ruvido: 0.07 });
  v.righe([[0, -1.12, 0.36, -1.1], [0, -0.78, 0.36, -0.76]], { colore: SCURO, largo: 0.045 });
  // pannelli
  v.righe([[0.14, -1.85, 0.5, -1.8], [0.14, 0.1, 0.62, 0.1], [0.14, 0.5, 0.6, 0.5], [0.14, 1.2, 0.5, 1.2], [0.14, 1.6, 0.45, 1.6],
    [0.3, 0.1, 0.3, 1.9], [0.48, -1.4, 0.48, 0.1], [1.7, 0.3, 1.7, 1.32], [2.1, 0.55, 2.1, 1.45], [1.3, 0.72, 2.42, 1.0], [1.3, 0.36, 2.4, 0.88],
    [0.5, 0.2, 1.26, 0.2], [0.5, 0.62, 1.26, 0.62], [0.5, 0.93, 1.26, 0.93], [0.88, -0.25, 0.88, 0.62]]);
  v.rivetti([[0.17, 0.14, 0.58, 0.14], [0.34, 0.14, 0.34, 1.85], [1.74, 0.36, 1.74, 1.3], [1.34, 0.4, 2.38, 0.92], [0.52, 0.24, 1.22, 0.24]]);
  // ha volato tanto: bianco ingiallito, fuliggine lunga dai motori, dal muso e dai cannoncini
  v.x.fillStyle = 'rgba(150,122,72,0.17)'; v.x.fillRect(-L, -L, 2 * L, 2 * L);
  v.usura(1.1, [[0.88, 1.2, 0.6, 1.1], [-0.88, 1.2, 0.6, 1.1], [0, -2.5, 0.35, 0.6], [1.95, 0.1, 0.2, 0.8], [-1.95, 0.1, 0.2, 0.8]]);
  v.usura(0.55, [[0.88, 1.75, 0.5, 0.7], [-0.88, 1.75, 0.5, 0.7], [1.6, 1.3, 0.3, 0.3], [-1.6, 1.3, 0.3, 0.3]]);

  // Una forma sola, ma si sa dove comincia e finisce ogni pezzo: i danni spostano e anneriscono quelli, senza oggetti in più.
  const u = new Unione(), tratti = {}, tratto = (nome, fai) => { const da = u.pos.length / 3; fai(); tratti[nome] = [da, u.pos.length / 3]; };
  tratto('fusoliera', () => u.aggiungi(fusoliera([[-2.6, 0.02, 0.02, -0.02], [-2.5, 0.1, 0.07, -0.02], [-2.2, 0.21, 0.15, 0], [-1.75, 0.35, 0.25, 0.02], [-1.3, 0.5, 0.32, 0.03],
    [-0.7, 0.62, 0.37, 0.04], [0, 0.64, 0.38, 0.05], [0.7, 0.54, 0.35, 0.05], [1.4, 0.4, 0.29, 0.04], [2.0, 0.3, 0.2, 0.03], [2.25, 0.2, 0.12, 0.03]], 22, 2.5), 0xffffff, {}, pelle));
  u.aggiungi(fusoliera([[-1.74, 0.02, 0.02, 0.25], [-1.62, 0.16, 0.1, 0.28], [-1.3, 0.3, 0.24, 0.34], [-0.95, 0.35, 0.3, 0.38], [-0.6, 0.32, 0.25, 0.38], [-0.2, 0.22, 0.14, 0.38], [0.6, 0.06, 0.04, 0.4]], 16, 2), 0xffffff, {}, pelle);
  for (const lato of [1, -1]) {
    // raccordo fra fusoliera e ala, con la presa d'aria
    u.aggiungi(ala([[0.3, -1.1, 1.5, 0.16, 0.02], [0.9, -0.75, 1.4, 0.15, 0.02], [1.35, -0.35, 1.25, 0.12, 0.0]], lato), 0xffffff, {}, pelle);
    tratto('ala' + lato, () => u.aggiungi(ala([[1.3, -0.3, 1.24, 0.12, 0], [1.9, 0.12, 1.42, 0.085, -0.03], [2.5, 0.52, 1.6, 0.055, -0.07], [2.66, 0.72, 1.66, 0.04, -0.08]], lato), 0xffffff, {}, pelle));
    // la stessa ala spezzata a metà, con i longheroni e le lamiere strappate: si vede solo se rotta
    tratto('moncone' + lato, () => {
      u.aggiungi(ala([[1.3, -0.3, 1.24, 0.12, 0], [1.72, 0.0, 1.36, 0.095, -0.02]], lato), 0xffffff, {}, pelle);
      for (const [z, lungo, largo] of [[0.16, 0.3, 0.12], [0.45, 0.5, 0.14], [0.78, 0.26, 0.16], [1.08, 0.42, 0.13], [1.28, 0.2, 0.09]])
        u.aggiungi(new THREE.ConeGeometry(largo, lungo, 4), 0xffffff, { x: lato * (1.7 + lungo / 2), y: -0.02, z, rz: -lato * Math.PI / 2, sx: 0.3 }, pelle);
      for (const z of [0.34, 0.95]) u.aggiungi(new THREE.BoxGeometry(0.62, 0.05, 0.05), 0xffffff, { x: lato * 1.95, y: -0.02, z, ry: lato * 0.25 }, tintaFissa(L, 0.9, 0.9));
    });
    // pinna in avanti
    u.aggiungi(ala([[1.22, -0.5, 0.3, 0.1, 0.05], [1.36, -1.0, 0.1, 0.08, 0.1], [1.5, -1.36, -0.25, 0.04, 0.16]], lato), 0xffffff, {}, pelle);
    tratto('motore' + lato, () => u.aggiungi(fusoliera([[-0.34, 0.27, 0.2, 0.08, lato * 0.88], [-0.28, 0.33, 0.27, 0.08, lato * 0.88], [0.2, 0.37, 0.33, 0.08, lato * 0.88], [0.9, 0.36, 0.33, 0.08, lato * 0.88],
      [1.25, 0.34, 0.32, 0.08, lato * 0.88], [1.28, 0.38, 0.36, 0.08, lato * 0.88], [1.5, 0.38, 0.36, 0.08, lato * 0.88], [1.53, 0.33, 0.31, 0.08, lato * 0.88], [1.85, 0.25, 0.24, 0.08, lato * 0.88]], 18, 2), 0xffffff, {}, pelle));
    u.aggiungi(new THREE.CircleGeometry(0.27, 14), 0xffffff, { x: lato * 0.88, y: 0.08, z: -0.335, ry: Math.PI }, tintaFissa(L, 0.9, -0.6));
    // deriva inclinata sulla gondola e cannoncino d'ala
    u.aggiungi(ala([[0, 0.45, 1.35, 0.05], [0.62, 1.0, 1.55, 0.025]], 1), 0xffffff, { x: lato * 0.98, y: 0.36, rz: Math.PI / 2 - lato * 0.42 }, tintaFissa(L, 2.6, 0.9));
    tratto('cannone' + lato, () => u.aggiungi(new THREE.CylinderGeometry(0.035, 0.045, 1.0, 8), 0xffffff, { x: lato * 1.95, y: -0.06, z: 0.05, rx: Math.PI / 2 }, tintaFissa(L, 0.9, 0.9)));
  }
  // squarcio sul dorso, dietro l'abitacolo: buco nero e lamiere aperte verso l'alto
  tratto('squarcio', () => {
    u.aggiungi(new THREE.SphereGeometry(0.36, 12, 8), 0x0a0908, { y: 0.34, z: 0.95, sy: 0.3, sz: 1.7 }, tintaFissa(L, 0.9, -0.6));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
      u.aggiungi(new THREE.ConeGeometry(0.13, 0.3 + (i % 3) * 0.1, 3), 0xffffff, { x: c * 0.36, y: 0.44, z: 0.95 + q * 0.62, rx: q * 0.6, rz: -c * 0.6, sx: 0.6, sz: 0.6 }, tintaFissa(L, 1.1, 0.4));
    }
  });

  const gruppo = new THREE.Group(), corpo = new THREE.Group();
  gruppo.add(corpo);
  const scafo = new THREE.Mesh(u.geometria(), v.materiale({ vertexColors: true }));
  scafo.castShadow = true;
  corpo.add(scafo);

  // Mostra i danni. ala, motore, arma: -1 o 1 dice il lato, 0 sano; quota: vero o falso. Si chiama solo quando qualcosa cambia.
  const posti = scafo.geometry.attributes.position, tinte = scafo.geometry.attributes.color, sano = posti.array.slice(), vernice = tinte.array.slice();
  function danneggia({ ala: spezzata = 0, motore = 0, arma = 0, quota = false } = {}) {
    const p = posti.array, c = tinte.array;
    p.set(sano); c.set(vernice);
    const nascondi = (nome) => { const [da, a] = tratti[nome]; for (let i = da; i < a; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = sano[da * 3 + k]; };
    // fai(x, y, z) restituisce quanto è bruciato quel punto (0-1) e, se si è piegato, dove va a finire
    const rovina = (nome, fai) => {
      const [da, a] = tratti[nome];
      for (let i = da * 3; i < a * 3; i += 3) {
        const x = sano[i], y = sano[i + 1], z = sano[i + 2], [nero, dove] = fai(x, y, z);
        const k = 1 - 0.95 * Math.max(0, Math.min(1, nero * (0.85 + 0.3 * Math.sin(x * 17 + z * 23))));
        for (let j = 0; j < 3; j++) c[i + j] *= k;
        if (dove) p.set(dove, i);
      }
    };
    for (const lato of [1, -1]) {
      if (spezzata === lato) { nascondi('ala' + lato); nascondi('cannone' + lato); rovina('moncone' + lato, (x) => [(Math.abs(x) - 1.35) * 2.2]); } else nascondi('moncone' + lato);
      // motore bruciato: gondola nera, ugello ammaccato che pende
      if (motore === lato) rovina('motore' + lato, (x, y, z) => {
        const t = Math.max(0, z - 1.1), cx = lato * 0.88, storto = 1 - t * (0.35 + 0.3 * Math.sin(Math.atan2(y - 0.08, x - cx) * 3));
        return [(z + 0.35) * 1.3, [cx + (x - cx) * storto + lato * t * 0.18, 0.08 + (y - 0.08) * storto - t * 0.25, z]];
      });
    }
    // arma: il muso, da cui partono i colpi, e il cannoncino sono bruciati
    if (arma) {
      rovina('fusoliera', (x, y, z) => { const t = Math.max(0, (-1.5 - z) / 1.1); return [t * 2.2]; });
      if (spezzata !== arma) rovina('cannone' + arma, () => [1]);
    }
    if (!quota) nascondi('squarcio');
    posti.needsUpdate = tinte.needsUpdate = true;
  }
  danneggia();
  const forma = fiamma(0xe8fbff, 0x1f6dff), fiamme = [];
  for (const lato of [1, -1]) {
    const f = new THREE.Mesh(forma, materialeFiamma());
    f.position.set(lato * 0.88, 0.08, 1.75);
    corpo.add(f); fiamme.push(f);
  }
  const scudo = new THREE.Mesh(new THREE.SphereGeometry(3.1, 24, 14),
    new THREE.MeshBasicMaterial({ color: 0x66c9ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  scudo.scale.y = 0.45;
  scudo.visible = false;
  gruppo.add(scudo);
  return { gruppo, corpo, scafo, fiamme, scudo, danneggia };
}

// ---- Jet nemici. Costruiti col muso a z negativo e poi girati verso il giocatore ----
const SCURO = '#2a2e34', METALLO = { metallo: 0.85, ruvido: 0.4 };

// Grigio con i segni rossi, ala a delta, due motori sul dorso (la pattuglia del 2D)
function pattuglia() {
  const L = 2.9, p = dallAlto(L), R = '#b01518', v = new Livrea(512, L, '#8f979e', 11), u = new Unione();
  v.area([[0.85, -0.35], [2.6, 1.35], [2.6, 1.72], [0.85, 0.05]], R, { ruvido: 0.35, specchia: true });
  v.area([[0.9, 0.2], [1.35, 0.62], [1.35, 1.45], [1.0, 1.45]], R, { ruvido: 0.35, specchia: true });
  v.area([[2.2, 1.2], [2.9, 1.4], [2.9, 2.0], [2.2, 1.9]], R, { ruvido: 0.35, specchia: true });
  v.area([[0.2, 0.55], [0.72, 0.55], [0.72, 2.1], [0.2, 2.1]], '#b9bfc4', { ...METALLO, specchia: true });
  for (const z of [0.9, 1.65]) v.area([[0.2, z], [0.74, z], [0.74, z + 0.09], [0.2, z + 0.09]], R, { specchia: true });
  v.area([[0.2, 2.08], [0.74, 2.08], [0.74, 2.7], [0.2, 2.7]], '#3a3835', { ...METALLO, specchia: true });
  v.area([[-0.26, -1.75], [0.26, -1.75], [0.3, -0.5], [-0.3, -0.5]], R, { ruvido: 0.35 });
  v.area([[-0.12, -1.65], [0.12, -1.65], [0.2, -1.2], [0.18, -0.65], [-0.18, -0.65], [-0.2, -1.2]], '#0c5c34', { metallo: 0.75, ruvido: 0.08 });
  v.righe([[0, -1.9, 0.4, -1.9], [0.3, -0.3, 0.85, -0.3], [0.45, -0.6, 0.45, 0.5], [0.8, 0.4, 0.8, 1.85], [1.6, 0.8, 1.6, 1.8], [0.8, 1.5, 2.5, 1.62], [0.3, 0.2, 0.9, 0.2]]);
  v.usura(0.8, [[0.47, 2.2, 0.35, 0.6], [-0.47, 2.2, 0.35, 0.6]]);
  u.aggiungi(fusoliera([[-2.85, 0.02, 0.02], [-2.5, 0.12, 0.1], [-1.9, 0.24, 0.2], [-1.2, 0.33, 0.28], [-0.4, 0.38, 0.3], [0.6, 0.32, 0.27], [1.6, 0.2, 0.2], [2.2, 0.08, 0.1]], 14), 0xffffff, {}, p);
  u.aggiungi(fusoliera([[-1.75, 0.02, 0.02, 0.18], [-1.4, 0.17, 0.16, 0.22], [-1.0, 0.2, 0.2, 0.25], [-0.5, 0.15, 0.1, 0.26], [0, 0.04, 0.02, 0.27]], 10, 2), 0xffffff, {}, p);
  for (const l of [1, -1]) {
    u.aggiungi(ala([[0.15, -0.9, 1.95, 0.17], [0.8, -0.45, 1.9, 0.12], [2.45, 1.25, 1.68, 0.05, -0.05], [2.6, 1.42, 1.66, 0.03, -0.05]], l), 0xffffff, {}, p);
    u.aggiungi(fusoliera([[0.35, 0.02, 0.02, 0.2, l * 0.47], [0.75, 0.2, 0.18, 0.2, l * 0.47], [1.2, 0.25, 0.25, 0.2, l * 0.47], [2.05, 0.25, 0.25, 0.2, l * 0.47], [2.45, 0.19, 0.19, 0.2, l * 0.47]], 12, 2), 0xffffff, {}, p);
    u.aggiungi(ala([[0, 0.9, 2.1, 0.05], [0.75, 1.75, 2.45, 0.025]], 1), 0xffffff, { x: l * 0.78, y: 0.1, rz: Math.PI / 2 - l * 0.3 }, tintaFissa(L, 2.6, 1.7));
  }
  return { geo: u.geometria(), mat: v, fuochi: [[0.47, 0.2, 2.35], [-0.47, 0.2, 2.35]], luce: [0xfff0d8, 0xff7a28], scala: 0.95 };
}

// Azzurro col bordo giallo, ali a freccia, un motore (la scorta del 2D)
function scorta() {
  const L = 2.8, p = dallAlto(L), G = '#c9a21c', v = new Livrea(512, L, '#1c7f9d', 12), u = new Unione();
  v.area([[0, -2.8], [0.5, -2.8], [0.5, -1.9], [0, -1.9]], '#7fb4c2', { specchia: true });
  v.area([[0.45, -0.25], [2.4, 1.02], [2.4, 1.18], [0.45, -0.05]], G, { specchia: true });
  v.area([[1.3, 0.62], [2.2, 1.2], [2.2, 1.34], [1.0, 1.1]], '#9cc3cc', { specchia: true });
  v.area([[2.18, 0.8], [2.8, 0.9], [2.8, 1.7], [2.18, 1.6]], G, { specchia: true });
  v.area([[0.9, 1.72], [1.35, 1.72], [1.35, 2.4], [0.9, 2.4]], G, { specchia: true });
  v.area([[-0.32, 2.0], [0.32, 2.0], [0.32, 2.7], [-0.32, 2.7]], '#45413c', METALLO);
  v.area([[-0.24, -1.4], [0.24, -1.4], [0.26, 0.05], [-0.26, 0.05]], '#8a6d16');
  v.area([[-0.1, -1.3], [0.1, -1.3], [0.19, -0.9], [0.17, -0.25], [-0.17, -0.25], [-0.19, -0.9]], '#0c1c38', { metallo: 0.8, ruvido: 0.07 });
  v.righe([[0, -1.7, 0.35, -1.7], [0.26, 0.2, 0.55, 0.2], [0.1, 0.8, 0.5, 0.8], [0.3, 0, 0.3, 1.9], [0.5, 1.02, 2.2, 1.34], [1.3, 0.6, 1.3, 1.2], [0.1, 1.5, 0.5, 1.5]]);
  v.usura(0.7, [[0, 2.2, 0.5, 0.6]]);
  u.aggiungi(fusoliera([[-2.75, 0.02, 0.02], [-2.3, 0.14, 0.12], [-1.6, 0.26, 0.22], [-0.8, 0.36, 0.3], [0, 0.46, 0.32], [0.9, 0.48, 0.31], [1.7, 0.36, 0.28], [2.1, 0.28, 0.26], [2.4, 0.22, 0.22]], 16), 0xffffff, {}, p);
  u.aggiungi(fusoliera([[-1.4, 0.02, 0.02, 0.2], [-1.05, 0.16, 0.16, 0.25], [-0.6, 0.19, 0.19, 0.28], [-0.1, 0.13, 0.1, 0.3], [0.6, 0.03, 0.02, 0.32]], 10, 2), 0xffffff, {}, p);
  for (const l of [1, -1]) {
    u.aggiungi(ala([[0.25, -0.55, 1.2, 0.14], [0.5, -0.2, 1.18, 0.11], [2.25, 0.95, 1.5, 0.045, -0.06], [2.38, 1.08, 1.5, 0.03, -0.06]], l), 0xffffff, {}, p);
    u.aggiungi(ala([[0.25, 1.5, 2.1, 0.07], [1.15, 1.95, 2.3, 0.03, 0.02]], l), 0xffffff, {}, p);
  }
  u.aggiungi(ala([[0, 0.9, 2.05, 0.06], [0.95, 1.85, 2.4, 0.025]], 1), 0xffffff, { y: 0.24, rz: Math.PI / 2 }, tintaFissa(L, 2.5, 1.2));
  return { geo: u.geometria(), mat: v, fuochi: [[0, 0, 2.3]], luce: [0xfff4e0, 0xff8a30], scala: 1 };
}

// Nero con le strisce gialle, piccolo e cattivo (il kamikaze del 2D)
function kamikaze() {
  const L = 2.7, p = dallAlto(L), G = '#b98a1a', A = '#94481c', v = new Livrea(512, L, '#2c343e', 13), u = new Unione();
  v.area([[0.45, -0.6], [0.85, -0.3], [0.8, -0.12], [0.4, -0.4]], G, { specchia: true });
  v.area([[0.45, -0.25], [0.95, 0.1], [0.9, 0.26], [0.42, -0.06]], G, { specchia: true });
  v.area([[2.0, 0.5], [2.7, 0.6], [2.7, 1.6], [2.0, 1.5]], G, { specchia: true });
  v.area([[1.15, 0.5], [1.32, 0.55], [1.32, 1.3], [1.15, 1.3]], A, { specchia: true });
  v.area([[0.2, -1.5], [0.34, -1.5], [0.44, -0.3], [0.3, -0.3]], A, { specchia: true });
  v.area([[0.95, 1.95], [1.5, 1.95], [1.5, 2.6], [0.95, 2.6]], G, { specchia: true });
  v.area([[-0.35, 1.95], [0.35, 1.95], [0.35, 2.6], [-0.35, 2.6]], '#4a3a30', METALLO);
  v.area([[-0.1, -1.55], [0.1, -1.55], [0.2, -1.1], [0.18, -0.4], [-0.18, -0.4], [-0.2, -1.1]], '#5d7f95', { metallo: 0.85, ruvido: 0.07 });
  v.righe([[0, -1.8, 0.35, -1.8], [0.2, 0.3, 0.6, 0.3], [0.2, 1.1, 0.6, 1.1], [0.55, -0.2, 0.55, 1.6], [0.6, 1.3, 2.2, 1.35], [1.6, 0.5, 1.6, 1.35]], { colore: 'rgba(0,0,0,0.7)' });
  v.usura(0.9, [[0, 2.1, 0.5, 0.6]]);
  u.aggiungi(fusoliera([[-2.6, 0.02, 0.02], [-2.2, 0.13, 0.11], [-1.5, 0.27, 0.22], [-0.7, 0.42, 0.3], [0.2, 0.52, 0.33], [1.1, 0.46, 0.31], [1.8, 0.34, 0.28], [2.3, 0.24, 0.22]], 14, 3), 0xffffff, {}, p);
  u.aggiungi(fusoliera([[-1.6, 0.02, 0.02, 0.18], [-1.2, 0.17, 0.16, 0.24], [-0.7, 0.19, 0.18, 0.28], [-0.2, 0.12, 0.08, 0.3], [0.4, 0.03, 0.02, 0.32]], 10, 2), 0xffffff, {}, p);
  for (const l of [1, -1]) {
    u.aggiungi(ala([[0.3, -0.75, 1.5, 0.15], [0.9, -0.1, 1.48, 0.1], [2.2, 0.72, 1.35, 0.045, -0.05], [2.32, 0.85, 1.32, 0.03, -0.05]], l), 0xffffff, {}, p);
    u.aggiungi(ala([[0.3, 1.5, 2.1, 0.07], [1.35, 2.05, 2.42, 0.03, 0.2]], l), 0xffffff, {}, p);
    u.aggiungi(fusoliera([[0.1, 0.02, 0.02, 0.05, l * 0.72], [0.35, 0.11, 0.13, 0.05, l * 0.72], [1.4, 0.11, 0.13, 0.05, l * 0.72], [1.6, 0.05, 0.05, 0.05, l * 0.72]], 8, 2), 0xffffff, {}, tintaFissa(L, 0.5, 0.8));
  }
  return { geo: u.geometria(), mat: v, fuochi: [[0, 0, 2.2]], luce: [0xfff0c8, 0xff4a12], scala: 0.98 };
}

// Prima generazione: caccia a elica, verde oliva consumato
// Stesso aereo, tre caratteri: di linea (verde), il pazzo che si butta addosso (rosso), l'asso (crema e blu)
const LIVREE = {
  elica: ['#5d6340', '#666c48', '#4c5436', '#d8d4c4', '#c9951d', '#8e2a1c'],
  pazzo: ['#9c2a1a', '#b23320', '#7c1f14', '#f2e6cc', '#f0c020', '#2a2522'],
  asso: ['#d9d0b4', '#e4dcc2', '#3a5f86', '#e0a01c', '#3a5f86', '#e0a01c'],
};
function elica(chi = 'elica') {
  const [fondo, chiaro, scuro, fascia, G, muso] = LIVREE[chi];
  const L = 2.8, p = dallAlto(L), v = new Livrea(512, L, fondo, 14), u = new Unione();
  v.area([[0.4, -1.1], [2.8, -0.9], [2.8, 0.6], [0.4, 0.5]], chiaro, { specchia: true });
  v.area([[0.8, -1.1], [1.5, -1.05], [1.2, 0.5], [0.6, 0.5]], scuro, { specchia: true });
  v.area([[1.9, -1.1], [2.15, -1.1], [2.15, 0.6], [1.9, 0.6]], fascia, { specchia: true });
  v.area([[2.5, -1.1], [2.8, -1.1], [2.8, 0.6], [2.5, 0.6]], G, { specchia: true });
  v.area([[-0.6, -2.15], [0.6, -2.15], [0.6, -1.85], [-0.6, -1.85]], G);
  v.area([[-0.6, -2.8], [0.6, -2.8], [0.6, -2.15], [-0.6, -2.15]], muso, { ruvido: 0.35 });
  v.area([[-0.17, -0.75], [0.17, -0.75], [0.17, 0.35], [-0.17, 0.35]], '#54707c', { metallo: 0.7, ruvido: 0.08 });
  v.righe([[0, -0.75, 0.2, -0.75], [0, -0.4, 0.2, -0.4], [0, 0, 0.2, 0]], { colore: '#3a3f2a', largo: 0.04 });
  v.righe([[0, -1.5, 0.5, -1.5], [0, -1.0, 0.5, -1.0], [0.7, -1, 0.7, 0.4], [1.3, -0.9, 1.3, 0.3], [0.5, 0.22, 2.4, 0.16], [0, 0.9, 0.4, 0.9], [0, 1.4, 0.3, 1.4]]);
  v.usura(1, [[0.42, -1.1, 0.14, 0.7], [-0.42, -1.1, 0.14, 0.7]]);
  u.aggiungi(fusoliera([[-2.5, 0.02, 0.02], [-2.36, 0.12, 0.12], [-2.12, 0.2, 0.2], [-2.1, 0.42, 0.42], [-1.8, 0.47, 0.47], [-1.1, 0.45, 0.47], [-0.2, 0.4, 0.44], [0.8, 0.26, 0.3], [1.9, 0.1, 0.14], [2.15, 0.02, 0.06]], 16, 2), 0xffffff, {}, p);
  u.aggiungi(fusoliera([[-0.85, 0.02, 0.02, 0.36], [-0.6, 0.17, 0.2, 0.42], [-0.1, 0.19, 0.24, 0.42], [0.35, 0.1, 0.12, 0.36], [0.6, 0.02, 0.02, 0.3]], 10, 2), 0xffffff, {}, p);
  for (const l of [1, -1]) {
    u.aggiungi(ala([[0.25, -1.1, 0.5, 0.17, -0.12], [1.4, -1.0, 0.42, 0.13, -0.04], [2.3, -0.82, 0.24, 0.08, 0.04], [2.62, -0.6, 0.02, 0.04, 0.06]], l), 0xffffff, {}, p);
    u.aggiungi(ala([[0.05, 1.3, 1.95, 0.06, 0.06], [0.85, 1.42, 1.9, 0.04, 0.06], [1.0, 1.56, 1.8, 0.02, 0.06]], l), 0xffffff, {}, p);
    for (const x of [1.0, 1.25]) u.aggiungi(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), 0xffffff, { x: l * x, y: -0.06, z: -1.2, rx: Math.PI / 2 }, tintaFissa(L, 0.17, -0.75));
  }
  u.aggiungi(ala([[0, 1.15, 2.0, 0.06], [0.7, 1.5, 2.1, 0.04], [0.85, 1.7, 2.05, 0.02]], 1), 0xffffff, { y: 0.1, rz: Math.PI / 2 }, p);
  return { geo: u.geometria(), mat: v, fuochi: [], rotori: [[0, 0, -2.28, 1.2, false]], luce: [0xffffff, 0xffffff], scala: 1.02 };
}

// Il Trasportatore: grosso, lento, quattro eliche. Porta le bombe
function trasportatore() {
  const L = 6.2, p = dallAlto(L), A = '#e8641a', v = new Livrea(1024, L, '#b4b6aa', 15), u = new Unione();
  v.area([[0.9, -1.6], [5.9, -0.7], [5.9, 0.3], [0.9, 0.9]], '#c6c8bd', { specchia: true });
  v.area([[1.2, -0.25], [4.6, -0.4], [4.6, 0.2], [1.2, 0.6]], A, { specchia: true });
  v.area([[4.7, -1.2], [4.95, -1.2], [4.95, 0.7], [4.7, 0.7]], '#c49a1e', { specchia: true });
  v.area([[-0.35, -3.5], [0.35, -3.5], [0.3, 3.6], [-0.3, 3.6]], '#d2d4ca');
  v.area([[-0.55, -4.5], [0.55, -4.5], [0.62, -3.95], [-0.62, -3.95]], '#33454f', { metallo: 0.7, ruvido: 0.08 });
  for (const z of [-2.2, 2.4]) v.area([[-1.1, z], [1.1, z], [1.1, z + 0.5], [-1.1, z + 0.5]], A);
  v.righe([[0, -3.2, 1, -3.2], [0, -1.4, 1, -1.4], [0, 0.4, 1, 0.4], [0, 1.6, 0.9, 1.6], [0, 3.2, 0.6, 3.2], [1, -0.2, 5.6, -0.3], [2.6, -1.3, 2.6, 0.6], [4, -1, 4, 0.4]], { largo: 0.03 });
  v.usura(1, [[2.1, -0.2, 0.3, 1.1], [-2.1, -0.2, 0.3, 1.1], [3.8, -0.1, 0.3, 1], [-3.8, -0.1, 0.3, 1]]);
  u.aggiungi(fusoliera([[-5, 0.05, 0.05, -0.1], [-4.8, 0.45, 0.4, -0.08], [-4.2, 0.8, 0.75], [-3, 1, 1], [1, 1, 1], [2.8, 0.7, 0.75, 0.15], [4.4, 0.3, 0.4, 0.4], [5, 0.05, 0.1, 0.5]], 18, 2.4), 0xffffff, {}, p);
  for (const l of [1, -1]) {
    u.aggiungi(ala([[0.6, -1.5, 1.0, 0.34, 0.5], [3, -1.15, 0.72, 0.24, 0.6], [5.4, -0.8, 0.35, 0.12, 0.72], [5.8, -0.5, 0.15, 0.06, 0.74]], l), 0xffffff, {}, p);
    u.aggiungi(ala([[0.1, 3.5, 4.8, 0.14, 0.6], [2.2, 3.9, 4.75, 0.07, 0.65]], l), 0xffffff, {}, p);
    for (const [x, z] of [[2.1, -1.9], [3.8, -1.7]]) u.aggiungi(fusoliera([[z - 0.1, 0.1, 0.1, 0.5, l * x], [z, 0.3, 0.32, 0.5, l * x], [z + 1, 0.34, 0.36, 0.5, l * x], [z + 1.9, 0.12, 0.12, 0.55, l * x]], 12, 2), 0xffffff, {}, tintaFissa(L, 1.6, -0.6));
  }
  u.aggiungi(ala([[0, 3, 4.9, 0.16], [1.9, 4.1, 5.05, 0.07]], 1), 0xffffff, { y: 0.7, rz: Math.PI / 2 }, tintaFissa(L, 1.6, -0.6));
  const rotori = [];
  for (const l of [1, -1]) for (const [x, z] of [[2.1, -2.05], [3.8, -1.85]]) rotori.push([l * x, 0.5, z, 0.95, false]);
  return { geo: u.geometria(), mat: v, fuochi: [], rotori, luce: [0xffffff, 0xffffff], scala: 1 };
}

// Elicottero di quota bassa
function elicottero() {
  const L = 3.4, p = dallAlto(L), v = new Livrea(512, L, '#a3a268', 16), u = new Unione();
  v.area([[-0.34, -2.3], [0.34, -2.3], [0.4, -1.1], [-0.4, -1.1]], '#2f5068', { metallo: 0.75, ruvido: 0.07 });
  v.righe([[0, -1.7, 0.4, -1.7], [0, -1.35, 0.4, -1.35]], { colore: '#33372a', largo: 0.06 });
  v.area([[-0.2, -2.6], [0.2, -2.6], [0.25, -2.3], [-0.25, -2.3]], '#d8331c');
  v.area([[-0.2, 1.1], [0.2, 1.1], [0.2, 1.9], [-0.2, 1.9]], '#e0a81c');
  v.righe([[0, -0.6, 0.6, -0.6], [0, 0.3, 0.6, 0.3], [0, 1, 0.3, 1]]);
  v.usura(0.9, [[0.35, 0.6, 0.2, 0.6], [-0.35, 0.6, 0.2, 0.6]]);
  u.aggiungi(fusoliera([[-2.6, 0.05, 0.05, -0.1], [-2.2, 0.3, 0.28, -0.05], [-1.4, 0.48, 0.5], [-0.3, 0.56, 0.58], [0.6, 0.45, 0.45, 0.05], [1.1, 0.16, 0.18, 0.2], [2.8, 0.09, 0.11, 0.3], [3.1, 0.03, 0.05, 0.3]], 14, 2.4), 0xffffff, {}, p);
  u.aggiungi(fusoliera([[-0.6, 0.1, 0.1, 0.6], [-0.3, 0.26, 0.2, 0.65], [0.5, 0.24, 0.18, 0.65], [0.8, 0.08, 0.06, 0.6]], 10, 2), 0xffffff, {}, p);
  for (const l of [1, -1]) {
    u.aggiungi(ala([[0.4, -0.5, 0.15, 0.1, -0.1], [1.25, -0.4, 0.1, 0.06, -0.15]], l), 0xffffff, {}, p);
    u.aggiungi(new THREE.CylinderGeometry(0.15, 0.15, 0.9, 8), 0xffffff, { x: l * 1.1, y: -0.25, z: -0.2, rx: Math.PI / 2 }, tintaFissa(L, 0.02, -1.35));
    u.aggiungi(ala([[0.05, 2.5, 2.85, 0.05, 0.3], [0.6, 2.55, 2.85, 0.03, 0.3]], l), 0xffffff, {}, p);
  }
  u.aggiungi(ala([[0, 2.5, 3.1, 0.06], [0.8, 2.9, 3.25, 0.03]], 1), 0xffffff, { y: 0.3, rz: Math.PI / 2 }, tintaFissa(L, 0.3, 0.7));
  return { geo: u.geometria(), mat: v, fuochi: [], rotori: [[0, 0.95, -0.1, 2.9, true]], luce: [0xffffff, 0xffffff], scala: 1 };
}

const COSTRUTTORI = { elica, pazzo: () => elica('pazzo'), asso: () => elica('asso'), pattuglia, scorta, kamikaze, trasportatore, elicottero };
// Elica in piedi, o rotore sdraiato. Restituisce la parte che gira.
function pale([x, y, z, raggio, sdraiato]) {
  const g = new THREE.Group(), u = new Unione(), n = sdraiato ? 4 : 3;
  for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n; u.aggiungi(new THREE.BoxGeometry(raggio * (sdraiato ? 0.07 : 0.11), raggio, 0.03), 0x24221f, { x: -Math.sin(a) * raggio / 2, y: Math.cos(a) * raggio / 2, rz: a }); }
  const giro = new THREE.Mesh(u.geometria(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 }));
  g.add(giro, new THREE.Mesh(new THREE.CircleGeometry(raggio, 28), new THREE.MeshBasicMaterial({ color: 0xd8dcda, transparent: true, opacity: sdraiato ? 0.3 : 0.2, side: THREE.DoubleSide, depthWrite: false })));
  g.position.set(x, y, z);
  if (sdraiato) g.rotation.x = -Math.PI / 2;
  return { g, giro };
}
const pronti = {};
function preparaCaccia(aspetto) {
  const c = COSTRUTTORI[aspetto]();
  const materiale = c.mat.materiale();
  const bruciato = materiale.clone();
  bruciato.color.set(0xcdb8a6);  // resta riconoscibile: se diventa nero sembra la sua ombra
  const f = fiamma(...c.luce), fuochi = new Unione();
  for (const [x, y, z] of c.fuochi) fuochi.aggiungi(f, 0xffffff, { x, y, z, sx: 0.72, sy: 0.72, sz: 0.62 });
  // la fiamma porta già i suoi colori: si copiano, perché Unione tiene solo la sfumatura
  const tinte = [...Array(c.fuochi.length)].flatMap(() => Array.from(f.attributes.color.array));
  const gFuochi = fuochi.geometria();
  gFuochi.setAttribute('color', new THREE.Float32BufferAttribute(tinte, 3));
  pronti[aspetto] = { geo: c.geo, materiale, bruciato, fuochi: gFuochi, materialeFuochi: materialeFiamma(), scala: c.scala, rotori: c.rotori || [], jet: c.fuochi.length > 0 };
}

export function creaCaccia(aspetto = 'pattuglia') {
  if (!pronti[aspetto]) preparaCaccia(aspetto);
  const p = pronti[aspetto];
  const gruppo = new THREE.Group(), girato = new THREE.Group();
  const corpo = new THREE.Mesh(p.geo, p.materiale), fuochi = new THREE.Mesh(p.fuochi, p.materialeFuochi);
  corpo.castShadow = true;
  girato.rotation.y = Math.PI;
  girato.add(corpo);
  const ruote = p.rotori.map(pale);
  for (const q of ruote) girato.add(q.g);
  if (p.jet) girato.add(fuochi);
  gruppo.add(girato);
  gruppo.scale.setScalar(p.scala);
  return {
    gruppo, fuochi, ruote: ruote.map((q) => q.giro), aspetto,
    brucia(si) { corpo.material = si ? p.bruciato : p.materiale; fuochi.visible = !si; for (const q of ruote) q.g.visible = !si; },
  };
}
// Un pezzo del modello vero, tagliato dove si spezza un aereo: destra, sinistra (ali), muso, coda, oppure tutto senza un'ala.
const tagli = {};
export function creaPezzi(aspetto, quale) {
  if (!pronti[aspetto]) preparaCaccia(aspetto);
  const p = pronti[aspetto], t = tagli[aspetto + quale] ||= tagliaPezzo(p, quale);
  const gruppo = new THREE.Group(), corpo = new THREE.Mesh(t.geo, p.spezzato ||= Object.assign(p.bruciato.clone(), { side: THREE.DoubleSide }));
  corpo.castShadow = true; corpo.rotation.y = Math.PI;
  gruppo.add(corpo); gruppo.scale.setScalar(p.scala);
  return { gruppo, centro: t.centro, aspetto };
}
function tagliaPezzo(p, quale) {
  const g = p.geo.index ? p.geo.toNonIndexed() : p.geo, pos = g.attributes.position.array, tieni = [];
  g.computeBoundingBox();
  const b = g.boundingBox, ala = (b.max.x - b.min.x) * 0.13, mezzo = (b.max.z + b.min.z) / 2;
  for (let i = 0; i < pos.length; i += 9) {
    const x = (pos[i] + pos[i + 3] + pos[i + 6]) / 3, z = (pos[i + 2] + pos[i + 5] + pos[i + 8]) / 3;
    // il modello guarda al contrario: la sua destra è la nostra sinistra
    const pezzo = x < -ala ? 'destra' : x > ala ? 'sinistra' : z < mezzo ? 'muso' : 'coda';
    if (quale.startsWith('senza-') ? pezzo !== quale.slice(6) : pezzo === quale) tieni.push(i / 3);
  }
  const geo = new THREE.BufferGeometry();
  for (const [nome, a] of Object.entries(g.attributes)) {
    const n = a.itemSize, v = new Float32Array(tieni.length * 3 * n);
    tieni.forEach((da, k) => v.set(a.array.subarray(da * n, (da + 3) * n), k * 3 * n));
    geo.setAttribute(nome, new THREE.BufferAttribute(v, n));
  }
  geo.computeBoundingBox();
  const c = geo.boundingBox.getCenter(new THREE.Vector3());
  geo.translate(-c.x, -c.y, -c.z);
  return { geo, centro: [-c.x * p.scala, c.y * p.scala, -c.z * p.scala] };
}
export const ASPETTI = Object.keys(COSTRUTTORI);

// ---- Oggetti da raccogliere: casse di metallo col segno luminoso ----
// Copie che condividono forme e materiali: la seconda cassa non costa niente e non fa scattare il gioco in volo.
const stampi = {};
export function creaRaccolta(tipo) {
  const o = stampi[tipo] ||= fondiRaccolta(tipo), gruppo = o.gruppo.clone();
  return { gruppo, pezzo: gruppo.children[0], anello: gruppo.children[1] };
}
function fondiRaccolta(tipo) {
  const gruppo = new THREE.Group(), cura = tipo === 'riparazione', bomba = tipo === 'bomba', colore = cura ? 0x2bff86 : bomba ? 0xff5a2a : 0xffb300;
  if (bomba) gruppo.scale.setScalar(0.72);
  const u = new Unione();
  u.aggiungi(new THREE.CylinderGeometry(1.15, 1.3, 0.5, 8), 0x3c434b).aggiungi(new THREE.CylinderGeometry(1.0, 1.15, 0.18, 8), 0x8d969e, { y: 0.32 });
  const pezzo = new THREE.Group();
  const cassa = new THREE.Mesh(u.geometria(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.8, roughness: 0.35 }));
  cassa.castShadow = true;
  const s = new Unione();
  if (cura) s.aggiungi(new THREE.BoxGeometry(1.3, 0.2, 0.42), 0xffffff, { y: 0.45 }).aggiungi(new THREE.BoxGeometry(0.42, 0.2, 1.3), 0xffffff, { y: 0.45 });
  else if (bomba) s.aggiungi(new THREE.SphereGeometry(0.5, 12, 8), 0xffffff, { y: 0.42, z: -0.1, sy: 0.5 }).aggiungi(new THREE.BoxGeometry(0.75, 0.15, 0.28), 0xffffff, { y: 0.45, z: 0.58 });
  else for (const z of [-0.3, 0.25]) for (const l of [1, -1]) s.aggiungi(new THREE.BoxGeometry(0.72, 0.2, 0.24), 0xffffff, { x: l * 0.24, y: 0.45, z, ry: -l * 0.75 });
  pezzo.add(cassa, new THREE.Mesh(s.geometria(), new THREE.MeshBasicMaterial({ color: colore })));
  const anello = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.75, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: colore, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  gruppo.add(pezzo, anello);
  return { gruppo, pezzo, anello };
}

// ---- A terra: radar, deposito, antenna e cannone. Il punto zero è il suolo ----
let matTerra = null, matRovina = null;
export function creaTerra(tipo) {
  const o = stampi[tipo] ||= fondiTerra(tipo), gruppo = o.gruppo.clone(), [, fissa, gira, segno] = gruppo.children;
  segno.material = segno.material.clone();  // ogni bersaglio accende il suo
  const mobile = gira.visible;
  return {
    gruppo, gira, segno, cannone: o.cannone,
    rovina(si) {
      fissa.material = gira.material = si ? matRovina : matTerra;
      fissa.scale.set(si ? 1.08 : 1, si ? 0.38 : 1, si ? 1.08 : 1);
      gira.visible = !si && mobile; segno.visible = !si;
    },
  };
}
function fondiTerra(tipo) {
  matTerra ||= new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.55 });
  matRovina ||= new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x3b342e, metalness: 0.1, roughness: 0.95 });
  const gruppo = new THREE.Group(), base = new Unione(), mobile = new Unione();
  const cil = (r1, r2, h, n = 16) => new THREE.CylinderGeometry(r1, r2, h, n), cubo = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  let perno = 0;
  if (tipo === 'radar') {
    base.aggiungi(cil(2.7, 2.9, 1.5, 8), 0xcfd2d2, { y: 0.75 }).aggiungi(cil(2.85, 2.85, 0.18, 8), 0xe6e8e6, { y: 1.55 }).aggiungi(cil(1.7, 1.9, 0.7, 12), 0xbfc4c6, { y: 1.95 }).aggiungi(cil(1.75, 1.75, 0.25, 12), 0x27465c, { y: 2 });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; base.aggiungi(cubo(0.16, 0.45, 0.16), 0xc23b20, { x: Math.cos(a) * 2.55, z: Math.sin(a) * 2.55, y: 1.8 }); }
    base.aggiungi(cubo(1.1, 1, 0.2), 0x3a3d40, { y: 0.55, z: 2.7 });
    const coppa = new THREE.LatheGeometry([[0, 0], [0.9, 0.12], [1.7, 0.45], [2.4, 1.0], [2.46, 1.0], [1.75, 0.36], [0.9, 0.0], [0, -0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 26);
    mobile.aggiungi(cil(0.28, 0.4, 1.3, 10), 0x8d9499, { y: 2.8 }).aggiungi(coppa, 0xe9ebea, { y: 3.5, z: -0.2, rx: -0.75 })
      .aggiungi(cil(0.05, 0.05, 1.5, 6), 0x6f767b, { y: 4.15, z: -0.9, rx: -0.75 }).aggiungi(new THREE.SphereGeometry(0.2, 8, 6), 0xc23b20, { y: 4.7, z: -1.4 });
  } else if (tipo === 'deposito') {
    base.aggiungi(cubo(6.6, 0.35, 5.6), 0x77736a, { y: 0.17 });
    for (const [x, z, ra, h] of [[-0.3, -1.3, 1.25, 3], [-2.2, -0.5, 0.85, 2.2], [1.9, -0.6, 0.95, 2.1]]) {
      base.aggiungi(cil(ra, ra, h, 20), 0xc4571c, { x, z, y: 0.35 + h / 2 }).aggiungi(cil(ra * 0.96, ra, 0.16, 20), 0xdd7a35, { x, z, y: 0.42 + h }).aggiungi(cil(ra * 0.25, ra * 0.25, 0.2, 10), 0x3c3a38, { x, z, y: 0.55 + h });
      base.aggiungi(cil(ra * 1.02, ra * 1.02, 0.12, 20), 0x8a3a14, { x, z, y: 0.35 + h * 0.6 });
    }
    base.aggiungi(new THREE.CapsuleGeometry(0.55, 1.5, 4, 12), 0xc4571c, { x: -2.1, z: 1.7, y: 0.95, rz: Math.PI / 2 }).aggiungi(cubo(1.7, 0.1, 1.5), 0x5a5f63, { x: 0.3, z: 1.3, y: 1.6, rx: 0.12 }).aggiungi(cubo(1.4, 1.2, 1.2), 0x3d3b38, { x: 0.3, z: 1.3, y: 0.95 });
    for (let i = 0; i < 9; i++) base.aggiungi(cil(0.24, 0.24, 0.65, 10), i % 3 ? 0xb9501a : 0x4f5a34, { x: 1.7 + (i % 3) * 0.55, z: 1 + Math.floor(i / 3) * 0.55, y: 0.65 });
    base.aggiungi(cil(0.07, 0.07, 3.6, 6), 0x9aa0a4, { x: -1.1, z: -0.1, y: 1.3, rz: Math.PI / 2 }).aggiungi(cil(0.07, 0.07, 3, 6), 0x9aa0a4, { x: 0.9, z: 0.2, y: 1.7, rz: Math.PI / 2 });
  } else if (tipo === 'antenna') {
    base.aggiungi(cubo(3.4, 0.3, 3.4), 0x8b877c, { y: 0.15 }).aggiungi(cubo(1.3, 1.1, 1), 0xd5d2c6, { x: 1.9, y: 0.7, z: 1.4 });
    const piani = 6, alto = 6.3;
    for (let i = 0; i < piani; i++) {
      const y0 = 0.3 + (i / piani) * alto, y1 = 0.3 + ((i + 1) / piani) * alto, l0 = 1.25 * (1 - i / piani) + 0.16, l1 = 1.25 * (1 - (i + 1) / piani) + 0.16, tinta = i % 2 ? 0xdedfdb : 0xc02d1c;
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const d = l0 - l1, h = y1 - y0;
        base.aggiungi(cubo(0.17, Math.hypot(h, d * 1.41) + 0.05, 0.17), tinta, { x: a * (l0 + l1) / 2, z: b * (l0 + l1) / 2, y: (y0 + y1) / 2, rz: a * Math.atan(d / h), rx: -b * Math.atan(d / h) });
      }
      for (const [a, ry] of [[1, 0], [-1, 0], [1, Math.PI / 2], [-1, Math.PI / 2]]) base.aggiungi(cubo(l0 * 2, 0.11, 0.11), tinta, ry ? { x: a * l0, y: y0, ry } : { z: a * l0, y: y0 });
    }
    base.aggiungi(cil(0.05, 0.08, 1.1, 6), 0xdedfdb, { y: 7 }).aggiungi(new THREE.SphereGeometry(0.17, 8, 6), 0xff3a20, { y: 7.5 });
    for (const [x, z, a] of [[0.9, 0.5, 0.6], [-0.8, -0.5, -2.2]]) base.aggiungi(cil(0.5, 0.2, 0.25, 12), 0xe9ebea, { x, z, y: 3.4, rx: Math.PI / 2, ry: a });
  } else {
    base.aggiungi(cil(2.1, 2.3, 0.5, 20), 0x6e6a5c, { y: 0.25 });
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; base.aggiungi(new THREE.SphereGeometry(0.42, 7, 5), i % 2 ? 0x9a8a62 : 0x877852, { x: Math.cos(a) * 2.35, z: Math.sin(a) * 2.35, y: 0.3, sy: 0.7 }); }
    mobile.aggiungi(new THREE.SphereGeometry(1.5, 20, 9, 0, 6.3, 0, 1.57), 0x59613a, { y: 0.45, sy: 0.85 }).aggiungi(cil(1.56, 1.56, 0.16, 20), 0x444b2b, { y: 0.55 }).aggiungi(cil(0.45, 0.5, 0.25, 12), 0x3c4226, { y: 1.72 });
    for (const x of [-0.32, 0.32]) mobile.aggiungi(cil(0.13, 0.17, 2.5, 10), 0x33372c, { x, y: 1.15, z: 1.9, rx: Math.PI / 2 - 0.35 });
    perno = 1;
  }
  const piazzola = new THREE.Mesh(new THREE.CircleGeometry(tipo === 'cannone' ? 3.1 : 5, 24).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: tipo === 'cannone' ? 0x8a7a58 : 0x8f8a7c }));
  piazzola.position.y = 0.05; piazzola.receiveShadow = true;
  const fissa = new THREE.Mesh(base.geometria(), matTerra), gira = new THREE.Mesh(mobile.geometria(), matTerra);
  fissa.castShadow = gira.castShadow = fissa.receiveShadow = true;
  gira.visible = mobile.pos.length > 0;
  // segno a terra: sottile se è un bersaglio, acceso quando la bomba è agganciata
  const segno = new THREE.Mesh(new THREE.RingGeometry(4.3, 4.65, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc23c, transparent: true, opacity: 0.55, depthWrite: false }));
  segno.position.y = 0.3;
  gruppo.add(piazzola, fissa, gira, segno);
  return { gruppo, cannone: !!perno };
}
export const TERRA = ['radar', 'deposito', 'antenna', 'cannone'];

export function creaBomba() {
  const u = new Unione();
  u.aggiungi(fusoliera([[-0.9, 0.03, 0.03], [-0.7, 0.2, 0.2], [-0.2, 0.28, 0.28], [0.4, 0.22, 0.22], [0.9, 0.08, 0.08]], 12, 2), 0xd8dadc);
  for (const a of [0, Math.PI / 2]) u.aggiungi(new THREE.BoxGeometry(0.8, 0.05, 0.4), 0xc02d1c, { z: 0.8, rz: a });
  const m = new THREE.Mesh(u.geometria(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.4 }));
  m.scale.setScalar(1.35); m.castShadow = true;
  return m;
}
