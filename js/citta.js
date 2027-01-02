// CITTÀ: il centro storico di Ferrara sulla pianta vera (pianta.js). Case, strade, fossato. Il castello sta in castello.js.
// Zero = centro del tratto CITTA; z = -avanti.
import * as THREE from 'three';
import { Unione } from './modelli.js';
import { CASE, VIE, VERDE, FOSSATO } from './pianta.js';
import { CITTA, CASTELLO, SPIANATE, GRATTACIELI, ARCO, MURA } from './livelli.js';
import { creaCaso } from './regole.js';
import { foglio, immagine, rumore, punti, fronde } from './pitture.js';
import { cubo, falda, chioma, frondoso, strada } from './terreno.js';

const CENTRO = CASTELLO.s - (CITTA.da + CITTA.a) / 2, LARGO = 152, LUNGO = CITTA.a - CITTA.da;
const BORDO = 32, META = LUNGO / 2;  // BORDO: la periferia che sfuma nei campi, oltre il tratto CITTA
const coppie = (l) => Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2] / 10, l[i * 2 + 1] / 10 + CENTRO]);
// pezzi di rivestimenti(): 0 foglie, 1 coppi, 2 muro con finestre, 3 muro liscio
const cella = (n) => { const ou = n % 2 ? 0.5 : 0, ov = n < 2 ? 0.5 : 0; return (u, v) => [ou + 0.01 + 0.48 * u, ov + 0.01 + 0.48 * v]; };

const traccia = (t, p) => { t.beginPath(); p.forEach(([x, y], i) => (i ? t.lineTo(x, y) : t.moveTo(x, y))); };
// La strada di campagna entra in città e raggiunge la via più vicina.
function raccordi() {
  return [-1, 1].map((v) => {
    const x = strada(v < 0 ? CITTA.da : CITTA.a), y = v * (META + 1);
    let meglio = null;
    for (const [l, p] of VIE) if (l >= 3) {
      const q = coppie(p);
      for (let i = 1; i < q.length; i++) for (let k = 0; k <= 1; k += 0.1) {
        const a = q[i - 1][0] + (q[i][0] - q[i - 1][0]) * k, b = q[i - 1][1] + (q[i][1] - q[i - 1][1]) * k, d = Math.hypot(a - x, b - y);
        if (v * b < META - 2 && (!meglio || d < meglio.d)) meglio = { d, a, b };
      }
    }
    const fuori = [26, 20, 14, 8, 3].map((d) => [strada((CITTA.da + CITTA.a) / 2 + v * (META + d)), v * (META + d)]);
    return [3, ...fuori, [x, y - v * 4], [meglio.a, meglio.b]];
  });
}
// La linea di viale Cavour e della Giovecca, per i mezzi: x a ogni s della rotta, dentro TRATTO.
export const TRATTO = { da: 752, a: 1143 };
const linea = VIE.filter(([l]) => l > 6).flatMap(([, p]) => coppie(p)).map(([x, y]) => [x, y + (CITTA.da + CITTA.a) / 2]).filter(([x, s]) => s < 1144.5 && (s > 751 || Math.abs(x) < 1)).sort((a, b) => a[1] - b[1]);
export const PASSEGGIO = { da: 756, a: 962 };  // dove i marciapiedi sono larghi: dopo, le case arrivano a ridosso della strada
export const PIAZZA = { x: 0, s: 1009, lx: 17, ls: 15, quanti: 12 };  // lo slargo davanti al castello
export function viale(s) {
  let i = 1;
  while (i < linea.length - 1 && linea[i][1] < s) i++;
  const [x0, s0] = linea[i - 1], [x1, s1] = linea[i];
  return s1 - s0 < 0.01 ? x1 : x0 + (x1 - x0) * Math.max(0, Math.min(1, (s - s0) / (s1 - s0)));
}
// Sfuma un foglio verso i due bordi: pieno fino a 'pieno', sparito a 'fine', con il margine frastagliato.
function sfuma(c, k, pieno, fine, r) {
  const t = c.getContext('2d', { willReadFrequently: true }), a = 352, b = Math.round(a * c.height / c.width);
  const m = punti(a, b, (i, j) => {
    const y = Math.abs(j / b - 0.5) * (c.height / k), n = r[(j * 2 % 256) * 256 + (i * 2 % 256)] - 0.5;
    return [0, 0, 0, 255 * Math.max(0, Math.min(1, (fine - y + n * 26) / (fine - pieno)))];
  });
  t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'destination-in'; t.imageSmoothingEnabled = true;
  t.drawImage(m, 0, 0, c.width, c.height); t.globalCompositeOperation = 'source-over';
  m.width = m.height = 0;
}

