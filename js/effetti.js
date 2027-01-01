// EFFETTI: fuoco, fumo, scintille, onde d'urto, rottami che cadono e si schiantano a terra.
import * as THREE from 'three';
import { creaCaccia } from './modelli.js';

function macchia(duro) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(duro, 'rgba(255,255,255,0.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// Un mucchio di particelle disegnate tutte insieme.
class Particelle {
  constructor(scena, quante, somma) {
    this.n = quante; this.prossima = 0;
    this.p = Array.from({ length: quante }, () => ({ vita: 0 }));
    const g = this.g = new THREE.BufferGeometry();
    this.pos = new Float32Array(quante * 3); this.col = new Float32Array(quante * 4); this.mis = new Float32Array(quante);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('tinta', new THREE.BufferAttribute(this.col, 4));
    g.setAttribute('misura', new THREE.BufferAttribute(this.mis, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { macchia: { value: macchia(somma ? 0.3 : 0.55) }, scala: { value: 800 } },
      vertexShader: `attribute vec4 tinta; attribute float misura; uniform float scala; varying vec4 vTinta;
        void main() { vTinta = tinta; vec4 p = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * p; gl_PointSize = misura * scala / -p.z; }`,
      fragmentShader: `uniform sampler2D macchia; varying vec4 vTinta;
        void main() { gl_FragColor = vTinta * texture2D(macchia, gl_PointCoord);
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
    Object.assign(q, { vx: 0, vy: 0, vz: 0, forza: 1, peso: 0 }, d);
    q.tutta = q.vita;
    q.c = new THREE.Color(d.colore);
  }
  aggiorna(dt) {
    for (let i = 0; i < this.n; i++) {
      const q = this.p[i];
      if (q.vita <= 0) { this.mis[i] = 0; this.col[i * 4 + 3] = 0; continue; }
      q.vita -= dt;
      const k = Math.max(0, q.vita / q.tutta), freno = Math.exp(-1.6 * dt);
      q.vx *= freno; q.vy = q.vy * freno - q.peso * dt; q.vz *= freno;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      this.pos.set([q.x, q.y, q.z], i * 3);
      this.col.set([q.c.r, q.c.g, q.c.b, q.forza * Math.min(1, k * 1.7)], i * 4);
      this.mis[i] = q.da + (q.a - q.da) * (1 - k);
    }
    for (const nome of ['position', 'tinta', 'misura']) this.g.attributes[nome].needsUpdate = true;
  }
}

export function creaEffetti(scena) {
  const fumo = new Particelle(scena, 260, false), fuoco = new Particelle(scena, 420, true);
  const caso = (a) => (Math.random() * 2 - 1) * a;
  const onde = Array.from({ length: 6 }, () => {
    const o = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    o.visible = false; o.userData.vita = 0;
    scena.add(o);
    return o;
  });
  let prossimaOnda = 0;
  const rottami = [], magazzino = [];
  const suoni = [];  // schianti a terra, letti da chi gestisce i suoni

  function esplosione(x, y, z, grande = 1) {
    fuoco.nuova({ x, y, z, vita: 0.14, da: 9 * grande, a: 5 * grande, colore: 0xfff3cf, forza: 1 });
    for (let i = 0; i < 9 * grande; i++) {
      fuoco.nuova({ x: x + caso(0.5), y: y + caso(0.5), z: z + caso(0.5), vx: caso(7 * grande), vy: caso(6), vz: caso(7 * grande),
        vita: 0.3 + Math.random() * 0.35, da: 2.6 * grande, a: 0.7, colore: i % 3 ? 0xff7a1c : 0xffc04a, forza: 0.9 });
    }
    for (let i = 0; i < 12; i++) {
      fuoco.nuova({ x, y, z, vx: caso(24), vy: caso(16), vz: caso(24), vita: 0.35 + Math.random() * 0.4, da: 0.55, a: 0.15, colore: 0xffe08a, peso: 14 });
    }
    for (let i = 0; i < 5; i++) {
      fumo.nuova({ x: x + caso(0.8), y, z: z + caso(0.8), vx: caso(2.5), vy: 1.5, vz: caso(2.5) + 2, vita: 0.9 + Math.random() * 0.6,
        da: 1.6 * grande, a: 4.2 * grande, colore: 0x4a4542, forza: 0.55 });
    }
    const o = onde[prossimaOnda++ % onde.length];
    o.position.set(x, y, z); o.userData = { vita: 0.4, grande }; o.visible = true;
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
      const r = magazzino.pop() || creaCaccia();
      r.brucia(true);
      r.gruppo.position.set(e.x, e.y, -e.f);
      r.gruppo.rotation.set(0, 0, 0);
      Object.assign(r, { vx: e.vx * 0.5 + caso(3), vy: 2, vz: 7, giro: caso(6) + Math.sign(caso(1)) * 2, pausa: 0 });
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
          r.pausa = 0.05;
          fumo.nuova({ x: p.x, y: p.y, z: p.z, vita: 0.9, da: 1.0, a: 2.8, colore: 0x35302d, forza: 0.6 });
          fuoco.nuova({ x: p.x, y: p.y, z: p.z, vita: 0.25, da: 1.5, a: 0.5, colore: 0xff8a2a, forza: 0.8 });
        }
        if (p.y < 0.6) {
          esplosione(p.x, 1, p.z, 1.3);
          suoni.push('schianto');
          scena.remove(r.gruppo); magazzino.push(r); rottami.splice(i, 1);
        }
      }
      for (const o of onde) {
        if (!o.visible) continue;
        o.userData.vita -= dt;
        const k = 1 - o.userData.vita / 0.4;
        o.scale.setScalar(0.5 + k * 5.5 * o.userData.grande);
        o.material.opacity = Math.max(0, 0.7 * (1 - k));
        if (o.userData.vita <= 0) o.visible = false;
      }
      fumo.aggiorna(dt); fuoco.aggiorna(dt);
    },
  };
}
