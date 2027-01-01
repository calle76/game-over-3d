// CASTELLO ESTENSE: corpo col cortile, quattro torri, rivellini. Ogni parte crolla per conto suo.
// Zero = centro del castello al suolo; il gruppo interno è girato come quello vero (CASTELLO.giro).
import * as THREE from 'three';
import { Unione } from './modelli.js';
import { CASTELLO } from './livelli.js';
import { foglio, immagine, rumore } from './pitture.js';
import { creaCaso } from './regole.js';

const M = 12.6;  // dal centro all'asse di una torre
const PIASTRA = 6;  // un foglio di mattoni copre 6 x 6 unità

// Mattoni: a sinistra con finestre e persiane rosse, a destra lisci
function mattoni() {
  const n = 512, c = foglio(n * 2, n), t = c.getContext('2d', { willReadFrequently: true }), r = creaCaso(1385);
  for (let y = 0; y < n; y += 6) for (let x = -12; x < n * 2; x += 15) {
    const v = 0.82 + r() * 0.3, d = (y / 6) % 2 ? 7 : 0;
    t.fillStyle = `rgb(${176 * v | 0},${112 * v | 0},${84 * v | 0})`; t.fillRect(x + d, y, 15, 6);
  }
  t.fillStyle = 'rgba(225,205,180,0.28)';
  for (let y = 0; y < n; y += 6) t.fillRect(0, y, n * 2, 1);
  const a = rumore(256, 5, 5, 77), m = foglio(256), q = m.getContext('2d', { willReadFrequently: true }), d = q.createImageData(256, 256);
  for (let i = 0; i < a.length; i++) { d.data.set([40, 24, 18, Math.max(0, a[i] - 0.45) * 190], i * 4); }
  q.putImageData(d, 0, 0); t.drawImage(m, 0, 0, n, n); t.drawImage(m, n, 0, n, n);
  for (const [x, y, rossa] of [[90, 70, 1], [330, 70, 1], [90, 300, 0], [330, 300, 1]]) {
    t.fillStyle = '#d9c9b0'; t.fillRect(x - 8, y - 10, 92, 128); t.fillRect(x - 14, y + 116, 104, 9);
    t.fillStyle = rossa ? '#8c2a20' : '#1b2026'; t.fillRect(x, y, 76, 108);
    t.fillStyle = rossa ? 'rgba(0,0,0,0.28)' : 'rgba(150,180,200,0.35)';
    if (rossa) { for (let k = 6; k < 108; k += 9) t.fillRect(x, y + k, 76, 3); t.fillRect(x + 36, y, 4, 108); } else { t.fillRect(x + 36, y, 4, 108); t.fillRect(x, y + 50, 76, 4); }
  }
  return immagine(c, { ripeti: true, aniso: 8 });
}

class Muri {
  constructor() { this.mattone = new Unione(); this.liscio = new Unione(); }
  // blocco di mattoni appoggiato a y; finestre: su quali facce laterali
  blocco(x, y, z, lx, h, lz, finestre = false, tinta = 0xffffff) {
    const g = new THREE.BoxGeometry(lx, h, lz), uv = g.attributes.uv, lati = [[lz, h], [lz, h], [lx, lz], [lx, lz], [lx, h], [lx, h]];
    for (let i = 0; i < 24; i++) {
      const f = i >> 2, [a, b] = lati[f], fin = finestre && f !== 2 && f !== 3, n = Math.max(1, Math.round(a / PIASTRA)) ;
      // le finestre stanno in mezzo foglio: si ripetono spezzando il muro, quindi qui al massimo una piastra per blocco
      uv.setXY(i, fin ? 0.5 * uv.getX(i) * Math.min(1, a / PIASTRA) : 0.5 + 0.5 * Math.min(1, uv.getX(i) * a / PIASTRA / n), uv.getY(i) * b / PIASTRA);
    }
    this.mattone.aggiungi(g, tinta, { x, y: y + h / 2, z });
    return this;
  }
  bianco(x, y, z, lx, h, lz, tinta = 0xded6c6) { this.liscio.aggiungi(new THREE.BoxGeometry(lx, h, lz), tinta, { x, y: y + h / 2, z }); return this; }
  // tronco di piramide a base quadrata: mensole che si allargano
  svaso(x, y, z, sotto, sopra, h, tinta) {
    const g = new THREE.CylinderGeometry(sopra * Math.SQRT1_2, sotto * Math.SQRT1_2, h, 4, 1).rotateY(Math.PI / 4);
    g.attributes.uv.array.forEach((v, i, l) => { l[i] = i % 2 ? v * h / PIASTRA : 0.5 + v * 0.49; });
    this.mattone.aggiungi(g, tinta, { x, y: y + h / 2, z });
    return this;
  }
  balaustra(x, y, z, l) {
    this.bianco(x, y, z, l + 0.3, 0.22, l + 0.3);
    for (const s of [1, -1]) {
      this.bianco(x, y + 0.85, z + s * l / 2, l + 0.2, 0.18, 0.25).bianco(x + s * l / 2, y + 0.85, z, 0.25, 0.18, l + 0.2);
      for (let k = -l / 2 + 0.3; k < l / 2; k += 0.55) this.bianco(x + k, y + 0.2, z + s * l / 2, 0.16, 0.65, 0.16).bianco(x + s * l / 2, y + 0.2, z + k, 0.16, 0.65, 0.16);
    }
    return this;
  }
  mensole(x, y, z, l) {
    for (const s of [1, -1]) for (let k = -l / 2 + 0.35; k < l / 2; k += 0.8) this.blocco(x + k, y, z + s * l / 2, 0.3, 1, 0.5, false, 0xf2dcc8).blocco(x + s * l / 2, y, z + k, 0.5, 1, 0.3, false, 0xf2dcc8);
    return this;
  }
  tetto(x, y, z, l, h) { this.liscio.aggiungi(new THREE.ConeGeometry(l * Math.SQRT1_2 * 1.1, h, 4).rotateY(Math.PI / 4), 0x6f4a3c, { x, y: y + h / 2, z }); return this; }
  // restituisce un gruppo con le due maglie
  gruppo(mat) {
    const g = new THREE.Group();
    for (const [u, m] of [[this.mattone, mat.mattone], [this.liscio, mat.liscio]]) if (u.pos.length) { const k = new THREE.Mesh(u.geometria(), m); k.castShadow = k.receiveShadow = true; g.add(k); }
    return g;
  }
}