function dipingiSuolo(grana) {
  const k = 7, L = LUNGO + BORDO * 2, c = foglio(LARGO * k, L * k), t = c.getContext('2d', { willReadFrequently: true }), r = rumore(256, 6, 5, 501);
  const assi = (q) => q.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
  assi(t);
  t.fillStyle = '#8f8778'; t.fillRect(-LARGO / 2, -L / 2, LARGO, L);
  // in periferia orti e cortili al posto del selciato
  const q = creaCaso(44);
  for (let n = 0; n < 420; n++) {
    const y = (q() < 0.5 ? -1 : 1) * (META + BORDO - q() * q() * 62), l = 4 + q() * 8;
    t.fillStyle = ['rgba(98,116,66,0.85)', 'rgba(122,126,80,0.85)', 'rgba(150,138,104,0.7)', 'rgba(84,104,58,0.85)'][n % 4];
    t.save(); t.translate((q() - 0.5) * LARGO, y); t.rotate(0.45 + (q() - 0.5) * 0.3); t.fillRect(-l / 2, -l / 2, l, l * 0.7); t.restore();
  }
  for (const g of VERDE) { traccia(t, coppie(g)); t.fillStyle = '#5f7243'; t.fill(); }
  sfuma(c, k, META - 2, META + 12, r);
  // le strade vanno più in là del selciato, poi spariscono anche loro
  const c2 = foglio(c.width, c.height), t2 = c2.getContext('2d', { willReadFrequently: true });
  assi(t2); t2.lineCap = t2.lineJoin = 'round';
  const vie = [...VIE.map(([l, p]) => [l, coppie(p)]), ...raccordi().map(([l, ...p]) => [l, p])];
  for (const [dl, tinta] of [[0.9, '#aaa08c'], [0, '#6f6c69']]) for (const [l, p] of vie) { if (l < 2 && !dl) continue; traccia(t2, p); t2.lineWidth = l + dl; t2.strokeStyle = tinta; t2.stroke(); }
  for (const [l, p] of vie) if (l >= 4) { traccia(t2, p); t2.lineWidth = 0.14; t2.strokeStyle = '#d8d4c8'; t2.setLineDash([1.2, 1.4]); t2.stroke(); t2.setLineDash([]); }
  for (const [, , g] of CASE) { traccia(t2, coppie(g)); t2.closePath(); t2.lineWidth = 0.8; t2.strokeStyle = 'rgba(40,34,28,0.45)'; t2.stroke(); }  // ombra ai piedi delle case
  sfuma(c2, k, META + 12, META + BORDO - 6, r);
  t.setTransform(1, 0, 0, 1, 0, 0); t.drawImage(c2, 0, 0);
  c2.width = c2.height = 0;  // il foglio d'appoggio occupa la memoria della scheda e rallenta tutto il livello: via subito
  const sporco = punti(256, 256, (i, j, q) => { const v = r[q] > 0.5 ? 255 : 0; return [v, v, v, Math.abs(r[q] - 0.5) * 130]; });
  t.imageSmoothingEnabled = true; t.globalCompositeOperation = 'source-atop'; t.drawImage(sporco, 0, 0, c.width, c.height);
  const mat = new THREE.MeshLambertMaterial({ map: immagine(c), transparent: true, depthWrite: false });
  mat.onBeforeCompile = (s) => {
    s.uniforms.grana = { value: grana };
    s.fragmentShader = 'uniform sampler2D grana;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 0.5 + 1.0 * texture2D(grana, vMapUv * vec2(18.0, 31.0)).r;');
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(LARGO, L).rotateX(-Math.PI / 2), mat);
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

