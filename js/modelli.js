// MODELLI: UFO, aerei, oggetti da raccogliere. Tutti costruiti con forme semplici, nessun file esterno.
import * as THREE from 'three';

// Unisce tante forme colorate in una sola: meno lavoro per la scheda video.
export class Unione {
  constructor() { this.pos = []; this.col = []; }
  // forma: geometria; colore: esadecimale; posto: {x,y,z, rx,ry,rz, sx,sy,sz}
  aggiungi(forma, colore, posto = {}) {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = posto;
    const matrice = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz));
    const g = forma.index ? forma.toNonIndexed() : forma.clone();
    g.applyMatrix4(matrice);
    const p = g.attributes.position.array;
    const c = new THREE.Color(colore);
    for (let i = 0; i < p.length; i += 3) {
      this.pos.push(p[i], p[i + 1], p[i + 2]);
      this.col.push(c.r, c.g, c.b);
    }
    g.dispose();
    return this;
  }
  geometria() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}

// Ala vista dall'alto: sagoma con spessore. punti = [[x, z], ...]
function lastra(punti, spessore) {
  const s = new THREE.Shape(punti.map(([x, z]) => new THREE.Vector2(x, z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: spessore, bevelEnabled: false });
  g.rotateX(Math.PI / 2);
  g.translate(0, spessore / 2, 0);
  return g;
}

function specchia(punti) { return punti.map(([x, z]) => [-x, z]).reverse(); }

// ---- UFO del giocatore ----
export function creaUfo() {
  const gruppo = new THREE.Group();
  const corpo = new THREE.Group();
  gruppo.add(corpo);

  const profilo = [[0, -0.62], [0.55, -0.6], [0.95, -0.42], [1.75, -0.16], [2.05, 0.0], [1.95, 0.1],
    [1.5, 0.24], [1.05, 0.42], [0.95, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
  const scafo = new THREE.Mesh(
    new THREE.LatheGeometry(profilo, 28),
    new THREE.MeshPhongMaterial({ color: 0x8b93a8, specular: 0xbfd4ff, shininess: 50, emissive: 0x10141f, flatShading: true }));
  scafo.castShadow = true;
  corpo.add(scafo);

  const fascia = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.07, 6, 28),
    new THREE.MeshBasicMaterial({ color: 0x55ffc8 }));
  fascia.rotation.x = Math.PI / 2;
  fascia.position.y = 0.46;
  corpo.add(fascia);

  // Il pilota, sotto la cupola
  const alieno = new THREE.Mesh(new Unione()
    .aggiungi(new THREE.SphereGeometry(0.36, 10, 8), 0x7ad957, { y: 0.86, sy: 1.15 })
    .aggiungi(new THREE.SphereGeometry(0.13, 8, 6), 0x0a0a12, { x: -0.16, y: 0.98, z: -0.28, rz: 0.5, sy: 1.5 })
    .aggiungi(new THREE.SphereGeometry(0.13, 8, 6), 0x0a0a12, { x: 0.16, y: 0.98, z: -0.28, rz: -0.5, sy: 1.5 })
    .geometria(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  corpo.add(alieno);
  const cupola = new THREE.Mesh(new THREE.SphereGeometry(0.92, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhongMaterial({ color: 0x8fe8ff, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.38, depthWrite: false }));
  cupola.position.y = 0.46;
  cupola.scale.y = 0.95;
  corpo.add(cupola);

  // Luci che girano sul bordo
  const luci = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial(), 12);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    luci.setMatrixAt(i, m.makeTranslation(Math.cos(a) * 1.72, 0.2, Math.sin(a) * 1.72));
    luci.setColorAt(i, new THREE.Color(0xffffff));
  }
  corpo.add(luci);

  const scudo = new THREE.Mesh(new THREE.SphereGeometry(2.5, 20, 12),
    new THREE.MeshBasicMaterial({ color: 0x66d9ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  scudo.scale.y = 0.6;
  gruppo.add(scudo);
  return { gruppo, corpo, scafo, luci, scudo, fascia };
}

// ---- Caccia a elica (prima generazione umana). Il muso guarda verso il giocatore (+z). ----
let formeCaccia = null;
function preparaCaccia() {
  const u = new Unione();
  const verde = 0x5d6b3c, chiaro = 0x77874c, grigio = 0xa9b0a4, rosso = 0xc23b2a, giallo = 0xf0b92d;
  const fusoliera = new THREE.LatheGeometry(
    [[0, -2.1], [0.14, -2.05], [0.3, -1.1], [0.46, 0.1], [0.5, 0.9], [0.44, 1.35], [0, 1.4]]
      .map(([x, y]) => new THREE.Vector2(x, y)), 10);
  u.aggiungi(fusoliera, verde, { rx: Math.PI / 2 });
  u.aggiungi(new THREE.CylinderGeometry(0.47, 0.5, 0.3, 10), giallo, { z: 1.2, rx: Math.PI / 2 });
  u.aggiungi(new THREE.ConeGeometry(0.2, 0.5, 8), rosso, { z: 1.62, rx: Math.PI / 2 });
  const ala = [[0.2, 0.95], [1.3, 0.85], [2.3, 0.55], [2.62, 0.2], [2.3, -0.1], [1.3, -0.35], [0.2, -0.45]];
  const fasciaAla = [[1.55, 0.79], [1.85, 0.69], [1.85, -0.22], [1.55, -0.3]];
  for (const lato of [1, -1]) {
    u.aggiungi(lastra(lato > 0 ? ala : specchia(ala), 0.12), chiaro, { rz: lato * 0.06 });
    u.aggiungi(lastra(lato > 0 ? fasciaAla : specchia(fasciaAla), 0.15), 0xf1ead6, { rz: lato * 0.06 });
    u.aggiungi(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 5), 0x22252a, { x: lato * 1.1, z: 1.05, y: 0.04, rx: Math.PI / 2 });
  }
  const coda = [[0, -1.35], [0.95, -1.6], [0.95, -1.95], [0, -2.0]];
  u.aggiungi(lastra(coda, 0.08), chiaro).aggiungi(lastra(specchia(coda), 0.08), chiaro);
  const deriva = new THREE.Shape([[1.3, 0.2], [1.75, 0.95], [2.05, 0.95], [2.05, 0.1]].map(([a, b]) => new THREE.Vector2(a, b)));
  const gDeriva = new THREE.ExtrudeGeometry(deriva, { depth: 0.08, bevelEnabled: false });
  u.aggiungi(gDeriva, rosso, { ry: Math.PI / 2, x: -0.04 });
  u.aggiungi(new THREE.SphereGeometry(0.33, 8, 6), 0x9fd6e8, { y: 0.42, z: 0.15, sz: 1.9, sy: 0.9 });
  u.aggiungi(new THREE.BoxGeometry(0.05, 0.3, 0.05), grigio, { y: 0.62, z: 0.25 });
  const elica = new Unione()
    .aggiungi(new THREE.BoxGeometry(2.0, 0.16, 0.05), 0x2a2a2a)
    .aggiungi(new THREE.BoxGeometry(0.16, 2.0, 0.05), 0x2a2a2a).geometria();
  formeCaccia = {
    corpo: u.geometria(), elica, disco: new THREE.CircleGeometry(1.0, 16),
    materiale: new THREE.MeshLambertMaterial({ vertexColors: true }),
    bruciato: new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xa09488 }),
    materialeDisco: new THREE.MeshBasicMaterial({ color: 0xe8eef2, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }),
  };
}

export function creaCaccia() {
  if (!formeCaccia) preparaCaccia();
  const gruppo = new THREE.Group();
  const corpo = new THREE.Mesh(formeCaccia.corpo, formeCaccia.materiale);
  corpo.castShadow = true;
  const elica = new THREE.Mesh(formeCaccia.elica, formeCaccia.materiale);
  const disco = new THREE.Mesh(formeCaccia.disco, formeCaccia.materialeDisco);
  elica.position.z = disco.position.z = 1.55;
  gruppo.add(corpo, elica, disco);
  gruppo.scale.setScalar(1.08);
  return {
    gruppo, elica,
    brucia(si) { corpo.material = elica.material = si ? formeCaccia.bruciato : formeCaccia.materiale; disco.visible = !si; },
  };
}

// ---- Oggetti da raccogliere ----
export function creaRaccolta(tipo) {
  const gruppo = new THREE.Group();
  const u = new Unione();
  if (tipo === 'riparazione') {
    u.aggiungi(new THREE.BoxGeometry(1.7, 0.5, 0.56), 0xffffff).aggiungi(new THREE.BoxGeometry(0.56, 0.5, 1.7), 0xffffff);
  } else {
    u.aggiungi(new THREE.OctahedronGeometry(0.95), 0xffd23c, { sy: 1.2 });
  }
  const colore = tipo === 'riparazione' ? 0x3dff8b : 0xffb300;
  const pezzo = new THREE.Mesh(u.geometria(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: colore, emissiveIntensity: 0.35 }));
  const anello = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 6, 24), new THREE.MeshBasicMaterial({ color: colore }));
  anello.rotation.x = Math.PI / 2;
  gruppo.add(pezzo, anello);
  return { gruppo, pezzo, anello };
}
