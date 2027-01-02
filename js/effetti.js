// EFFETTI: fuoco, fumo, scintille, onde d'urto, rottami che cadono e si schiantano a terra.
import * as THREE from 'three';
import { VELOCITA_TERRENO } from './regole.js';
import { creaCaccia, creaPezzi } from './modelli.js';
import { batuffolo, immagine } from './pitture.js';

// Quanto corre il suolo in questo momento: davanti al castello è fermo.
export const suolo = { v: VELOCITA_TERRENO };

// Un mucchio di particelle disegnate tutte insieme.
class Particelle {
  constructor(scena, quante, somma) {
    this.n = quante; this.prossima = 0;
    this.p = Array.from({ length: quante }, () => ({ vita: 0 }));
    // Quadratini rivolti alla telecamera, non THREE.Points: sulla scheda di Ale gl_PointCoord è sbagliato e il fumo non si vedeva
    const g = this.g = new THREE.InstancedBufferGeometry(), I = THREE.InstancedBufferAttribute;
    g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.instanceCount = 0;
    this.pos = new Float32Array(quante * 3); this.col = new Float32Array(quante * 4); this.mis = new Float32Array(quante); this.gir = new Float32Array(quante);
    g.setAttribute('posto', new I(this.pos, 3));
    g.setAttribute('tinta', new I(this.col, 4));
    g.setAttribute('misura', new I(this.mis, 1));
    g.setAttribute('giro', new I(this.gir, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { macchia: { value: somma ? sbuffo.fuoco : sbuffo.fumo } },
      vertexShader: `attribute vec3 posto; attribute vec4 tinta; attribute float misura; attribute float giro; varying vec4 vTinta; varying vec2 vUv2;
        void main() { vTinta = tinta; float c = cos(giro), s = sin(giro); vUv2 = vec2(position.x * c - position.y * s, position.x * s + position.y * c) + 0.5;
          vec4 p = modelViewMatrix * vec4(posto, 1.0); p.xy += position.xy * misura; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform sampler2D macchia; varying vec4 vTinta; varying vec2 vUv2;
        void main() {
          gl_FragColor = vTinta * texture2D(macchia, vUv2);
          #include <colorspace_fragment>
          ${somma ? 'gl_FragColor.rgb += vec3(0.5, 0.42, 0.18) * pow(gl_FragColor.a, 3.0) * vTinta.r; gl_FragColor = vec4(gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a * 0.72);' : ''}
        }`,
      // il fuoco illumina ma copre anche: solo sommato, sui campi chiari diventava una macchia bianca
      transparent: true, depthWrite: false, ...(somma ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : {}),
    });
    this.punti = new THREE.Mesh(g, this.mat);
    this.punti.frustumCulled = false;
    scena.add(this.punti);
  }
  // d: x,y,z, vx,vy,vz, vita, da (misura iniziale), a (finale), colore, forza
  nuova(d) {
    const q = this.p[this.prossima];
    this.prossima = (this.prossima + 1) % this.n;
    Object.assign(q, { vx: 0, vy: 0, vz: 0, forza: 1, peso: 0, porta: 0 }, d);
    q.tutta = q.vita;
    q.c = new THREE.Color(d.colore);
    q.fine = d.fine === undefined ? null : new THREE.Color(d.fine);
    q.giro = Math.random() * 6.3; q.ruota = (Math.random() - 0.5) * 1.6;
  }
  aggiorna(dt) {
    let i = 0;  // i vivi stanno in fila all'inizio: si disegnano solo quelli
    for (const q of this.p) {
      if (q.vita <= 0) continue;
      q.vita -= dt;
      const k = Math.max(0, q.vita / q.tutta), freno = Math.exp(-1.6 * dt);
      q.vx *= freno; q.vy = q.vy * freno - q.peso * dt; q.vz *= freno;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += (q.vz + (q.porta ? suolo.v : 0)) * dt;
      this.pos.set([q.x, q.y, q.z], i * 3);
      if (q.fine) q.c.lerp(q.fine, Math.min(1, dt * 3.2 / q.tutta));
      this.gir[i] = q.giro += q.ruota * dt;
      this.col.set([q.c.r, q.c.g, q.c.b, q.forza * Math.min(1, k * 1.7)], i * 4);
      this.mis[i++] = q.da + (q.a - q.da) * (1 - k);
    }
    this.g.instanceCount = i;
    for (const nome of ['posto', 'tinta', 'misura', 'giro']) this.g.attributes[nome].needsUpdate = true;
  }
}