function torre() {
  const m = new Muri();
  m.svaso(0, 0, 0, 7.4, 6.2, 2.2).blocco(0, 2.2, 0, 5.8, 4.4, 5.8, true).blocco(0, 6.6, 0, 5.8, 4.4, 5.8, true);
  m.mensole(0, 10.2, 0, 6.1).svaso(0, 11, 0, 5.9, 7, 1.1).balaustra(0, 12.1, 0, 7);
  m.blocco(0, 12.2, 0, 4.9, 3.5, 4.9, true).svaso(0, 15.5, 0, 4.9, 5.7, 0.5).bianco(0, 16, 0, 5.9, 0.2, 5.9, 0xcabfae);
  m.blocco(0, 16.2, 0, 2.1, 1.3, 2.1).tetto(0, 17.5, 0, 2.5, 0.8).tetto(0, 16.2, 0, 5.4, 0.9);
  m.bianco(0, 18.2, 0, 0.08, 1.6, 0.08, 0x3a3a3a);
  return m;
}

function corpo() {
  const m = new Muri(), L = 19.6, S = 5.2, H = 9.2;  // ali lunghe quanto lo spazio fra le torri
  for (const [s, asse] of [[1, 0], [-1, 0], [1, 1], [-1, 1]]) {
    for (let k = 0; k < 4; k++) {
      const d = (k - 1.5) * L / 4, [x, z, lx, lz] = asse ? [s * M, d, S, L / 4] : [d, s * M, L / 4, S];
      m.blocco(x, 0, z, lx, 4.6, lz, true).blocco(x, 4.6, z, lx, 4.6, lz, true);
      m.liscio.aggiungi(new THREE.CylinderGeometry(0.02, S * 0.62, 1.5, 4, 1, false, Math.PI / 4), 0x9a5a44, { x, y: H + 0.75, z, sx: asse ? 1 : (L / 4) / (S * 0.87), sz: asse ? (L / 4) / (S * 0.87) : 1 });
    }
    // camminamento con la balaustra sulla facciata
    const fuori = s * (M + S / 2 + 0.25);
    for (let k = -L / 2 + 0.5; k < L / 2; k += 0.9) asse ? m.blocco(fuori, 6.9, k, 0.5, 1, 0.3, false, 0xf2dcc8) : m.blocco(k, 6.9, fuori, 0.3, 1, 0.5, false, 0xf2dcc8);
    const fascia = (y, h, p) => (asse ? m.bianco(fuori, y, 0, p, h, L) : m.bianco(0, y, fuori, L, h, p));
    fascia(7.9, 0.25, 0.9); fascia(8.75, 0.18, 0.3);
    for (let k = -L / 2 + 0.3; k < L / 2; k += 0.6) asse ? m.bianco(fuori, 8.1, k, 0.16, 0.65, 0.16) : m.bianco(k, 8.1, fuori, 0.16, 0.65, 0.16);
    // rivellino col portone e il ponte
    const q = s * (M + S / 2 + 2.4), v = (x, y, z, lx, h, lz, t) => (asse ? [z, y, x, lz, h, lx, t] : [x, y, z, lx, h, lz, t]);
    m.blocco(...v(0, 0, q, 5, 6.4, 4.4), true); m.bianco(...v(0, 6.4, q, 5.4, 0.3, 4.8)); m.blocco(...v(0, 6.7, q, 3.4, 1.8, 3)); m.bianco(...v(0, 8.5, q, 3.9, 0.3, 3.5, 0x6f4a3c));
    m.bianco(...v(0, 0.2, q + s * 2.25, 1.7, 3.2, 0.2, 0x17120f)); m.bianco(...v(0, 0.3, q + s * 4.6, 2.2, 0.35, 5, 0x8a6a52));
  }
  m.bianco(0, 0.1, 0, 2 * M - S, 0.1, 2 * M - S, 0x9a8f7e);  // cortile
  return m;
}

