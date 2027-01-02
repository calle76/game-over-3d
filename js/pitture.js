// PITTURE: le immagini che ricoprono aerei, campi, case, alberi, nuvole e fumo.
// Sono tutte calcolate qui all'avvio: nessun file esterno.
import * as THREE from 'three';
import { creaCaso } from './regole.js';

// I fogli si dipingono con willReadFrequently: restano nella memoria normale. Sulla scheda di Ale, altrimenti,
// occupano quella video e rallentano tutto il livello (misurato: da 6,5 a 9 ms per immagine).
export function foglio(l, a = l) {
  const c = document.createElement('canvas');
  c.width = l; c.height = a;
  return c;
}

// ---- Il mondo è vissuto: colori spenti e macchie larghe, diverse da una casa all'altra ----
// Vale per terreno, case e castello. Aerei, colpi ed esplosioni restano vivi, così si vedono meglio.
let sporcizia = null, invecchiati = 0;
export function invecchia(mat, quanto = 1) {
  const acqua = mat.roughness < 0.3;
  if (mat.userData.vecchio || acqua || !(mat.isMeshLambertMaterial || mat.isMeshStandardMaterial)) return;
  mat.userData.vecchio = true;
  if (!sporcizia) { const a = rumore(256, 4, 7, 701), b = rumore(256, 24, 4, 702), d = rumore(256, 2, 4, 703); sporcizia = immagine(punti(256, 256, (x, y, i) => [(a[i] * 0.65 + b[i] * 0.35) * 255, 0, (d[i] * 0.6 + b[255 - (i >> 8) + (i & 255) * 256] * 0.4) * 255]), { colore: false, ripeti: true, aniso: 1 }); }  // una lettura sola per punto: due costavano 1,4 ms sul viale
  const prima = mat.onBeforeCompile, chiave = 'vecchio' + invecchiati++, k = (v) => (v * quanto).toFixed(3);
  mat.customProgramCacheKey = () => chiave;  // senza, three.js scambierebbe fra loro i materiali
  mat.onBeforeCompile = function (s, r) {
    prima?.call(this, s, r);
    s.uniforms.sporcizia = { value: sporcizia };
    s.vertexShader = 'varying vec3 vPosto;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPosto = position;');
    // 0.05: ogni riquadro di campagna è lungo 40, così le macchie combaciano da uno all'altro
    s.fragmentShader = 'uniform sampler2D sporcizia; varying vec3 vPosto;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 macchia = texture2D(sporcizia, (vPosto.xz + vPosto.y * vec2(0.63, 0.41)) * 0.05).rgb;
        vec3 c = diffuseColor.rgb; float luce = dot(c, vec3(0.3, 0.59, 0.11));
        float cotto = clamp((c.r - c.g) / (c.r + 0.02) * 2.2, 0.0, 1.0);                                  // mattoni e coppi: sbiadiscono meno, Ferrara è rossa
        c = mix(c, luce * vec3(1.06, 1.0, 0.88), ${k(0.3)} * (1.0 - 0.6 * cotto));
        c = mix(c, vec3(0.34, 0.31, 0.25), ${k(0.1)});
        c *= 1.0 - ${k(0.34)} * smoothstep(0.42, 0.78, macchia.r);                 // sporco
        c = mix(c, c * vec3(1.3, 1.2, 1.0) + 0.03, ${k(0.45)} * smoothstep(0.5, 0.85, macchia.b));  // scolorito dal sole
        diffuseColor.rgb = c; }`);
  };
  mat.needsUpdate = true;
}

// Rumore morbido che si ripete senza giunte: n x n valori fra 0 e 1.
export function rumore(n, maglia, strati, seme) {
  const r = creaCaso(seme), tot = new Float32Array(n * n);
  let forza = 1, somma = 0;
  for (let s = 0; s < strati && maglia <= n; s++, maglia *= 2, forza *= 0.52) {
    const g = Float32Array.from({ length: maglia * maglia }, () => r());
    for (let y = 0; y < n; y++) {
      const v = (y / n) * maglia, j = Math.floor(v), tv = v - j, sv = tv * tv * (3 - 2 * tv);
      const a = j * maglia, b = ((j + 1) % maglia) * maglia;
      for (let x = 0; x < n; x++) {
        const u = (x / n) * maglia, i = Math.floor(u), tu = u - i, su = tu * tu * (3 - 2 * tu), i2 = (i + 1) % maglia;
        const alto = g[a + i] + (g[a + i2] - g[a + i]) * su, basso = g[b + i] + (g[b + i2] - g[b + i]) * su;
        tot[y * n + x] += (alto + (basso - alto) * sv) * forza;
      }
    }
    somma += forza;
  }
  let min = 9, max = 0;
  for (let i = 0; i < tot.length; i++) { tot[i] /= somma; min = Math.min(min, tot[i]); max = Math.max(max, tot[i]); }
  for (let i = 0; i < tot.length; i++) tot[i] = (tot[i] - min) / (max - min);
  return tot;
}

// Dipinge punto per punto: f(x, y, indice) restituisce [rosso, verde, blu, opacità].
export function punti(l, a, f) {
  const c = foglio(l, a), x = c.getContext('2d', { willReadFrequently: true }), d = x.createImageData(l, a);
  for (let j = 0, i = 0; j < a; j++) for (let k = 0; k < l; k++, i++) {
    const p = f(k, j, i);
    d.data[i * 4] = p[0]; d.data[i * 4 + 1] = p[1]; d.data[i * 4 + 2] = p[2]; d.data[i * 4 + 3] = p[3] ?? 255;
  }
  x.putImageData(d, 0, 0);
  return c;
}

export function immagine(c, { colore = true, ripeti = false, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (colore) t.colorSpace = THREE.SRGBColorSpace;
  if (ripeti) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  return t;
}

const misto = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---- Colture viste dall'alto: 512 punti = 20 unità di terreno ----
export function colture() {
  const n = 512, fine = rumore(n, 64, 4, 11), largo = rumore(n, 4, 5, 12), grana = rumore(n, 128, 3, 13);
  const campo = (scuro, chiaro, righe, peso, sporco = 0.5) => punti(n, n, (x, y, i) => {
    const onda = righe ? 0.5 + 0.5 * Math.sin(((x + (largo[i] - 0.5) * 10) / n) * righe * Math.PI * 2) : 0.5;
    const t = onda * peso + fine[i] * (1 - peso) * 0.6 + grana[i] * (1 - peso) * 0.4;
    const c = misto(scuro, chiaro, t), k = 1 + (largo[i] - 0.5) * sporco * 0.5;
    return [c[0] * k, c[1] * k, c[2] * k];
  });
  return {
    grano: campo([158, 128, 70], [212, 184, 118], 32, 0.2),
    stoppie: campo([146, 118, 76], [206, 182, 132], 20, 0.45),
    mais: campo([50, 62, 36], [98, 112, 62], 24, 0.5),
    prato: campo([84, 94, 56], [132, 140, 88], 0, 0, 0.9),
    medica: campo([70, 86, 48], [106, 122, 70], 12, 0.15, 0.7),
    arato: campo([78, 57, 42], [128, 98, 72], 26, 0.45, 0.8),
    terra: campo([122, 98, 72], [164, 138, 104], 14, 0.2, 0.9),
    vigna: campo([136, 118, 80], [62, 84, 38], 14, 0.75),
    bosco: punti(n, n, (x, y, i) => { const t = fine[i] * 0.6 + grana[i] * 0.4; const c = misto([22, 34, 16], [84, 102, 48], t * t * 1.4); return c; }),
  };
}

// Macchie larghe, chiare e scure, da stendere sui campi perché non sembrino piastrelle.
export function macchie() {
  const n = 256, a = rumore(n, 3, 6, 21);
  return punti(n, n, (x, y, i) => { const v = (a[i] - 0.5) * 2; return v > 0 ? [255, 236, 190, v * 62] : [26, 24, 8, -v * 105]; });
}

// Grana fitta del terreno: moltiplica il colore da vicino.
export function dettaglio() {
  const n = 256, a = rumore(n, 32, 4, 31), b = rumore(n, 8, 3, 32);
  return immagine(punti(n, n, (x, y, i) => { const v = 128 + (a[i] - 0.5) * 120 + (b[i] - 0.5) * 50; return [v, v, v]; }), { colore: false, ripeti: true });
}

// ---- Quattro riquadri in un'immagine sola: 0 foglie, 1 tegole, 2 muro con finestre, 3 intonaco liscio ----
// Un ventaglio di foglie su fondo trasparente, per gli alberi che si vedono da vicino. L'ultima striscia a destra è corteccia.
export function fronde() {
  const c = foglio(582, 512), x = c.getContext('2d', { willReadFrequently: true }), q = creaCaso(61), rami = Array.from({ length: 11 }, (_, i) => ({ a: i * 0.571 + q() * 0.4, l: 150 + q() * 75 }));
  for (let i = 0; i < 1500; i++) {
    const t = i / 1500, k = rami[i % rami.length], d = Math.sqrt(q()) * k.l, a = k.a + (q() - 0.5) * (0.35 + 40 / (d + 30)), u = 256 + Math.cos(a) * d, w = 256 + Math.sin(a) * d, v = (96 + 130 * t) * (0.8 + q() * 0.35);
    x.fillStyle = `rgb(${v * 0.98 | 0},${v | 0},${v * 0.8 | 0})`; x.beginPath(); x.ellipse(u, w, 11 + q() * 8, 5 + q() * 4, a + (q() - 0.5) * 2, 0, 6.3); x.fill();
  }
  x.clearRect(513, 0, 69, 512); x.fillStyle = '#8a7a68'; x.fillRect(530, 0, 52, 512);
  for (let i = 0; i < 90; i++) { x.fillStyle = q() < 0.5 ? 'rgba(40,32,26,0.5)' : 'rgba(190,176,150,0.35)'; x.fillRect(530 + q() * 50, q() * 500, 3, 20 + q() * 60); }
  return immagine(c);
}

export function rivestimenti() {
  const c = foglio(1024), x = c.getContext('2d', { willReadFrequently: true }), n = 512;
  const a = rumore(n, 24, 4, 41), b = rumore(n, 90, 2, 42), d = rumore(n, 5, 5, 43);
// foglie: pennellate piccole a mazzetti, dalle scure in fondo alle chiare in cima
  x.fillStyle = '#4c4c44'; x.fillRect(0, 0, n, n);
  const q = creaCaso(47);
  x.save(); x.beginPath(); x.rect(0, 0, n, n); x.clip();
  for (let i = 0; i < 5200; i++) {
    const u = q() * n, w = q() * n, t = i / 5200, v = (70 + 150 * t) * (0.75 + 0.5 * a[(w | 0) * n + (u | 0)]) * (0.8 + q() * 0.35);
    x.fillStyle = `rgb(${v | 0},${v | 0},${(v * 0.86) | 0})`; x.beginPath(); x.ellipse(u, w, 5 + q() * 6, 2.4 + q() * 2.6, q() * 3.2, 0, 6.3); x.fill();
  }
  x.restore();
  x.drawImage(punti(n, n, (i, j, k) => {
    const coppo = Math.abs(Math.sin((i / n) * Math.PI * 22)), fila = (j % 24) / 24;
    // ogni coppo ha la sua cottura, qualcuno manca, e qua e là c'è il lichene
    const cx = Math.floor((i / n) * 22), cy = Math.floor(j / 24), cottura = Math.abs(Math.sin(cx * 127.1 + cy * 311.7) * 43758.5) % 1, manca = Math.abs(Math.sin(cx * 269.5 + cy * 183.3) * 24634.6) % 1 > 0.965;
    const v = (130 + 90 * coppo) * (0.72 + 0.28 * fila) * (0.72 + d[k] * 0.5) * (0.85 + b[k] * 0.3) * (0.8 + cottura * 0.38) * (manca ? 0.5 : 1);
    return misto([v, v * (1 - 0.04 * cottura), v * (1 - 0.07 * cottura)], [150, 150, 116], Math.min(0.5, Math.max(0, a[k] * 0.5 + d[k] * 0.6 - 0.6) * 1.6));
  }), n, 0);
  const muro = (i, j, k) => { const v = 205 + (d[k] - 0.5) * 70 + (b[k] - 0.5) * 30 - Math.max(0, j - 440) * 0.6;
    // intonaco caduto sul mattone, colature dall'alto, umidità dal basso
    const caduto = Math.min(0.5, Math.max(0, d[k] * 0.7 + a[k] * 0.3 - 0.68) * 8), cola = Math.max(0, b[i + n * 7] - 0.45) * Math.max(0, 1 - j / 400) * 100, umido = Math.max(0, j - 300 - a[i + n * 40] * 160) * 0.28;
    const q = v - cola - umido, corso = j % 12 < 2 || (i + (Math.floor(j / 12) % 2) * 12) % 24 < 2 ? 0.8 : 1;
    return misto([q, q * 0.99, q * 0.97], [165 * corso, 112 * corso, 88 * corso], caduto); };
  const liscio = punti(n, n, muro);
  x.drawImage(liscio, 0, n); x.drawImage(liscio, n, n);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const px = 42 + i * 120, py = n + 80 + j * 210;
    x.fillStyle = '#6d6a60'; x.fillRect(px - 6, py - 6, 68, 112);
    x.fillStyle = '#20262c'; x.fillRect(px, py, 56, 100);
    // persiane scolorite, qualcuna storta, qualcuna persa; sotto, la colatura
    const pende = ((i * 7 + j * 3) % 5) - 2;
    x.fillStyle = ['#55645a', '#5f6a58', '#6a6252', '#4f5f58'][(i + j) % 4]; x.fillRect(px - 24, py + pende, 20, 100); if ((i + j * 2) % 5) x.fillRect(px + 60, py - pende, 20, 100);
    const g = x.createLinearGradient(0, py + 100, 0, py + 190); g.addColorStop(0, 'rgba(50,44,36,0.22)'); g.addColorStop(1, 'rgba(50,44,36,0)'); x.fillStyle = g; x.fillRect(px - 4, py + 106, 64, 84);
  }
  return immagine(c);
}

// ---- Livree: la pelle degli aerei dipinta dall'alto, come su un modellino ----
// Ogni livrea copre da -L a +L in larghezza e lunghezza, col muso in alto (z negativo).
export class Livrea {
  constructor(lato, L, fondo, seme = 1) {
    this.n = lato; this.L = L; this.r = creaCaso(seme);
    this.c = foglio(lato); this.m = foglio(lato);        // colore; lucentezza (verde = ruvido, blu = metallo)
    this.x = this.c.getContext('2d', { willReadFrequently: true }); this.y = this.m.getContext('2d', { willReadFrequently: true });
    for (const t of [this.x, this.y]) { const k = lato / (2 * L); t.setTransform(k, 0, 0, k, lato / 2, lato / 2); t.lineJoin = 'round'; }
    this.area([[-L, -L], [L, -L], [L, L], [-L, L]], fondo);
  }
  // ruvido e metallo fra 0 e 1. specchia: ripete dall'altro lato
  area(p, colore, { ruvido = 0.42, metallo = 0.15, specchia = false } = {}) {
    for (const lato of specchia ? [1, -1] : [1]) for (const [t, tinta] of [[this.x, colore], [this.y, `rgb(0,${ruvido * 255 | 0},${metallo * 255 | 0})`]]) {
      t.fillStyle = tinta; t.beginPath();
      p.forEach(([a, b], i) => (i ? t.lineTo(a * lato, b) : t.moveTo(a * lato, b)));
      t.closePath(); t.fill();
    }
    return this;
  }
  righe(lista, { colore = 'rgba(20,24,30,0.55)', largo = 0.018, specchia = true } = {}) {
    const t = this.x;
    for (const lato of specchia ? [1, -1] : [1]) for (const [x1, z1, x2, z2] of lista) {
      for (const [scarto, tinta] of [[0, colore], [largo, 'rgba(255,255,255,0.22)']]) {
        t.strokeStyle = tinta; t.lineWidth = largo;
        t.beginPath(); t.moveTo(x1 * lato, z1 + scarto); t.lineTo(x2 * lato, z2 + scarto); t.stroke();
      }
    }
    return this;
  }
  rivetti(lista) {
    this.x.fillStyle = 'rgba(25,28,34,0.5)';
    for (const lato of [1, -1]) for (const [x1, z1, x2, z2] of lista) {
      const n = Math.floor(Math.hypot(x2 - x1, z2 - z1) / 0.07);
      for (let i = 0; i <= n; i++) this.x.fillRect((x1 + (x2 - x1) * i / n) * lato - 0.007, z1 + (z2 - z1) * i / n, 0.014, 0.014);
    }
    return this;
  }
  // colpi, fuliggine e vernice consumata
  usura(forza, fuliggine = []) {
    const { x, n, L, r } = this;
    for (const [fx, fz, largo, lungo] of fuliggine) {
      const g = x.createRadialGradient(fx, fz, 0, fx, fz, lungo);
      g.addColorStop(0, 'rgba(18,15,13,0.75)'); g.addColorStop(1, 'rgba(18,15,13,0)');
      x.save(); x.translate(fx, 0); x.scale(largo / lungo, 1); x.translate(-fx, 0);
      x.fillStyle = g; x.fillRect(fx - lungo, fz - lungo, lungo * 2, lungo * 2); x.restore();
    }
    const a = rumore(256, 6, 6, 51), velo = punti(256, 256, (i, j, k) => [34, 28, 20, Math.max(0, a[k] - 0.45) * 210 * forza]);
    x.drawImage(velo, -L, -L, 2 * L, 2 * L);
    for (let i = 0; i < 260 * forza; i++) {
      x.fillStyle = r() < 0.5 ? 'rgba(210,214,220,0.5)' : 'rgba(30,28,26,0.35)';
      x.fillRect((r() * 2 - 1) * L, (r() * 2 - 1) * L, 0.012 + r() * 0.02, 0.03 + r() * 0.12);
    }
    return this;
  }
  // Anni di volo senza lavaggi. macchie: aloni scuri [x, z, largo, lungo, forza]; colature: olio che l'aria tira verso la coda [x, z, lungo, largo];
  // rattoppi: lamiere ridipinte di un verde diverso; nude: bordi dove la vernice è saltata [x1, z1, x2, z2]
  sporca({ macchie = [], colature = [], rattoppi = 0, nude = [] }) {
    const { x, L, r } = this;
    for (let i = 0; i < rattoppi; i++) {
      const a = 0.7 + r() * 1.9, b = 0.5 + r() * 1.4, px = (r() * 2 - 1) * L * 0.95, pz = -5 + r() * 15;
      x.fillStyle = ['rgba(112,116,82,0.5)', 'rgba(52,54,38,0.55)', 'rgba(104,92,66,0.45)'][i % 3]; x.fillRect(px, pz, a, b);
      x.strokeStyle = 'rgba(20,20,14,0.5)'; x.lineWidth = 0.05; x.strokeRect(px, pz, a, b);
    }
    for (const [mx, mz, largo, lungo, forza] of macchie) {
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(14,12,10,${forza})`); g.addColorStop(0.45, `rgba(20,16,12,${forza * 0.6})`); g.addColorStop(1, 'rgba(24,20,14,0)');
      x.save(); x.translate(mx, mz); x.scale(largo, lungo); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
    }
    for (const [cx, cz, lungo, largo] of colature) for (let i = 0; i < 9; i++) {
      const px = cx + (r() - 0.5) * largo, l = lungo * (0.35 + r() * 0.65), w = 0.05 + r() * 0.14, g = x.createLinearGradient(0, cz, 0, cz + l);
      g.addColorStop(0, `rgba(${i % 3 ? '16,13,10' : '84,46,20'},${0.45 + r() * 0.35})`); g.addColorStop(1, 'rgba(20,16,10,0)');
      x.fillStyle = g; x.fillRect(px, cz, w, l);
    }
    for (const [x1, z1, x2, z2] of nude) for (let i = 0, n = Math.hypot(x2 - x1, z2 - z1) * 9; i < n; i++) {
      const t = r(), s = 0.05 + r() * r() * 0.3;
      x.fillStyle = r() < 0.7 ? 'rgba(176,180,172,0.8)' : 'rgba(96,58,32,0.7)';
      x.fillRect(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t + (r() - 0.3) * 0.35, s, s * (0.4 + r() * 0.6));
    }
    return this;
  }
  materiale(extra = {}) {
    const lucido = immagine(this.m, { colore: false });
    return new THREE.MeshStandardMaterial({ map: immagine(this.c), roughnessMap: lucido, metalnessMap: lucido, roughness: 1, metalness: 1, envMapIntensity: 1, ...extra });
  }
}

