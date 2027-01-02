// SUONI: tutti costruiti dal browser al momento, nessun file. Una sola voce per raffica.

// I canali del mixer. Ogni suono sta in un canale solo: [nome nel codice, come lo si chiama a schermo, esempio per l'ascolto].
// `livello` è la partenza in percento: qui si riportano le scelte di Ale.
export const CANALI = {
  generale: { nome: 'TUTTO', livello: 100, voci: [] },
  motore: { nome: 'Motore della navicella', livello: 100, voci: [['motore', 'turbina']] },
  spari: { nome: 'I tuoi spari e le bombe', livello: 100, voci: [['sparo', 'sparo', { livello: 1 }], ['bomba', 'bomba che cade']] },
  nemici: { nome: 'Aerei nemici', livello: 100, voci: [['sparoNemico', 'sparo nemico'], ['mira', 'ti prendono di mira'], ['picchiata', 'picchiata'], ['razzo', 'razzo che parte']] },
  esplosioni: { nome: 'Esplosioni', livello: 100, voci: [['abbattuto', 'aereo abbattuto'], ['schianto', 'schianto'], ['scoppio', 'bomba a terra'], ['distrutto', 'bersaglio distrutto', { cosa: 'deposito' }]] },
  crolli: { nome: 'Crolli', livello: 100, voci: [['macerie', 'macerie'], ['crollo', 'castello', { nome: 'corpo' }]] },
  colpi: { nome: 'Colpi su di te e sui nemici', livello: 100, voci: [['colpito', 'sei colpito', { danno: 'motore' }], ['parato', 'colpo parato'], ['ammaccato', 'nemico ammaccato']] },
  lamiera: { nome: 'Scontri fra auto e lamiera', livello: 100, voci: [['botta', 'lamiera e vetri']] },
  piccioni: { nome: 'Ali dei piccioni', livello: 100, voci: [['ali', 'stormo che si alza']] },
  campane: { nome: 'Campane', livello: 100, voci: [['rintocco', 'campana', { vicino: 0.9 }], ['campaneLontane', 'campane da lontano'], ['campanaCade', 'campana che cade']] },
  aria: { nome: 'Passaggi e cambio di quota', livello: 100, voci: [['tonfo', 'passaggio vicino, tonfo'], ['passaggio', 'cambio di quota', { a: 'bassa' }], ['quotaPresto', 'quota non pronta'], ['rinasce', 'navicella nuova']] },
  avvisi: { nome: 'Avvisi e segnali', livello: 100, voci: [['allarme', 'allarme'], ['assalto', 'assalto'], ['comunicato', 'comunicato', {}], ['raccolta', 'oggetto raccolto', {}], ['obiettivo', 'obiettivo raggiunto'], ['quotaBloccata', 'quota bloccata'], ['disturbo', 'monitor disturbato'], ['compiuta', 'livello compiuto'], ['fine', 'partita persa']] },
};
const CANALE_DI = Object.fromEntries(Object.entries(CANALI).flatMap(([c, { voci }]) => voci.map(([n, nome]) => [n, { c, nome }])));

// Registrazioni vere, con licenza libera (da dove vengono: README.md)
const FILE = { campana: 'campana.mp3' };