function macerie(largo, alto, quante, seme) {
  const m = new Muri(), r = creaCaso(seme);
  for (let i = 0; i < quante; i++) {
    const d = Math.sqrt(r()) * largo, a = r() * 6.3, l = 0.7 + r() * 1.8, g = new THREE.BoxGeometry(l, l * 0.7, l * (0.6 + r() * 0.6));
    g.attributes.uv.array.forEach((v, k, q) => { q[k] = k % 2 ? v * 0.3 : 0.5 + v * 0.15; });
    m.mattone.aggiungi(g, r() < 0.4 ? 0x6b5a52 : 0xd0c0b4, { x: Math.cos(a) * d, z: Math.sin(a) * d, y: r() * alto * (1 - d / largo) + 0.3, rx: r() * 3, ry: r() * 3, rz: r() * 3 });
  }
  return m;
}

export function creaCastello() {
  const mattone = new THREE.MeshStandardMaterial({ map: mattoni(), vertexColors: true, roughness: 0.92, metalness: 0 });
  const mat = { mattone, liscio: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }) };
  const bruciato = { mattone: mattone.clone(), liscio: mat.liscio.clone() };
  bruciato.mattone.color.set(0x6e5a52); bruciato.liscio.color.set(0x5a4e48);
  const gruppo = new THREE.Group(), girato = new THREE.Group(), parti = {};
  girato.rotation.y = CASTELLO.giro; gruppo.add(girato);
  const stampo = torre(), c = Math.cos(-CASTELLO.giro), s = Math.sin(-CASTELLO.giro);
  const forma = stampo.gruppo(mat);
  CASTELLO.parti.forEach((p, i) => {
    const posto = new THREE.Group(), largo = p.nome === 'corpo' ? 13 : 4.4;
    const intero = p.nome === 'corpo' ? corpo().gruppo(mat) : forma.clone();
    const resti = macerie(largo, p.nome === 'corpo' ? 4 : 4.5, p.nome === 'corpo' ? 130 : 34, 90 + i).gruppo(bruciato);
    if (p.nome !== 'corpo') {  // dal posto sulla mappa al posto nel gruppo girato, sull'angolo esatto
      const x = p.x * c + -p.avanti * s, z = -p.x * s + -p.avanti * c;
      posto.position.set(Math.sign(x) * M, 0, Math.sign(z) * M);
    }
    posto.add(intero, resti); girato.add(posto);
    parti[p.nome] = { intero, resti, t: null, verso: i % 2 ? 1 : -1, corpo: p.nome === 'corpo' };
  });
  const posa = (q, k) => {  // k: 0 in piedi, 1 a terra
    q.intero.visible = q.corpo || k < 1;
    q.resti.visible = k > 0.35;
    if (q.corpo) { q.intero.scale.y = 1 - 0.62 * k; q.intero.children[0].material = k > 0.3 ? bruciato.mattone : mat.mattone; q.intero.children[1].material = k > 0.3 ? bruciato.liscio : mat.liscio; return; }
    q.intero.position.y = -19 * k * k; q.intero.rotation.z = q.verso * 0.32 * k; q.intero.rotation.x = 0.12 * k;
  };
  return {
    gruppo,
    // dati: la lista delle parti del mondo. nuovo: partita appena cominciata, niente crolli da mostrare
    aggiorna(dati, dt, nuovo) {
      for (const p of dati) {
        const q = parti[p.nome];
        if (nuovo) { q.t = p.giu ? 1 : 0; posa(q, q.t); }
        else if (p.giu && q.t < 1) { q.t = Math.min(1, q.t + dt / (q.corpo ? 2.4 : 1.9)); posa(q, q.t); }
      }
    },
  };
}