// Sporco per i pezzi senza livrea (torrette, piastre, tamburi): chiaro in mezzo, unto sui bordi, con graffi e colature. Moltiplica il colore.
export function unto() {
  const n = 256, a = rumore(n, 4, 6, 811), b = rumore(n, 16, 4, 812), r = creaCaso(813);
  const c = punti(n, n, (x, y, i) => {
    const bordo = Math.min(x, y, n - 1 - x, n - 1 - y) / n, v = 1 - 0.75 * Math.max(0, Math.min(1, (a[i] - 0.42) * 2.4)) - 0.35 * Math.max(0, b[i] - 0.5) - 0.4 * Math.max(0, 1 - bordo * 9), rug = Math.max(0, b[i] - 0.66) * 1.5;
    return [255 * Math.max(0.14, v + rug * 0.25), 255 * Math.max(0.13, v * 0.97 - rug * 0.15), 255 * Math.max(0.12, v * 0.92 - rug * 0.4)];
  }), t = c.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < 26; i++) { const x = r() * n, y = r() * n * 0.7, l = 20 + r() * 90, g = t.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(20,14,9,0.6)'); g.addColorStop(1, 'rgba(20,14,9,0)'); t.fillStyle = g; t.fillRect(x, y, 2 + r() * 6, l); }
  t.fillStyle = 'rgba(255,255,250,0.5)'; for (let i = 0; i < 60; i++) t.fillRect(r() * n, r() * n, 1 + r() * 9, 1);
  return immagine(c, { ripeti: true });
}