// C'è una casa della città vicino a questo punto della rotta? La campagna le lascia il posto.
export function inPeriferia(x, s, margine) {
  const y = s - (CITTA.da + CITTA.a) / 2;
  if (Math.abs(y) < META - 4 || Math.abs(y) > META + 40) return false;
  return CASE.some(([, , g]) => { const p = coppie(g); return contiene(p, x, y) || p.some(([a, b]) => Math.hypot(a - x, b - y) < margine); });
}

function costruisci() {
  const QUANTI = 13, LOTTO = 6.5, fette = Array.from({ length: QUANTI }, () => new Unione()), voci = fette.map(() => []), r = creaCaso(1385), scegli = (l) => l[Math.floor(r() * l.length)];
  const MURI = [0xd9a777, 0xc98a62, 0xe2c79c, 0xb9745a, 0xd2b48c, 0xc9785c, 0xe5d3b3], COPPI = [0xb9785a, 0x935c48, 0xc28e72, 0x80503f, 0xac7a62, 0x9e6850];
  const fetta = (y) => Math.max(0, Math.min(QUANTI - 1, Math.floor((y + LUNGO / 2) / (LUNGO / QUANTI))));
  function casa(p, h, muro, tetto, tipo) {
    const q = rettangolo(p), u = fette[fetta(q.y)], da = u.pos.length / 3, pos = [], uv = [], m = cella(tipo ? 3 : 2);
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
    if (tipo !== 2) voci[fetta(q.y)].push({ tipo: 'casa', x: q.x, z: -q.y, r: Math.min(q.lu, q.lv) * 0.6, h: h + 1, da, a: u.pos.length / 3 });  // la cattedrale non crolla
    return { q, u };
  }
  for (const [tipo, metri, contorno, ...buchi] of CASE) {
    let p = coppie(contorno);
    if (areaDi(p) < 0) p = p.reverse();
    const q = rettangolo(p), cortili = buchi.map(coppie);
    if (Math.min(q.lu, q.lv) < 1.6) continue;  // muretti
    if (Math.abs(q.x) < 20 && Math.abs(q.y + (CITTA.da + CITTA.a) / 2 - GRATTACIELI) < 30) continue;  // in mezzo ai grattacieli si vola
    // più basse del vero: il castello deve svettare, e sopra si vola
    const h = tipo === 2 ? 5 : Math.min(6.2, metri ? 1.6 + metri * 0.22 : 3.4 + r() * 2);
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
      if (Math.abs(x) < 27 && CENTRO - y > 30 && CENTRO - y < 72) continue;  // qui si ferma la navicella per l'assalto: slargo libero davanti al castello
      casa(k, h * (0.85 + r() * 0.3), scegli(MURI), scegli(COPPI), 0);
    }
  }
  // alberi del viale e dei giardini: si vedono da vicino, stanno in forme a parte con la loro stoffa traforata
  const TRATTI = 3, belli = Array.from({ length: TRATTI }, () => ({ u: new Unione(), voci: [] })), frondosi = [1, 2, 3, 4].map(frondoso);
  function alberoBello(x, y, h, k) {
    const q = belli[Math.max(0, Math.min(TRATTI - 1, Math.floor((y + LUNGO / 2) / (LUNGO / TRATTI))))], da = q.u.pos.length / 3;
    q.u.aggiungi(scegli(frondosi), scegli([0x858b68, 0x788060, 0x8f916e, 0x96906c, 0x6e775a]), { x, y: h * (0.9 + k * 0.28) - 0.05, z: -y, sx: h * (1.06 - k * 0.24), sy: h * (0.9 + k * 0.28), sz: h * (0.86 + ((k * 7) % 1) * 0.24), ry: k * 6 });
    q.voci.push({ tipo: 'albero', x, z: -y, r: h * 0.8, h: h * 1.5, da, a: q.u.pos.length / 3 });
  }
  // alberi di periferia
  const chiome = [1, 2, 3, 8, 9].map((n) => chioma(n, 1)), foglie = cella(0);
  function albero(x, y, h, k) {
    const n = fetta(y), u = fette[n], da = u.pos.length / 3;
    u.aggiungi(scegli(chiome), scegli([0x66774a, 0x596c42, 0x748150, 0x7d7f52, 0x52633e]), { x, y: h * 0.9, z: -y, sx: h, sy: h, sz: h, ry: k * 6 },
      (a, b, c, e, f) => foglie(e, f));
    voci[n].push({ tipo: 'albero', x, z: -y, r: h * 0.8, h: h * 1.5, da, a: u.pos.length / 3 });
  }
  for (const g of VERDE) {
    const p = coppie(g), q = rettangolo(p);
    for (let n = Math.min(14, q.area / 14); n > 0; n--) {
      const x = q.x + (r() - 0.5) * q.lu * 0.7, y = q.y + (r() - 0.5) * q.lv * 0.7, h = 1.6 + r() * 1.4, k = r();
      alberoBello(x, y, h, k);
    }
  }
  // viale Cavour e la Giovecca sono alberati: una fila per lato, lungo la strada vera
  for (const [l, p] of VIE) if (l > 6) {
    const q = coppie(p);
    for (let i = 1; i < q.length; i++) {
      const [ax, ay] = q[i - 1], [bx, by] = q[i], d = Math.hypot(bx - ax, by - ay), nx = (by - ay) / d, ny = (ax - bx) / d;
      for (let k = 3; k < d; k += 8.5) for (const v of [-1, 1]) {
        const x = ax + (bx - ax) * k / d + nx * v * 6.3, y = ay + (by - ay) * k / d + ny * v * 6.3, s = y + (CITTA.da + CITTA.a) / 2;
        if (Math.abs(s - GRATTACIELI) < 14 || Math.abs(s - ARCO) < 6 || Math.abs(s - MURA) < 9 || Math.abs(y) > META - 4 || CASE.some(([, , g]) => contiene(coppie(g), x, y))) continue;
        alberoBello(x, y, 1.9 + r() * 0.6, r());
      }
    }
  }
  // periferia: casette e alberi sempre più radi, dove non ci sono già case o strade
  const vie = VIE.map(([l, p]) => [l, coppie(p)]), lontano = (x, y, d) => vie.every(([l, p]) => p.every(([a, b], i) => {
    if (!i) return true;
    const [e, f] = p[i - 1], n = (a - e) ** 2 + (b - f) ** 2, t = n ? Math.max(0, Math.min(1, ((x - e) * (a - e) + (y - f) * (b - f)) / n)) : 0;
    return Math.hypot(e + (a - e) * t - x, f + (b - f) * t - y) > d + l / 2;
  }));
  const messe = [];
  for (let n = 0; n < 300; n++) {
    const v = r() < 0.5 ? -1 : 1, x = (r() - 0.5) * 120, d = r() * r() * 30, y = v * (META - 6 + d), s = (CITTA.da + CITTA.a) / 2 + y, k = r();
    if (inPeriferia(x, s, 5) || !lontano(x, y, 2.6) || Math.abs(x - strada(s)) < 5 || messe.some(([a, b]) => Math.hypot(a - x, b - y) < 5)) continue;
    if (d > 6 && SPIANATE.some((q) => Math.abs(((s % 480) + 480) % 480 - q.s) < q.lungo)) continue;
    messe.push([x, y]);
    if (k < 0.6 && d < 7) {
      const a = 0.45 + (r() - 0.5) * 0.3, c = Math.cos(a), e = Math.sin(a), lx = 1.5 + r() * 0.8, ly = 1.3 + r() * 0.6;
      casa([[-lx, -ly], [lx, -ly], [lx, ly], [-lx, ly]].map(([p, q]) => [x + p * c - q * e, y + p * e + q * c]), 1.7 + r() * 0.9, scegli(MURI), scegli(COPPI), 0);
    } else albero(x, y, 1.1 + r() * 1.3, k);
  }
  return { fette, voci, belli };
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

