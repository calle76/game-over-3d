// COMPARSE: disegna ciò che si muove in vita.js e persone.js. Una forma sola per tipo di mezzo, una per tutti i piccioni.
import * as THREE from 'three';
import { Unione } from './modelli.js';
import { cubo } from './terreno.js';

const MAX = 40, PICCIONI = 90, PERSONE = 110;
// Muso verso il fondo (z negativo). Il bianco prende la tinta del mezzo.
function forme() {
  const ruote = (u, posti, largo, alto) => { for (const z of posti) u.aggiungi(cubo, 0x1b1a19, { z, sx: largo, sy: alto, sz: alto }); return u; };
  const auto = ruote(new Unione(), [-0.72, 0.7], 1.08, 0.42)
    .aggiungi(cubo, 0xffffff, { y: 0.22, z: 0.1, sx: 1, sy: 0.42, sz: 2.05 }).aggiungi(cubo, 0xf0f0f0, { y: 0.26, z: -1, sx: 0.62, sy: 0.3, sz: 0.5 })
    .aggiungi(cubo, 0x3a444c, { y: 0.64, z: 0.25, sx: 0.84, sy: 0.34, sz: 1.14 }).aggiungi(cubo, 0xffffff, { y: 0.97, z: 0.3, sx: 0.82, sy: 0.07, sz: 0.92 });
  const camion = ruote(new Unione(), [-1.25, 0.65, 1.25], 1.3, 0.55)
    .aggiungi(cubo, 0x4a4a44, { y: 0.4, sx: 0.9, sy: 0.2, sz: 3.5 }).aggiungi(cubo, 0xffffff, { y: 0.45, z: -1.62, sx: 0.8, sy: 0.5, sz: 0.7 })
    .aggiungi(cubo, 0xffffff, { y: 0.45, z: -0.95, sx: 1.2, sy: 1, sz: 0.75 }).aggiungi(cubo, 0x30383e, { y: 0.95, z: -1.0, sx: 1.06, sy: 0.34, sz: 0.72 })
    .aggiungi(cubo, 0xe4e4e4, { y: 0.58, z: 0.65, sx: 1.34, sy: 0.35, sz: 2.25 })
    .aggiungi(new THREE.CylinderGeometry(0.66, 0.66, 2.2, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), 0xd8cfae, { y: 0.9, z: 0.65, sy: 1.05 });
  const bici = new Unione();
  for (const z of [-0.42, 0.42]) bici.aggiungi(cubo, 0x222222, { z, sx: 0.07, sy: 0.55, sz: 0.55 });
  bici.aggiungi(cubo, 0xffffff, { y: 0.5, z: 0.1, sx: 0.34, sy: 0.62, sz: 0.3, rx: -0.25 }).aggiungi(cubo, 0xc89a78, { y: 1.1, z: -0.06, sx: 0.22, sy: 0.24, sz: 0.24 }).aggiungi(cubo, 0x444444, { y: 0.72, z: -0.36, sx: 0.5, sy: 0.07, sz: 0.1 });
  return { auto, camion, bici };
}
function piccione() {
  const p = [0, 0, -0.34, -0.1, 0, 0.1, 0.1, 0, 0.1, -0.1, 0, 0.1, 0, 0, 0.42, 0.1, 0, 0.1];
  for (const v of [-1, 1]) p.push(v * 0.06, 0, -0.16, v * 0.06, 0, 0.14, v * 0.66, 0.4, 0.06);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return g;
}

// Una persona: busto (prende il colore dell'abito), testa, cappello, due gambe. Il perno è dove si muove: anca per il busto, cima per la gamba.
function figura() {
  const senzaFondo = (g) => { const i = [...g.index.array]; i.splice(18, 6); g.setIndex(i); return g; };
  const pezzo = (...l) => { const u = new Unione(); for (const q of l) u.aggiungi(...q); return u.geometria(); }, scatola = senzaFondo(cubo.clone());
  return {
    busto: pezzo([scatola, 0xffffff, { sx: 0.34, sy: 0.46, sz: 0.2 }], [scatola, 0xd8d8d8, { x: -0.21, y: 0.04, sx: 0.09, sy: 0.38, sz: 0.13 }], [scatola, 0xd8d8d8, { x: 0.21, y: 0.04, sx: 0.09, sy: 0.38, sz: 0.13 }]),
    testa: pezzo([scatola, 0xc99a7a, { y: 0.47, sx: 0.17, sy: 0.2, sz: 0.18 }]),
    cappello: pezzo([scatola, 0xffffff, { y: 0.63, sx: 0.22, sy: 0.09, sz: 0.24 }]),
    gamba: pezzo([scatola, 0xffffff, { y: -0.48, sx: 0.13, sy: 0.5, sz: 0.15 }]),
  };
}

