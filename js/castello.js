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

// Due pezzi: il fusto, che si sbriciola, e la cima, che cade intera e si schianta.
const TAGLIO = 11;
function torre() {
  const sotto = new Muri(), m = new Muri();
  sotto.svaso(0, 0, 0, 7.4, 6.2, 2.2).blocco(0, 2.2, 0, 5.8, 4.4, 5.8, true).blocco(0, 6.6, 0, 5.8, 4.4, 5.8, true);
  sotto.mensole(0, 10.2, 0, 6.1);
  m.svaso(0, 11, 0, 5.9, 7, 1.1).balaustra(0, 12.1, 0, 7);
  m.blocco(0, 12.2, 0, 4.9, 3.5, 4.9, true).svaso(0, 15.5, 0, 4.9, 5.7, 0.5).bianco(0, 16, 0, 5.9, 0.2, 5.9, 0xcabfae);
  m.blocco(0, 16.2, 0, 2.1, 1.3, 2.1).tetto(0, 17.5, 0, 2.5, 0.8).tetto(0, 16.2, 0, 5.4, 0.9);
  m.bianco(0, 18.2, 0, 0.08, 1.6, 0.08, 0x3a3a3a);
  return [sotto, m];
}

const ALI = [[1, 0], [-1, 0], [1, 1], [-1, 1]];
function corpo() {
  const L = 19.6, S = 5.2, H = 9.2;  // ali lunghe quanto lo spazio fra le torri
  return ALI.map(([s, asse], i) => {  // quattro ali, che cadono una dopo l'altra
    const m = new Muri();
    if (!i) m.bianco(0, 0.1, 0, 2 * M - S, 0.1, 2 * M - S, 0x9a8f7e);  // cortile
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
    return m;
  });
}

// Ciò che resta: un cumulo di blocchi e mozziconi di muro con la cima spezzata.
function macerie(eCorpo, seme) {
  const m = new Muri(), r = creaCaso(seme), largo = eCorpo ? 13 : 5.2, alto = eCorpo ? 3 : 4;
  for (let i = 0; i < (eCorpo ? 70 : 16); i++) {
    const d = Math.sqrt(r()) * largo, a = r() * 6.3, l = 0.7 + r() * 1.8, g = new THREE.BoxGeometry(l, l * 0.7, l * (0.6 + r() * 0.6));
    liscia(g);
    m.mattone.aggiungi(g, r() < 0.4 ? 0x6b5a52 : 0xd0c0b4, { x: Math.cos(a) * d, z: Math.sin(a) * d, y: r() * alto * (1 - d / largo) + 0.3, rx: r() * 3, ry: r() * 3, rz: r() * 3 });
  }
  // un muro rotto: pilastri affiancati, alti a casaccio ma simili al vicino
  const muro = (x0, z0, x1, z1, spesso, massimo) => {
    const lungo = Math.hypot(x1 - x0, z1 - z0), n = Math.round(lungo / 1.9); let h = massimo * r();
    for (let k = 0; k < n; k++) {
      h = Math.max(0.5, Math.min(massimo, h + (r() - 0.5) * massimo * 0.7));
      if (r() < 0.14) continue;
      const u = (k + 0.5) / n, g = new THREE.BoxGeometry(lungo / n + 0.02, h, spesso); liscia(g);
      m.mattone.aggiungi(g, 0xc8b6aa, { x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u, y: h / 2, ry: -Math.atan2(z1 - z0, x1 - x0) });
    }
  };
  if (eCorpo) for (const [s, asse] of ALI) for (const d of [M - 2.5, M + 2.5]) asse ? muro(s * d, -9.5, s * d, 9.5, 0.7, d > M ? 5 : 3) : muro(-9.5, s * d, 9.5, s * d, 0.7, d > M ? 5 : 3);
  else for (const [a, b, e, f] of [[-3, -3, 3, -3], [3, -3, 3, 3], [3, 3, -3, 3], [-3, 3, -3, -3]]) muro(a, b, e, f, 0.9, 5.5);
  return m;
}
// mattoni lisci, mai la metà del foglio con le finestre
function liscia(g) { g.attributes.uv.array.forEach((v, k, q) => { q[k] = k % 2 ? v * 0.3 : 0.52 + v * 0.16; }); return g; }

