// VISTA: disegna lo stato del mondo con three.js. Non decide nulla della partita.
// Nel disegno: x a destra, y in alto, z = -f (avanti è verso il fondo).
import * as THREE from 'three';
import { creaUfo, creaCaccia, creaPezzi, creaRaccolta, creaTerra, creaBomba, ASPETTI, TERRA } from './modelli.js';
import { creaTerreno, creaNuvole, inAcqua, strada, quotaStrada } from './terreno.js';
import { viale, TRATTO, PASSEGGIO, PIAZZA } from './citta.js';
import { CITTA, STORMI } from './livelli.js';
import { daDietro } from './mondo.js';
import { creaVita } from './vita.js';
import { bersaglioBoss, ordineBoss } from './boss.js';
import { bersaglioCastello, cannoneCastello, puntoCastello } from './mondo.js';
import { creaPersone } from './persone.js';
import { creaComparse } from './comparse.js';
import { creaCastello } from './castello.js';
import { creaBossDisegno } from './boss-disegno.js';
import { creaPalloniDisegno } from './palloni-disegno.js';
import { creaEffetti, suolo } from './effetti.js';
import { creaCalore } from './calore.js';
import { creaFuliggine } from './fuliggine.js';
import { cieloRiflesso, traccia, globo, invecchia } from './pitture.js';
import { QUOTA_ALTA, QUOTA_BASSA, VELOCITA_TERRENO, VELOCITA_UFO, VOLI, ASSALTO, PALLONE } from './regole.js';

const INCLINAZIONE = (65 * Math.PI) / 180, SOPRA = 76, FOV = 40;
const DIETRO = { fov: 62, alto: 5.5, indietro: 15, passaggio: 2 };  // visuale da dietro la navicella, per il castello
export const FORMATO = 2 / 3;  // finestra verticale: si vedono circa 7 decimi del campo, come nel gioco 2D
const LATO_MAX = 12;     // la telecamera segue la navicella di lato e si ferma qui, al bordo del campo
const FITTO = { bassa: 1, media: 1.27, alta: 2 };  // si disegna più grande e si rimpicciolisce: bordi e dettagli più puliti
const OMBRA_LUNGA = 144, OMBRA_LARGA = 128;  // zona con le ombre: lungo la rotta e di traverso
export const QUALITA = ['bassa', 'media', 'alta'];

