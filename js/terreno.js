// TERRENO: la campagna ferrarese, a riquadri che scorrono e si ripetono. Più le nuvole.
import * as THREE from 'three';
import { Unione } from './modelli.js';
import { creaCaso } from './regole.js';

const PROFONDO = 40, LARGO = 230, RIQUADRI = 12;
const GIRO = PROFONDO * RIQUADRI;

// Colori dei campi: [solco chiaro, solco scuro]
const CAMPI = [[0xd9b95a, 0xcaa848], [0x7fa043, 0x718f3a], [0x94b04f, 0x86a145], [0x9a7448, 0x8b673e],
  [0x5f8a3c, 0x547c35], [0xc9c06a, 0xbab15c], [0x6f9a55, 0x648d4b]];
const TEGOLE = [0xb4552f, 0xa34a2a, 0xc0653a], MURI = [0xe3cfa4, 0xd9b88a, 0xefe0c0, 0xc98f6b];

const piano = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const cubo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const chioma = new THREE.IcosahedronGeometry(1, 0);
const pioppo = new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0);
const tetto = (() => {
  const s = new THREE.Shape([new THREE.Vector2(-0.56, 0), new THREE.Vector2(0.56, 0), new THREE.Vector2(0, 1)]);
  return new THREE.ExtrudeGeometry(s, { depth: 1.08, bevelEnabled: false }).translate(0, 0, -0.54);
})();

