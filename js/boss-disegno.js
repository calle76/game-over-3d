// Come si disegna il boss di Ferrara (le regole sono in boss.js): quadrimotore verde oliva, sagoma del gioco 2D ma con due derive,
// perché da dietro una deriva al centro coprirebbe il reattore. Il muso è a z negativo; per venirci addosso il gruppo si gira.
import * as THREE from 'three';
import { Unione, fusoliera, ala } from './modelli.js';
import { Livrea, unto } from './pitture.js';

const L = 15.5, IMPENNATO = 0.17;  // davanti a noi a muso un po' alto, in carica a muso basso: si vede sempre il dorso
const pelle = (x, y, z) => [(x + L) / (2 * L), 1 - (z + L) / (2 * L)];
const cil = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), cubo = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const MOTORI = [5.2, 10.3];

function livrea() {
  const v = new Livrea(1024, L, '#565c3c', 46);
  v.area([[1.5, -5], [15, -3.2], [15, 1], [1.5, 2]], '#5f6643', { specchia: true });
  v.area([[6.4, -4.6], [9, -4.3], [9.6, 1.5], [6.2, 1.7]], '#4a5034', { specchia: true });
  v.area([[13.2, -4], [14, -4], [14, 1.4], [13.2, 1.4]], '#c9951d', { specchia: true });
  v.area([[-2, 7.2], [2, 7.2], [2, 8], [-2, 8]], '#c9951d');
  v.area([[-0.9, -12.6], [0.9, -12.6], [1.2, -9.6], [-1.2, -9.6]], '#3f5660', { metallo: 0.7, ruvido: 0.1 });
  v.righe([[0, -9, 1.7, -9], [0, -5, 1.7, -5], [0, 3, 1.7, 3], [0, 6, 1.6, 6], [0, 10, 1.2, 10], [3.4, -4.8, 3.4, 1.9], [7.6, -4.4, 7.6, 1.6], [12, -3.8, 12, 1.2], [1.6, 0.9, 14.5, 0.3]], { largo: 0.06 });
  v.usura(1.2, MOTORI.flatMap((x) => [[x, -1, 0.8, 3.4], [-x, -1, 0.8, 3.4]]));
  v.sporca({
    rattoppi: 26,
    // scarichi dei motori, bruciature attorno al reattore, polvere da sparo davanti e sotto le torrette, punte delle ali, coda
    macchie: [...[1, -1].flatMap((l) => [...MOTORI.map((x) => [l * x, 0.2, 0.95, 4.4, 0.8]), [l * 10.3, 0.4, 1.9, 1.9, 0.6], [l * 13.9, 0.6, 1.3, 2.4, 0.75], [l * 5.6, 10.6, 1.6, 1.6, 0.4], [l * 2.1, 3, 0.9, 6, 0.45]]), [0, 1.2, 2.9, 5, 0.85], [0, -12.4, 1.5, 1.7, 0.6], [0, 9.5, 1.4, 3, 0.5]],
    colature: [...[1, -1].flatMap((l) => [...MOTORI.map((x) => [l * x, -4.5, 6, 1.7]), [l * 3.4, -3, 4.5, 1.4], [l * 12.3, -2.5, 3.8, 1.6], [l * 1.2, -9, 6, 0.9], [l * 3.5, 9, 2.4, 3]]), [0, -7, 6, 2.4], [0, 3, 8, 2.2]],
    nude: [1, -1].flatMap((l) => [[l * 1.6, -4.9, l * 6, -4.4], [l * 6, -4.4, l * 12, -3.6], [l * 12, -3.6, l * 15, -2.5], [l * 1, 8.7, l * 5.6, 9.2], [l * 1.4, -11, l * 1.7, -6]]),
  });
  return v.materiale({ vertexColors: true });
}