// I blocchi pieni in cui si rompe una parte: cadono, rimbalzano, si ammucchiano e restano lì.
class Blocchi {
  constructor(eCorpo, seme, mat) {
    const r = this.r = creaCaso(seme); this.eCorpo = eCorpo; this.b = [];
    const nuovo = (x, y, z, quando, l) => this.b.push({ x0: x, y0: y, z0: z, quando, l, sx: 0.75 + r() * 0.6, sy: 0.6 + r() * 0.4 });
    if (eCorpo) ALI.forEach(([s, asse], i) => { for (let k = 0; k < 22; k++) { const d = (r() - 0.5) * 19, e = s * (M + (r() - 0.5) * 5); nuovo(asse ? e : d, r() * 9, asse ? d : e, i * 0.4 + r() * 0.5, 1.3 + r() * 1.9); } });
    else {
      for (let y = 0.8; y < TAGLIO; y += 2.1) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = 2.2 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); nuovo(Math.cos(a) * q, y, Math.sin(a) * q, r() * 0.3, 1.5 + r() * 1.1); }
      for (let k = 0; k < 12; k++) nuovo((r() - 0.5) * 6, 2 + r() * 3.5, (r() - 0.5) * 6, 1.05 + r() * 0.15, 1.1 + r() * 1.7);  // la cima, quando tocca terra
    }
    this.maglia = new THREE.InstancedMesh(liscia(new THREE.BoxGeometry(1, 1, 1)), mat, this.b.length);
    this.maglia.frustumCulled = false; this.maglia.receiveShadow = true;  // senza ombra propria: nella polvere non si nota e pesa
    // Quando si sono posati diventano un pezzo unico: sulla scheda di Ale le copie sciolte costano 4-6 ms anche da ferme.
    const g = this.maglia.geometry, n = this.b.length, nv = g.attributes.position.count, uno = new THREE.BufferGeometry(), indici = [];
    for (let k = 0; k < n; k++) for (const i of g.index.array) indici.push(k * nv + i);
    uno.setIndex(indici);
    for (const [nome, l] of [['position', 3], ['normal', 3], ['uv', 2]]) uno.setAttribute(nome, new THREE.BufferAttribute(new Float32Array(n * nv * l), l));
    for (let k = 0; k < n; k++) uno.attributes.uv.array.set(g.attributes.uv.array, k * nv * 2);
    this.mucchio = new THREE.Mesh(uno, mat); this.mucchio.frustumCulled = false; this.mucchio.receiveShadow = true;
    this.ferma();
  }
  // Una copia invisibile resta sempre: la scheda prepara il disegno all'avvio, non in mezzo al crollo.
  ferma() { this.t = null; this.mucchio.visible = false; this.maglia.visible = true; this.maglia.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0)); this.maglia.count = 1; this.maglia.instanceMatrix.needsUpdate = true; }
  parti() {
    const r = this.r; this.t = 0;
    for (const b of this.b) {
      const a = this.eCorpo ? r() * 6.3 : Math.atan2(b.z0, b.x0) + (r() - 0.5), v = this.eCorpo ? r() * 4 : 1 + r() * 5 * (1.3 - b.y0 / TAGLIO);
      Object.assign(b, { x: b.x0, y: b.y0, z: b.z0, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: r() * 3, rx: 0, ry: 0, rz: 0, wx: (r() - 0.5) * 7, wy: (r() - 0.5) * 4, wz: (r() - 0.5) * 7, salti: 0, letto: 0.3 + r() * (this.eCorpo ? 1.8 : 2.6) });
    }
  }
  posa() {
    const g = this.maglia.geometry, p = g.attributes.position, q = g.attributes.normal, a = this.mucchio.geometry.attributes;
    for (let k = 0; k < this.maglia.count; k++) {
      this.maglia.getMatrixAt(k, M4); N3.getNormalMatrix(M4);
      for (let i = 0; i < p.count; i++) {
        DOVE.fromBufferAttribute(p, i).applyMatrix4(M4).toArray(a.position.array, (k * p.count + i) * 3);
        DOVE.fromBufferAttribute(q, i).applyMatrix3(N3).normalize().toArray(a.normal.array, (k * p.count + i) * 3);
      }
    }
    a.position.needsUpdate = a.normal.needsUpdate = true;
    this.mucchio.visible = true; this.maglia.visible = false;
  }
  muovi(dt) {
    if (this.t === null || !this.maglia.visible) return;
    if (this.t > (this.eCorpo ? 4.5 : 3.5)) { this.posa(); return; }
    this.t += dt;
    let n = 0;
    for (const b of this.b) {
      if (this.t < b.quando) { if (b.quando > 1 && !this.eCorpo) continue; }
      else if (b.salti < 3) {
        b.vy -= 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.wx * dt; b.ry += b.wy * dt; b.rz += b.wz * dt;
        const d = this.eCorpo ? Math.abs(Math.max(Math.abs(b.x), Math.abs(b.z)) - M) * 1.4 : Math.hypot(b.x, b.z), terra = Math.max(0.35, b.letto * (1 - d / 6.5));  // il mucchio è alto in mezzo
        if (b.y < terra) { b.y = terra; b.vy *= -0.28; b.vx *= 0.5; b.vz *= 0.5; b.wx *= 0.4; b.wy *= 0.4; b.wz *= 0.4; b.salti++; }
      }
      M4.compose(DOVE.set(b.x, b.y, b.z), Q4.setFromEuler(E4.set(b.rx, b.ry, b.rz)), MIS.set(b.l * b.sx, b.l * b.sy, b.l)); this.maglia.setMatrixAt(n++, M4);
    }
    this.maglia.count = Math.max(1, n); this.maglia.instanceMatrix.needsUpdate = true;
  }
}
const N3 = new THREE.Matrix3(), M4 = new THREE.Matrix4(), DOVE = new THREE.Vector3(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), MIS = new THREE.Vector3();