const sbuffo = {};
export function creaEffetti(scena) {
  sbuffo.fumo = immagine(batuffolo(128, 61, 1.5));
  sbuffo.fuoco = immagine(batuffolo(128, 71, 1.9));
  const fumo = new Particelle(scena, 620, false), fuoco = new Particelle(scena, 1000, true);
  const caso = (a) => (Math.random() * 2 - 1) * a;
  const onde = Array.from({ length: 6 }, () => {
    const o = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    o.visible = false; o.userData.vita = 0;
    scena.add(o);
    return o;
  });
  let prossimaOnda = 0;
  // Schegge: lamiere e mattoni che volano, rimbalzano una volta e restano a terra. Forma spezzata e storta, mai un mattoncino.
  const scheggia = new THREE.OctahedronGeometry(0.62), vert = scheggia.attributes.position;
  for (let i = 0; i < vert.count; i++) { const x = vert.getX(i), y = vert.getY(i), z = vert.getZ(i); vert.setXYZ(i, x * (z > 0 ? 1.5 : 0.7) + y * 0.5, y * (x > 0 ? 0.9 : 0.35), z * (x > 0.1 ? 0.55 : 1.25) + x * 0.3); }
  scheggia.computeVertexNormals();
  const QUANTE = 110, schegge = new THREE.InstancedMesh(scheggia, new THREE.MeshLambertMaterial(), QUANTE), pezzi = Array.from({ length: QUANTE }, () => ({ vita: 0 }));
  schegge.frustumCulled = false; schegge.castShadow = true; scena.add(schegge);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), dove = new THREE.Vector3(), mis = new THREE.Vector3(), tinta = new THREE.Color();
  schegge.setColorAt(0, tinta.set(0x444444));  // prepara i colori
  let prossimaScheggia = 0;
  function frammenti(x, y, z, quanti, colori, { spinta = 9, su = 9, grandi = 0.5, vz = 0, fuma = 0 } = {}) {
    for (let i = 0; i < quanti; i++) {
      const n = prossimaScheggia++ % QUANTE, g = grandi * (0.5 + Math.random());
      Object.assign(pezzi[n], { x: x + caso(0.6), y: Math.max(0.3, y + caso(0.4)), z: z + caso(0.6), vx: caso(spinta), vy: su * (0.4 + Math.random() * 0.8), vz: vz + caso(spinta), a: caso(3), b: caso(3), va: caso(11), vb: caso(11), g, l: 0.4 + Math.random() * 0.8, s: 0.25 + Math.random() * 0.6, vita: 4.5, salti: 0, fuma: i < fuma, colore: colori[i % colori.length] });
    }
  }
  // Si disegnano solo quelle vive: le copie vuote pesano sulla scheda quanto le altre.
  function muoviSchegge(dt) {
    let vive = 0;
    for (let i = 0; i < QUANTE; i++) {
      const p = pezzi[i];
      if (p.vita <= 0) continue;
      p.vita -= dt;
      const fermo = p.salti > 1;
      if (!fermo) {
        p.vy -= 24 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.va * dt; p.b += p.vb * dt;
        if (p.fuma && Math.random() < 0.5) fuoco.nuova({ x: p.x, y: p.y, z: p.z, vita: 0.4, da: 1.1, a: 0.3, colore: 0xffa040, fine: 0xa02404, forza: 0.9 });
        if (p.y < 0.15 && p.vy < 0) { p.y = 0.15; p.vy *= -0.35; p.vx *= 0.4; p.vz = p.vz * 0.4 + suolo.v * 0.6; p.va *= 0.3; p.vb *= 0.3; if (++p.salti > 1) p.a = p.b = 0; }
      } else p.z += suolo.v * dt;
      const g = p.vita <= 0 || p.z > 4 ? 0 : p.g * Math.min(1, p.vita * 1.5);
      if (!g) { p.vita = 0; continue; }
      schegge.setColorAt(vive, tinta.set(p.colore));
      schegge.setMatrixAt(vive++, m4.compose(dove.set(p.x, p.y, p.z), q4.setFromEuler(e4.set(p.a, p.b, 0)), mis.set(g, g * p.s, g * p.l)));
    }
    schegge.count = vive; schegge.visible = vive > 0;
    if (vive) schegge.instanceMatrix.needsUpdate = schegge.instanceColor.needsUpdate = true;
  }
  // Bruciature: il segno nero che resta sul terreno.
  const SEGNI = 22, segni = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: sbuffo.fumo, color: 0x0d0a08, transparent: true, opacity: 0.85, depthWrite: false }), SEGNI), macchie = Array.from({ length: SEGNI }, () => ({ g: 0, x: 0, z: 9 }));
  segni.frustumCulled = false; segni.renderOrder = 1; scena.add(segni);
  let prossimoSegno = 0;
  function bruciatura(x, z, g) { Object.assign(macchie[prossimoSegno++ % SEGNI], { x, z, g, a: Math.random() * 6.3 }); }
  function muoviSegni(dt) {
    let vivi = 0;
    macchie.forEach((s, i) => { s.z += suolo.v * dt; if (s.z > 8) s.g = 0; if (s.g) segni.setMatrixAt(vivi++, m4.compose(dove.set(s.x, 0.12 + i * 0.002, s.z), q4.setFromEuler(e4.set(0, s.a || 0, 0)), mis.set(s.g, 1, s.g))); });
    segni.count = vivi; segni.visible = vivi > 0;
    if (vivi) segni.instanceMatrix.needsUpdate = true;
  }
  const LAMIERE = { elica: [0x454a30, 0x1c1a18, 0x5d5b50], pazzo: [0x5c1c14, 0x1c1a18, 0x6a6250], asso: [0x7a7566, 0x2a4058, 0x1c1a18], elicottero: [0x59603f, 0x2a2825, 0x777a6a], trasportatore: [0xb4b6aa, 0xe8641a, 0x2a2825] };
  const MATTONI = [0xa35a3e, 0xc9a77c, 0x8a4a36, 0xd8c0a0], LEGNO = [0x4a3a26, 0x55683a, 0x3c4a28];
  // Ciò che sta a terra e viene investito: la casa si sbriciola e brucia, l'albero prende fuoco.
  function abbatte(x, y, z, raggio, massimo) {
    const presi = azioni.urta(x, z, y, raggio, massimo);
    for (const q of presi) {
      if (q.tipo === 'casa') {
        frammenti(q.x, q.h * 0.6, q.z, 12, MATTONI, { spinta: 8, su: 10, grandi: 0.55, vz: suolo.v });
        azioni.polvere(q.x, q.h, q.z, q.r * 0.8);
        incendio(q.x, q.z, 10 + Math.random() * 4, 1.5);
      } else { frammenti(q.x, q.h * 0.6, q.z, 4, LEGNO, { spinta: 6, su: 7, grandi: 0.35, vz: suolo.v }); incendio(q.x, q.z, 6 + Math.random() * 4, 0.6); }
    }
    const case_ = presi.filter((q) => q.tipo === 'casa');
    if (case_.length) suoni.push(case_.some((q) => q.h > 4.5) ? 'casa' : 'sassi');
    return presi;
  }
  // Chi precipita vicino a una casa ci finisce sopra: si calcola dove cadrebbe e si ritocca appena la rotta, così non si vede virare.
  const MIRA = { raggio: 13, alto: 2.5 };
  function versoUnaCasa(r) {
    const p = r.gruppo.position, t = (r.vy + Math.sqrt(r.vy * r.vy + 2 * r.peso * Math.max(0, p.y - MIRA.alto))) / r.peso;
    if (t < 0.3) return;
    const c = azioni.casaVicina(p.x + r.vx * t, p.z + (r.vz - suolo.v) * t, MIRA.raggio);  // le case intanto scorrono col terreno
    if (c) { r.vx = (c.x - p.x) / t; r.vz = (c.z - p.z) / t + suolo.v; }
  }
  const rottami = [], magazzino = {};
  const prendi = (chiave, crea) => { const r = (magazzino[chiave] ||= []).pop() || crea(); r.chiave = chiave; return r; };
  const riponi = (r) => { scena.remove(r.gruppo); magazzino[r.chiave].push(r); };
  const suoni = [];  // letti da chi gestisce i suoni. Un aereo che tocca terra è muto: il suo botto l'ha già fatto

  // porta: velocità con cui il terreno trascina via fuoco e fumo di uno schianto
  function esplosione(x, y, z, grande = 1, porta = 0) {
    azioni.spaventa(x, y, z, grande);
    const pezzo = Math.min(grande, 1 + (grande - 1) * 0.35);  // i pezzi grandi e sovrapposti pesano sulla scheda: crescono meno
    fuoco.nuova({ porta, x, y, z, vita: 0.1, da: 7 * pezzo, a: 5 * pezzo, colore: 0xffdf9a, forza: 0.8 });
    // palle di fuoco: nascono gialle, diventano rosso scuro
    for (let i = 0; i < 15; i++) {
      fuoco.nuova({ porta, x: x + caso(0.7), y: y + caso(0.5), z: z + caso(0.7), vx: caso(8 * grande), vy: caso(5) + 2, vz: caso(8 * grande),
        vita: 0.5 + Math.random() * 0.75, da: 1.7 * pezzo, a: 4 * pezzo, colore: i % 4 ? 0xff7a18 : 0xffc050, fine: 0x4a0c02, forza: 0.95 });
    }
    for (let i = 0; i < 14; i++) {
      fuoco.nuova({ porta, x, y, z, vx: caso(28), vy: caso(18), vz: caso(28), vita: 0.35 + Math.random() * 0.5, da: 0.5, a: 0.12, colore: 0xffd9a0, fine: 0xff5a10, peso: 14 });
    }
    for (let i = 0; i < 8; i++) {
      fumo.nuova({ porta, x: x + caso(0.9), y, z: z + caso(0.9), vx: caso(4), vy: 2, vz: caso(4) + 2, vita: 1.3 + Math.random() * 1.1,
        da: 1.6 * pezzo, a: 5.6 * pezzo, colore: 0x1d1917, fine: 0x6a645e, forza: 0.7 });
    }
    const o = onde[prossimaOnda++ % onde.length];
    o.position.set(x, y, z); o.userData = { vita: 0.4, grande, porta }; o.visible = true;
  }

  // Fuochi che restano accesi a terra e scorrono col terreno.
  const incendi = [];
  function incendio(x, z, durata, grande = 1) { if (incendi.length < 12) incendi.push({ x, z, vita: durata, tutta: durata, grande, pausa: 0 }); }
  // Caduta in acqua: colonna di schizzi, cerchi che si allargano, l'aereo che affonda.
  function tonfo(x, z, grande = 1) {
    for (let i = 0; i < 26 * grande; i++) fumo.nuova({ porta: VELOCITA_TERRENO, x: x + caso(0.8), y: 0.5, z: z + caso(0.8), vx: caso(7), vy: 9 + Math.random() * 15, vz: caso(7), peso: 22, vita: 0.9 + Math.random() * 0.5, da: 1, a: 2.6 * grande, colore: 0xf4fbff, forza: 0.75 });
    for (let i = 0; i < 3; i++) { const o = onde[prossimaOnda++ % onde.length]; o.position.set(x, 0.4, z); o.userData = { vita: 0.9 + i * 0.5, tutta: 0.9 + i * 0.5, grande: 1.3 * grande, porta: VELOCITA_TERRENO }; o.visible = true; }
    suoni.push(grande > 1 ? 'colonna' : 'spruzzo');  // bombe e Trasportatore alzano una colonna, i rottami uno spruzzo
  }

  const azioni = {
    esplosione, suoni, incendio, frammenti, bruciatura, abbatte, tonfo,
    spaventa() {},  // la imposta la vista: chi è a terra lì vicino scappa
    casaVicina: () => null,  // la imposta la vista
    urta: () => [],  // la imposta la vista: rompe case e alberi in un punto e dice quali
    // partita nuova: via rottami e fuochi di quella prima
    pulisci() { incendi.length = 0; for (const q of [...fumo.p, ...fuoco.p]) q.vita = 0; for (const p of pezzi) p.vita = 0; for (const s of macchie) s.g = 0; for (const r of rottami.splice(0)) riponi(r); },
    // Crollo: polvere di mattoni che sale e si allarga.
    polvere(x, y, z, largo) {
      for (let i = 0; i < 12; i++) fumo.nuova({ porta: 1, x: x + caso(largo), y: y * Math.random(), z: z + caso(largo), vx: caso(4), vy: 1 + Math.random() * 3, vz: caso(3), vita: 1.6 + Math.random() * 1.2, da: 2.2, a: 7, colore: 0x9a7460, fine: 0xb9a596, forza: 0.55 });
    },
    colonna(x, z, grande) {
      for (let i = 0; i < 2; i++) fumo.nuova({ porta: 1, x: x + caso(1.5), y: 3, z: z + caso(1.5), vx: caso(1.2) + 1, vy: 6 + Math.random() * 3, vz: caso(1), vita: 3 + Math.random() * 1.5, da: 2 * grande, a: 7.5 * grande, colore: 0x2a2320, fine: 0x80776f, forza: 0.6 });
    },
    // La nuvola di un crollo: rotola bassa in tutte le direzioni e poi sale, color mattone.
    nuvolone(x, z, largo, quanti) {
      for (let i = 0; i < quanti; i++) {
        const a = (i / quanti) * 6.3 + caso(0.2), v = 7 + Math.random() * 7;
        fumo.nuova({ porta: 1, x: x + Math.cos(a) * largo * 0.5, y: 1 + Math.random() * 2, z: z + Math.sin(a) * largo * 0.5, vx: Math.cos(a) * v, vy: 1.5 + Math.random() * 2.5, vz: Math.sin(a) * v, vita: 3 + Math.random() * 3, da: 3, a: 10 + Math.random() * 4, colore: i % 3 ? 0xa8876f : 0x7c6455, fine: 0xb5a496, forza: 0.62 });
      }
    },
    acqua: () => false,  // la imposta la vista: dice se in un punto c'è il fiume
    scintille(x, y, z, colore = 0x8fe8ff) {
      for (let i = 0; i < 16; i++) fuoco.nuova({ x, y, z, vx: caso(18), vy: caso(12), vz: caso(18), vita: 0.35, da: 0.8, a: 0.2, colore });
    },
    // colpo sul reattore: bianco e azzurro, perché giallo su arancio non si vedeva. Le scintille schizzano verso chi guarda e ricadono
    nucleoColpito(x, y, z) {
      fuoco.nuova({ x, y, z: z + 1, vita: 0.12, da: 4.6, a: 1.5, colore: 0xffffff });
      for (let i = 0; i < 14; i++) fuoco.nuova({ x: x + caso(0.4), y: y + caso(0.4), z: z + 1, vx: caso(17), vy: 3 + Math.random() * 13, vz: 4 + Math.random() * 9, peso: 26, vita: 0.3 + Math.random() * 0.3, da: 1.15, a: 0.3, colore: i % 3 ? 0xf4fbff : 0x8fdcff });
    },
    // cannone del castello: la bocca si arroventa (k da 0 a 1), poi la fiammata e una nuvola di fumo che resta lì. Il vento è quello del suolo, fermo
    brace(x, y, z, k) { fuoco.nuova({ x, y, z, vita: 0.09, da: 0.8 + k * 1.8, a: 0.6 + k * 1.2, colore: 0xff5a1a, forza: 0.35 + k * 0.6 }); },
    cannonata(x, y, z) {
      fuoco.nuova({ x, y, z, vita: 0.16, da: 5.5, a: 2, colore: 0xfff0c0 });
      for (let i = 0; i < 5; i++) fuoco.nuova({ x, y, z: z + i * 0.5, vx: caso(3), vy: caso(2), vz: 9 + i * 3, vita: 0.22, da: 2.2, a: 0.6, colore: 0xffb040, fine: 0xa02404 });
      for (let i = 0; i < 6; i++) fumo.nuova({ porta: 1, x: x + caso(0.5), y: y + caso(0.3), z: z + 0.5, vx: caso(3), vy: 1 + Math.random() * 1.5, vz: 2 + Math.random() * 5, vita: 1 + Math.random() * 0.7, da: 1.2, a: 3.6, colore: 0xcfc8bc, fine: 0x8a847a, forza: 0.6 });
    },
    vampa(x, y, z, colore) { fuoco.nuova({ x, y, z, vita: 0.07, da: 2.2, a: 1.2, colore, forza: 0.7 }); },
    condensa(x, y, z, forza) { fumo.nuova({ x, y, z, vz: 16, vita: 0.45, da: 0.22, a: 0.6, colore: 0xffffff, forza: 0.5 * forza }); },
    scia(x, y, z) { fumo.nuova({ x: x + caso(0.5), y, z, vz: 6, vy: 1, vita: 0.8, da: 0.7, a: 2.2, colore: 0x3a3634, forza: 0.5 }); },
    // nemico ferito: si deve vedere da lontano. grave: gli resta un colpo solo
    ferito(x, y, z, grave) { fumo.nuova({ x: x + caso(0.3), y, z, vx: caso(0.8), vy: 2.2, vz: -3, vita: grave ? 1.3 : 1, da: 1.3, a: grave ? 5 : 3.6, colore: grave ? 0x12100e : 0x4b4642, fine: 0x5d5751, forza: grave ? 1 : 0.75 }); },
    // i guasti della navicella: fumo nero del motore, fiammate, scariche elettriche
    // idrogeno che brucia: fiammate larghe che salgono in fretta
    rogo(x, y, z, g = 1) {
      for (let i = 0; i < 2; i++) fuoco.nuova({ porta: 1, x: x + caso(1.6 * g), y: y + caso(0.8), z: z + caso(2.4 * g), vy: 7 + Math.random() * 5, vx: caso(2), vita: 0.5 + Math.random() * 0.35, da: 3.4 * g, a: 1.2, colore: i ? 0xff8a24 : 0xffd070, fine: 0x8a1a03, forza: 1 });
      if (Math.random() < 0.3) fumo.nuova({ porta: 1, x: x + caso(1.5), y: y + 2, z: z + caso(2), vy: 5, vx: caso(1.5), vita: 1.5, da: 2 * g, a: 6 * g, colore: 0x1d1917, fine: 0x6a645e, forza: 0.6 });
    },
    fumoNero(x, y, z, g = 1) { fumo.nuova({ x: x + caso(0.1), y, z, vz: 11, vy: 0.8, vita: 0.9, da: 0.6 * g, a: 2.3 * g, colore: 0x161311, fine: 0x4a4541, forza: 0.7 }); },
    fiammata(x, y, z) { fuoco.nuova({ x: x + caso(0.12), y, z, vz: 9, vita: 0.22, da: 0.9, a: 0.25, colore: 0xffa040, fine: 0xa02404 }); },
    scarica(x, y, z, colore, quante = 4) {
      fuoco.nuova({ x, y, z, vita: 0.09, da: 1.5, a: 0.8, colore, forza: 0.9 });
      for (let i = 0; i < quante; i++) fuoco.nuova({ x, y, z, vx: caso(9), vy: 2 + Math.random() * 5, vz: 4 + caso(8), peso: 12, vita: 0.3, da: 0.4, a: 0.1, colore });
    },
    // Un aereo abbattuto precipita girando, fuma, e si schianta sul terreno.
    precipita(e) {
      const aspetto = e.aspetto || 'elica', grosso = aspetto === 'trasportatore', colori = LAMIERE[aspetto] || [0x6a7078, 0x2a2825, 0x9aa0a6];
      // Gli aerei piccoli a volte si disfano in volo: niente rottame, tanti pezzi in fiamme.
      // Gli altri perdono un'ala, che vola via per conto suo. Sono sempre pezzi del modello vero, in fiamme.
      if (!grosso && aspetto !== 'elicottero') {
        const disfatto = aspetto === 'pazzo' || Math.random() < 0.35, lato = Math.random() < 0.5 ? 'destra' : 'sinistra';
        esplosione(e.x, e.y, -e.f, disfatto ? 1.5 : 1.1);
        frammenti(e.x, e.y, -e.f, disfatto ? 9 : 6, colori, { spinta: 13, su: 7, grandi: 0.42, vz: 5, fuma: 3 });
        for (const quale of disfatto ? ['destra', 'sinistra', 'muso', 'coda'] : [lato, 'senza-' + lato]) {
          const r = prendi(aspetto + ' ' + quale, () => creaPezzi(aspetto, quale)), ala = quale === 'destra' ? 1 : quale === 'sinistra' ? -1 : 0, corpo = quale.startsWith('senza');
          r.gruppo.position.set(e.x + r.centro[0], e.y + r.centro[1], -e.f + r.centro[2]);
          r.gruppo.rotation.set(0, 0, 0);
          Object.assign(r, { vx: e.vx * 0.5 + ala * (4 + Math.random() * 6) + caso(2), vy: 2 + Math.random() * 4, vz: -e.vf * (corpo ? 0.85 : 0.6) + caso(3), giro: corpo ? (lato === 'destra' ? -1 : 1) * 5 : caso(7), vortice: corpo ? caso(0.8) : caso(5), peso: corpo ? 21 : 17, scoppi: 0, ritardo: 0, pausa: 0, affonda: 0, piccolo: !corpo, sfonda: corpo || quale === 'muso', fiamma: corpo ? 1 : 0.62 });
          if (r.sfonda) versoUnaCasa(r);
          scena.add(r.gruppo); rottami.push(r);
        }
        return;
      }
      if (grosso) suoni.push('trasportatore');
      const r = prendi(aspetto, () => creaCaccia(aspetto));
      r.brucia(true);
      r.gruppo.position.set(e.x, e.y, -e.f);
      r.gruppo.rotation.set(0, 0, 0);
      r.gruppo.scale.setScalar(r.gruppo.userData.scala ||= r.gruppo.scale.x);
      // l'elicottero senza rotore gira su se stesso, il Trasportatore cade piano e scoppia un'ala dopo l'altra
      const gira = aspetto === 'elicottero';
      Object.assign(r, { vx: e.vx * 0.5 + caso(3), vy: 2, vz: Math.max(VELOCITA_TERRENO, -e.vf * 0.8), giro: gira ? caso(0.6) : grosso ? caso(0.8) : caso(6) + Math.sign(caso(1)) * 2, vortice: gira ? 8 * Math.sign(caso(1)) : 0, peso: grosso ? 13 : 24, scoppi: grosso ? 4 : 0, ritardo: 0.25, pausa: 0, affonda: 0, piccolo: false, sfonda: true, fiamma: grosso ? 1.7 : 1 });
      versoUnaCasa(r);
      scena.add(r.gruppo);
      rottami.push(r);
      esplosione(e.x, e.y, -e.f, 1);
      frammenti(e.x, e.y, -e.f, grosso ? 12 : 5, colori, { spinta: 11, su: 7, grandi: 0.6, vz: 4, fuma: 2 });
    },
    aggiorna(dt) {
      for (let i = rottami.length - 1; i >= 0; i--) {
        const r = rottami[i], p = r.gruppo.position;
        if (r.affonda > 0) {
          r.affonda -= dt; p.z += suolo.v * dt; p.y -= 0.9 * dt; r.gruppo.rotation.x += 0.25 * dt;
          if (Math.random() < 0.25) fumo.nuova({ porta: VELOCITA_TERRENO, x: p.x + caso(1), y: 0.4, z: p.z + caso(1), vy: 1.5, vita: 0.8, da: 0.5, a: 1.8, colore: 0xe8f4f8, forza: 0.5 });
          if (r.affonda <= 0) { riponi(r); rottami.splice(i, 1); }
          continue;
        }
        r.vy -= r.peso * dt;
        r.gruppo.rotation.y += r.vortice * dt;
        if (r.scoppi && (r.ritardo -= dt) <= 0) { r.ritardo = 0.28; r.scoppi--; esplosione(p.x + (r.scoppi % 2 ? 1 : -1) * (1.5 + r.scoppi), p.y, p.z, 1.1); }
        p.x += r.vx * dt; p.y += r.vy * dt; p.z += r.vz * dt;
        r.gruppo.rotation.z += r.giro * dt;
        r.gruppo.rotation.x = Math.min(1.1, r.gruppo.rotation.x + 0.9 * dt);
        r.pausa -= dt;
        if (r.pausa <= 0) {
          const g = r.fiamma; r.pausa = r.piccolo ? 0.07 : 0.045;
          fumo.nuova({ x: p.x, y: p.y + 0.4, z: p.z - 1.2 * g, vx: r.vx * 0.3, vy: 1, vz: r.vz * 0.2, vita: 1.5, da: 1.6 * g, a: 4 * g, colore: 0x191512, fine: 0x5d5751, forza: 0.7 });
          // fiamme attaccate all'aereo, che si allungano all'indietro: gialle alla radice, rosse in punta
          for (let k = 0; k < 3; k++) fuoco.nuova({ x: p.x + caso(0.8 * g), y: p.y + 0.7, z: p.z - Math.random() * 1.8 * g, vx: r.vx * 0.6, vy: r.vy * 0.5, vz: r.vz * (0.75 - k * 0.22), vita: 0.4 + k * 0.14, da: (2.3 - k * 0.35) * g, a: 0.6 * g, colore: k ? 0xff7a1a : 0xffc458, fine: 0x8a1a03, forza: 1 });
        }
        if (r.piccolo && p.y < 0.6) {  // un pezzo: sbuffo e un fuoco basso, non un altro schianto
          if (this.acqua(p.x, p.z)) tonfo(p.x, p.z, 0.4); else { bruciatura(p.x, p.z, 2.6); incendio(p.x, p.z, 2 + Math.random() * 2, 0.4); }
          riponi(r); rottami.splice(i, 1); continue;
        }
        const grosso = r.aspetto === 'trasportatore' ? 2 : 1, preso = p.y < 6 && r.sfonda ? abbatte(p.x, p.y, p.z, 1.2 * grosso, grosso) : [];
        if (p.y < 0.6 || preso.length) {
          if (!preso.length && this.acqua(p.x, p.z)) { tonfo(p.x, p.z, grosso); p.y = 0.1; r.affonda = 2.4; continue; }
          esplosione(p.x, 1, p.z, 1.3 * grosso, VELOCITA_TERRENO);
          bruciatura(p.x, p.z, 6 * grosso);
          frammenti(p.x, 1, p.z, 7 * grosso, LAMIERE[r.aspetto] || LAMIERE.elica, { spinta: 9, su: 9, vz: VELOCITA_TERRENO, fuma: 2 });
          if (!preso.length) incendio(p.x, p.z, 5 + Math.random() * 3, 0.8 * grosso);
          riponi(r); rottami.splice(i, 1);
        }
      }
      for (let i = incendi.length - 1; i >= 0; i--) {
        const q = incendi[i], k = Math.min(1, q.vita / (q.tutta * 0.5));
        q.vita -= dt; q.z += suolo.v * dt; q.pausa -= dt;
        if (q.vita <= 0 || q.z > 4) { incendi.splice(i, 1); continue; }
        if (q.pausa > 0) continue;
        q.pausa = 0.1;
        const g = q.grande * (0.4 + 0.6 * k);
        fuoco.nuova({ porta: VELOCITA_TERRENO, x: q.x + caso(1.1 * g), y: 0.6, z: q.z + caso(1.1 * g), vy: 5 * g, vx: 0.8, vita: 0.65, da: 2.4 * g, a: 0.5, colore: 0xff9a30, fine: 0x9a1e03, forza: 1 });
        if (Math.random() < 0.4) fumo.nuova({ porta: VELOCITA_TERRENO, x: q.x + caso(0.6), y: 2.5 * g, z: q.z, vy: 4, vx: 2.2, vita: 1.7, da: 1.3 * g, a: 3.6 * g, colore: 0x26211e, fine: 0x6d6761, forza: 0.5 * k });
      }
      for (const o of onde) {
        if (!o.visible) continue;
        o.userData.vita -= dt;
        o.position.z += (o.userData.porta ? suolo.v : 0) * dt;
        const k = 1 - o.userData.vita / (o.userData.tutta || 0.4);
        o.scale.setScalar(0.5 + k * 5.5 * o.userData.grande);
        o.material.opacity = Math.max(0, 0.28 * (1 - k));
        if (o.userData.vita <= 0) o.visible = false;
      }
      muoviSchegge(dt); muoviSegni(dt);
      fumo.aggiorna(dt); fuoco.aggiorna(dt);
    },
  };
  return azioni;
}