export function creaSuoni(scelti = {}) {
  let ctx = null, uscita = null, rumore = null, motore = null, muto = false;
  const ultimo = {}, banchi = {}, sentiti = {}, registrati = {};
  let pronti = null;  // si compie quando le registrazioni sono arrivate
  const volumi = Object.fromEntries(Object.entries(CANALI).map(([n, c]) => [n, scelti[n] ?? c.livello]));
  let banco = null, voce = null, provaMotore = 0;  // il canale e il nome del suono che si sta costruendo
  const forzaGenerale = () => (muto ? 0 : 0.6 * volumi.generale / 100);

  // Il browser permette il suono solo dopo un tasto: si chiama al primo comando.
  function avvia() {
    if (ctx) { ctx.resume(); return; }
    const Contesto = window.AudioContext || window.webkitAudioContext;
    if (!Contesto) return;
    ctx = new Contesto();
    const limite = ctx.createDynamicsCompressor();
    limite.threshold.value = -16; limite.ratio.value = 8;
    uscita = ctx.createGain();
    uscita.gain.value = forzaGenerale();
    uscita.connect(limite).connect(ctx.destination);
    for (const n of Object.keys(CANALI)) if (n !== 'generale') { banchi[n] = ctx.createGain(); banchi[n].gain.value = volumi[n] / 100; banchi[n].connect(uscita); }
    rumore = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = rumore.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    accendiMotore();
    const c = ctx;
    pronti = Promise.all(Object.entries(FILE).map(async ([nome, file]) => {
      try { const r = await fetch(new URL('../suoni/' + file, import.meta.url)); if (r.ok) registrati[nome] = await c.decodeAudioData(await r.arrayBuffer()); } catch { /* senza registrazione il gioco va avanti muto */ }
    }));
  }

  // Evita che lo stesso suono si accavalli a se stesso.
  function pronto(nome, pausa) {
    if (!ctx || ctx.state !== 'running') return false;
    if (ctx.currentTime - (ultimo[nome] ?? -9) < pausa) return false;
    ultimo[nome] = ctx.currentTime;
    return true;
  }

  function volume(forza, attacco, durata, t) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(forza, t + attacco);
    g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
    g.connect(banco);
    sentiti[voce.c] = { nome: voce.nome, t: performance.now() };  // solo qui: un suono scartato perché ripetuto non accende il canale
    return g;
  }
  function nota({ tipo = 'sine', da, a = da, durata, forza, attacco = 0.004, ritardo = 0 }) {
    const t = ctx.currentTime + ritardo, o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(da, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, a), t + durata);
    o.connect(volume(forza, attacco, durata, t));
    o.start(t); o.stop(t + durata + 0.02);
  }
  function soffio({ filtro = 'lowpass', da, a = da, durata, forza, attacco = 0.004, ritardo = 0, q = 0.8 }) {
    const t = ctx.currentTime + ritardo, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = rumore;
    f.type = filtro; f.Q.value = q;
    f.frequency.setValueAtTime(da, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, a), t + durata);
    s.connect(f).connect(volume(forza, attacco, durata, t));
    s.start(t, Math.random()); s.stop(t + durata + 0.02);
  }

  // Motori della navicella: una turbina. Getto di rumore liscio, fischio acuto che sale con la velocità, un fondo grave.
  // Niente onde a dente di sega basse: a 60 colpi al secondo l'orecchio sente un'elica.
  function accendiMotore() {
    const g = ctx.createGain(), cede = ctx.createGain(), soffiante = ctx.createBufferSource();
    g.gain.value = 0; g.connect(cede).connect(banchi.motore);
    soffiante.buffer = rumore; soffiante.loop = true;
    const filtri = [['lowpass', 260, 0.5, 1.5], ['bandpass', 950, 0.5, 0.75], ['highpass', 4200, 0.4, 0.05]].map(([tipo, hz, q, forza]) => {
      const f = ctx.createBiquadFilter(), v = ctx.createGain();
      f.type = tipo; f.frequency.value = hz; f.Q.value = q; v.gain.value = forza;
      soffiante.connect(f).connect(v).connect(g);
      return { f, hz };
    });
    soffiante.start();
    const note = [[1480, 0.05], [2217, 0.022], [110, 0.22]].map(([hz, forza]) => {
      const o = ctx.createOscillator(), v = ctx.createGain();
      o.frequency.value = hz; v.gain.value = forza;
      o.connect(v).connect(g); o.start();
      return { o, hz };
    });
    motore = { g, cede, note, filtri };
  }

  // Il motore è il fondo: quando succede qualcosa si abbassa e poi torna piano. Non per gli spari, che sono continui: andrebbe su e giù.
  function cedi() {
    const t = ctx.currentTime, p = motore.cede.gain;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(0.4, t, 0.03); p.setTargetAtTime(1, t + 0.7, 0.4);
  }

  // Suoni registrati: il file intero, a un'altezza e un volume scelti. tono: 1 = com'è registrato; scivola: di quanto cala in un secondo (effetto Doppler).
  function registrato(nome, forza, { tono = 1, scivola = 1, ritardo = 0, durata = 9, filtro = 0 } = {}) {
    const b = registrati[nome]; if (!b) return;  // non ancora arrivato: per quella volta si tace
    const t = ctx.currentTime + ritardo, s = ctx.createBufferSource(), g = ctx.createGain(), dura = Math.min(durata, b.duration / tono);
    s.buffer = b; s.playbackRate.setValueAtTime(tono, t); s.playbackRate.exponentialRampToValueAtTime(tono * scivola ** dura, t + dura);
    g.gain.setValueAtTime(forza, t); if (durata < 9) g.gain.setTargetAtTime(0, t + durata * 0.6, durata * 0.12);
    if (filtro) { const f = ctx.createBiquadFilter(); f.frequency.value = filtro; s.connect(f).connect(g); } else s.connect(g);
    g.connect(banco); s.start(t); s.stop(t + dura + 0.3);
    sentiti[voce.c] = { nome: voce.nome, t: performance.now() };
  }

  const S = {
    sparo: (e) => {
      if (!pronto('sparo', 0.08)) return;
      const grave = 1 - (e.livello - 1) * 0.09;
      nota({ tipo: 'square', da: 1150 * grave, a: 190 * grave, durata: 0.11, forza: 0.07 });
      nota({ tipo: 'sine', da: 620 * grave, a: 90, durata: 0.13, forza: 0.16 });
      if (e.livello >= 4) soffio({ da: 2600, a: 500, durata: 0.08, forza: 0.06 });
    },
    sparoNemico: () => { if (pronto('sparoNemico', 0.12)) { soffio({ filtro: 'bandpass', da: 900, a: 300, durata: 0.09, forza: 0.16 }); nota({ tipo: 'triangle', da: 240, a: 110, durata: 0.09, forza: 0.12 }); } },
    razzo: () => { if (pronto('razzo', 0.1)) { soffio({ filtro: 'bandpass', da: 500, a: 2600, durata: 0.9, forza: 0.5, attacco: 0.06, q: 1.2 }); soffio({ da: 900, a: 200, durata: 0.5, forza: 0.3 }); } },
    abbattuto: () => {
      if (!pronto('abbattuto', 0.05)) return;
      soffio({ da: 3200, a: 120, durata: 0.55, forza: 0.5 });
      nota({ da: 150, a: 34, durata: 0.5, forza: 0.2 });
      // fischio della caduta
      nota({ da: 1250, a: 320, durata: 1.3, forza: 0.035, attacco: 0.15, ritardo: 0.15 });
    },
    mira: () => { if (pronto('mira', 0.3)) for (const r of [0, 0.16, 0.32]) nota({ tipo: 'square', da: 880, a: 760, durata: 0.09, forza: 0.07, ritardo: r }); },
    // sirena di chi si butta giù: sale mentre arriva, poi passa
    picchiata: () => { if (pronto('picchiata', 0.3)) { nota({ tipo: 'sawtooth', da: 330, a: 980, durata: 1.1, forza: 0.09, attacco: 0.12 }); nota({ tipo: 'sawtooth', da: 337, a: 995, durata: 1.1, forza: 0.06, attacco: 0.12 }); nota({ da: 980, a: 300, durata: 0.5, forza: 0.05, ritardo: 1.1 }); } },
    macerie: () => { if (pronto('macerie', 0.12)) { soffio({ da: 1300, a: 90, durata: 0.9, forza: 0.35 }); for (let i = 0; i < 4; i++) soffio({ filtro: 'bandpass', da: 500 + Math.random() * 700, a: 200, durata: 0.12, forza: 0.22, ritardo: 0.1 + i * 0.13, q: 3 }); } },
    schianto: () => { if (pronto('schianto', 0.08)) { soffio({ da: 700, a: 60, durata: 0.9, forza: 0.38 }); nota({ da: 80, a: 26, durata: 0.7, forza: 0.17 }); } },
    // tamponamento in strada: lamiera e vetri
    botta: () => {
      if (!pronto('botta', 0.4)) return;
      soffio({ filtro: 'bandpass', da: 1100, a: 350, durata: 0.28, forza: 1.3, q: 1.5 });
      for (const hz of [1870, 2630]) nota({ tipo: 'triangle', da: hz, a: hz * 0.93, durata: 0.35, forza: 0.07 });  // la lamiera che risuona
      for (let i = 0; i < 5; i++) soffio({ filtro: 'highpass', da: 5200, a: 3800, durata: 0.09, forza: 0.3, ritardo: 0.1 + i * 0.09 + Math.random() * 0.04 });
    },
    rintocco: ({ vicino = 0, tono = 1, poi = tono }) => { if (pronto('rintocco', 0.4)) registrato('campana', 0.09 + 0.26 * vicino, { tono, scivola: poi / tono }); },
    campaneLontane: () => { if (pronto('campane', 4)) for (let i = 0; i < 4; i++) registrato('campana', 0.11 * (1 - i * 0.15), { ritardo: i, filtro: 1400 }); },
    // cadendo sbatte: colpi soffocati, sempre più vicini
    campanaCade: () => { if (pronto('campanaCade', 0.3)) { registrato('campana', 0.5, { tono: 0.94 }); registrato('campana', 0.4, { tono: 0.9, ritardo: 0.42, durata: 0.5 }); registrato('campana', 0.3, { tono: 1.03, ritardo: 0.68, durata: 0.3 }); } },
    // uno stormo che si alza: tanti battiti d'ala fitti che si allontanano
    ali: () => { if (pronto('ali', 1)) for (let i = 0; i < 26; i++) soffio({ filtro: 'bandpass', da: 1500 + Math.random() * 900, a: 700, durata: 0.08, forza: 0.85 * (1 - i / 30), ritardo: i * 0.075 + Math.random() * 0.03, q: 1.2 }); },
    // la protezione para un urto: un rintocco sordo, niente di rotto
    parato: () => { if (pronto('parato', 0.3)) nota({ tipo: 'triangle', da: 620, a: 410, durata: 0.3, forza: 0.14 }); },
    colpito: (e) => {
      // un aereo addosso: botta di lamiera, diversa da un proiettile
      if (e.scontro) { soffio({ filtro: 'bandpass', da: 1500, a: 260, durata: 0.5, forza: 0.55, q: 2 }); nota({ tipo: 'square', da: 130, a: 38, durata: 0.4, forza: 0.3 }); }
      if (e.danno === 'scudo') { nota({ da: 980, a: 240, durata: 0.5, forza: 0.22 }); nota({ tipo: 'triangle', da: 1470, a: 420, durata: 0.4, forza: 0.12 }); return; }
      soffio({ da: 1800, a: 150, durata: 0.4, forza: 0.45 });
      nota({ tipo: 'sawtooth', da: 210, a: 48, durata: 0.45, forza: 0.25 });
      if (e.danno === 'quota') for (let i = 0; i < 3; i++) nota({ tipo: 'square', da: 440, a: 330, durata: 0.2, forza: 0.08, ritardo: 0.25 + i * 0.28 });
      if (e.danno === 'nucleo') { soffio({ da: 900, a: 40, durata: 1.6, forza: 0.6 }); nota({ da: 110, a: 24, durata: 1.5, forza: 0.6 }); }
    },
    raccolta: (e) => { const base = e.cosa === 'arma' ? 440 : 523; [1, 1.25, 1.5, 2].forEach((k, i) => nota({ tipo: 'triangle', da: base * k, durata: 0.18, forza: 0.16, ritardo: i * 0.06 })); },
    quotaPresto: () => { nota({ da: 300, a: 220, durata: 0.1, forza: 0.12 }); },
    rinasce: () => { soffio({ da: 300, a: 1600, durata: 0.8, forza: 0.25 }); },
    quotaBloccata: () => { if (pronto('bloccata', 0.3)) for (const r of [0, 0.14]) nota({ tipo: 'square', da: 150, durata: 0.1, forza: 0.12, ritardo: r }); },
    passaggio: (e) => {
      const giu = e.a === 'bassa';
      soffio({ filtro: 'bandpass', da: giu ? 2200 : 350, a: giu ? 260 : 2400, durata: 1.8, forza: 0.5, attacco: 0.5 });
      nota({ da: giu ? 380 : 90, a: giu ? 80 : 420, durata: 1.7, forza: 0.16, attacco: 0.3 });
    },
    assalto: () => { for (let i = 0; i < 3; i++) nota({ tipo: 'sawtooth', da: 196, a: 294, durata: 0.55, forza: 0.09, attacco: 0.06, ritardo: i * 0.62 }); nota({ da: 49, durata: 2.6, forza: 0.3, attacco: 0.5 }); },
    crollo: (e) => {
      const g = e.nome === 'corpo' ? 1.7 : 1;
      soffio({ da: 2200, a: 45, durata: 2.2 * g, forza: 0.6 }); nota({ da: 90, a: 20, durata: 1.8 * g, forza: 0.6 });
      for (let i = 1; i < 6 * g; i++) { soffio({ da: 700 + Math.random() * 900, a: 80, durata: 0.35, forza: 0.28, ritardo: 0.2 + i * 0.22 }); nota({ da: 130 - i * 8, a: 30, durata: 0.25, forza: 0.25, ritardo: 0.2 + i * 0.22 }); }
    },
    // avviso importante: due toni alternati, come l'allarme di una cabina. Serve al castello, servirà al boss.
    allarme: () => { if (pronto('allarme', 1)) for (let i = 0; i < 6; i++) { nota({ tipo: 'square', da: i % 2 ? 587 : 880, durata: 0.2, forza: 0.1, ritardo: i * 0.21 }); nota({ tipo: 'triangle', da: i % 2 ? 294 : 440, durata: 0.2, forza: 0.2, ritardo: i * 0.21 }); } },
    disturbo: () => { if (pronto('disturbo', 2)) soffio({ filtro: 'highpass', da: 3800, a: 2600, durata: 0.16, forza: 0.035 }); },
    bomba: () => { nota({ da: 900, a: 260, durata: 0.55, forza: 0.1 }); soffio({ filtro: 'bandpass', da: 1400, a: 400, durata: 0.25, forza: 0.16 }); },
    scoppio: () => { soffio({ da: 1600, a: 70, durata: 0.8, forza: 0.5 }); nota({ da: 110, a: 28, durata: 0.6, forza: 0.5 }); },
    distrutto: (e) => {
      const g = e.cosa === 'deposito' ? 1.5 : 1;
      soffio({ da: 2600, a: 50, durata: 1.3 * g, forza: 0.6 }); nota({ da: 120, a: 22, durata: 1.1 * g, forza: 0.65 });
      soffio({ da: 900, a: 90, durata: 0.9 * g, forza: 0.35, ritardo: 0.22 });
      nota({ tipo: 'triangle', da: 2100, a: 700, durata: 0.5, forza: 0.05, ritardo: 0.1 });
    },
    tonfo: () => { if (pronto('tonfo', 0.1)) { soffio({ da: 1900, a: 300, durata: 0.9, forza: 0.35, attacco: 0.03 }); nota({ da: 95, a: 40, durata: 0.35, forza: 0.35 }); } },
    obiettivo: () => { [523, 659, 784, 1047].forEach((hz, i) => nota({ tipo: 'square', da: hz, durata: 0.22, forza: 0.07, ritardo: 0.35 + i * 0.1 })); },
    compiuta: () => { [392, 523, 659, 784, 1047].forEach((hz, i) => nota({ tipo: 'triangle', da: hz, durata: 0.5, forza: 0.18, ritardo: i * 0.16 })); },
    comunicato: (e) => { if (pronto('comunicato', 0.4)) for (const r of [0, 0.12]) nota({ tipo: 'square', da: e.tono === 'male' ? 190 : 760, durata: 0.07, forza: 0.06, ritardo: r }); },
    ammaccato: () => { if (pronto('ammaccato', 0.06)) { soffio({ filtro: 'bandpass', da: 3400, a: 1500, durata: 0.07, forza: 0.2, q: 3 }); nota({ tipo: 'triangle', da: 1700, a: 900, durata: 0.06, forza: 0.05 }); } },
    fine: () => { [392, 330, 262, 196].forEach((hz, i) => nota({ tipo: 'triangle', da: hz, durata: 0.55, forza: 0.2, ritardo: 0.5 + i * 0.35 })); },
  };

  return {
    avvia,
    get pronti() { return pronti; }, registrati,
    get attivo() { return !!ctx && ctx.state === 'running'; },
    sospendi(si) { if (ctx) si ? ctx.suspend() : ctx.resume(); },
    // Ad audio spento non si prepara nulla, altrimenti partirebbe tutto insieme alla riaccensione.
    suona(tipo, e = {}) { if (!this.attivo || !S[tipo]) return; voce = CANALE_DI[tipo]; banco = banchi[voce.c]; S[tipo](e); if (!tipo.startsWith('sparo') && tipo !== 'rintocco') cedi(); },
    // La turbina sale con la velocità; zero quando non si gioca.
    motore(m, acceso) {
      if (!motore || ctx.state !== 'running') return;
      const t = ctx.currentTime, v = Math.min(1, Math.hypot(m.ufo.vx, m.ufo.vf) / 28);
      const spinta = v * 0.4 + Math.max(0, m.ufo.gas) * 0.3 + Math.abs(m.ufo.ala) * 0.15 + (m.ufo.passaggio ? 0.45 : 0);
      motore.g.gain.setTargetAtTime(acceso || performance.now() < provaMotore ? 0.019 + spinta * 0.008 : 0, t, 0.1);
      for (const n of motore.note) n.o.frequency.setTargetAtTime(n.hz * (1 + spinta * 0.3), t, 0.35);
      motore.filtri[1].f.frequency.setTargetAtTime(motore.filtri[1].hz * (1 + spinta * 1.2), t, 0.3);
    },
    alternaMuto() { muto = !muto; if (uscita) uscita.gain.value = forzaGenerale(); return muto; },
    // Mixer: volumi in percento, canali che hanno appena suonato, ascolto di un suono solo.
    volumi, sentiti, nomi: Object.keys(S),
    get muto() { return muto; },
    regola(canale, v = CANALI[canale].livello) {
      volumi[canale] = v;
      if (!ctx) return;
      if (canale === 'generale') uscita.gain.value = forzaGenerale(); else banchi[canale].gain.value = v / 100;
    },
    prova(canale, quale) {
      const [n, nome, e] = CANALI[canale].voci[quale];
      // l'audio si accende con questo clic: il suono parte appena è pronto
      avvia();
      ctx?.resume().then(() => { if (n === 'motore') { provaMotore = performance.now() + 2000; sentiti.motore = { nome, t: performance.now() }; } else this.suona(n, e); });
    },
    get contesto() { return ctx; },
  };
}
