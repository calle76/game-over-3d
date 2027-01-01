// CITTÀ: il centro storico di Ferrara sulla pianta vera (pianta.js). Case, strade, fossato. Il castello sta in castello.js.
// Zero = centro del tratto CITTA; z = -avanti.
import * as THREE from 'three';
import { Unione } from './modelli.js';
import { CASE, VIE, VERDE, FOSSATO } from './pianta.js';
import { CITTA, CASTELLO } from './livelli.js';
import { creaCaso } from './regole.js';
import { foglio, immagine, rumore, punti } from './pitture.js';
import { cubo, falda, chioma } from './terreno.js';

const CENTRO = CASTELLO.s - (CITTA.da + CITTA.a) / 2, LARGO = 176, LUNGO = CITTA.a - CITTA.da;
const coppie = (l) => Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2] / 10, l[i * 2 + 1] / 10 + CENTRO]);
// pezzi di rivestimenti(): 0 foglie, 1 coppi, 2 muro con finestre, 3 muro liscio
const cella = (n) => { const ou = n % 2 ? 0.5 : 0, ov = n < 2 ? 0.5 : 0; return (u, v) => [ou + 0.01 + 0.48 * u, ov + 0.01 + 0.48 * v]; };

function dipingiSuolo(grana) {
  const k = 8, c = foglio(LARGO * k, LUNGO * k), t = c.getContext('2d');
  t.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
  t.fillStyle = '#8f8778'; t.fillRect(-LARGO / 2, -LUNGO / 2, LARGO, LUNGO);
  const traccia = (p) => { t.beginPath(); p.forEach(([x, y], i) => (i ? t.lineTo(x, y) : t.moveTo(x, y))); };
  for (const g of VERDE) { traccia(coppie(g)); t.fillStyle = '#5f7243'; t.fill(); }
  t.lineCap = t.lineJoin = 'round';
  for (const [dl, tinta] of [[0.9, '#aaa08c'], [0, '#6f6c69']]) for (const [l, p] of VIE) { if (l < 2 && !dl) continue; traccia(coppie(p)); t.lineWidth = l + dl; t.strokeStyle = tinta; t.stroke(); }
  for (const [l, p] of VIE) if (l >= 4) { traccia(coppie(p)); t.lineWidth = 0.14; t.strokeStyle = '#d8d4c8'; t.setLineDash([1.2, 1.4]); t.stroke(); t.setLineDash([]); }
  for (const [, , g] of CASE) { traccia(coppie(g)); t.closePath(); t.lineWidth = 0.8; t.strokeStyle = 'rgba(40,34,28,0.45)'; t.stroke(); }  // ombra ai piedi delle case
  t.setTransform(1, 0, 0, 1, 0, 0);
  const r = rumore(256, 6, 5, 501);
  const sporco = punti(256, 256, (i, j, q) => { const v = r[q] > 0.5 ? 255 : 0; return [v, v, v, Math.abs(r[q] - 0.5) * 130]; });
  t.imageSmoothingEnabled = true; t.drawImage(sporco, 0, 0, c.width, c.height);
  const mat = new THREE.MeshLambertMaterial({ map: immagine(c) });
  mat.onBeforeCompile = (s) => {
    s.uniforms.grana = { value: grana };
    s.fragmentShader = 'uniform sampler2D grana;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 0.5 + 1.0 * texture2D(grana, vMapUv * vec2(18.0, 25.0)).r;');
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(LARGO, LUNGO).rotateX(-Math.PI / 2), mat);
  m.position.y = 0.03; m.receiveShadow = true;
  return m;
}

// Il rettangolo più stretto che contiene il contorno: se la casa lo riempie quasi tutto ha un tetto a due falde.
function rettangolo(p) {
  let meglio = null;
  p.forEach(([ax, ay], i) => {
    const [bx, by] = p[(i + 1) % p.length], a = Math.atan2(by - ay, bx - ax), c = Math.cos(a), s = Math.sin(a);
    const u = p.map(([x, y]) => x * c + y * s), v = p.map(([x, y]) => -x * s + y * c);
    const u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), area = (u1 - u0) * (v1 - v0);
    if (!meglio || area < meglio.area) meglio = { area, a, lu: u1 - u0, lv: v1 - v0, x: ((u0 + u1) * c - (v0 + v1) * s) / 2, y: ((u0 + u1) * s + (v0 + v1) * c) / 2 };
  });
  return meglio;
}