function riquadro(indice) {
  const r = creaCaso(900 + indice * 17);
  const scegli = (l) => l[Math.floor(r() * l.length)];
  const suolo = new Unione(), rilievi = new Unione();
  const fiume = indice === 5, paese = indice === 2 || indice === 9;
  const striscia = (x, z, lx, lz, colore, y) => suolo.aggiungi(piano, colore, { x, y, z, sx: lx, sz: lz });

  const albero = (x, z) => {
    const h = 1.5 + r() * 1.1;
    rilievi.aggiungi(chioma, scegli([0x4f7a35, 0x5d8a3c, 0x446d33]), { x, y: h, z, sx: h * 0.75, sy: h * 0.8, sz: h * 0.75, ry: r() * 3 });
  };
  const pioppi = (x, z) => rilievi.aggiungi(pioppo, scegli([0x3f6b35, 0x4a7a3b]), { x, z, sx: 0.85, sz: 0.85, sy: 5 + r() * 2 });
  const casa = (x, z, lx, lz, h, ry = 0) => {
    const t = Math.min(lx, lz) * 0.6;
    const lungoZ = lz >= lx;
    rilievi.aggiungi(cubo, scegli(MURI), { x, z, sx: lx, sz: lz, sy: h, ry });
    rilievi.aggiungi(tetto, scegli(TEGOLE), {
      x, y: h, z, ry: ry + (lungoZ ? 0 : Math.PI / 2), sx: lungoZ ? lx : lz, sz: lungoZ ? lz : lx, sy: t });
  };

  striscia(0, 0, LARGO, PROFONDO, 0x6c8f45, 0);
  // z del riquadro: da -PROFONDO/2 (lontano) a +PROFONDO/2 (vicino). La strada sta sul bordo vicino.
  const zStrada = PROFONDO / 2 - 1.2;

  if (fiume) {
    // Il Po, con gli argini e le sabbie
    striscia(0, 0, LARGO, 27, 0xcdbb86, 0.04);
    striscia(0, 0, LARGO, 23, 0x4d8796, 0.09);
    striscia(0, -2, LARGO, 9, 0x5b97a3, 0.14);
    for (let i = 0; i < 5; i++) striscia(-90 + i * 45 + r() * 18, 6 - r() * 12, 12 + r() * 8, 2.5, 0xd9c894, 0.2);
    for (const z of [-15.5, 15.5]) for (let x = -LARGO / 2; x < LARGO / 2; x += 3.4) if (r() < 0.75 && Math.abs(x - 31) > 4) albero(x, z + r() * 2);
    rilievi.aggiungi(cubo, 0xbdb5a4, { x: 31, y: 1.5, sx: 3.4, sy: 0.5, sz: PROFONDO });
    for (const z of [-9, -3, 3, 9]) rilievi.aggiungi(cubo, 0x9f9788, { x: 31, z, sx: 2.6, sy: 1.6, sz: 1.2 });
    // una chiatta
    rilievi.aggiungi(cubo, 0x5a3b30, { x: -12, z: -2, sx: 9, sy: 0.9, sz: 2.4 }).aggiungi(cubo, 0xe9e2d0, { x: -8.8, y: 0.9, z: -2, sx: 1.8, sy: 1.1, sz: 1.8 });
  } else {
    let x = -LARGO / 2;
    while (x < LARGO / 2) {
      const largo = 11 + r() * 15;
      const tagli = r() < 0.5 ? [[-PROFONDO / 2, zStrada - 1.4]] : [[-PROFONDO / 2, -2 + r() * 4], [0, zStrada - 1.4]];
      if (tagli.length === 2) tagli[1][0] = tagli[0][1] + 0.7;
      const cx = x + largo / 2;
      const inPaese = paese && Math.abs(cx) < 40;
      for (const [z1, z2] of inPaese ? [] : tagli) {
        const [c1, c2] = scegli(CAMPI);
        const lx = largo - 0.9, lz = z2 - z1 - 0.3, cz = (z1 + z2) / 2;
        striscia(cx, cz, lx, lz, c1, 0.05);
        // solchi, lungo un verso o l'altro
        if (r() < 0.6) { const n = Math.floor(lx / 1.7); for (let i = 0; i < n; i++) striscia(cx - lx / 2 + (i + 0.5) * (lx / n), cz, lx / n * 0.45, lz, c2, 0.1); }
        else { const n = Math.floor(lz / 1.7); for (let i = 0; i < n; i++) striscia(cx, cz - lz / 2 + (i + 0.5) * (lz / n), lx, lz / n * 0.45, c2, 0.1); }
        if (r() < 0.12) for (let i = 0; i < 6; i++) rilievi.aggiungi(new THREE.CylinderGeometry(0.6, 0.6, 1.1, 8), 0xe0c266, { x: cx + (r() - 0.5) * lx * 0.8, y: 0.6, z: cz + (r() - 0.5) * lz * 0.8, rz: Math.PI / 2, ry: r() * 3 });
      }
      // filari e cascine
      if (!inPaese && r() < 0.42) for (let z = -PROFONDO / 2 + 1; z < zStrada - 2; z += 2.5) if (r() < 0.9) pioppi(x + 0.2, z);
      if (!inPaese && r() < 0.3) {
        const cz = -8 + r() * 14;
        striscia(cx, cz, 9, 8.5, 0xb59d72, 0.15);
        casa(cx - 1.6, cz - 1.5, 5, 2.6, 2.1);
        casa(cx + 2.3, cz + 1.2, 2.6, 4.6, 2.9);
        albero(cx - 3.4, cz + 2.6); albero(cx - 1, cz + 3);
        if (r() < 0.5) rilievi.aggiungi(new THREE.CylinderGeometry(0.75, 0.75, 4.2, 8), 0xc9ced1, { x: cx + 4.4, y: 2.1, z: cz - 2.4 });
      }
      x += largo;
    }
    if (paese) {
      striscia(0, -1, 78, 32, 0xb8a98a, 0.06);
      for (let i = -5; i <= 5; i++) for (let j = -2; j <= 2; j++) {
        if ((i === 0 && j === 0) || r() < 0.12) continue;
        casa(i * 6.8 + r(), j * 6 - 1, 3.6 + r() * 1.3, 3.1 + r(), 2 + r() * 1.8, (r() - 0.5) * 0.14);
      }
      // la chiesa col campanile
      casa(0, -1, 4, 6, 3.8);
      rilievi.aggiungi(cubo, 0xc27e58, { x: 3, z: 1.4, sx: 1.5, sy: 7.4, sz: 1.5 })
        .aggiungi(new THREE.ConeGeometry(1.15, 1.9, 4), 0x9c4526, { x: 3, y: 8.3, z: 1.4, ry: Math.PI / 4 });
    }
  }
  // strada di traverso, strada lunga e canale: uguali in ogni riquadro, così combaciano
  if (!fiume) {
    striscia(0, zStrada, LARGO, 2.2, 0x8f8b83, 0.17);
    for (let i = 0; i < 20; i++) striscia(-LARGO / 2 + i * 11.5, zStrada, 2.6, 0.16, 0xe9e4d6, 0.24);
    striscia(31, 0, 2.6, PROFONDO, 0x8f8b83, 0.2);
    striscia(-37, 0, 5, PROFONDO, 0xa89a6c, 0.2);
    striscia(-37, 0, 3.4, PROFONDO, 0x4f8b98, 0.27);
    for (let z = -17; z < 17; z += 3.2) if (r() < 0.5) albero(-41, z);
    rilievi.aggiungi(cubo, 0xa39b8c, { x: -37, z: zStrada, sx: 6, sy: 0.6, sz: 2.4 });
  }
  return { suolo: suolo.geometria(), rilievi: rilievi.geometria() };
}

