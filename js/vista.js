// VISTA: disegna lo stato del mondo con three.js. Non decide nulla della partita.
// Nel disegno: x a destra, y in alto, z = -f (avanti è verso il fondo).
import * as THREE from 'three';
import { creaUfo, creaCaccia, creaRaccolta } from './modelli.js';
import { creaTerreno, creaNuvole } from './terreno.js';
import { creaEffetti } from './effetti.js';
import { QUOTA_ALTA, QUOTA_BASSA } from './regole.js';

const INCLINAZIONE = (58 * Math.PI) / 180, SOPRA = 30, FOV = 40;
const OMBRA_LATO = 150;
export const QUALITA = ['bassa', 'media', 'alta'];

export function creaVista(tela, qualita = 'media') {
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: qualita !== 'bassa', powerPreference: 'high-performance' });
  const mappa = qualita === 'alta' ? 2048 : 1024;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qualita === 'alta' ? 2 : 1));
  renderer.shadowMap.enabled = qualita !== 'bassa';
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scena = new THREE.Scene();
  const foschia = new THREE.Color(0xc9dbe2);
  scena.background = foschia;
  scena.fog = new THREE.Fog(foschia, 70, 190);
  const camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 3, 240);

  scena.add(new THREE.HemisphereLight(0xd6ebff, 0x8a8a5c, 1.5));
  const sole = new THREE.DirectionalLight(0xfff0d0, 2.5);
  const contro = new THREE.DirectionalLight(0xbcd4ff, 0.6);
  contro.position.set(0.3, 0.8, 1);
  scena.add(sole, sole.target, contro);
  // Il sole sta di lato esatto: così l'ombra segue lo scorrimento a scatti interi e non tremola.
  if (renderer.shadowMap.enabled) {
    sole.castShadow = true;
    sole.shadow.mapSize.set(mappa, mappa);
    const c = sole.shadow.camera;
    c.left = c.bottom = -OMBRA_LATO / 2; c.right = c.top = OMBRA_LATO / 2; c.near = 10; c.far = 260;
    sole.shadow.bias = -0.0015; sole.shadow.normalBias = 0.12;
  }

  const terreno = creaTerreno(scena), nuvole = creaNuvole(scena), effetti = creaEffetti(scena);
  const ufo = creaUfo();
  scena.add(ufo.gruppo);

  // ---- Colpi: disegnati tutti insieme ----
  const MAX = 160;
  const colpi = (forma, colore, somma) => {
    const r = new THREE.InstancedMesh(forma, new THREE.MeshBasicMaterial(
      somma ? { color: colore, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false } : { color: colore }), MAX);
    r.frustumCulled = false; r.count = 0;
    scena.add(r);
    return r;
  };
  const lama = new THREE.OctahedronGeometry(1, 0).scale(0.13, 0.13, 1.0);
  const nostri = colpi(lama, 0xd8fff0), nostriAlone = colpi(lama.clone().scale(2.6, 2.6, 1.3), 0x21ff9a, true);
  const forti = colpi(lama.clone().scale(1.5, 1.5, 1.1), 0xffe0d8), fortiAlone = colpi(lama.clone().scale(3.6, 3.6, 1.4), 0xff3b2a, true);
  const loro = colpi(new THREE.IcosahedronGeometry(0.4, 1), 0xfff0b8), loroAlone = colpi(new THREE.IcosahedronGeometry(0.78, 1), 0xff5a1f, true);
  const m4 = new THREE.Matrix4(), giro = new THREE.Quaternion(), su = new THREE.Vector3(0, 1, 0), uno = new THREE.Vector3(1, 1, 1), dove = new THREE.Vector3();
  const disegnaColpi = (reti, lista) => {
    const n = Math.min(MAX, lista.length);
    for (let i = 0; i < n; i++) {
      const c = lista[i];
      m4.compose(dove.set(c.x, c.y, -c.f), giro.setFromAxisAngle(su, -Math.atan2(c.vx, c.vf)), uno);
      for (const r of reti) r.setMatrixAt(i, m4);
    }
    for (const r of reti) { r.count = n; r.instanceMatrix.needsUpdate = true; }
  };

  // ---- Oggetti legati alle cose del mondo ----
  const legati = new Map(), riserva = { caccia: [], riparazione: [], arma: [] };
  function oggettoPer(cosa) {
    let o = legati.get(cosa);
    if (!o) {
      o = riserva[cosa.tipo].pop() || (cosa.tipo === 'caccia' ? creaCaccia() : creaRaccolta(cosa.tipo));
      if (o.brucia) o.brucia(false);
      o.tipo = cosa.tipo;
      legati.set(cosa, o);
      scena.add(o.gruppo);
    }
    return o;
  }

  let tremito = 0, lampoScudo = 0, tempo = 0, pausaFumo = 0, rollio = 0, beccheggio = 0;
  const colore = new THREE.Color();

  function leggiEventi(m) {
    const u = m.ufo;
    for (const e of m.eventi) {
      if (e.tipo === 'abbattuto') { effetti.precipita(e); tremito = Math.max(tremito, 0.25); }
      else if (e.tipo === 'sparo') effetti.vampa(u.x, u.y, -u.f - 1.6, e.livello === 5 ? 0xff6a50 : 0x7dffc8);
      else if (e.tipo === 'colpito') {
        tremito = e.danno === 'nucleo' ? 1.6 : 0.8;
        if (e.danno === 'scudo') lampoScudo = 1;
        else if (e.danno === 'nucleo') effetti.esplosione(u.x, u.y, -u.f, 1.5);
        else effetti.scintille(u.x, u.y, -u.f, 0xffb36b);
      } else if (e.tipo === 'raccolta') effetti.scintille(u.x, u.y, -u.f, e.cosa === 'arma' ? 0xffd23c : 0x5dff9d);
    }
  }

  function disegnaUfo(m, dt) {
    const u = m.ufo;
    ufo.gruppo.visible = !m.finita && (u.invulnerabile <= 0 || Math.floor(tempo * 14) % 2 === 0 || u.invulnerabile > 2.4);
    ufo.gruppo.position.set(u.x, u.y + Math.sin(tempo * 2.2) * 0.12, -u.f);
    rollio += (-u.vx * 0.024 - rollio) * Math.min(1, dt * 9);
    const picchiata = u.passaggio ? Math.sin(u.passaggio.t * Math.PI) * (u.passaggio.a === 'bassa' ? -0.5 : 0.5) : 0;
    beccheggio += (-u.vf * 0.016 + picchiata - beccheggio) * Math.min(1, dt * 7);
    ufo.gruppo.rotation.set(beccheggio, 0, rollio);
    ufo.scafo.rotation.y += dt * 1.1;
    for (let i = 0; i < 12; i++) {
      const acceso = 0.25 + 0.75 * Math.max(0, Math.sin(tempo * 7 - (i / 12) * Math.PI * 4));
      ufo.luci.setColorAt(i, colore.set(u.danni.applicati.length > 3 ? 0xff4030 : 0xffd060).multiplyScalar(acceso));
    }
    ufo.luci.instanceColor.needsUpdate = true;
    lampoScudo = Math.max(0, lampoScudo - dt * 2);
    const integro = !u.danni.applicati.includes('scudo');
    ufo.scudo.material.opacity = lampoScudo * 0.6 + (integro ? 0.07 + 0.02 * Math.sin(tempo * 3) : 0);
    // più danni, più fumo
    pausaFumo -= dt;
    const danni = u.danni.applicati.length;
    if (danni >= 2 && pausaFumo <= 0 && !m.finita) { effetti.scia(u.x, u.y, -u.f + 1); pausaFumo = 0.3 / danni; }
  }

  function aggiorna(m, dt) {
    tempo += dt;
    const u = m.ufo;
    leggiEventi(m);
    terreno.aggiorna(m.scorrimento);
    nuvole.aggiorna(m.scorrimento, (u.y - QUOTA_BASSA) / (QUOTA_ALTA - QUOTA_BASSA));
    disegnaUfo(m, dt);

    const vivi = new Set([...m.nemici, ...m.raccolte]);
    for (const [cosa, o] of legati) {
      if (vivi.has(cosa)) continue;
      scena.remove(o.gruppo); riserva[o.tipo].push(o); legati.delete(cosa);
    }
    for (const cosa of vivi) {
      const o = oggettoPer(cosa), g = o.gruppo;
      g.position.set(cosa.x, cosa.y, -cosa.f);
      // chi è rimasto sopra di noi finirebbe davanti alla telecamera: non si disegna
      g.visible = cosa.y < u.y + 6;
      if (o.elica) {
        o.elica.rotation.z += dt * 40;
        g.rotation.z += (-cosa.vx * 0.06 - g.rotation.z) * Math.min(1, dt * 8);
        g.rotation.y = Math.atan2(cosa.vx, -cosa.vf) * 0.8;
      } else { o.pezzo.rotation.y += dt * 2.4; o.anello.scale.setScalar(1 + 0.12 * Math.sin(tempo * 6)); }
    }
    const normali = [], rossi = [];
    for (const c of m.colpi) if (c.y < u.y + 6) (c.danno > 1 ? rossi : normali).push(c);
    disegnaColpi([nostri, nostriAlone], normali);
    disegnaColpi([forti, fortiAlone], rossi);
    disegnaColpi([loro, loroAlone], m.colpiNemici.filter((c) => c.y < u.y + 6));
    effetti.aggiorna(dt);

    // ---- Telecamera e sole ----
    tremito = Math.max(0, tremito - dt * 2.6);
    const t = tremito * tremito * 0.55;
    camera.position.set(u.x * 0.3 + (Math.random() - 0.5) * t, u.y + SOPRA, (Math.random() - 0.5) * t);
    camera.rotation.set(-INCLINAZIONE, 0, -u.vx * 0.0011);
    const grana = OMBRA_LATO / mappa;
    const scatto = m.scorrimento % grana;
    sole.target.position.set(0, 0, -52 + scatto);
    sole.position.set(-75, 105, -52 + scatto);
  }

  function misura() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    effetti.scala(h * renderer.getPixelRatio(), FOV);
  }
  misura();
  window.addEventListener('resize', misura);

  return {
    aggiorna, effetti,
    disegna() { renderer.render(scena, camera); },
    info() {
      const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info');
      return { scheda: gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
        geometrie: renderer.info.memory.geometries, immagini: renderer.info.memory.textures, colpiNemici: loro.count,
        triangoli: renderer.info.render.triangles, chiamate: renderer.info.render.calls, qualita,
        disegno: `${renderer.domElement.width}x${renderer.domElement.height}` };
    },
  };
}