function mezzaAla(l) {
  const u = new Unione();
  u.aggiungi(ala([[1, -5, 2.1, 0.75, 0], [6, -4.5, 1.7, 0.55, 0.3], [12, -3.7, 1.2, 0.3, 0.7], [15, -2.6, 0.4, 0.1, 0.9]], l), 0xffffff, {}, pelle);
  for (const x of MOTORI) {
    u.aggiungi(fusoliera([[-7.7, 0.5, 0.5, 0.35, l * x], [-7.5, 0.95, 0.95, 0.35, l * x], [-5.6, 1, 1, 0.35, l * x], [-2.6, 0.7, 0.7, 0.4, l * x], [0, 0.08, 0.1, 0.5, l * x]], 12, 2), 0xd8dacb, {}, pelle);
    u.aggiungi(new THREE.CylinderGeometry(1.03, 1.03, 0.35, 12, 1, true), 0xffffff, { x: l * x, y: 0.35, z: -7.2, rx: Math.PI / 2 }, () => pelle(13.6, 0, -1));
  }
  return u.geometria();
}
function corpo() {
  const u = new Unione();
  u.aggiungi(fusoliera([[-13, 0.1, 0.1, -0.2], [-12.5, 0.95, 0.95, -0.15], [-11, 1.55, 1.6], [-8, 1.8, 1.9], [1, 1.8, 1.9], [6, 1.45, 1.5, 0.2], [10, 0.95, 1, 0.4], [12.2, 0.75, 0.8, 0.5], [13, 0.1, 0.1, 0.5]], 16, 2.3), 0xffffff, {}, pelle);
  u.aggiungi(fusoliera([[-11.2, 0.1, 0.1, 1.4], [-10.4, 0.8, 0.75, 1.7], [-9, 0.9, 0.9, 1.75], [-7.6, 0.2, 0.2, 1.7]], 10, 2), 0xb9d3dc);
  // la faccia, che in carica riempie lo schermo: montanti della cabina e vetrata del puntatore
  for (const [y, z, a] of [[2.3, -10.5, 1.7], [2.58, -9.7, 1.5], [2.68, -8.9, 1.3]]) u.aggiungi(cubo(a, 0.1, 0.12), 0x33382a, { y, z });
  u.aggiungi(cubo(0.12, 0.12, 2.9), 0x33382a, { y: 2.55, z: -9.6, rx: 0.14 });
  u.aggiungi(fusoliera([[-13.25, 0.1, 0.1, 0], [-12.9, 0.7, 0.55, 0.05], [-12.1, 1.15, 0.9, 0.1]], 10, 2), 0xb9d3dc);
  for (const x of [-0.45, 0, 0.45]) u.aggiungi(cubo(0.08, 1.2, 0.5), 0x33382a, { x, y: 0.15, z: -12.9 });
  // collare del reattore: un tubo tecnologico imbullonato a forza su un aereo di lamiera
  u.aggiungi(cil(2.1, 2.5, 1, 14), 0x3a3d3c, { y: 2 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; u.aggiungi(cubo(0.35, 1.3, 0.35), 0x8b8f8a, { x: Math.cos(a) * 2, z: Math.sin(a) * 2, y: 2.7, rz: Math.cos(a) * 0.35, rx: -Math.sin(a) * 0.35 }); }
  for (const l of [1, -1]) {
    u.aggiungi(ala([[0.3, 8.6, 11.6, 0.28, 0.5], [5.6, 9.2, 11.4, 0.18, 0.7]], l), 0xffffff, {}, pelle);
    u.aggiungi(ala([[-1.6, 9.6, 11.4, 0.16], [0, 8.6, 11.9, 0.22], [2.4, 9.4, 11.9, 0.16], [3.1, 10.2, 11.6, 0.08]], 1), 0x777d55, { x: l * 5.6, y: 0.7, rz: Math.PI / 2 });
    u.aggiungi(cubo(0.5, 1.1, 2.6), 0xb0301c, { x: l * 5.6, y: 1.9, z: 10.8 });
    u.aggiungi(cil(0.18, 0.18, 7, 6), 0x9a3324, { x: l * 1.5, y: 1.7, z: 5, rx: Math.PI / 2 });  // condotti dal reattore alla coda
  }
  return u.geometria();
}
// Le piastre di corazza in più, e che cosa c'è al loro posto se l'antenna è distrutta: lamiera strappata e centine nude.
function corazza() {
  const u = new Unione(), P = 0x8d949a;
  for (const l of [1, -1]) {
    for (const [x, z, a, b, y] of [[3.3, -1.8, 2.4, 4.6, 0.95], [7.7, -1.6, 2.6, 4.2, 0.98], [12.3, -1.4, 2, 3, 1.05]]) { u.aggiungi(cubo(a, 0.22, b), P, { x: l * x, y, z, rz: l * 0.05 }); for (const k of [-1, 1]) u.aggiungi(cubo(a * 0.9, 0.1, 0.25), 0x5d6468, { x: l * x, y: y + 0.13, z: z + k * b * 0.38, rz: l * 0.05 }); }
    u.aggiungi(cubo(0.3, 1.7, 7), P, { x: l * 1.9, y: 1, z: 5, rz: l * 0.35 }).aggiungi(cubo(0.35, 2, 4.4), P, { x: l * 2.35, y: 1.9, z: 0, rz: l * 0.3 });
  }
  return u.geometria();
}
function squarci() {
  const u = new Unione();
  for (const [x, z, a, b, y] of [[3.4, -1.6, 2.3, 4, 0.72], [-7.7, -1.5, 2.5, 3.8, 0.78], [12.2, -1.4, 1.8, 2.6, 0.9], [-3.2, -0.8, 1.6, 2.2, 0.72]]) {
    u.aggiungi(cubo(a, 0.16, b), 0x15120f, { x, y, z });
    for (let i = 0; i < 4; i++) u.aggiungi(cubo(a, 0.2, 0.16), 0xc26a2a, { x, y: y + 0.08, z: z + (i / 3 - 0.5) * b * 0.85 });
    for (let i = 0; i < 5; i++) u.aggiungi(new THREE.ConeGeometry(0.28, 0.9, 3), 0xa9aca0, { x: x + (i % 2 ? 1 : -1) * a * 0.5, y: y + 0.3, z: z + (i / 4 - 0.5) * b, rz: (i % 2 ? -1 : 1) * 0.9, rx: i });
  }
  u.aggiungi(cubo(1.8, 1.2, 4.6), 0x15120f, { x: 1, y: 1.05, z: 5 });
  for (let i = 0; i < 5; i++) u.aggiungi(cubo(1.9, 1.3, 0.18), 0xc26a2a, { x: 1.02, y: 1.07, z: 3 + i });
  return u.geometria();
}

// Le munizioni delle torrette e dei cannoncini: tamburi e nastri gialli. Col deposito distrutto restano i supporti vuoti e bruciati.
// Una per ala: quando l'ala si stacca se le porta via.
function munizioni(piene, l) {
  const u = new Unione();
  for (const [x, z, y] of [[8.1, 1.6, 1], [12.3, 1.3, 1.1]]) {
    if (piene) { u.aggiungi(cil(0.75, 0.75, 1.5, 12), 0xd9a520, { x: l * x, y, z, rz: Math.PI / 2 }); for (const k of [-0.45, 0.45]) u.aggiungi(cil(0.79, 0.79, 0.16, 12), 0x26241f, { x: l * x + k, y, z, rz: Math.PI / 2 }); }
    else { u.aggiungi(cubo(1.7, 0.14, 1.5), 0x15120f, { x: l * x, y: y - 0.45, z }); for (const k of [-0.7, 0.7]) u.aggiungi(cubo(0.12, 0.9, 0.9), 0x5a3a22, { x: l * x + k, y: y - 0.1, z, rz: k * 0.4 }); }
  }
  return u.geometria();
}
function razzo(u, x, y, z, verso = 1) {  // verso: 1 con la punta verso la coda dell'aereo
  u.aggiungi(cil(0.26, 0.26, 2.6, 8), 0xdfe2dc, { x, y, z, rx: Math.PI / 2 }).aggiungi(new THREE.ConeGeometry(0.27, 0.9, 8), 0xd0301c, { x, y, z: z + verso * 1.7, rx: verso * Math.PI / 2 });
  for (const r of [0, Math.PI / 2]) u.aggiungi(cubo(1.1, 0.06, 0.6), 0xd0301c, { x, y, z: z - verso * 1.2, rz: r + 0.785 });
  return u;
}

export function creaBossDisegno(scena) {
  const gruppo = new THREE.Group(), scafo = new THREE.Group(), pelleVera = livrea(), ferro = new THREE.MeshStandardMaterial({ vertexColors: true, map: unto(), metalness: 0.45, roughness: 0.6 });
  gruppo.add(scafo); scafo.rotation.x = IMPENNATO;
  const metti = (forma, mat, ombra = false, padre = scafo) => { const o = new THREE.Mesh(forma, mat); o.castShadow = ombra; padre.add(o); return o; };
  metti(corpo(), pelleVera, true);
  const ali = [1, -1].map((l) => { const g = new THREE.Group(); scafo.add(g); metti(mezzaAla(l), pelleVera, true, g); return g; });
  const piastre = metti(corazza(), ferro), buchi = metti(squarci(), ferro);

  // radar: una griglia che gira sul dorso, oppure il palo spezzato
  const r = new Unione(), rotto = new Unione();
  r.aggiungi(cil(0.18, 0.28, 1.8, 6), 0x50565a, { y: 0.9 });
  for (const y of [1.7, 2.3, 2.9]) r.aggiungi(cubo(5.2, 0.16, 0.2), 0xe6e8e2, { y, z: y === 2.3 ? -0.25 : 0 });
  for (let k = -3; k <= 3; k++) r.aggiungi(cubo(0.14, 1.4, 0.16), k % 3 ? 0xe6e8e2 : 0xd0301c, { x: k * 0.85, y: 2.3 });
  rotto.aggiungi(cil(0.18, 0.28, 1, 6), 0x2a2826, { y: 0.45, rz: 0.35 });
  for (const y of [0, 0.6]) rotto.aggiungi(cubo(2.6, 0.16, 0.2), 0x6a6660, { x: 1.5, y: 0.5 + y, rz: -0.55, ry: 0.5 });
  const radar = metti(r.geometria(), ferro, true), moncone = metti(rotto.geometria(), ferro);
  radar.position.set(0, 1.9, -5.5); moncone.position.copy(radar.position);

  const nucleo = metti(new THREE.SphereGeometry(1.55, 18, 12), new THREE.MeshBasicMaterial({ color: 0xff2a12, toneMapped: false }));
  nucleo.position.y = 2.9;
  const alone = metti(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { forza: { value: 1 } },
    vertexShader: 'varying vec2 q; void main() { q = position.xy / 4.5; vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); p.xy += position.xy; p.z += 2.0; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec2 q; uniform float forza; void main() { float d = max(0.0, 1.0 - length(q)); gl_FragColor = vec4(1.0, 0.16, 0.05, 1.0) * d * d * forza; }' }));
  alone.position.copy(nucleo.position);

  // armi: il cannone sotto il muso, grosso, e due cannoncini sotto le ali. Puntano tutti in avanti
  const coda = new Unione(), fianco = new Unione();
  coda.aggiungi(new THREE.SphereGeometry(1.45, 14, 9), 0x6d746c).aggiungi(cil(1.5, 1.5, 0.4, 14), 0x9a3324, { z: 0.5, rx: Math.PI / 2 });
  for (const x of [-0.55, 0, 0.55]) coda.aggiungi(cil(0.2, 0.24, 3, 8), 0x25282a, { x, z: -1.9, y: -0.1, rx: Math.PI / 2 });
  fianco.aggiungi(fusoliera([[-1.3, 0.3, 0.3], [-0.6, 0.75, 0.7], [1.8, 0.7, 0.65], [2.6, 0.1, 0.1]], 10, 2), 0x737a58).aggiungi(cil(0.2, 0.24, 2, 8), 0x25282a, { z: -1.9, rx: Math.PI / 2 });
  const gFianco = fianco.geometria(), spento = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x2c2723, roughness: 0.95 });
  const armi = { cannone: metti(coda.geometria(), ferro), destro: metti(gFianco, ferro, false, ali[0]), sinistro: metti(gFianco, ferro, false, ali[1]) };
  armi.cannone.position.set(0, -1.5, -11.6); armi.destro.position.set(7.75, -0.5, -4.6); armi.sinistro.position.set(-7.75, -0.5, -4.6);

  // armi di coda: una cupola con due canne dietro ogni motore esterno, e i razzi sulle punte delle ali
  const cupola = new Unione(), rampa = new Unione(), alto = razzo(new Unione(), 0, 0.75, 0), basso = razzo(new Unione(), 0, 0.05, 0.3);
  cupola.aggiungi(new THREE.SphereGeometry(1.15, 12, 8), 0x6d746c).aggiungi(cil(1.25, 1.35, 0.5, 12), 0x9a3324, { y: -0.35 });
  for (const x of [-0.4, 0.4]) cupola.aggiungi(cil(0.15, 0.17, 2.4, 7), 0x25282a, { x, y: 0.15, z: 1.9, rx: Math.PI / 2 });
  for (const y of [-0.3, 0.4]) rampa.aggiungi(cubo(0.9, 0.12, 3.4), 0x50565a, { y });
  rampa.aggiungi(cubo(0.14, 1.3, 2.6), 0x50565a, { x: 0.5, y: 0.2 }).aggiungi(cubo(0.14, 1.3, 2.6), 0x50565a, { x: -0.5, y: 0.2 });
  const gCupola = cupola.geometria(), gRampa = rampa.geometria(), gAlto = alto.geometria(), gBasso = basso.geometria(), carichi = [];
  for (const [i, lato] of [[0, 'destr'], [1, 'sinistr']]) {
    const l = i ? -1 : 1;
    (armi[`torretta ${lato}a`] = metti(gCupola, ferro, false, ali[i])).position.set(l * 10.3, 1.35, 0.2);
    (armi[`razzi ${lato}i`] = metti(gRampa, ferro, false, ali[i])).position.set(l * 13.9, 1.3, 0);
    const c = [gAlto, gBasso].map((g) => { const o = metti(g, ferro, false, ali[i]); o.position.set(l * 13.9, 1.3, 0.2); return o; });
    carichi.push({ nome: `razzi ${lato}i`, c });
  }
  const [piene, vuote] = [true, false].map((si) => ali.map((g, i) => metti(munizioni(si, i ? -1 : 1), ferro, false, g)));

  // i razzi in volo: tutti insieme, con la fiamma dietro. Materiale a parte: condiviso coi pezzi singoli verrebbe ricalcolato di continuo
  const volanti = new THREE.InstancedMesh(razzo(new Unione(), 0, 0, 0).geometria().scale(1.5, 1.5, 1.5), ferro.clone(), 8), fiamme = new THREE.InstancedMesh(new THREE.ConeGeometry(0.42, 3, 7).rotateX(-Math.PI / 2).translate(0, 0, -3.4), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), 8);  // fuori dalla nebbia: si vedono arrivare
  const posa = new THREE.Object3D();
  for (const r of [volanti, fiamme]) { r.frustumCulled = false; r.count = 0; scena.add(r); }

  const pala = new Unione();
  for (let i = 0; i < 3; i++) pala.aggiungi(cubo(0.28, 2.1, 0.06), 0x24221f, { x: -Math.sin(i * 2.094) * 1.05, y: Math.cos(i * 2.094) * 1.05, rz: i * 2.094 });
  pala.aggiungi(new THREE.ConeGeometry(0.5, 1.1, 10), 0xc23420, { z: -0.4, rx: -Math.PI / 2 });
  const gPala = pala.geometria(), gDisco = new THREE.CircleGeometry(2.1, 24), mDisco = new THREE.MeshBasicMaterial({ color: 0xd8dcda, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
  const eliche = ali.flatMap((g, i) => MOTORI.map((x) => { const e = metti(gPala, ferro, false, g); e.position.set((i ? -1 : 1) * x, 0.35, -7.9); metti(gDisco, mDisco, false, g).position.copy(e.position); return e; }));

  // la spia della mira: un filo rosso dal cannone alla navicella
  const filo = metti(new THREE.CylinderGeometry(0.07, 0.07, 1, 5, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: 0xff2010, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }), false, scena);
  filo.frustumCulled = false;
  scena.add(gruppo);

  const punto = new THREE.Vector3(), attese = {};
  let piega = 0, lampo = 0, interi = 0;
  const ogni = (nome, s, dt) => { if ((attese[nome] = (attese[nome] || 0) - dt) > 0) return false; attese[nome] = s * (0.6 + Math.random() * 0.8); return true; };
  // all'avvio si disegna tutto una volta, anche un razzo: se no il primo farebbe uno scatto
  const mostra = (si) => { gruppo.visible = filo.visible = si; volanti.count = fiamme.count = si ? 1 : 0; };
  function razziInVolo(m, dt, effetti) {
    const lista = m.boss ? m.colpiNemici.filter((c) => c.razzo).slice(0, 8) : [];
    lista.forEach((c, i) => {
      posa.position.set(c.x, c.y, -c.f); posa.lookAt(c.x + c.vx, c.y + c.vy, -(c.f + c.vf)); posa.updateMatrix();
      volanti.setMatrixAt(i, posa.matrix); fiamme.setMatrixAt(i, posa.matrix);
      if (ogni('scia' + i, 0.05, dt)) effetti.fumoNero(c.x, c.y, -c.f - 3, 0.7);
    });
    for (const r of [volanti, fiamme]) { r.count = lista.length; r.instanceMatrix.needsUpdate = true; }
  }
  return {
    mostra,
    aggiorna(m, dt, tempo, effetti) {
      const b = m.boss, c = !!b?.dentro && b.f > -30 && !b.aTerra;
      razziInVolo(m, dt, effetti);
      gruppo.visible = c; filo.visible = false;
      if (!c) return;
      const cade = b.fase === 'cade', k = cade ? b.t : 0, core = b.parti.find((p) => p.nome === 'reattore');
      gruppo.position.set(b.x, b.y, -b.f);
      piega += ((cade ? 0 : b.piega) - piega) * (1 - Math.exp(-dt * 4));
      gruppo.rotation.set(cade ? -0.1 * k : 0, b.giro, cade ? piega + b.cadeVerso * -0.13 * k * k * 0.6 : piega + Math.sin(tempo * 0.9) * 0.015);
      scafo.rotation.x = IMPENNATO * Math.cos(b.giro);
      piastre.visible = !b.senzaAntenna; buchi.visible = b.senzaAntenna;
      for (const o of piene) o.visible = !b.senzaDeposito;
      for (const o of vuote) o.visible = b.senzaDeposito;
      // sulle rampe restano i razzi non ancora partiti; col deposito distrutto ce n'è metà fin dall'inizio
      for (const { nome, c: [su_, giu_] } of carichi) { const p = b.parti.find((q) => q.nome === nome), n = p.giu ? 0 : b.passo === 'virata' ? b.lanci.filter((q) => q.p === p).length : b.senzaDeposito ? 1 : 2; su_.visible = n > 0; giu_.visible = n > 1; }
      radar.visible = !b.senzaRadar; moncone.visible = b.senzaRadar; radar.rotation.y = tempo * 2.2;
      for (const e of eliche) e.rotation.z += dt * (cade ? 9 : 31);
      // cadendo perde un'ala
      const persa = b.cadeVerso > 0 ? ali[0] : ali[1], via = Math.max(0, k - 1.6);
      for (const g of ali) { const s = g === persa ? via : 0; g.position.set(b.cadeVerso * 3 * s, 2 * s - 2.5 * s * s, 9 * s); g.rotation.set(s * 1.1, 0, b.cadeVerso * -1.3 * s); }
      for (const p of b.parti) if (armi[p.nome]) armi[p.nome].material = p.giu ? spento : ferro;
      const resta = Math.max(0, core.hp / core.tutti), batte = 0.5 + 0.5 * Math.sin(tempo * (4 + (1 - resta) * 16));
      lampo = core.hp < interi ? 1 : Math.max(0, lampo - dt * 9); interi = core.hp;  // colpito: un lampo bianco
      nucleo.material.color.setRGB(1.6 + batte * 1.2 + lampo, 0.1 + batte * 0.25 * (1.5 - resta) + lampo * 2.2, 0.04 + lampo * 2.4); nucleo.scale.setScalar(1 + batte * 0.06 + lampo * 0.12); nucleo.visible = !core.giu;
      alone.material.uniforms.forza.value = core.giu ? 0 : 0.5 + batte * 0.5 + lampo * 0.5;

      gruppo.updateMatrixWorld();
      const su = (x, y, z) => punto.set(x, y, z).applyMatrix4(scafo.matrixWorld).toArray();
      const cannone = b.parti.find((p) => p.nome === 'cannone');
      if (cannone.punta) { const [x, y, z] = su(0, -1.6, -15); filo.position.set(x, y, z); filo.lookAt(m.ufo.x, m.ufo.y, -m.ufo.f); filo.scale.z = punto.distanceTo(filo.position.clone().set(m.ufo.x, m.ufo.y, -m.ufo.f)); filo.visible = Math.floor(tempo * 16) % 2 === 0; }
      if (b.f < 24) return;  // addosso alla telecamera il fumo peserebbe e basta
      // già malconcio all'arrivo: un motore fuma, il radar spezzato sfrigola
      if (b.senzaAntenna && ogni('motore', 0.09, dt)) effetti.fumoNero(...su(-MOTORI[1], 0.6, 0.5), 1.5);
      if (b.senzaRadar && ogni('radar', 0.5, dt)) effetti.scarica(...su(0, 2.8, -5.5), 0x9fd0ff, 4);
      for (const [nome, x, z] of [['cannone', 0, -11.5], ['destro', 7.75, -4.6], ['sinistro', -7.75, -4.6], ['torretta destra', 10.3, 0.2], ['torretta sinistra', -10.3, 0.2], ['razzi destri', 13.9, 0], ['razzi sinistri', -13.9, 0]]) if (b.parti.find((p) => p.nome === nome).giu && ogni(nome, 0.1, dt)) { effetti.fumoNero(...su(x, 0.8, z), 1.5); effetti.fiammata(...su(x, 0.9, z)); }
      if (resta < 0.5 && !core.giu && ogni('nucleo', 0.12 + resta * 0.5, dt)) effetti.scarica(...su(0, 4, 0), 0xff6a40, 4);
      if (cade) {
        if (ogni('cade', 0.24, dt)) { effetti.esplosione(...su((Math.random() - 0.5) * 20, 1, (Math.random() - 0.5) * 14), 1.5); }
        if (ogni('brucia', 0.05, dt)) effetti.rogo(...su((Math.random() - 0.5) * 7, 1.5, (Math.random() - 0.5) * 10), 1.1);
      }
    },
  };
}