// I due grattacieli all'imbocco di viale Cavour: più bassi del vero, perché in quota alta ci si vola sopra.
function grattacieli() {
  const c = foglio(512, 1024), t = c.getContext('2d', { willReadFrequently: true }), q = creaCaso(3), u = new Unione(), tetti = new Unione(), g = new THREE.Group();
  t.fillStyle = '#c9b797'; t.fillRect(0, 0, 512, 1024);
  for (let p = 0; p < 22; p++) {
    const y = p * 46.5;
    t.fillStyle = '#e6dcc8'; t.fillRect(0, y, 512, 7); t.fillStyle = 'rgba(0,0,0,.25)'; t.fillRect(0, y + 7, 512, 5);
    for (let i = 0; i < 9; i++) {
      const x = 12 + i * 56, balcone = i % 3 === 1;
      t.fillStyle = balcone ? '#8d7d66' : '#b9a684'; t.fillRect(x - 4, y + 12, 48, 34);
      t.fillStyle = q() < 0.3 ? '#7d8f9a' : q() < 0.5 ? '#39444c' : '#8c6a4a';
      for (const d of [4, 22]) t.fillRect(x + d, y + 14, 14, balcone ? 32 : 22);
      if (balcone) { t.fillStyle = '#d8ccb4'; t.fillRect(x - 6, y + 32, 52, 12); }
    }
  }
  for (const v of [-1, 1]) {
    u.aggiungi(cubo, 0xffffff, { x: v * 15, sx: 11, sy: 29, sz: 17 }).aggiungi(cubo, 0xffffff, { x: v * 18.5, sx: 18, sy: 4, sz: 24 }, (x, y, z, a, b) => [a, b * 0.14]);
    tetti.aggiungi(cubo, 0x9a948a, { x: v * 15, y: 29, sx: 12.2, sy: 0.5, sz: 18.2 }).aggiungi(cubo, 0x8b867c, { x: v * 15, y: 29.5, z: 3, sx: 5, sy: 1.8, sz: 6 }).aggiungi(cubo, 0x8b867c, { x: v * 18.5, y: 4, sx: 18.4, sy: 0.3, sz: 24.4 }).aggiungi(cubo, 0xb04030, { x: v * 15, y: 31.3, z: 3, sx: 0.2, sy: 1.5, sz: 0.2 });
  }
  for (const [q2, m] of [[u, new THREE.MeshLambertMaterial({ map: immagine(c), vertexColors: true })], [tetti, new THREE.MeshLambertMaterial({ vertexColors: true })]]) { const r = new THREE.Mesh(q2.geometria(), m); r.castShadow = r.receiveShadow = true; g.add(r); }
  g.position.z = (CITTA.da + CITTA.a) / 2 - GRATTACIELI;
  return g;
}

