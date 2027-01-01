// EFFETTI: fuoco, fumo, scintille, onde d'urto, rottami che cadono e si schiantano a terra.
import * as THREE from 'three';
import { VELOCITA_TERRENO } from './regole.js';
import { creaCaccia } from './modelli.js';
import { batuffolo, immagine } from './pitture.js';

// Un mucchio di particelle disegnate tutte insieme.
class Particelle {
  constructor(scena, quante, somma) {
    this.n = quante; this.prossima = 0;
    this.p = Array.from({ length: quante }, () => ({ vita: 0 }));
    const g = this.g = new THREE.BufferGeometry();
    this.pos = new Float32Array(quante * 3); this.col = new Float32Array(quante * 4); this.mis = new Float32Array(quante); this.gir = new Float32Array(quante);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('tinta', new THREE.BufferAttribute(this.col, 4));
    g.setAttribute('misura', new THREE.BufferAttribute(this.mis, 1));
    g.setAttribute('giro', new THREE.BufferAttribute(this.gir, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { macchia: { value: somma ? sbuffo.fuoco : sbuffo.fumo }, scala: { value: 800 } },
      vertexShader: `attribute vec4 tinta; attribute float misura; attribute float giro; uniform float scala; varying vec4 vTinta; varying vec2 vGiro;
        void main() { vTinta = tinta; vGiro = vec2(cos(giro), sin(giro)); vec4 p = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * p; gl_PointSize = misura * scala / -p.z; }`,
      fragmentShader: `uniform sampler2D macchia; varying vec4 vTinta; varying vec2 vGiro;
        void main() { vec2 p = gl_PointCoord - 0.5;
          gl_FragColor = vTinta * texture2D(macchia, vec2(p.x * vGiro.x - p.y * vGiro.y, p.x * vGiro.y + p.y * vGiro.x) + 0.5);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, blending: somma ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.punti = new THREE.Points(g, this.mat);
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
    for (let i = 0; i < this.n; i++) {
      const q = this.p[i];
      if (q.vita <= 0) { this.mis[i] = 0; this.col[i * 4 + 3] = 0; continue; }
      q.vita -= dt;
      const k = Math.max(0, q.vita / q.tutta), freno = Math.exp(-1.6 * dt);
      q.vx *= freno; q.vy = q.vy * freno - q.peso * dt; q.vz *= freno;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += (q.vz + q.porta) * dt;
      this.pos.set([q.x, q.y, q.z], i * 3);
      if (q.fine) q.c.lerp(q.fine, Math.min(1, dt * 3.2 / q.tutta));
      this.gir[i] = q.giro += q.ruota * dt;
      this.col.set([q.c.r, q.c.g, q.c.b, q.forza * Math.min(1, k * 1.7)], i * 4);
      this.mis[i] = q.da + (q.a - q.da) * (1 - k);
    }
    for (const nome of ['position', 'tinta', 'misura', 'giro']) this.g.attributes[nome].needsUpdate = true;
  }
}

const sbuffo = {};
export function creaEffetti(scena) {
  sbuffo.fumo = immagine(batuffolo(128, 61, 1.5));
  sbuffo.fuoco = immagine(batuffolo(128, 71, 1.9));
  const fumo = new Particelle(scena, 360, false), fuoco = new Particelle(scena, 480, true);
  const caso = (a) => (Math.random() * 2 - 1) * a;
  const onde = Array.from({ length: 6 }, () => {
    const o = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    o.visible = false; o.userData.vita = 0;
    scena.add(o);
    return o;
  });
  let prossimaOnda = 0;
  const rottami = [], magazzino = {};
  const suoni = [];  // schianti a terra, letti da chi gestisce i suoni

  // porta: velocità con cui il terreno trascina via fuoco e fumo di uno schianto
  function esplosione(x, y, z, grande = 1, porta = 0) {
    fuoco.nuova({ porta, x, y, z, vita: 0.12, da: 9 * grande, a: 6 * grande, colore: 0xffe9b8, forza: 0.9 });
    // palle di fuoco: nascono gialle, diventano rosso scuro
    for (let i = 0; i < 11 * grande; i++) {
      fuoco.nuova({ porta, x: x + caso(0.5), y: y + caso(0.5), z: z + caso(0.5), vx: caso(6 * grande), vy: caso(5), vz: caso(6 * grande),
        vita: 0.35 + Math.random() * 0.45, da: 1.5 * grande, a: 3.4 * grande, colore: i % 3 ? 0xff9a30 : 0xffd27a, fine: 0x6a1403, forza: 0.85 });
    }
    for (let i = 0; i < 14; i++) {
      fuoco.nuova({ porta, x, y, z, vx: caso(28), vy: caso(18), vz: caso(28), vita: 0.35 + Math.random() * 0.5, da: 0.5, a: 0.12, colore: 0xffd9a0, fine: 0xff5a10, peso: 14 });
    }
    for (let i = 0; i < 9; i++) {
      fumo.nuova({ porta, x: x + caso(0.9), y, z: z + caso(0.9), vx: caso(3.4), vy: 1.5, vz: caso(3.4) + 2, vita: 1 + Math.random() * 0.9,
        da: 1.8 * grande, a: 5.2 * grande, colore: 0x2c2723, fine: 0x77716b, forza: 0.6 });
    }
    const o = onde[prossimaOnda++ % onde.length];
    o.position.set(x, y, z); o.userData = { vita: 0.4, grande, porta }; o.visible = true;
  }

  return {
    esplosione, suoni,
    scala(altezzaPixel, fov) {
      const s = altezzaPixel / (2 * Math.tan((fov * Math.PI) / 360));
      fumo.mat.uniforms.scala.value = fuoco.mat.uniforms.scala.value = s;
    },
    scintille(x, y, z, colore = 0x8fe8ff) {
      for (let i = 0; i < 16; i++) fuoco.nuova({ x, y, z, vx: caso(18), vy: caso(12), vz: caso(18), vita: 0.35, da: 0.8, a: 0.2, colore });
    },
    vampa(x, y, z, colore) { fuoco.nuova({ x, y, z, vita: 0.07, da: 2.2, a: 1.2, colore, forza: 0.7 }); },
    scia(x, y, z) { fumo.nuova({ x: x + caso(0.5), y, z, vz: 6, vy: 1, vita: 0.8, da: 0.7, a: 2.2, colore: 0x3a3634, forza: 0.5 }); },
    // Un aereo abbattuto precipita girando, fuma, e si schianta sul terreno.
    precipita(e) {
      const aspetto = e.aspetto || 'elica', lista = (magazzino[aspetto] ||= []);
      const r = lista.pop() || creaCaccia(aspetto);
      r.brucia(true);
      r.gruppo.position.set(e.x, e.y, -e.f);
      r.gruppo.rotation.set(0, 0, 0);
      Object.assign(r, { vx: e.vx * 0.5 + caso(3), vy: 2, vz: Math.max(VELOCITA_TERRENO, -e.vf * 0.8), giro: caso(6) + Math.sign(caso(1)) * 2, pausa: 0 });
      scena.add(r.gruppo);
      rottami.push(r);
      esplosione(e.x, e.y, -e.f, 1);
    },
    aggiorna(dt) {
      for (let i = rottami.length - 1; i >= 0; i--) {
        const r = rottami[i], p = r.gruppo.position;
        r.vy -= 24 * dt;
        p.x += r.vx * dt; p.y += r.vy * dt; p.z += r.vz * dt;
        r.gruppo.rotation.z += r.giro * dt;
        r.gruppo.rotation.x = Math.min(1.1, r.gruppo.rotation.x + 0.9 * dt);
        r.pausa -= dt;
        if (r.pausa <= 0) {
          r.pausa = 0.04;
          fumo.nuova({ x: p.x, y: p.y, z: p.z, vita: 0.9, da: 1.1, a: 3.4, colore: 0x241f1c, fine: 0x6b6560, forza: 0.65 });
          // fiamme attaccate all'aereo, che si allungano all'indietro
          for (let k = 0; k < 2; k++) fuoco.nuova({ x: p.x + caso(0.7), y: p.y + 0.5, z: p.z - Math.random() * 1.6, vx: r.vx * 0.5, vy: r.vy * 0.5, vz: r.vz * 0.35, vita: 0.45, da: 2.4, a: 0.9, colore: 0xffc060, fine: 0xd03a08, forza: 1 });
        }
        if (p.y < 0.6) {
          esplosione(p.x, 1, p.z, 1.3, VELOCITA_TERRENO);
          suoni.push('schianto');
          scena.remove(r.gruppo); magazzino[r.aspetto].push(r); rottami.splice(i, 1);
        }
      }
      for (const o of onde) {
        if (!o.visible) continue;
        o.userData.vita -= dt;
        o.position.z += o.userData.porta * dt;
        const k = 1 - o.userData.vita / 0.4;
        o.scale.setScalar(0.5 + k * 5.5 * o.userData.grande);
        o.material.opacity = Math.max(0, 0.28 * (1 - k));
        if (o.userData.vita <= 0) o.visible = false;
      }
      fumo.aggiorna(dt); fuoco.aggiorna(dt);
    },
  };
}