// Una manata di fuliggine su un vetro: densa in mezzo, sfrangiata, con gli schizzi attorno.
export function fuliggine() {
  const n = 256, a = rumore(n, 4, 6, 821), b = rumore(n, 24, 3, 822);
  return immagine(punti(n, n, (x, y, i) => {
    const d = Math.hypot(x / n - 0.5, y / n - 0.5) * 2, k = Math.max(0, 1 - d), velo = Math.max(0, Math.min(1, (k * 0.9 + a[i] * 1.1 + b[i] * 0.55 - 1.02) * 2.6)) * Math.min(1, k * 3), schizzi = b[i] > 0.7 && k > 0.03 ? 0.7 : 0;  // bordi netti e grumi: morbida sembrerebbe fumo
    return [22 + 14 * b[i], 18 + 11 * b[i], 15 + 8 * b[i], 255 * Math.max(velo * (0.45 + 0.55 * b[i]), schizzi * Math.min(1, k * 5))];
  }));
}

// ---- Cielo riflesso sul metallo ----
export function cieloRiflesso(renderer) {
  const c = foglio(64, 128), x = c.getContext('2d', { willReadFrequently: true }), g = x.createLinearGradient(0, 0, 0, 128);
  for (const [k, t] of [[0, '#4f86c6'], [0.3, '#8fb9e0'], [0.48, '#f3f1e6'], [0.52, '#a3a27e'], [1, '#55593a']]) g.addColorStop(k, t);
  x.fillStyle = g; x.fillRect(0, 0, 64, 128);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.MeshBasicMaterial({ map: immagine(c), side: THREE.BackSide })));
  const sole = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 12, 9) }));
  sole.position.set(-26, 30, -8);
  s.add(sole);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.02).texture;
  p.dispose();
  return t;
}