// La parte di un contorno che sta da un lato di una retta (n·p <= d).
function taglia(p, nx, ny, d) {
  const q = [];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d;
    if (da <= 0) q.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const k = da / (da - db); q.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
  });
  return q;
}
const contiene = (p, x, y) => { let si = false; p.forEach(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) si = !si; }); return si; };
const areaDi = (p) => (p.length < 3 ? 0 : THREE.ShapeUtils.area(p.map(([x, y]) => new THREE.Vector2(x, y))));

function costruisci() {
  const QUANTI = 6, LOTTO = 6.5, fette = Array.from({ length: QUANTI }, () => new Unione()), r = creaCaso(1385), scegli = (l) => l[Math.floor(r() * l.length)];
  const MURI = [0xd9a777, 0xc98a62, 0xe2c79c, 0xb9745a, 0xd2b48c, 0xc9785c, 0xe5d3b3], COPPI = [0xb77a5e, 0xa96d54, 0xc08a6c, 0x9c6450, 0xb08468, 0xa87860];
  function casa(p, h, muro, tetto, tipo) {
    const q = rettangolo(p), u = fette[Math.max(0, Math.min(QUANTI - 1, Math.floor((q.y + LUNGO / 2) / (LUNGO / QUANTI))))], pos = [], uv = [], m = cella(tipo ? 3 : 2);
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.2) return;
      pos.push(a[0], 0, -a[1], b[0], 0, -b[1], b[0], h, -b[1], a[0], 0, -a[1], b[0], h, -b[1], a[0], h, -a[1]);
      uv.push(...m(0, 0), ...m(1, 0), ...m(1, 1), ...m(0, 0), ...m(1, 1), ...m(0, 1));
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    u.aggiungi(g, muro);
    const sopra = cella(1), inY = q.lv >= q.lu, corto = inY ? q.lu : q.lv, lungo = inY ? q.lv : q.lu;
    if (Math.abs(areaDi(p)) / q.area > 0.8) {
      u.aggiungi(falda, tetto, { x: q.x, y: h, z: -q.y, sx: corto, sz: lungo, sy: Math.min(2, corto * 0.26), ry: q.a + (inY ? 0 : Math.PI / 2) }, (x, y, z, a, b) => sopra(a, b));
    } else {  // pianta irregolare: coperto di coppi basso
      const c = Math.cos(q.a), d = Math.sin(q.a), lato = Math.max(q.lu, q.lv, 6), stringi = (v) => Math.min(1, Math.max(0, v / lato + 0.5));
      u.aggiungi(new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)))), tetto, { y: h, rx: -Math.PI / 2 },
        (x, y, z) => { const ex = x - q.x, ey = -z - q.y; return sopra(stringi(ex * c + ey * d), stringi(-ex * d + ey * c)); });
    }
    if (r() < 0.4) u.aggiungi(cubo, 0x9a6a50, { x: p[0][0] * 0.5 + q.x * 0.5, y: h, z: -(p[0][1] * 0.5 + q.y * 0.5), sx: 0.4, sz: 0.5, sy: 1.6 }, (x, y, z, a, b) => cella(3)(a, b));
    return { q, u };
  }
  for (const [tipo, metri, contorno, ...buchi] of CASE) {
    let p = coppie(contorno);
    if (areaDi(p) < 0) p = p.reverse();
    const q = rettangolo(p), cortili = buchi.map(coppie);
    if (Math.min(q.lu, q.lv) < 1.6) continue;  // muretti
    // più basse del vero: il castello deve svettare, e sopra si vola
    const h = tipo === 2 ? 5 : Math.min(4.6, metri ? 1.4 + metri * 0.16 : 2.6 + r() * 1.5);
    if (tipo) {  // chiese: una navata sola, a tratti lungo l'asse
      const lungo = Math.max(q.lu, q.lv), corto = Math.min(q.lu, q.lv), a = q.lu >= q.lv ? q.a : q.a + Math.PI / 2, c = Math.cos(a), d = Math.sin(a), n = Math.max(1, Math.round(lungo / 7)), tetto = scegli(COPPI), m = q.x * c + q.y * d;
      let u = null;
      for (let i = 0; i < n; i++) { const da = m - lungo / 2 + i * lungo / n, k = taglia(taglia(p, c, d, da + lungo / n), -c, -d, -da); if (Math.abs(areaDi(k)) > 3) u = casa(k, h, 0xc98f72, tetto, tipo).u; }
      if (tipo === 2 && u) { const v = c > 0 ? -1 : 1; u.aggiungi(cubo, 0xe6dccb, { x: q.x + v * c * lungo / 2, z: -(q.y + v * d * lungo / 2), sx: 1, sz: corto, sy: h + 2.4, ry: a }, (x, y, z, e, f) => cella(3)(e, f)); }  // facciata di marmo, verso ovest
      continue;
    }
    // Sulla mappa un isolato è spesso un contorno solo: lo si divide in case, ognuna col suo tetto e il suo intonaco.
    const c = Math.cos(q.a), d = Math.sin(q.a), nu = Math.max(1, Math.round(q.lu / LOTTO)), nv = Math.max(1, Math.round(q.lv / LOTTO));
    const u0 = q.x * c + q.y * d - q.lu / 2, v0 = -q.x * d + q.y * c - q.lv / 2;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const ua = u0 + i * q.lu / nu, va = v0 + j * q.lv / nv;
      let k = taglia(taglia(p, c, d, ua + q.lu / nu), -c, -d, -ua);
      k = taglia(taglia(k, -d, c, va + q.lv / nv), d, -c, -va);
      if (Math.abs(areaDi(k)) < 3) continue;
      const mu = ua + q.lu / nu / 2, mv = va + q.lv / nv / 2, x = mu * c - mv * d, y = mu * d + mv * c;
      if (cortili.some((o) => contiene(o, x, y)) || (nu > 3 && nv > 3 && i % 3 === 1 && j % 3 === 1)) continue;  // cortili, anche quelli che la mappa non segna
      casa(k, h * (0.85 + r() * 0.3), scegli(MURI), scegli(COPPI), 0);
    }
  }
  // alberi nei giardini
  const chiome = [chioma(1, 1), chioma(2, 1)], foglie = cella(0);
  for (const g of VERDE) {
    const p = coppie(g), q = rettangolo(p);
    for (let n = Math.min(14, q.area / 14); n > 0; n--) {
      const x = q.x + (r() - 0.5) * q.lu * 0.7, y = q.y + (r() - 0.5) * q.lv * 0.7, h = 1.6 + r() * 1.4, k = r();
      fette[Math.max(0, Math.min(QUANTI - 1, Math.floor((y + LUNGO / 2) / (LUNGO / QUANTI))))].aggiungi(scegli(chiome), scegli([0x66774a, 0x596c42, 0x748150]), { x, y: h * 0.8, z: -y, sx: h, sy: h, sz: h, ry: k * 6 },
        (a, b, c) => foglie((((a * 0.17 + b * 0.11 + k) % 1) + 1) % 1, (((c * 0.17 - b * 0.13) % 1) + 1) % 1));
    }
  }
  return fette;
}