export function creaTerreno(scena) {
  const gruppo = new THREE.Group();
  scena.add(gruppo);
  const matSuolo = new THREE.MeshLambertMaterial({ vertexColors: true });
  const matRilievi = new THREE.MeshLambertMaterial({ vertexColors: true });
  const pezzi = [];
  for (let i = 0; i < RIQUADRI; i++) {
    const g = riquadro(i);
    const p = new THREE.Group();
    const s = new THREE.Mesh(g.suolo, matSuolo), a = new THREE.Mesh(g.rilievi, matRilievi);
    s.receiveShadow = true;
    a.receiveShadow = a.castShadow = true;
    p.add(s, a);
    gruppo.add(p);
    pezzi.push(p);
  }
  return {
    aggiorna(scorrimento) {
      pezzi.forEach((p, i) => {
        // f del centro del riquadro: da -30 in su, poi ricomincia
        const f = ((((i * PROFONDO - scorrimento + 30) % GIRO) + GIRO) % GIRO) - 30;
        p.position.z = -f;
        p.visible = f < 150;
      });
    },
  };
}

// ---- Nuvole: fra il suolo e l'UFO quando si vola alti ----
export function creaNuvole(scena) {
  const r = creaCaso(77);
  const materiale = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8fa3b8, emissiveIntensity: 0.35, transparent: true, opacity: 0.94 });
  const sbuffi = [];
  for (let n = 0; n < 15; n++) {
    const x = (r() * 2 - 1) * 70, f = n * 13 + r() * 6, y = 12 + r() * 6, grande = 2.4 + r() * 2;
    const quanti = 4 + Math.floor(r() * 4);
    for (let i = 0; i < quanti; i++) {
      const s = grande * (0.6 + r() * 0.6);
      sbuffi.push({ x: x + (i - quanti / 2) * grande * 0.95, f: f + (r() - 0.5) * grande * 1.3, y: y + r(), s });
    }
  }
  const giro = 195;
  const rete = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), materiale, sbuffi.length);
  rete.frustumCulled = false;
  scena.add(rete);
  const m = new THREE.Matrix4();
  return {
    // alta: 1 = si vola sopra le nuvole, 0 = si è scesi sotto
    aggiorna(scorrimento, alta) {
      rete.visible = alta > 0.02;
      if (!rete.visible) return;
      materiale.opacity = 0.94 * Math.min(1, alta * 1.3);
      const sale = (1 - alta) * 34;  // mentre si scende le nuvole corrono incontro alla telecamera
      sbuffi.forEach((s, i) => {
        const f = ((((s.f - scorrimento * 1.15) % giro) + giro) % giro) - 20;
        m.makeScale(s.s * 1.35, s.s * 0.62, s.s);
        m.setPosition(s.x, s.y + sale, -f);
        rete.setMatrixAt(i, m);
      });
      rete.instanceMatrix.needsUpdate = true;
    },
  };
}
