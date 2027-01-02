// SUONI: in parte registrazioni vere (suoni/), in parte costruiti dal browser al momento. Una sola voce per raffica.

// I canali del mixer. Ogni suono sta in un canale solo: [nome nel codice, come lo si chiama a schermo, esempio per l'ascolto].
// `livello` è la partenza in percento: qui si riportano le scelte di Ale.
export const CANALI = {
  generale: { nome: 'TUTTO', livello: 100, voci: [] },
  motore: { nome: 'Motore della navicella', livello: 100, voci: [['motore', 'turbina']] },
  spari: { nome: 'I tuoi spari e le bombe', livello: 100, voci: [['sparo', 'sparo', { livello: 1 }], ['bomba', 'bomba che cade']] },
  nemici: { nome: 'Aerei nemici', livello: 100, voci: [['sparoNemico', 'sparo nemico'], ['mira', 'ti prendono di mira'], ['picchiata', 'picchiata'], ['razzo', 'razzo che parte']] },
  esplosioni: { nome: 'Esplosioni', livello: 100, voci: [['abbattuto', 'aereo abbattuto'], ['trasportatore', 'Trasportatore abbattuto'], ['palloneBrucia', 'pallone che brucia'], ['scoppio', 'bomba a vuoto'], ['distrutto', 'bersaglio distrutto', { cosa: 'deposito' }], ['bossPezzo', 'bombardiere, un pezzo'], ['bossCade', 'bombardiere che cade'], ['razzoGiu', 'razzo abbattuto']] },
  crolli: { nome: 'Crolli', livello: 100, voci: [['casa', 'casa che crolla'], ['sassi', 'casa piccola'], ['campanile', 'campanile'], ['crollo', 'castello', { nome: 'corpo' }]] },
  colpi: { nome: 'Colpi su di te e sui nemici', livello: 100, voci: [['colpito', 'sei colpito', { danno: 'motore' }], ['parato', 'colpo parato'], ['ammaccato', 'nemico ammaccato']] },
  lamiera: { nome: 'Scontri fra auto e lamiera', livello: 100, voci: [['botta', 'scontro fra auto'], ['clacson', 'clacson']] },
  piccioni: { nome: 'Ali dei piccioni', livello: 100, voci: [['ali', 'stormo che si alza']] },
  campane: { nome: 'Campane', livello: 100, voci: [['rintocco', 'campana', { vicino: 0.9 }], ['campaneLontane', 'campane da lontano']] },
  aria: { nome: 'Passaggi e cambio di quota', livello: 100, voci: [['tonfo', 'passaggio vicino, tonfo'], ['passaggio', 'cambio di quota', { a: 'bassa' }], ['quotaPresto', 'quota non pronta'], ['rinasce', 'navicella nuova']] },
  avvisi: { nome: 'Avvisi e segnali', livello: 100, voci: [['allarme', 'allarme'], ['assalto', 'assalto'], ['comunicato', 'comunicato', {}], ['raccolta', 'oggetto raccolto', {}], ['obiettivo', 'obiettivo raggiunto'], ['quotaBloccata', 'quota bloccata'], ['disturbo', 'monitor disturbato'], ['compiuta', 'livello compiuto'], ['fine', 'partita persa']] },
};
const CANALE_DI = Object.fromEntries(Object.entries(CANALI).flatMap(([c, { voci }]) => voci.map(([n, nome]) => [n, { c, nome }])));