function fossato() {
  const [fuori, ...isole] = FOSSATO.map(coppie), v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));
  const forma = new THREE.Shape(v(fuori));
  for (const i of isole) forma.holes.push(new THREE.Path(v(i)));
  const g = new THREE.Group();
  const acqua = new THREE.Mesh(new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x35544c, roughness: 0.12, metalness: 0.4 }));
  acqua.position.y = 0.08; acqua.receiveShadow = true;
  const sponda = new Unione();
  fuori.forEach((a, i) => {
    const b = fuori[(i + 1) % fuori.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    sponda.aggiungi(cubo, 0xa86a50, { x: (a[0] + b[0]) / 2, z: -(a[1] + b[1]) / 2, sx: l + 0.3, sy: 0.9, sz: 0.5, ry: Math.atan2(b[1] - a[1], b[0] - a[0]) });
  });
  const muretto = new THREE.Mesh(sponda.geometria(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  muretto.castShadow = muretto.receiveShadow = true;
  g.add(acqua, muretto);
  return g;
}

export function creaCitta(scena, matRilievi, grana) {
  const g = new THREE.Group();
  g.add(dipingiSuolo(grana), fossato());
  costruisci().forEach((u, i, l) => {
    const m = new THREE.Mesh(u.geometria(), matRilievi);
    m.castShadow = m.receiveShadow = true;
    m.userData = { s: (i + 0.5) * LUNGO / l.length - LUNGO / 2, meta: LUNGO / l.length / 2 + 14 };
    g.add(m);
  });
  scena.add(g);
  return g;
}