export function creaVista(tela, qualita = 'media') {
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: qualita !== 'bassa', powerPreference: 'high-performance' });
  const mappa = { alta: 4096, media: 1536 }[qualita] || 1024;  // 1536 invece di 2048: 0,8 ms in meno sulla scheda di Ale
  renderer.setPixelRatio(FITTO[qualita]);
  renderer.shadowMap.enabled = qualita !== 'bassa';
  renderer.shadowMap.type = THREE.PCFShadowMap;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scena = new THREE.Scene();
  const foschia = new THREE.Color(0xb9c9d6);
  scena.background = foschia;
  scena.fog = new THREE.Fog(foschia, 90, 370);
  const camera = new THREE.PerspectiveCamera(FOV, FORMATO, 8, 320);

  scena.environment = cieloRiflesso(renderer);
  scena.environmentIntensity = 0.75;
  scena.add(new THREE.HemisphereLight(0xbfd6f2, 0x7a7558, 1.5));
  const sole = new THREE.DirectionalLight(0xffe6c0, 3.3);
  scena.add(sole, sole.target);
  // Il sole sta di lato esatto: così l'ombra segue lo scorrimento a scatti interi e non tremola.
  if (renderer.shadowMap.enabled) {
    sole.castShadow = true;
    sole.shadow.mapSize.set(mappa, mappa);
    const c = sole.shadow.camera;
    c.left = -OMBRA_LUNGA / 2; c.right = OMBRA_LUNGA / 2; c.bottom = -OMBRA_LARGA / 2; c.top = OMBRA_LARGA / 2; c.near = 10; c.far = 320;
    sole.shadow.bias = -0.0015; sole.shadow.normalBias = 0.12;
  }

  const terreno = creaTerreno(scena, qualita), nuvole = creaNuvole(scena, INCLINAZIONE), effetti = creaEffetti(scena), fuliggine = creaFuliggine(scena);
  const comparse = creaComparse(scena), nuovaVita = () => creaVita({ strada, quotaStrada, viale, citta: CITTA, tratto: TRATTO, stormi: STORMI, gente: (s, lato) => persone.sulCiglio(s, lato) });
  const nuovaGente = () => creaPersone({ strada, viale, tratto: PASSEGGIO, piazza: PIAZZA, campi: terreno.campi, marce: terreno.marce, libero: terreno.libero });
  let persone = nuovaGente(), vita = nuovaVita();
  const palloni = creaPalloniDisegno(scena), boss = creaBossDisegno(scena);
  const castello = creaCastello();
  castello.gruppo.visible = false;
  scena.add(castello.gruppo);
  // cielo e pianura fino all'orizzonte: servono solo guardando avanti
  const orizzonte = new THREE.Group();
  const volta = new THREE.SphereGeometry(300, 20, 12), alti = volta.attributes.position, tinte = [], basso = foschia.clone(), cima = new THREE.Color(0x6e94bc);
  for (let i = 0; i < alti.count; i++) { const c = basso.clone().lerp(cima, Math.max(0, Math.min(1, alti.getY(i) / 170))); tinte.push(c.r, c.g, c.b); }
  volta.setAttribute('color', new THREE.Float32BufferAttribute(tinte, 3));
  const pianura = new THREE.Mesh(new THREE.PlaneGeometry(900, 700).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x6f7a4e }));
  pianura.position.y = -0.6;
  const cielo = new THREE.Mesh(volta, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));  // senza correzione, come la nebbia: se no all'orizzonte si vede una riga
  orizzonte.add(cielo, pianura);
  orizzonte.visible = false;
  scena.add(orizzonte);
  // Mirino: un cerchio sul bersaglio agganciato, dove vanno i colpi. Senza bersaglio non c'è
  const segnale = (forma, colore) => { const o = new THREE.Mesh(forma, new THREE.MeshBasicMaterial({ color: colore, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); o.renderOrder = 20; o.visible = false; scena.add(o); return o; };
  const mirino = segnale(new THREE.RingGeometry(1.5, 1.8, 32), 0x7fe0ff), meta = new THREE.Vector3();
  const guida = segnale(new THREE.RingGeometry(1.68, 1.8, 32), 0xffc23c);  // contro il boss e al castello: dov'è la parte da colpire quando non si è in linea
  const mirinoCampana = segnale(new THREE.RingGeometry(1.7, 2, 28).rotateX(-INCLINAZIONE), 0xff3b1f);
  let agganciato = null, salto = 0;
  for (const g of [terreno.gruppo, castello.gruppo, orizzonte]) g.traverse((o) => { for (const m of [].concat(o.material || [])) invecchia(m, g === castello.gruppo ? 0.8 : 1); });
  const ufo = creaUfo(), calore = qualita === 'bassa' ? null : creaCalore(renderer);
  renderer.info.autoReset = false;  // il disegno può avere due passate: il conto è di tutte e due
  scena.add(ufo.gruppo);

  // ---- Colpi: disegnati tutti insieme ----
  const MAX = 160;
  const colpi = (forma, mat) => {
    const r = new THREE.InstancedMesh(forma, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...mat }), MAX);
    r.frustumCulled = false; r.count = 0; r.renderOrder = 8;
    scena.add(r);
    return r;
  };
  const striscia = (l, a) => new THREE.PlaneGeometry(l, a).rotateX(-Math.PI / 2);
  const nostri = colpi(striscia(0.85, 4.2), { map: traccia(0x2f9dff), blending: THREE.AdditiveBlending });
  const forti = colpi(striscia(1.25, 4.8), { map: traccia(0xff3a1c), blending: THREE.AdditiveBlending });
  const loro = colpi(new THREE.PlaneGeometry(1.75, 1.75).rotateX(-INCLINAZIONE), { map: globo() });
  const m4 = new THREE.Matrix4(), giro = new THREE.Quaternion(), su = new THREE.Vector3(0, 1, 0), uno = new THREE.Vector3(1, 1, 1), dove = new THREE.Vector3();
  const asseX = new THREE.Vector3(1, 0, 0);
  let dietro = 0, quanto = 0;  // 0 = dall'alto, 1 = da dietro (quanto: lo stesso, ammorbidito)
  const disegnaColpi = (reti, lista, gira = true) => {
    const n = Math.min(MAX, lista.length);
    for (let i = 0; i < n; i++) {
      const c = lista[i];
      m4.compose(dove.set(c.x, c.y, -c.f), gira ? giro.setFromAxisAngle(su, -Math.atan2(c.vx, c.vf)) : giro.setFromAxisAngle(asseX, INCLINAZIONE * quanto * 0.85), uno);
      for (const r of reti) r.setMatrixAt(i, m4);
    }
    for (const r of reti) { r.count = n; r.instanceMatrix.needsUpdate = true; }
  };

  // ---- Oggetti legati alle cose del mondo ----
  const legati = new Map(), riserva = {};
  function oggettoPer(cosa) {
    let o = legati.get(cosa);
    if (!o) {
      const chiave = cosa.aspetto || cosa.tipo;
      o = (riserva[chiave] ||= []).pop() || (cosa.tipo === 'caccia' ? creaCaccia(cosa.aspetto) : TERRA.includes(cosa.tipo) ? creaTerra(cosa.tipo) : creaRaccolta(cosa.tipo));
      if (o.rovina) o.rovina(cosa.distrutto);
      if (o.brucia) o.brucia(false);
      o.vx = undefined; o.vira = 0;
      o.chiave = chiave;
      legati.set(cosa, o);
      scena.add(o.gruppo);
    }
    return o;
  }

  // Tutti i modelli si preparano adesso: farlo alla prima comparsa darebbe uno scatto in piena partita.
  const daScaldare = [...ASPETTI.map((a) => [a, creaCaccia(a)]), ...['riparazione', 'arma', 'bomba'].map((t) => [t, creaRaccolta(t)]), ...TERRA.map((t) => [t, creaTerra(t)])];
  const bombe = Array.from({ length: 5 }, () => { const b = creaBomba(); b.visible = false; scena.add(b); return b; });
  let scorso = 0, ultimo = null;
  const rotti = [];  // case, mezzi e alberi appena distrutti: li ritira gioco.js per la partita
  const dopo = [];  // esplosioni a catena: [secondi, cosa fare]
  effetti.acqua = (x, z) => inAcqua(x, scorso - z);
  // uno scoppio lassù in alto non fa paura a nessuno
  effetti.spaventa = (x, y, z, grande) => { if (y < 9) persone.spavento(x, scorso - z, 7 + 4 * grande, y < 4); };
  effetti.casaVicina = terreno.rovine.casaVicina;
  effetti.urta = (x, z, y, raggio, massimo) => {
    const m = y < 2.5 && vita.colpisci(x, scorso - z, raggio);
    if (m) rotti.push('mezzo');
    if (m) {  // un mezzo in strada: salta in aria e resta a bruciare
      const zm = scorso - m.s, grosso = m.tipo === 'camion';
      if (m.tipo !== 'bici') { effetti.esplosione(m.x, m.y + 0.8, zm, grosso ? 1.3 : 0.9, VELOCITA_TERRENO); effetti.incendio(m.x, zm, 9, grosso ? 1 : 0.6); effetti.suoni.push('botta'); }
      effetti.frammenti(m.x, m.y + 0.6, zm, grosso ? 9 : 5, [m.colore, 0x2a2825, 0x6a6862], { spinta: 9, su: 11, grandi: 0.4, vz: suolo.v, fuma: 2 });
    }
    const presi = terreno.rovine.colpisci(x, z, y, raggio, massimo);
    rotti.push(...presi.map((q) => q.tipo));
    return presi;
  };
  for (const [chiave, o] of daScaldare) {
    o.chiave = chiave;
    (riserva[chiave] ||= []).push(o);
    o.gruppo.position.set(0, 0, -40);
    scena.add(o.gruppo);
  }
  // anche i pezzi in cui si rompono gli aerei di questa generazione
  const pezzi = ['elica', 'pazzo', 'asso'].flatMap((a) => ['destra', 'sinistra', 'muso', 'coda', 'senza-destra', 'senza-sinistra'].map((q) => creaPezzi(a, q)));
  for (const o of pezzi) { o.gruppo.position.set(0, 0, -40); scena.add(o.gruppo); }
  function scalda() {
    boss.mostra(true); terreno.tutti(true); castello.gruppo.visible = orizzonte.visible = mirino.visible = guida.visible = fuliggine.velo.visible = true;
    scena.traverse((o) => { if (o.isMesh || o.isPoints) { o.userData.taglio = o.frustumCulled; o.frustumCulled = false; } });
    renderer.render(scena, camera);
    scena.traverse((o) => { if (o.isMesh || o.isPoints) o.frustumCulled = o.userData.taglio; });
    for (const [, o] of daScaldare) scena.remove(o.gruppo);
    for (const o of pezzi) scena.remove(o.gruppo);
    orizzonte.visible = mirino.visible = guida.visible = fuliggine.velo.visible = false; boss.mostra(false);
  }

  const rinculi = {};  // quanto è arretrata la canna di ogni cannone del castello
  let tremito = 0, lampoScudo = 0, tempo = 0, guasti = '', rollio = 0, beccheggio = 0, segue = 0, vxPrima = 0, yPrima = 0;
  const punto = new THREE.Vector3();

  // Una vita persa: la navicella salta in aria, scoppia ancora due volte e vola a pezzi.
  let rientro = 0;  // da 1 a 0 mentre quella nuova arriva
  function esplodeNavicella(u) {
    const { x, y } = u, z = -u.f, g = quanto > 0 ? 0.75 : 1, vola = { spinta: 15, su: 12, fuma: 2 };  // da dietro è vicinissima
    effetti.esplosione(x, y, z, 2.4 * g);
    effetti.frammenti(x, y, z, 16, [0xe6e1d2, 0xb3161a, 0x2b2f35], { ...vola, grandi: 0.9, vz: 4 });
    effetti.frammenti(x, y, z, 5, [0xd9dcdf, 0x8a1014], { ...vola, grandi: 1.7, vz: 2 });
    effetti.scintille(x, y, z, 0x7fc4ff);
    for (const [quando, dx, dz, forza] of [[0.16, 1.8, 0.8, 1.5], [0.34, -1.9, -0.6, 1.7], [0.6, 0.3, 1.4, 1.2]]) dopo.push([quando, () => effetti.esplosione(x + dx, y, z + dz, forza * g)]);
  }

  function leggiEventi(m) {
    const u = m.ufo;
    for (const e of m.eventi) {
      if (e.tipo === 'abbattuto') { effetti.precipita(e); tremito = Math.max(tremito, 0.25); }
      else if (e.tipo === 'sparo') { if (u.quota === 'bassa' && !u.passaggio && !m.boss) persone.spavento(u.x, m.scorrimento + u.f + 12, 17); effetti.vampa(u.x, u.y, -u.f - 2.9, e.livello === 5 ? 0xff6a50 : 0x7fc4ff); }
      else if (e.tipo === 'sparoNemico' && e.bocca) { effetti.cannonata(e.bocca.x, e.bocca.y, -e.bocca.f); rinculi[m.castello.parti.find((p) => p.x === e.x).nome] = 0.9; }
      else if (e.tipo === 'ammaccato' && e.nucleo) effetti.nucleoColpito(e.x, e.y + 0.3, -e.f);
      else if (e.tipo === 'ammaccato') effetti.scintille(e.x, e.y + 0.3, -e.f, 0xffc27a);
      else if (e.tipo === 'colpito') {
        tremito = e.danno === 'nucleo' ? 2 : 0.8;
        if (e.danno === 'scudo') lampoScudo = 1;
        else if (e.danno === 'nucleo') esplodeNavicella(u);
        else {
          // il pezzo colpito scoppia dov'è, e qualcosa vola via
          const l = e.lato || 1, [x, z] = { stabilizzatori: [l * 2.2, 0.9], motore: [-l * 0.9, 1.2], arma: [0, -2.2] }[e.danno] || [0, 0.9];
          effetti.scintille(u.x + x, u.y, -u.f + z, 0xffb36b);
          effetti.frammenti(u.x + x, u.y + 0.3, -u.f + z, e.danno === 'stabilizzatori' ? 7 : 4, [0xd9dcdf, 0xb3161a, 0x2b2f35], { spinta: 7, su: 6, grandi: 0.45, vz: 8, fuma: 2 });
        }
        if (e.scontro && e.danno !== 'nucleo') {  // travolti da un aereo: scossa forte e lamiere che saltano dalla navicella
          tremito = 1.5;
          effetti.scintille(u.x, u.y + 0.5, -u.f - 1, 0xffffff);
          effetti.frammenti(u.x, u.y + 0.4, -u.f - 0.5, 8, [0xe6e1d2, 0xb3161a, 0x2b2f35], { spinta: 10, su: 8, grandi: 0.5, vz: 6, fuma: 2 });
        }
      } else if (e.tipo === 'bossPezzo') {
        effetti.esplosione(e.x, e.y, -e.f, 1.8); effetti.frammenti(e.x, e.y, -e.f, 10, [0x565c3c, 0x2a2825, 0x8d949a], { spinta: 12, su: 9, grandi: 0.7, vz: 8, fuma: 4 });
        tremito = Math.max(tremito, 0.9);
      } else if (e.tipo === 'razzoGiu') {
        effetti.esplosione(e.x, e.y, -e.f, 0.9);
      } else if (e.tipo === 'bossCade') {
        // il reattore cede: un lampo, poi i pezzi
        for (let i = 0; i < 4; i++) dopo.push([i * 0.14, () => effetti.esplosione(e.x + (i % 2 ? 2 : -2) * i, e.y + 2, -e.f, 2.6)]);
        effetti.frammenti(e.x, e.y + 2, -e.f, 24, [0x565c3c, 0x2a2825, 0xff5a30], { spinta: 18, su: 14, grandi: 1, vz: 9, fuma: 8 });
        tremito = 1.8;
      } else if (e.tipo === 'bossPassa') {  // sfiorati: l'aria spostata scuote tutto
        tremito = Math.max(tremito, 1.5);
      } else if (e.tipo === 'bossTerra') {
        // si schianta: una fila di scoppi lungo il solco, e resta a bruciare
        const nato = m.scorrimento, qui = () => scorso - nato - e.f;
        for (let i = 0; i < 6; i++) dopo.push([i * 0.13, () => effetti.esplosione(e.x + (i % 2 ? 1 : -1) * i * 1.8, 2, qui() - i, 3.2, 1)]);
        for (const dx of [-8, 0, 8]) { effetti.incendio(e.x + dx, -e.f, 20, 2); effetti.bruciatura(e.x + dx, -e.f, 14); }
        effetti.nuvolone(e.x, -e.f, 12, 18); effetti.abbatte(e.x, 0, -e.f, 9, 6);
        effetti.frammenti(e.x, 2, -e.f, 26, [0x565c3c, 0x2a2825, 0x8d949a], { spinta: 17, su: 17, grandi: 1.1, vz: suolo.v, fuma: 8 });
        for (let i = 0; i < 8; i++) dopo.push([0.5 + i * 0.25, () => effetti.colonna(e.x, qui(), 1.6)]);
        tremito = 1.8;
      } else if (e.tipo === 'pallone') {
        if (e.come === 'brucia') { effetti.esplosione(e.x, PALLONE.alto, -e.f, 1.5); effetti.suoni.push('palloneBrucia'); tremito = Math.max(tremito, 0.35); }
        else { effetti.scarica(e.x, u.y, -e.f, 0xffe0a0, 9); }  // il cavo si spezza
      } else if (e.tipo === 'parato') lampoScudo = 1;
      else if (e.tipo === 'rinasce') rientro = 1;
      else if (e.tipo === 'raccolta') effetti.scintille(u.x, u.y, -u.f, { arma: 0xffd23c, bomba: 0xff8a4a }[e.cosa] || 0x5dff9d);
      else if (e.tipo === 'crollo') {
        const corpo = e.nome === 'corpo', nato = m.scorrimento, qui = () => scorso - nato - e.f, largo = corpo ? 22 : 4, a = (v) => (Math.random() - 0.5) * v;
        // le mura scorrono ancora, se si sta avanzando: ogni scoppio nasce dove sono in quel momento (qui), non dove erano al colpo
        for (let i = 0; i < (corpo ? 6 : 3); i++) dopo.push([i * 0.28, () => effetti.esplosione(e.x + a(largo), corpo ? 3 + Math.random() * 6 : 14 - i * 4.5, qui() + 3, 1.7, 1)]);
        for (let i = 0; i < 3; i++) dopo.push([i * 0.15, () => effetti.frammenti(e.x + a(largo), corpo ? 7 : 11 - i * 3, qui() + 3, 9, [0xa35a3e, 0xc9a77c, 0x8a4a36], { spinta: 9, su: 8, grandi: 1, vz: 5 + suolo.v })]);
        // la polvere: subito lungo il muro, poi il nuvolone quando la massa tocca terra
        for (let i = 0; i < (corpo ? 6 : 4); i++) dopo.push([0.1 + i * 0.3, () => effetti.polvere(e.x + a(largo), 8, qui() + 3, corpo ? 10 : 4)]);
        for (const quando of corpo ? [0.6, 1.1, 1.7] : [0.5, 1.15]) dopo.push([quando, () => { effetti.nuvolone(e.x + a(largo * 0.6), qui() + 2, corpo ? 14 : 6, 24); tremito = Math.max(tremito, corpo ? 1.5 : 1); }]);
        // e una colonna scura che continua a salire dalle macerie
        for (let i = 0; i < 14; i++) dopo.push([1.4 + i * 0.3, () => effetti.colonna(e.x + a(largo * 0.7), qui() + 1, corpo ? 1.5 : 1)]);
        for (const k of corpo ? [-8, 0, 8] : [0]) dopo.push([1.6, () => effetti.incendio(e.x + k, qui() + 2, 30, 2)]);
        tremito = Math.max(tremito, corpo ? 1.8 : 1.2);
      } else if (e.tipo === 'scoppio') {
        if (effetti.acqua(e.x, -e.f)) effetti.tonfo(e.x, -e.f, 1.3);
        else { effetti.esplosione(e.x, 1, -e.f, 1.3, VELOCITA_TERRENO); effetti.bruciatura(e.x, -e.f, 7); effetti.abbatte(e.x, 0, -e.f, 2.5, 4);
          if (terreno.rovine.colpisci(e.x, -e.f, 0, 2.4, 1, true).length) { rotti.push('casa'); effetti.polvere(e.x, 5, -e.f, 2.5); effetti.suoni.push('campanile'); } }  // un campanile muto: crolla e basta
        tremito = Math.max(tremito, 0.4); }
      else if (e.tipo === 'distrutto' && e.cosa === 'campanile') {
        // scoppia al piede, poi viene giù tutto e la campana con lui
        effetti.esplosione(e.x, 1.5, -e.f, 2, VELOCITA_TERRENO); effetti.bruciatura(e.x, -e.f, 8); effetti.incendio(e.x, -e.f, 12, 1.2);
        terreno.rovine.colpisci(e.x, -e.f, 0, 1.5, 1, true);
        effetti.frammenti(e.x, 4, -e.f, 22, [0xc98a66, 0xf4ead0, 0xa35a3e, 0x86b3a0], { spinta: 11, su: 15, grandi: 0.7, vz: VELOCITA_TERRENO, fuma: 4 });
        effetti.frammenti(e.x, 5.5, -e.f, 1, [0xb08a30], { spinta: 3, su: 17, grandi: 1.5, vz: VELOCITA_TERRENO, fuma: 1 });  // la campana
        effetti.polvere(e.x, 5, -e.f, 2.5); effetti.nuvolone(e.x, -e.f, 4, 12); effetti.abbatte(e.x, 0, -e.f, 3, 3);
        tremito = Math.max(tremito, 1);
      }
      else if (e.tipo === 'distrutto') {
        const g = e.cosa === 'deposito' ? 2.6 : e.cosa === 'cannone' ? 1.5 : 1.9;
        effetti.esplosione(e.x, 1.5, -e.f, g, VELOCITA_TERRENO);
        effetti.incendio(e.x, -e.f, 16, g * 0.8);
        effetti.bruciatura(e.x, -e.f, 5 * g);
        effetti.frammenti(e.x, 1.5, -e.f, e.cosa === 'deposito' ? 20 : 12, { deposito: [0xe8742a, 0x8a8f94, 0x2a2825], antenna: [0xd8d4cc, 0xc03020, 0x6a7078] }[e.cosa] || [0x6a7058, 0x8a8f94, 0x2a2825], { spinta: 12, su: 14, grandi: 0.7, vz: VELOCITA_TERRENO, fuma: 5 });
        effetti.abbatte(e.x, 0, -e.f, 3 * g - 2, 3);
        // il carburante salta una cisterna dopo l'altra
        if (e.cosa === 'deposito') for (let i = 1; i < 4; i++) { const nato = m.scorrimento; dopo.push([i * 0.3, () => effetti.esplosione(e.x + (i - 2) * 2.4, 1.5 + i, -e.f + scorso - nato, 1.8, VELOCITA_TERRENO)]); }
        tremito = Math.max(tremito, e.cosa === 'deposito' ? 1.3 : 0.8);
      }
    }
  }

  function disegnaUfo(m, dt) {
    const u = m.ufo;
    const intera = m.esito !== 'perduta' && !u.esploso;  // chi arriva in fondo resta in volo fino al rapporto
    ufo.gruppo.visible = intera && (u.invulnerabile <= 0 || Math.floor(tempo * 14) % 2 === 0 || u.invulnerabile > 2.4 || rientro > 0);
    // la navicella nuova entra dal basso dello schermo e frena al suo posto
    rientro = intera ? Math.max(0, rientro - dt * 1.3) : 0;
    const manca = rientro * rientro;
    ufo.gruppo.position.set(u.x, u.y + Math.sin(tempo * 2.2) * 0.12 - manca * (quanto > 0 ? 7 : 0), -u.f + manca * (quanto > 0 ? 6 : 34));
    // si inclina perché sta virando, non perché si sposta: conta quanto accelera di lato
    const spinta = Math.max(-1, Math.min(1, (u.vx - vxPrima) / dt / 130)); vxPrima = u.vx;
    const volo = VOLI[m.volo];
    if (volo.ala) rollio = -u.ala * volo.piega * (u.ala * (u.danni.dettagli.stabilizzatori || 0) > 0 ? 0.5 : 1) - u.ariaX * 0.035;  // qui l'inclinazione è vera: è lei che fa virare. Verso l'ala rotta ci si piega a fatica
    else rollio += (-u.vx * 0.021 - spinta * 0.42 - rollio) * Math.min(1, dt * 8);
    // virata stretta: l'aria si condensa alle punte delle ali
    const carico = volo.ala ? Math.abs(u.ala - u.vx / VELOCITA_UFO) : 0;
    if (carico > 0.42 && intera) for (const k of [-1, 1]) if (!u.danni.applicati.includes('stabilizzatori') || u.danni.dettagli.stabilizzatori !== k) effetti.condensa(u.x + k * 2.9 * Math.cos(rollio), u.y + k * 2.9 * Math.sin(rollio), -u.f + 1.2, Math.min(1, carico));
    const picchiata = u.passaggio ? Math.sin(u.passaggio.t * Math.PI) * (u.passaggio.a === 'bassa' ? -0.5 : 0.5) : 0;
    const cala = daDietro(m) ? Math.max(-0.5, Math.min(0.4, (u.y - yPrima) / dt * 0.05)) : 0; yPrima = u.y;  // nella planata il muso segue la discesa
    beccheggio += (-u.vf * 0.008 - (volo.ala ? (u.gas - u.vf / VELOCITA_UFO) * 0.16 : 0) + picchiata + cala - beccheggio) * Math.min(1, dt * 7);
    ufo.gruppo.rotation.set(beccheggio + Math.sin(tempo * 1.3) * 0.012, -u.vx * 0.006, rollio + Math.sin(tempo * 1.7) * 0.02);
    // fiamme: si allungano andando avanti; coi motori rovinati singhiozzano
    const rotto = u.danni.applicati.includes('motore');
    ufo.fiamme.forEach((f, i) => {
      const guasto = rotto && (i ? 1 : -1) === (u.danni.dettagli.motore || 1);
      const k = (0.8 + u.vf * 0.014 + u.gas * 0.45 + (u.passaggio ? 0.5 : 0) + rientro * 0.9 + Math.random() * 0.22) * (guasto ? 0.25 + 0.35 * Math.random() : 1);
      f.scale.set(0.9 + Math.random() * 0.12, 0.9 + Math.random() * 0.12, Math.max(0.15, k));
    });
    lampoScudo = Math.max(0, lampoScudo - dt * 2);
    ufo.scudo.material.opacity = lampoScudo * 0.5;
    ufo.scudo.visible = lampoScudo > 0;
    disegnaDanni(m, dt);
    // un motore rotto manda più calore, a strappi
    const caldo = (lato) => (rotto && lato === -(u.danni.dettagli.motore || 1) ? 1.5 : 1);
    calore?.aggiorna(ufo.gruppo, dt, quanto, Math.max(0, Math.min(1, u.vf / VELOCITA_UFO * 0.6 + u.gas * 0.4 + (u.passaggio ? 0.6 : 0))), [caldo(-1), caldo(1)]);
  }

  // Ogni voce rotta sul pannello si vede sulla navicella, e sparisce quando si ripara.
  const attese = {};
  const ogni = (nome, secondi, dt) => { if ((attese[nome] = (attese[nome] || 0) - dt) > 0) return false; attese[nome] = secondi * (0.6 + Math.random() * 0.8); return true; };
  function disegnaDanni(m, dt) {
    const d = m.ufo.danni, lato = (nome) => (d.applicati.includes(nome) ? d.dettagli[nome] || 1 : 0);
    const stato = { ala: lato('stabilizzatori'), motore: -lato('motore'), arma: lato('arma'), quota: d.applicati.includes('quota') };
    const ora = Object.values(stato).join();
    if (ora !== guasti) { guasti = ora; ufo.danneggia(stato); ufo.fiamme.forEach((f, i) => f.material.color.setRGB(...(stato.motore === (i ? -1 : 1) ? [1.5, 0.42, 0.1] : [1, 1, 1]))); }
    if (m.finita) return;
    ufo.gruppo.updateMatrixWorld();
    const su = (x, y, z) => punto.set(x, y, z).applyMatrix4(ufo.gruppo.matrixWorld).toArray();
    if (stato.motore) {
      if (ogni('fumo', 0.05, dt)) effetti.fumoNero(...su(stato.motore * 0.88, 0.25, 1.5), 1 - quanto * 0.45);  // da dietro meno: non deve coprire la strada
      if (ogni('fiammata', 0.16, dt)) effetti.fiammata(...su(stato.motore * 0.88, 0.45, 0.9));
    }
    if (stato.ala && ogni('ala', 0.5, dt)) effetti.scarica(...su(stato.ala * 2, 0, 0.7), 0xffb36b, 3);
    if (stato.arma && ogni('arma', 0.14, dt)) effetti.fumoNero(...su(stato.arma * 0.4, 0.1, -2.1), 0.4);
    if (stato.quota && ogni('quota', 0.28, dt)) effetti.scarica(...su(0, 0.6, 0.95), 0x59ffc8);
    // senza scudo: ogni tanto prova a riaccendersi, sfrigola e si spegne
    if (d.applicati.includes('scudo')) {
      if (ogni('scudo', 1.3, dt)) { attese.sfrigola = 0.22; const a = Math.random() * 6.3; effetti.scarica(...su(Math.cos(a) * 2.6, 0.3, Math.sin(a) * 2.2), 0x66c9ff, 5); }
      if ((attese.sfrigola = (attese.sfrigola || 0) - dt) > 0) { ufo.scudo.visible = true; ufo.scudo.material.opacity = Math.max(ufo.scudo.material.opacity, Math.random() * 0.22); }
    }
  }

  function aggiorna(m, dt) {
    tempo += dt;
    const u = m.ufo;
    const nuovo = m !== ultimo;
    if (nuovo) { ultimo = m; effetti.pulisci(); rotti.length = 0; fuliggine.pulisci(); terreno.rovine.ripristina(true); persone = nuovaGente(); vita = nuovaVita(); dopo.length = 0; dietro = 0; segue = u.x; }
    else suolo.v = (m.scorrimento - scorso) / dt;
    scorso = m.scorrimento;
    dietro = Math.max(0, Math.min(1, dietro + (daDietro(m) ? dt : -dt) / DIETRO.passaggio));
    quanto = dietro * dietro * (3 - 2 * dietro);
    for (let i = dopo.length - 1; i >= 0; i--) if ((dopo[i][0] -= dt) <= 0) dopo.splice(i, 1)[0][1]();
    leggiEventi(m);
    const lungi = m.boss ? 200 : 300;  // da lassù in fondo c'è solo foschia
    terreno.aggiorna(m.scorrimento, tempo, quanto > 0 ? lungi : 122, m.boss ? 100 : 1e9);
    effetti.suoni.push(...vita.aggiorna(m.scorrimento, { f: u.f, bassa: u.quota === 'bassa' && !u.passaggio }, dt));
    for (const b of vita.botte.splice(0)) { effetti.scintille(b.x, b.y + 0.5, m.scorrimento - b.s, 0xffc27a); effetti.frammenti(b.x, b.y + 0.5, m.scorrimento - b.s, 5, [0x3a3a3a, 0xb8b4a8], { spinta: 4, su: 4, grandi: 0.22, vz: suolo.v }); }
    comparse.aggiorna(vita, m.scorrimento, quanto > 0 && !m.boss ? 300 : 125);
    // la bomba si vede arrivare: dove sta per cadere si scappa prima dello scoppio
    for (const b of m.bombe) persone.spavento(b.su ? b.su.x : b.x0, m.scorrimento + (b.su ? b.su.f : b.fuori), 9);
    persone.aggiorna(m.scorrimento, dt);
    comparse.persone(persone.gente, m.scorrimento, m.boss ? 0 : quanto > 0 ? 230 : 125);  // durante il boss i triangoli servono a lui, e da lassù non si vedrebbero
    if (m.castello) {
      const f = m.castello.f;
      castello.gruppo.visible = f > -25 && f < (quanto > 0 ? 380 : 140);
      castello.gruppo.position.z = -f;
      castello.aggiorna(m.castello.parti, dt, nuovo);
      if (castello.gruppo.visible) castello.cannoni(m.castello.parti.filter((p) => !p.giu).map((p) => {
        const q = cannoneCastello(m, p), b = q.bocca; q.rincula = rinculi[p.nome] = Math.max(0, (rinculi[p.nome] || 0) - dt * 2);
        if (q.carico > 0) effetti.brace(b.x, b.y, -b.f + 0.3, q.carico);
        return q;
      }), f);
      const q = m.boss?.mira || m.castello.mira;
      mirino.visible = !!q && (!!m.boss || (m.castello.dentro && m.castello.chiude === null)) && dietro >= 1;
      const lontano = Math.min(f - 20, 60);
      // sul nemico, oppure sulla torre (quelle dietro spuntano sopra il corpo)
      const t = !q && dietro >= 1 ? bersaglioCastello(m) : null, p = t ? puntoCastello(m, t) : !q && dietro >= 1 && ordineBoss(m)?.tipo === 'allinea' ? bersaglioBoss(m) : null;  // mentre si deve schivare non invita ad allinearsi
      if (p) meta.set(p.x, p.y, -p.f); /* il mirino aspetta lì, e si accende senza salti */ else if (!q) meta.set(u.x, u.y, -lontano); else if (q.rotta) meta.set(q.x, q.y, -q.f); else { const d = puntoCastello(m, q); meta.set(d.x, d.y, -d.f); }
      // il salto si vede, ma dura un decimo di secondo; poi resta incollato
      if (q !== agganciato) { agganciato = q; salto = 1; }
      salto = Math.max(0, salto - dt * 8);
      mirino.position.lerp(meta, 1 - salto * 0.8);
      mirino.scale.setScalar((q ? Math.max(1.7, (-meta.z - u.f) / 32) : 1) * (1 + salto * 0.8));
      mirino.material.color.setHex(q ? 0xff3b1f : 0x7fe0ff);
      guida.visible = !!p;
      if (p) { guida.position.copy(meta); guida.scale.setScalar(Math.max(1.7, (p.f - u.f) / 32) * (1.1 + 0.1 * Math.sin(tempo * 9))); }
    }
    const campana = m.aggancio?.tipo === 'campanile' ? m.aggancio : null;
    mirinoCampana.visible = !!campana;
    if (campana) { mirinoCampana.position.set(campana.x, campana.h * 0.6, -campana.f); mirinoCampana.scale.setScalar(1.05 + 0.08 * Math.sin(tempo * 12)); }
    boss.aggiorna(m, dt, tempo, effetti);
    palloni.aggiorna(m, dt, tempo, effetti, quanto > 0 || u.y > 24);
    nuvole.aggiorna(m.scorrimento, (u.y - QUOTA_BASSA) / (QUOTA_ALTA - QUOTA_BASSA) * (1 - quanto), quanto > 0);
    disegnaUfo(m, dt);

    const vivi = new Set([...m.nemici, ...m.raccolte, ...m.terra.filter((b) => b.f < 125 && b.f > -6)]);
    for (const [cosa, o] of legati) {
      if (vivi.has(cosa)) continue;
      scena.remove(o.gruppo); riserva[o.chiave].push(o); legati.delete(cosa);
    }
    for (const cosa of vivi) {
      const o = oggettoPer(cosa), g = o.gruppo;
      g.position.set(cosa.x, cosa.y, -cosa.f);
      if (cosa.aspetto === 'elicottero') g.scale.setScalar(cosa.rotta === 'difesa' ? 1.6 : 1);  // da lontano si devono vedere
      // chi è rimasto sopra di noi finirebbe davanti alla telecamera: non si disegna
      g.visible = quanto > 0 || cosa.y < u.y + 6;
      if (o.rovina) {
        if (o.distrutto !== cosa.distrutto) { o.distrutto = cosa.distrutto; o.rovina(cosa.distrutto); }
        if (o.cannone) o.gira.rotation.y = Math.atan2(u.x - cosa.x, cosa.f - u.f);
        else if (cosa.tipo === 'radar') o.gira.rotation.y += dt * 0.9;
        const preso = m.aggancio === cosa;
        o.segno.material.color.setHex(preso ? 0xff3b1f : 0xffc23c);
        o.segno.material.opacity = preso ? 0.95 : cosa.tipo === 'cannone' ? 0 : 0.5;
        o.segno.scale.setScalar(preso ? 1.05 + 0.08 * Math.sin(tempo * 12) : 1);
      } else if (o.fuochi) {
        for (const q of o.ruote) q.rotation.z += dt * 37;
        o.fuochi.scale.setScalar(0.94 + Math.random() * 0.12);
        // chi sta prendendo la mira dondola le ali; chi si butta giù lascia fumo
        const mira = cosa.rotta === 'punta' && cosa.aspetta !== undefined, fermo = cosa.rotta === 'asso' || cosa.rotta === 'cacciatore' || mira;
        // in virata si corica sull'ala, in rettilineo torna piatto; l'aria lo fa ballare un po'
        const vira = (cosa.vx - (o.vx ?? cosa.vx)) / dt; o.vx = cosa.vx;
        o.vira = (o.vira || 0) + (vira - (o.vira || 0)) * Math.min(1, dt * 7);
        const ali = Math.max(-1.1, Math.min(1.1, -o.vira * (cosa.rotta === 'asso' ? 0.03 : 0.05) - cosa.vx * 0.016)) + Math.sin(tempo * 2.1 + cosa.id) * 0.05;
        g.position.y += Math.sin(tempo * 1.7 + cosa.id * 2) * 0.18;
        g.rotation.z += ((mira ? Math.sin(tempo * 24) * 0.7 : ali) - g.rotation.z) * Math.min(1, dt * (mira ? 25 : 6));
        const giro = fermo ? Math.atan2(u.x - cosa.x, Math.max(4, cosa.f - u.f)) : Math.atan2(cosa.vx, -cosa.vf) * (cosa.rotta === 'picchiata' ? 1 : 0.8);
        g.rotation.y = fermo ? g.rotation.y + (giro - g.rotation.y) * Math.min(1, dt * 6) : giro;
        if (mira && Math.floor(tempo * 10) !== Math.floor((tempo - dt) * 10) && Math.floor(tempo * 10) % 2) effetti.vampa(cosa.x, cosa.y + 0.6, -cosa.f + 2, 0xff4020);
        if (cosa.rotta === 'picchiata' && Math.random() < 0.5) effetti.scia(cosa.x, cosa.y, -cosa.f - 2.5);
        // ferito ma non abbattuto: fuma, e all'ultimo colpo che gli resta fuma nero
        if (o.chi !== cosa) { o.chi = cosa; o.sano = cosa.hp; }
        if (cosa.hp < o.sano && g.visible && Math.random() < dt * (cosa.hp <= 1 ? 22 : 14)) {
          effetti.ferito(cosa.x, cosa.y + 0.6, -cosa.f - 0.6, cosa.hp <= 1);
        }
      } else { o.pezzo.rotation.y += dt * 2.4; o.anello.scale.setScalar(1 + 0.12 * Math.sin(tempo * 6)); }
    }
    bombe.forEach((b, i) => {
      const q = m.bombe[i];
      b.visible = !!q;
      if (q) { b.position.set(q.x, q.y, -q.f); b.rotation.x = -0.2 - 0.9 * (q.t / q.durata); }
    });
    const normali = [], rossi = [];
    const visto = (c) => quanto > 0 || c.y < u.y + 6;
    for (const c of m.colpi) if (visto(c)) (c.danno > 1 && !c.centro ? rossi : normali).push(c);
    disegnaColpi([nostri], normali);
    disegnaColpi([forti], rossi);
    disegnaColpi([loro], m.colpiNemici.filter((c) => !c.razzo && visto(c)), false);
    effetti.aggiorna(dt); fuliggine.aggiorna(m, dt, quanto, u.gas || 0);

    // ---- Telecamera e sole ----
    tremito = Math.max(0, tremito - dt * 2.6);
    const t = tremito * tremito * 0.55;
    // col peso la telecamera resta un po' indietro nelle virate
    segue = VOLI[m.volo].ala ? segue + (u.x - segue) * (1 - Math.exp(-dt / 0.14)) : u.x;
    camera.position.set(Math.max(-LATO_MAX, Math.min(LATO_MAX, segue)) + (Math.random() - 0.5) * t, u.y + SOPRA, (Math.random() - 0.5) * t);
    camera.rotation.set(-INCLINAZIONE, 0, -u.vx * 0.0011);
    // nebbia ferrarese contro il boss (idea di Ale): in fondo alla virata lui ci sparisce dentro. Restano fuori il chiarore del reattore,
    // le fiamme dei razzi e i cerchi, così si capisce da dove torna. Il cielo sbianca più in alto, se no il boss vi si staglierebbe contro
    const nebbia = m.boss ? quanto : 0;
    scena.fog.near = 90 - 52 * nebbia; scena.fog.far = 370 - 212 * nebbia; cielo.scale.y = 1 + 2.5 * nebbia;
    orizzonte.visible = quanto > 0;
    if (quanto > 0) {
      // dietro e un po' sopra la navicella, guardando le mura
      occhio.position.set(segue * 0.86 + (Math.random() - 0.5) * t, Math.min(u.y, 15) * 0.55 + Math.max(0, u.y - 15) * 1.1 + 4.4 + DIETRO.alto + (Math.random() - 0.5) * t, -u.f + DIETRO.indietro);
      if (m.boss) { occhio.position.y = u.y * 0.55 + 25 + (Math.random() - 0.5) * t; occhio.lookAt(u.x * 0.62, 25, -62); } else
      occhio.lookAt(u.x * 0.62, 8.5, -62);
      camera.position.lerp(occhio.position, quanto);
      camera.quaternion.slerp(occhio.quaternion, quanto);
      orizzonte.position.set(camera.position.x, 0, camera.position.z);
    }
    const fov = FOV + (DIETRO.fov - FOV) * quanto;
    if (camera.fov !== fov) { camera.fov = fov; camera.near = quanto > 0 ? 4 : 8; camera.updateProjectionMatrix(); }
    // l'ombra segue lo scorrimento a scatti di un suo punto intero: così non tremola
    const grana = OMBRA_LUNGA / mappa, scatto = m.scorrimento % grana;
    sole.target.position.set(0, 0, -64 + scatto);
    sole.position.set(-95, 112, -64 + scatto);
  }

  const occhio = new THREE.PerspectiveCamera();
  function misura() {
    const h = Math.round(Math.min(window.innerHeight, window.innerWidth / FORMATO)), w = Math.round(h * FORMATO);
    renderer.setSize(w, h, false);
    camera.updateProjectionMatrix();
    calore?.misura(renderer.domElement.width, renderer.domElement.height);
  }
  misura();
  window.addEventListener('resize', misura);
  scalda();

  return {
    torri: terreno.torri,
    aggiorna, rotti, effetti, ufo, calore, fuliggine,
    get vita() { return vita; },
    get persone() { return persone; },
    libero: terreno.libero, esteso: terreno.esteso,
    get mirino() { return mirino.position; },
    get guida() { return guida.visible ? guida.position : null; },
    // dove cade un punto sullo schermo: da -1 a 1 (per i collaudi)
    sulloSchermo(x, y, f) { camera.updateMatrixWorld(); punto.set(x, y, -f).project(camera); return [punto.x, punto.y]; },
    disegna() { renderer.info.reset(); renderer.render(scena, camera); calore?.disegna(camera); },
    info() {
      const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info');
      return { scheda: gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
        geometrie: renderer.info.memory.geometries, immagini: renderer.info.memory.textures, colpiNemici: loro.count,
        triangoli: renderer.info.render.triangles, chiamate: renderer.info.render.calls, qualita,
        disegno: `${renderer.domElement.width}x${renderer.domElement.height}` };
    },
  };
}