// In fondo alla Giovecca: l'arco a tre luci e le mura, col terrapieno erboso e gli alberi sopra.
function mura(mat) {
  const pieno = cella(3), prato = cella(0), muro = (x, y, z, a, b) => pieno(a, b), u = new Unione(), g = new THREE.Group(), r = creaCaso(77), mezzo = (CITTA.da + CITTA.a) / 2, arco = mezzo - ARCO, z = mezzo - MURA;
  for (const [x, l] of [[-6.6, 2], [-3.1, 1.5], [3.1, 1.5], [6.6, 2]]) u.aggiungi(cubo, 0xb87258, { x, z: arco, sx: l, sy: 4.4, sz: 2 }, muro).aggiungi(cubo, 0xe2d6c2, { x, z: arco, sx: l + 0.3, sy: 0.5, sz: 2.3 }, muro);
  u.aggiungi(cubo, 0xb87258, { y: 4.4, z: arco, sx: 15.2, sy: 1, sz: 2 }, muro).aggiungi(cubo, 0xe2d6c2, { y: 5.4, z: arco, sx: 15.8, sy: 0.35, sz: 2.5 }, muro).aggiungi(cubo, 0xb87258, { y: 5.7, z: arco, sx: 6, sy: 0.9, sz: 1.8 }, muro).aggiungi(cubo, 0xe2d6c2, { y: 6.6, z: arco, sx: 6.5, sy: 0.25, sz: 2.2 }, muro);
  for (const v of [-1, 1]) {
    for (let x = 7; x < 74; x += 7) {
      const d = Math.pow(x / 74, 2) * 5;  // le mura piegano appena verso la campagna
      u.aggiungi(cubo, [0xa8644a, 0xb06d50, 0x9c5c46][Math.floor(r() * 3)], { x: v * (x + 3.5), z: z + d, sx: 7.1, sy: 2.7, sz: 1.2, ry: -v * x * 0.0018 }, muro).aggiungi(cubo, 0xd8c8ae, { x: v * (x + 3.5), y: 2.7, z: z + d, sx: 7.1, sy: 0.2, sz: 1.5, ry: -v * x * 0.0018 }, muro);
      u.aggiungi(falda, 0x7d8c5a, { x: v * (x + 3.5), z: z + d + 4, sx: 8, sz: 7.3, sy: 2.5, ry: Math.PI / 2 }, (a, b, c) => prato((((a * 0.13) % 1) + 1) % 1, (((c * 0.13) % 1) + 1) % 1));
      if (r() < 0.75) { const h = 1.3 + r() * 0.8; u.aggiungi(chioma(1 + Math.floor(r() * 2), 1), 0x667a48, { x: v * (x + 2 + r() * 3), y: 1.6 + h * 0.8, z: z + d + 4, sx: h, sy: h, sz: h, ry: r() * 6 }, (a, b, c) => prato((((a * 0.17 + b * 0.11) % 1) + 1) % 1, (((c * 0.17 - b * 0.13) % 1) + 1) % 1)); }
    }
    u.aggiungi(cubo, 0x9c5c46, { x: v * 7.4, z: z + 1.5, sx: 1.6, sy: 3.6, sz: 4.5 }, muro).aggiungi(cubo, 0xd8c8ae, { x: v * 7.4, y: 3.6, z: z + 1.5, sx: 2, sy: 0.3, sz: 5 }, muro);
  }
  const m = new THREE.Mesh(u.geometria(), mat);
  m.castShadow = m.receiveShadow = true; g.add(m);
  return g;
}

