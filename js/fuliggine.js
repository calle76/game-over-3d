// FULIGGINE: lo sporco sulla visuale da dietro. I nostri motori, che ci stanno davanti, la depositano un po' alla volta; i razzi del
// bombardiere a manate, che poi se ne vanno. Fitta sui bordi; verso il centro solo schizzi piccoli e leggeri, che non coprono cerchi e colpi.
import * as THREE from 'three';
import { fuliggine } from './pitture.js';

// Dove stanno le macchie, da -1 a 1 sullo schermo: [x, y, mezza larghezza, mezza altezza, giro, quanto si vede (1 se manca)]. Solo queste si disegnano: un velo intero peserebbe.
const MACCHIE = [[-0.92, 0.7, 0.5, 0.34, 0.4], [0.94, 0.6, 0.46, 0.34, 2.1], [-1.02, 0.05, 0.36, 0.32, 3.6], [1.02, -0.1, 0.38, 0.32, 5.2], [-0.9, -0.76, 0.52, 0.34, 1.2], [0.9, -0.8, 0.5, 0.34, 4.1], [-0.25, -1.04, 0.5, 0.22, 2.8], [0.3, 1.04, 0.5, 0.2, 0.9],
  [-0.42, 0.36, 0.13, 0.15, 1.7, 0.6], [0.38, 0.52, 0.15, 0.16, 3.1, 0.55], [0.5, -0.3, 0.12, 0.15, 5.6, 0.6], [-0.5, -0.38, 0.14, 0.15, 0.2, 0.6], [-0.12, 0.66, 0.1, 0.12, 4.4, 0.5], [0.16, 0.14, 0.08, 0.1, 2.5, 0.45]];
const PULISCE = 10;                     // secondi perché una manata dei razzi se ne vada
const SCARICHI = { secondi: 14, tetto: 0.62 };  // in quanto tempo i motori sporcano, e fin dove

export function creaFuliggine(scena) {
  const pos = [], uv = [], quale = [], ind = [], forza = new Float32Array(MACCHIE.length), manate = new Float32Array(MACCHIE.length);
  let motori = 0;
  MACCHIE.forEach(([x, y, l, a, giro], i) => {
    const c = Math.cos(giro) * 0.5, s = Math.sin(giro) * 0.5;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + u * l, y + v * a, 0); uv.push(0.5 + (u * c - v * s) , 0.5 + (u * s + v * c)); quale.push(i); }
    ind.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k));
  });
  const g = new THREE.BufferGeometry();
  g.setIndex(ind); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('quale', new THREE.Float32BufferAttribute(quale, 1));
  const velo = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { macchia: { value: fuliggine() }, forza: { value: forza } },
    vertexShader: `uniform float forza[${MACCHIE.length}]; attribute float quale; varying vec2 q; varying float k; void main() { q = uv; k = forza[int(quale + 0.5)]; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform sampler2D macchia; varying vec2 q; varying float k; void main() { vec4 c = texture2D(macchia, q); gl_FragColor = vec4(c.rgb, c.a * smoothstep(0.0, 1.0, k + (c.a - 0.6) * 0.5 * (1.0 - k)) * 0.9);
      #include <colorspace_fragment>
    }`,  // svanendo restano per ultimi i grumi più densi
    transparent: true, depthTest: false, depthWrite: false,
  }));
  velo.frustumCulled = false; velo.renderOrder = 30;
  scena.add(velo);
  let passati = new WeakSet();
  return {
    velo,
    get forza() { return Math.max(...forza); },
    pulisci() { forza.fill(0); manate.fill(0); motori = 0; passati = new WeakSet(); velo.visible = false; },
    // spinta: quanto lavorano i motori, 0-1. Ogni razzo che ci passa vicino sporca una volta sola, di più dal suo lato
    aggiorna(m, dt, quanto, spinta) {
      const u = m.ufo;
      motori = quanto > 0.5 ? motori + (SCARICHI.tetto - motori) * (1 - Math.exp(-dt * (0.5 + spinta) / SCARICHI.secondi)) : Math.max(0, motori - dt / 2);
      for (let i = 0; i < manate.length; i++) manate[i] = Math.max(0, manate[i] - dt / PULISCE);
      if (m.boss) for (const c of m.colpiNemici) {
        if (!c.razzo || passati.has(c) || c.f - u.f > 6) continue;
        passati.add(c);
        const dx = c.x - u.x;
        if (Math.abs(dx) > 17 || Math.abs(c.y - u.y) > 13) continue;
        MACCHIE.forEach(([x], i) => { manate[i] = Math.min(0.9, manate[i] + (x * dx >= 0 ? 0.55 : 0.2) * (0.8 + Math.random() * 0.4)); });
      }
      MACCHIE.forEach(([, y, , , , tenue = 1], i) => { forza[i] = tenue * Math.min(1, motori * (tenue < 1 ? 1 : y < -0.5 ? 1.15 : y < 0.3 ? 0.9 : 0.6) + manate[i]); });  // gli scarichi sporcano di più in basso
      velo.visible = quanto > 0.5 && this.forza > 0.01;
    },
  };
}