// Registrazioni vere, con licenza libera (da dove vengono: README.md)
export const FILE = { campana: 'campana.mp3', aereo: 'aereo.mp3', trasportatore: 'trasportatore.mp3', pallone: 'pallone.mp3', casa: 'casa.mp3', sassi: 'sassi.mp3', massiccia: 'massiccia.mp3', bomba: 'bomba.mp3', target: 'target.mp3', deposito: 'deposito.mp3', torre: 'torre.mp3', castello: 'castello.mp3', campanile: 'campanile.mp3', lamiere: 'lamiere.mp3', urtoBoss: 'urto-boss.mp3', bossAPezzi: 'boss-a-pezzi.mp3', stormo: 'stormo.mp3',
  clacson1: 'clacson-1.mp3', clacson2: 'clacson-2.mp3', clacson3: 'clacson-3.mp3', scontro1: 'scontro-1.mp3', scontro2: 'scontro-2.mp3', scontro3: 'scontro-3.mp3' };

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
    const g = ctx.createGain(), soffiante = ctx.createBufferSource();
    g.gain.value = 0; g.connect(banchi.motore);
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
    motore = { g, note, filtri };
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

  // Uno scoppio registrato, ogni volta un po' più grave o più acuto: due di fila non sono mai uguali.
  const scoppia = (nome, forza) => registrato(nome, forza, { tono: 0.9 + Math.random() * 0.2 });

  let incidente = { n: 1, t: -9 };  // clacson e scontro dello stesso incidente vanno insieme: se ne sceglie uno dei tre a caso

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
    abbattuto: (e) => { if (e.aspetto !== 'trasportatore' && pronto('abbattuto', 0.05)) scoppia(e.castello ? 'massiccia' : 'aereo', 0.5); },  // il Trasportatore ha il suo
    trasportatore: () => { if (pronto('trasportatore', 0.1)) scoppia('trasportatore', 0.5); },
    palloneBrucia: () => { if (pronto('palloneBrucia', 0.1)) scoppia('pallone', 0.5); },
    sassi: () => { if (pronto('sassi', 0.12)) scoppia('sassi', 0.5); },
    campanile: () => { if (pronto('campanile', 0.3)) registrato('campanile', 0.5); },
    casa: () => { if (pronto('casa', 0.12)) scoppia('casa', 0.5); },
    mira: () => { if (pronto('mira', 0.3)) for (const r of [0, 0.16, 0.32]) nota({ tipo: 'square', da: 880, a: 760, durata: 0.09, forza: 0.07, ritardo: r }); },
    // sirena di chi si butta giù: sale mentre arriva, poi passa
    picchiata: () => { if (pronto('picchiata', 0.3)) { nota({ tipo: 'sawtooth', da: 330, a: 980, durata: 1.1, forza: 0.09, attacco: 0.12 }); nota({ tipo: 'sawtooth', da: 337, a: 995, durata: 1.1, forza: 0.06, attacco: 0.12 }); nota({ da: 980, a: 300, durata: 0.5, forza: 0.05, ritardo: 1.1 }); } },
    // incidente in strada: il clacson quando chi sta davanti inchioda, lo scontro quando si toccano
    clacson: () => { if (pronto('clacson', 1.5)) { incidente = { n: 1 + Math.floor(Math.random() * 3), t: ctx.currentTime }; registrato('clacson' + incidente.n, 0.2); } },
    botta: () => { if (pronto('botta', 0.4)) scoppia('scontro' + (ctx.currentTime - incidente.t < 4 ? incidente.n : 1 + Math.floor(Math.random() * 3)), 0.3); },
    rintocco: ({ vicino = 0, tono = 1, poi = tono }) => { if (pronto('rintocco', 0.4)) registrato('campana', 0.09 + 0.26 * vicino, { tono, scivola: poi / tono }); },
    campaneLontane: () => { if (pronto('campane', 4)) for (let i = 0; i < 4; i++) registrato('campana', 0.11 * (1 - i * 0.15), { ritardo: i, filtro: 1400 }); },
    ali: () => { if (pronto('ali', 1)) registrato('stormo', 0.5); },
    // la protezione para un urto: un rintocco sordo, niente di rotto
    parato: () => { if (pronto('parato', 0.3)) nota({ tipo: 'triangle', da: 620, a: 410, durata: 0.3, forza: 0.14 }); },
    colpito: (e) => {
      // la navicella salta in aria
      if (e.danno === 'nucleo') { registrato('massiccia', 0.6); return; }
      // un aereo addosso, il bombardiere o il cavo di un pallone: lamiere che sfregano, non un botto
      if (e.scontro) { if (e.scontro === 'boss') registrato('urtoBoss', 0.6); else registrato('lamiere', 0.5, e.scontro === 'cavo' ? { tono: 1.15, durata: 0.9 } : {}); return; }
      if (e.danno === 'scudo') { nota({ da: 980, a: 240, durata: 0.5, forza: 0.22 }); nota({ tipo: 'triangle', da: 1470, a: 420, durata: 0.4, forza: 0.12 }); return; }
      soffio({ da: 1800, a: 150, durata: 0.4, forza: 0.45 });
      nota({ tipo: 'sawtooth', da: 210, a: 48, durata: 0.45, forza: 0.25 });
      if (e.danno === 'quota') for (let i = 0; i < 3; i++) nota({ tipo: 'square', da: 440, a: 330, durata: 0.2, forza: 0.08, ritardo: 0.25 + i * 0.28 });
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
    crollo: (e) => { registrato(e.nome === 'corpo' ? 'castello' : 'torre', e.nome === 'corpo' ? 0.65 : 0.45); },
    // avviso importante: due toni alternati, come l'allarme di una cabina. Serve al castello, servirà al boss.
    allarme: () => { if (pronto('allarme', 1)) for (let i = 0; i < 6; i++) { nota({ tipo: 'square', da: i % 2 ? 587 : 880, durata: 0.2, forza: 0.1, ritardo: i * 0.21 }); nota({ tipo: 'triangle', da: i % 2 ? 294 : 440, durata: 0.2, forza: 0.2, ritardo: i * 0.21 }); } },
    disturbo: () => { if (pronto('disturbo', 2)) soffio({ filtro: 'highpass', da: 3800, a: 2600, durata: 0.16, forza: 0.035 }); },
    bomba: () => { nota({ da: 900, a: 260, durata: 0.55, forza: 0.1 }); soffio({ filtro: 'bandpass', da: 1400, a: 400, durata: 0.25, forza: 0.16 }); },
    scoppio: () => { scoppia('bomba', 0.5); },
    distrutto: (e) => { if (e.cosa === 'campanile') registrato('campanile', 0.5); else if (e.cosa === 'deposito') registrato('deposito', 0.6); else scoppia('target', 0.5); },
    bossPezzo: () => { if (pronto('bossPezzo', 0.1)) scoppia('target', 0.5); },
    bossCade: () => { registrato('bossAPezzi', 0.65); },
    razzoGiu: () => { if (pronto('razzoGiu', 0.1)) scoppia('casa', 0.35); },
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
    suona(tipo, e = {}) { if (!this.attivo || !S[tipo]) return; voce = CANALE_DI[tipo]; banco = banchi[voce.c]; S[tipo](e); },
    // La turbina sale di tono con la velocità, mai di volume: per Ale il motore che va e viene è brutto. Zero quando non si gioca.
    motore(m, acceso) {
      if (!motore || ctx.state !== 'running') return;
      const t = ctx.currentTime, v = Math.min(1, Math.hypot(m.ufo.vx, m.ufo.vf) / 28);
      const spinta = v * 0.4 + Math.max(0, m.ufo.gas) * 0.3 + Math.abs(m.ufo.ala) * 0.15 + (m.ufo.passaggio ? 0.45 : 0);
      motore.g.gain.setTargetAtTime(acceso || performance.now() < provaMotore ? 0.021 : 0, t, 0.1);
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