// ---- Nuvole e fumo ----
// Un batuffolo: bordi sfrangiati, lato del sole chiaro e pancia in ombra.
export function batuffolo(n, seme, morbido, minimo = 0.45) {
  const a = rumore(n, 4, 6, seme), b = rumore(n, 3, 3, seme + 1);
  const alto = (x, y) => {
    x = Math.max(0, Math.min(n - 1, x | 0)); y = Math.max(0, Math.min(n - 1, y | 0));
    const u = (x / n - 0.5) * 2, v = (y / n - 0.5) * 2, k = y * n + x;
    return Math.max(0, 1 - Math.hypot(u, v) * 1.12 + (a[k] - 0.5) * 1.25 + (b[k] - 0.5) * 0.5) * Math.min(1, (1 - Math.max(Math.abs(u), Math.abs(v))) * 5);
  };
  return punti(n, n, (x, y) => {
    const h = alto(x, y);
    if (h <= 0) return [255, 255, 255, 0];
    const p = n / 40, luce = (alto(x + p, y + p * 0.6) - alto(x - p, y - p * 0.6)) * 1.5;
    const v = Math.max(minimo, Math.min(1, 0.8 + (1 - minimo) * 0.2 + luce * (1.45 - minimo) + h * 0.12));
    return [255 * v, 255 * Math.min(1, v * 1.01), 255 * Math.min(1, v * 1.045), 255 * Math.min(1, h * morbido)];
  });
}

// Scia luminosa dei colpi: nucleo bianco e alone colorato.
export function traccia(colore) {
  const k = new THREE.Color(colore).convertLinearToSRGB();
  return immagine(punti(32, 128, (x, y) => {
    const u = Math.abs(x / 31 - 0.5) * 2, v = y / 127, lungo = Math.min(1, v * 9) * Math.pow(1 - v, 0.7);
    const nucleo = Math.max(0, 1 - u * 3.2) * lungo, alone = Math.pow(Math.max(0, 1 - u), 2) * lungo;
    return [255 * Math.min(1, k.r * alone + nucleo), 255 * Math.min(1, k.g * alone + nucleo), 255 * Math.min(1, k.b * alone + nucleo)];
  }));
}
export function globo() {
  return immagine(punti(64, 64, (x, y) => {
    const d = Math.hypot(x / 31.5 - 1, y / 31.5 - 1);
    if (d < 0.34) return [255, 250, 215, 255];
    if (d < 0.52) { const t = (d - 0.34) / 0.18; return [255, 250 - 130 * t, 215 - 190 * t, 255]; }
    return [255, 84, 18, 255 * Math.pow(Math.max(0, 1 - (d - 0.52) / 0.48), 1.8) * 0.85];
  }));
}