export function creaCastello() {
  const mattone = new THREE.MeshStandardMaterial({ map: mattoni(), vertexColors: true, roughness: 0.92, metalness: 0 });
  const mat = { mattone, liscio: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }) };
  // macerie col materiale semplice: sulla scheda di Ale quello dei muri interi costa quasi il triplo
  const semplice = (color, vertexColors) => new THREE.MeshLambertMaterial({ map: mattone.map, color, vertexColors });
  const bruciato = { mattone: semplice(0xe0c8b8, true) }, sfuso = semplice(0xc4a898, false);
  const gruppo = new THREE.Group(), girato = new THREE.Group(), parti = {};
  girato.rotation.y = CASTELLO.giro; gruppo.add(girato);
  const c = Math.cos(-CASTELLO.giro), s = Math.sin(-CASTELLO.giro), forme = torre().map((m) => m.gruppo(mat));
  CASTELLO.parti.forEach((p, i) => {
    const posto = new THREE.Group(), eCorpo = p.nome === 'corpo';
    const pezzi = eCorpo ? corpo().map((m) => m.gruppo(mat)) : forme.map((f) => f.clone());
    const resti = macerie(eCorpo, 90 + i).gruppo(bruciato), blocchi = new Blocchi(eCorpo, 190 + i, sfuso);
    if (!eCorpo) {  // dal posto sulla mappa al posto nel gruppo girato, sull'angolo esatto
      const x = p.x * c + -p.avanti * s, z = -p.x * s + -p.avanti * c;
      posto.position.set(Math.sign(x) * M, 0, Math.sign(z) * M);
    }
    posto.add(...pezzi, resti, blocchi.maglia, blocchi.mucchio); girato.add(posto);
    parti[p.nome] = { pezzi, resti, blocchi, t: null, verso: i % 2 ? 1 : -1, corpo: eCorpo };
  });
  // t: secondi dall'inizio del crollo; -1 in piedi, 99 già a terra
  const posa = (q, t) => {
    q.resti.visible = t > 0.25;
    q.resti.scale.y = Math.min(1, Math.max(0.05, (t - 0.25) / 1.1));  // i mozziconi emergono dalla polvere
    if (q.corpo) q.pezzi.forEach((g, i) => {  // un'ala dopo l'altra: il tetto cede e il muro si siede sui suoi blocchi
      const k = Math.max(0, t - i * 0.4);
      g.visible = k < 0.95; g.position.y = -11 * k * k; g.rotation.x = ALI[i][1] ? 0 : ALI[i][0] * 0.1 * k; g.rotation.z = ALI[i][1] ? -ALI[i][0] * 0.1 * k : 0;
    });
    else {
      const [fusto, cima] = q.pezzi, k = Math.max(0, t - 0.12);
      fusto.visible = t < 0.12;
      cima.visible = t < 1.1;
      // la cima si piega attorno alla sua base mentre scende
      const g = q.verso * 0.75 * k * k, a = 0.3 * k * k;
      cima.rotation.set(a, 0, g); cima.position.set(Math.sin(g) * TAGLIO + q.verso * -1.6 * k, TAGLIO * (1 - Math.cos(g)) - 9.5 * k * k, 0);
    }
  };
  return {
    gruppo,
    // dati: la lista delle parti del mondo. nuovo: partita appena cominciata, niente crolli da mostrare
    aggiorna(dati, dt, nuovo) {
      for (const p of dati) {
        const q = parti[p.nome];
        if (nuovo) { q.t = p.giu ? 99 : -1; q.blocchi.ferma(); posa(q, q.t); }
        else if (p.giu && q.t < 90) { if (q.t < 0) { q.t = 0; q.blocchi.parti(); } q.t += dt; q.blocchi.muovi(dt); posa(q, q.t); if (q.t > 8) q.t = 99; }
      }
    },
  };
}