export function creaCitta(scena, matRilievi, grana, rovine) {
  const g = new THREE.Group();
  const torri = grattacieli(), cinta = mura(matRilievi);
  torri.userData = { s: GRATTACIELI - (CITTA.da + CITTA.a) / 2, meta: 14 }; cinta.userData = { s: ARCO - (CITTA.da + CITTA.a) / 2 + 12, meta: 24 };
  g.add(dipingiSuolo(grana), fossato(), torri, cinta);
  const { fette, voci, belli } = costruisci();
  // solo le foglie rivolte verso chi guarda: quelle dietro la chioma non si vedono e costavano 1 ms. Senza invecchia(), già dipinte sporche
  const matFronde = new THREE.MeshLambertMaterial({ vertexColors: true, map: fronde(), alphaTest: 0.42, shadowSide: THREE.DoubleSide });
  matFronde.userData.vecchio = true;
  belli.forEach((q, i) => {
    const m = new THREE.Mesh(q.u.geometria(), matFronde), l = LUNGO / belli.length;
    m.castShadow = m.receiveShadow = true; m.userData = { s: (i + 0.5) * l - LUNGO / 2, meta: l / 2 + 8 };
    g.add(m); rovine.aggiungi(m, q.voci, g);
  });
  fette.forEach((u, i, l) => {
    const m = new THREE.Mesh(u.geometria(), matRilievi);
    m.castShadow = m.receiveShadow = true;
    m.userData = { s: (i + 0.5) * LUNGO / l.length - LUNGO / 2, meta: LUNGO / l.length / 2 + (i % (l.length - 1) ? 14 : BORDO + 6) };
    g.add(m);
    rovine.aggiungi(m, voci[i], g);
  });
  g.userData.tronchi = belli.flatMap((q) => q.voci.map((v) => ({ x: v.x, s: (CITTA.da + CITTA.a) / 2 - v.z })));
  scena.add(g);
  return g;
}
