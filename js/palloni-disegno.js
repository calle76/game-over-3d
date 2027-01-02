// Come si disegnano i palloni di sbarramento: involucri, cavi e argani, tutti insieme in quattro passate.
import * as THREE from 'three';
import { Unione, fusoliera, ala } from './modelli.js';
import { PALLONE as P, QUOTA_ALTA, QUOTA_BASSA } from './regole.js';

const MAX = 12;

function involucro() {
  const u = new Unione(), TELA = 0xb9bdbb, LATI = 12;
  // gli spicchi di tela cucita si alternano chiari e scuri
  const spicchi = (g) => { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.fill(i % LATI % 2 ? 0.8 : 1, i * 3, i * 3 + 3); return g.setAttribute('color', new THREE.BufferAttribute(c, 3)); };
  u.aggiungi(spicchi(fusoliera([[-5, 0.05, 0.05], [-4.6, 0.9, 0.9], [-3.6, 1.75, 1.75], [-1.6, 2.38, 2.38], [0.6, 2.25, 2.25], [2.8, 1.5, 1.5], [5.1, 0.1, 0.1]], LATI, 2)), TELA);
  // le tre pinne gonfie in coda; il bordo rosso solo dove si vede, non sotto
  for (const rz of [0, Math.PI, -Math.PI / 2]) {
    u.aggiungi(ala([[0.6, 2.2, 5.4, 0.75], [1.9, 2.7, 6, 0.7], [2.9, 3.6, 6.1, 0.5]], 1), 0xa7aba9, { rz });
    if (rz >= 0) u.aggiungi(ala([[2.55, 3.3, 6.15, 0.57], [3.15, 3.9, 6.1, 0.35]], 1), 0xa8281c, { rz });
  }
  return u.geometria();
}
// Un pezzo di cavo, a grandezza vera: le boe lo fanno vedere, quelle rosse stanno dove passa la navicella.
function cavo(da, a, boe) {
  const u = new Unione();
  u.aggiungi(new THREE.CylinderGeometry(0.1, 0.12, a - da, 4, 1, true), 0x17191b, { y: (a + da) / 2 });
  for (const y of boe) { const rossa = y === QUOTA_ALTA || y === QUOTA_BASSA; u.aggiungi(new THREE.SphereGeometry(rossa ? 0.55 : 0.34, rossa ? 7 : 5, rossa ? 5 : 3), rossa ? 0xe02a18 : 0xf2eee2, { y }); }
  return u.geometria();
}
function argano() {
  const u = new Unione();
  u.aggiungi(new THREE.BoxGeometry(2.2, 0.9, 4.2), 0x566042, { y: 0.9 }).aggiungi(new THREE.BoxGeometry(2, 1.1, 1.2), 0x48513a, { y: 1.7, z: -1.4 })
    .aggiungi(new THREE.CylinderGeometry(0.7, 0.7, 1.5, 10), 0x2c2e30, { y: 1.7, z: 0.6, rz: Math.PI / 2 });
  return u.geometria();
}

export function creaPalloniDisegno(scena) {
  const rete = (forma, mat, ombra) => { const r = new THREE.InstancedMesh(forma, mat, MAX); r.frustumCulled = false; r.castShadow = ombra; r.count = 0; scena.add(r); return r; };
  const corpi = rete(involucro(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.5 }), true);
  // la metà alta del cavo è a parte: chi vola basso non la vede, se no la boa rossa di lassù inganna
  const opaco = new THREE.MeshLambertMaterial({ vertexColors: true }), cavi = rete(cavo(0, 21, [8, 14, 20]), opaco, false), caviAlti = rete(cavo(21, P.alto - 2, [27, 34]), opaco, false);
  // Da bassi il pallone è fuori dalla vista: se ne vede la macchia d'ombra a terra, proprio sotto, attorno al cavo. (Quella del sole cadrebbe fuori dallo schermo)
  const macchia = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2).toNonIndexed(), ombre = rete(macchia, new THREE.MeshBasicMaterial({ color: 0x0a0e14, transparent: true, opacity: 0.42, depthWrite: false }), false); ombre.renderOrder = 1;
  const argani = rete(argano(), opaco, false);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), dove = new THREE.Vector3(), mis = new THREE.Vector3(), tinta = new THREE.Color(), uno = new THREE.Vector3(1, 1, 1);
  corpi.setColorAt(0, tinta.set(0xffffff));

  return {
    aggiorna(m, dt, tempo, effetti, dallAlto) {
      let nc = 0, nk = 0, na = 0, no = 0;
      for (const p of m.palloni) {
        if (p.f > 125 || p.f < -8 || na >= MAX) continue;
        const z = -p.f, x = p.x + p.vento, brucia = p.stato === 'brucia', k = p.stato ? p.da : 0;
        argani.setMatrixAt(na++, m4.makeTranslation(p.x, 0, z));
        // il cavo pende col vento; spezzato o senza pallone cade a terra
        const resta = Math.max(0, 1 - k * 1.7);
        if (resta) { m4.makeScale(1, resta, 1).setPosition(p.x, 0, z); m4.elements[4] = p.vento / P.alto * resta; cavi.setMatrixAt(nk, m4); caviAlti.setMatrixAt(nk++, m4); }
        if (!dallAlto && !p.stato) ombre.setMatrixAt(no++, m4.makeScale(2.6, 1, 5.4).setPosition(x, 0.16, z));
        if (!dallAlto) continue;  // chi vola basso non ce l'ha davanti agli occhi
        const dondola = Math.sin(tempo * 0.8 + p.id * 2) * 0.06;
        if (brucia) {
          // l'idrogeno brucia in un attimo: la coda cede, l'involucro si affloscia e cade
          const vuoto = Math.max(0.12, 1 - k * 0.55), y = P.alto - 1.5 * k - 5.5 * k * k;
          if (k > 2.2) continue;
          if (Math.random() < 0.85) effetti.rogo(x, y, z + (1.5 - k * 2.4) * 2, 1 - k * 0.3);
          e.set(-0.5 * k, 0.12, dondola + k * 0.35); mis.set(vuoto, vuoto * 0.9, 0.55 + 0.45 * vuoto);
          tinta.setRGB(1, 1, 1).lerp(nero, Math.min(1, k * 0.9));
          corpi.setColorAt(nc, tinta); corpi.setMatrixAt(nc++, m4.compose(dove.set(x, y, z), q.setFromEuler(e), mis));
        } else {
          // libero dal cavo se ne va nel vento, impennato
          const via = p.stato ? k : 0;
          if (via > 3.5) continue;
          e.set(0.06 + via * 0.12, 0.12 + dondola + via * 0.5, dondola);
          corpi.setColorAt(nc, tinta.setRGB(1, 1, 1));
          corpi.setMatrixAt(nc++, m4.compose(dove.set(x + 7 * via * via * Math.sign(x || 1), P.alto + 2.5 * via, z), q.setFromEuler(e), uno));
        }
      }
      for (const [r, n] of [[corpi, nc], [cavi, nk], [caviAlti, dallAlto ? nk : 0], [argani, na], [ombre, no]]) { r.count = n; r.visible = n > 0; if (n) r.instanceMatrix.needsUpdate = true; }
      if (nc) corpi.instanceColor.needsUpdate = true;
    },
  };
}
const nero = new THREE.Color(0x1a0f0a);