export function creaComparse(scena) {
  const rete = (forma, mat, max, ombra) => {
    const r = new THREE.InstancedMesh(forma, mat, max);
    r.setColorAt(0, new THREE.Color(1, 1, 1)); r.frustumCulled = false; r.castShadow = r.receiveShadow = ombra; r.count = 1;  // uno, perché la scheda li prepari all'avvio
    scena.add(r); return r;
  };
  const vernice = new THREE.MeshLambertMaterial({ vertexColors: true }), f = forme();
  const reti = { auto: rete(f.auto.geometria(), vernice, MAX, true), camion: rete(f.camion.geometria(), vernice, MAX, true), bici: rete(f.bici.geometria(), vernice, MAX, false) };
  const ali = rete(piccione(), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), PICCIONI, false);
  const fig = figura(), corpi = { busto: rete(fig.busto, vernice, PERSONE, true), testa: rete(fig.testa, vernice, PERSONE, false), cappello: rete(fig.cappello, vernice, PERSONE, false), gamba: rete(fig.gamba, vernice, PERSONE * 2, false) };
  const intera = new THREE.Matrix4(), pezzo = new THREE.Matrix4(), bianco = new THREE.Color(1, 1, 1);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), dove = new THREE.Vector3(), mis = new THREE.Vector3(), tinta = new THREE.Color();
  const PIUME = [0x565b66, 0x6b707a, 0x454952, 0x8d9097, 0xd8d6d0];
  const posa = (r, n, x, y, z, rx, ry, rz, sx, sy, sz, colore, buio = 1) => {
    r.setMatrixAt(n, m4.compose(dove.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), mis.set(sx, sy, sz)));
    r.setColorAt(n, tinta.set(colore).multiplyScalar(buio));
  };
  const chiudi = (r, n) => { r.count = n; r.visible = n > 0; if (n) r.instanceMatrix.needsUpdate = r.instanceColor.needsUpdate = true; };
  return {
    // lontano: fin dove si vede
    aggiorna(vita, scorrimento, lontano) {
      const conto = { auto: 0, camion: 0, bici: 0 };
      for (const m of vita.mezzi) {
        const avanti = m.s - scorrimento;
        if (avanti < -6 || avanti > lontano || conto[m.tipo] >= MAX) continue;
        // colpito: fa un salto, ricade storto e resta una carcassa nera
        const t = m.rotto, salto = t ? Math.max(0, 9 * t - 16 * t * t) : 0, giu = t ? Math.min(1, t / 0.56) : 0;
        posa(reti[m.tipo], conto[m.tipo]++, m.x, m.y + salto, -avanti, 0, m.gira + giu * 0.7, giu * (m.tipo === 'bici' ? 1.4 : 0.3), 1, 1 - giu * 0.25, 1, m.colore, t ? 0.14 : 1);
      }
      for (const tipo in reti) chiudi(reti[tipo], conto[tipo]);
      let n = 0;
      for (const s of vita.stormi) if (s.visto) s.uccelli.forEach((b, i) => {
        const avanti = b.s - scorrimento;
        if (n < PICCIONI && avanti > -2 && avanti < lontano) posa(ali, n++, b.x, b.y, -avanti, 0, b.gira, 0, 1, b.ali, 1, PIUME[i % PIUME.length]);
      });
      chiudi(ali, n);
    },
    persone(gente, scorrimento, lontano) {
      let n = 0, g = 0;
      for (const p of gente) {
        const avanti = p.s - scorrimento;
        if (avanti < -3 || avanti > lontano || n >= PERSONE) continue;
        const giu = p.giu * p.giu * (3 - 2 * p.giu), va = p.v > 0.01 && p.giu < 0.5, passo = va ? Math.sin(p.fase) * (p.v > 2 ? 0.95 : 0.5) : 0, h = p.alta;
        // stesa: tutta la figura ruota in avanti attorno ai piedi
        intera.compose(dove.set(p.x, p.y + 0.1 * giu + (va ? Math.abs(Math.cos(p.fase)) * 0.05 : 0), -avanti), q.setFromEuler(e.set(-1.5 * giu, p.gira, 0)), mis.set(h, h, h));
        // il busto si piega dall'anca, e testa e cappello con lui
        m4.multiplyMatrices(intera, pezzo.makeRotationX(-p.piega * (1 - giu)).setPosition(0, 0.5, 0));
        corpi.busto.setMatrixAt(n, m4); corpi.busto.setColorAt(n, tinta.set(p.colore));
        corpi.testa.setMatrixAt(n, m4); corpi.testa.setColorAt(n, bianco);
        corpi.cappello.setMatrixAt(n, m4);
        corpi.cappello.setColorAt(n++, tinta.set(p.cappello));
        for (const l of p.gonna ? [0] : [-1, 1]) {
          pezzo.makeRotationX(l * passo).scale(mis.set(p.gonna ? 2.5 : 1, 1, p.gonna ? 1.7 : 1)).setPosition(l * 0.09, 0.5, 0);
          corpi.gamba.setMatrixAt(g, m4.multiplyMatrices(intera, pezzo)); corpi.gamba.setColorAt(g++, tinta.set(p.gonna ? p.colore : p.calzoni).multiplyScalar(p.gonna ? 0.85 : 1));
        }
      }
      chiudi(corpi.busto, n); chiudi(corpi.testa, n); chiudi(corpi.cappello, n); chiudi(corpi.gamba, g);
    },
  };
}
