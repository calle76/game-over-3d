// GIOCO: tiene insieme tutto. Fasi: titolo, partita, pausa, fine, misura.
import { danneggia, creaMondo, passo, allertaDi, seguitoDi, castelloGiu, portaAlCastello, portaAlBoss, salta, daDietro } from './mondo.js';
import { GENERAZIONI, VOLI, premio } from './regole.js';
import { creaPilota } from './pilota.js';
import { creaVista, QUALITA } from './vista.js';
import { creaSuoni } from './suoni.js';
import { creaMixer, leggiVolumi } from './mixer.js';
import { creaComandi } from './comandi.js';
import { creaSchermo } from './schermo.js';
import { creaMisura } from './misura.js';
import { creaTempo, PASSO } from './tempo.js';

export const VERSIONE = '0.26.2';
// Tasti di Ale per saltare al monumento (N) e al boss (B). A gioco finito si mette false: spariscono tasti e scritta.
const SVILUPPO = true;
const $ = (id) => document.getElementById(id);

function leggiQualita() {
  try { const q = localStorage.getItem('go3d-qualita'); return QUALITA.includes(q) ? q : 'media'; } catch { return 'media'; }
}

function leggiVolo() {
  try { return VOLI[localStorage.getItem('go3d-modo-volo')] ? Number(localStorage.getItem('go3d-modo-volo')) : 2; } catch { return 2; }  // di partenza la SIMULAZIONE, scelta da Ale
}

export function avviaGioco() {
  const vista = creaVista($('tela'), leggiQualita());
  const suoni = creaSuoni(leggiVolumi()), mixer = creaMixer(suoni, VERSIONE), comandi = creaComandi(), schermo = creaSchermo((nome) => { if (fase === 'partita') suoni.suona(nome); });
  let fase = 'titolo', mondo = creaMondo({ seme: 7, immortale: true }), pilota = creaPilota();
  let misura = null, misuraCastello = false, misuraBoss = false, attesaFine = 0, daQuando = 0;
  let fuocoBloccato = false, toccoQuota = false, toccoFuoco = false, toccoBomba = false, avvisoAudio = false;
  const tempo = creaTempo();
  $('versione').textContent = VERSIONE;
  $('sviluppo').hidden = !SVILUPPO;
  $('qualita').textContent = leggiQualita();
  let volo = leggiVolo();
  function scriviVolo() {
    $('volo').textContent = `${volo + 1} ${VOLI[volo].nome}`;
    $('danni').parentElement.dataset.nome = `STATO DEL MEZZO · VOLO ${volo + 1}`;
  }
  scriviVolo();
  // V: il modo di volare cambia subito, anche a metà partita, e resta scelto
  function cambiaVolo() {
    volo = (volo + 1) % VOLI.length;
    try { localStorage.setItem('go3d-modo-volo', volo); } catch { /* memoria del browser non disponibile */ }
    scriviVolo();
    if (fase === 'titolo') return;
    mondo.volo = volo;
    Object.assign(mondo.ufo, { ala: 0, gas: 0, ariaX: 0, ariaF: 0 });
    schermo.messaggio(`VOLO ${volo + 1}: ${VOLI[volo].nome}`);
  }

  function vai(nuova) {
    fase = nuova;
    daQuando = performance.now();
    tempo.azzera();
    fuocoBloccato = true;
    toccoQuota = toccoFuoco = toccoBomba = false;
    schermo.avviso(fase === 'misura' ? 'MISURA IN CORSO: GUIDA IL PILOTA AUTOMATICO, I TUOI TASTI NON CONTANO. ESC PER USCIRE' : '');
    schermo.inPausa(fase === 'pausa');
    schermo.partita(fase === 'partita' || fase === 'pausa' || fase === 'misura');
    schermo.riquadro({ titolo: 'titolo', pausa: 'pausa', fine: 'fine', esito: 'misura' }[fase] || '');
  }
  function inizia(seme = (Math.random() * 1e9) | 0, seguito = {}) {
    mondo = creaMondo({ seme, seguito, volo });
    schermo.pulisci();
    schermo.messaggio(mondo.giro > 1 ? `GIRO ${mondo.giro}: IN VOLO ${GENERAZIONI[mondo.generazione].nome}` : 'SORVOLO AUTORIZZATO', mondo.generazione ? 'male' : '');
    avvisoAudio = false;
    attesaFine = 0;
    vai('partita');
  }
  // Partita nuova già al punto scelto. In volo ci si porta dietro arma, bombe, siti distrutti e atti ostili; dal titolo si parte con l'arma 3.
  function saltaA(dove) {
    const v = ['partita', 'pausa'].includes(fase) ? mondo : null;
    inizia();
    if (v) { Object.assign(mondo.obiettivi, v.obiettivi); Object.assign(mondo, { attiOstili: v.attiOstili, bersagli: v.bersagli, campanili: v.campanili, danni: { ...v.danni } }); mondo.ufo.bombe = v.ufo.bombe; }
    mondo.ufo.arma = v ? v.ufo.arma : 3;
    salta(mondo, dove);
  }
  function iniziaMisura() {
    mondo = creaMondo({ seme: 7, immortale: true });
    pilota = creaPilota();
    misura = creaMisura(vista);
    misuraCastello = misuraBoss = false;
    vai('misura');
  }
  function mostraFine() {
    const fatta = mondo.esito === 'compiuta', o = mondo.obiettivi, chiesti = mondo.livello.richiesti, dopo = seguitoDi(mondo);
    const riga = (nome, valore) => `${(nome + ' ').padEnd(24, '.')} ${valore}\n`;
    const sito = (n) => `${n} su 4${n >= chiesti ? '  raggiunto' : ''}`;
    $('titolo-fine').textContent = fatta ? 'FERRARA SORVOLATA' : 'GAME OVER';
    $('via-fine').textContent = fatta ? `SPAZIO per il giro ${dopo.giro}` : 'SPAZIO per riprovare';
    $('rapporto').textContent = riga('Radar', sito(o.radar)) + riga('Deposito', sito(o.deposito)) + riga('Antenna', sito(o.antenna)) +
      riga('Castello Estense', castelloGiu(mondo) ? 'eliminato' : `${mondo.castello.parti.filter((p) => p.giu).length} torri su 4`) +
      riga('Bombardiere', { cade: 'abbattuto', ritira: 'si è ritirato' }[mondo.boss?.fase] || (mondo.boss ? 'ancora in volo' : 'non incontrato')) +
      (mondo.campanili ? riga('Campanili zittiti', mondo.campanili) : '') +
      riga('Aerei abbattuti', mondo.abbattuti) + riga('Punti', mondo.punti) +
      (fatta ? riga('Premio', { vita: 'una vita e 10 bombe', bombe10: '10 bombe', bombe5: '5 bombe' }[premio(mondo.bersagli)] || 'nessuno') : '') +
      riga('La Terra impara', allertaDi(mondo) + '%') + '\n' +
      (!fatta ? 'Nota dell\'ufficio: il mezzo non è coperto da garanzia.'
        : mondo.attiOstili === 0 ? 'Nota dell\'ufficio: nessun atto ostile. Insolito. I terrestri non si sono armati.'
          : dopo.generazione > mondo.generazione ? `Nota dell'ufficio: per effetto delle sue azioni, al prossimo giro la Terra schiera: ${GENERAZIONI[dopo.generazione].nome}.`
            : 'Nota dell\'ufficio: la Terra non ha nuovi armamenti.');
    vai('fine');
  }

  function mostraEsito(testo) { misura = null; $('esito-misura').value = testo; vai('esito'); $('chiudi').focus(); }
  function chiudiEsito() { $('copia').textContent = 'Copia'; document.activeElement?.blur(); vai('titolo'); }

  function tasti(c) {
    const t = c.premuti;
    if (t.size) suoni.avvia();
    if (t.has('KeyM')) schermo.messaggio(suoni.alternaMuto() ? 'AUDIO SPENTO' : 'AUDIO ACCESO');
    if (t.has('KeyR')) mixer.alterna();
    if (t.has('KeyV') && ['titolo', 'partita', 'pausa'].includes(fase)) cambiaVolo();
    if (SVILUPPO && ['titolo', 'fine', 'partita', 'pausa'].includes(fase)) {
      const dove = t.has('KeyB') ? 'boss' : t.has('KeyN') ? 'monumento' : '';
      if (dove) { saltaA(dove); return; }
    }
    // alla fine si aspetta un secondo: chi sta ancora sparando non deve saltare il rapporto
    const via = (t.has('Space') || t.has('Enter')) && (fase !== 'fine' || performance.now() - daQuando > 1000);
    if (fase === 'titolo' || fase === 'fine') {
      if (via) inizia(undefined, fase === 'fine' && mondo.esito === 'compiuta' ? seguitoDi(mondo) : {});
      else if (t.has('KeyT')) iniziaMisura();
      else if (t.has('KeyG')) {
        const q = QUALITA[(QUALITA.indexOf(leggiQualita()) + 1) % QUALITA.length];
        try { localStorage.setItem('go3d-qualita', q); } catch { /* memoria del browser non disponibile */ }
        location.reload();
      }
    } else if (fase === 'partita' && (t.has('KeyP') || t.has('Escape'))) vai('pausa');
    else if (fase === 'pausa') {
      if (t.has('KeyP') || t.has('Escape') || via) vai('partita');
    } else if (fase === 'misura' && t.has('Escape')) { misura = null; vai('titolo'); }
    else if (fase === 'esito' && (via || t.has('Escape'))) chiudiEsito();
  }

  // Un passo di partita e tutto ciò che ne segue (suoni, scritte).
  function unPasso(c) {
    passo(mondo, c, PASSO);
    const sonoro = fase === 'partita';
    if (sonoro) for (const e of mondo.eventi) suoni.suona(e.tipo, e);
    if (sonoro || fase === 'misura') schermo.eventi(mondo);
    vista.aggiorna(mondo, PASSO);
    danneggia(mondo, vista.rotti.splice(0));
    for (const s of vista.effetti.suoni.splice(0)) if (sonoro) suoni.suona(s);
  }

  function fotogramma(dt) {
    const c = comandi.leggi();
    tasti(c);
    if (fase !== 'pausa') {
      // Chi ha premuto SPAZIO per partire o riprendere non spara finché non lo lascia.
      if (!c.fuoco) fuocoBloccato = false;
      if (fuocoBloccato) c.fuoco = false;
      // Un tocco arrivato in un fotogramma senza passi aspetta il prossimo passo.
      toccoQuota = toccoQuota || c.quota;
      toccoFuoco = toccoFuoco || c.fuoco;
      toccoBomba = toccoBomba || c.bomba;
      for (let n = tempo.passi(dt); n > 0; n--) {
        // visto da dietro si guida come con la cloche: giù per salire, su per scendere
        unPasso(fase === 'partita' ? { ...c, df: daDietro(mondo) ? -c.df : c.df, quota: toccoQuota, bomba: toccoBomba, fuoco: c.fuoco || toccoFuoco } : pilota(mondo));
        toccoQuota = toccoFuoco = toccoBomba = false;
      }
      if (fase === 'titolo' && mondo.finita) mondo = creaMondo({ seme: 7, immortale: true });
      if (fase === 'partita' && mondo.finita) { attesaFine += dt; if (attesaFine > 2) { attesaFine = 0; mostraFine(); } }
    }
    // I browser accendono l'audio solo con un tasto o un clic, non col gamepad.
    if (fase === 'partita' && mondo.t > 2.5 && !avvisoAudio) { avvisoAudio = true; if (!suoni.attivo) schermo.messaggio('PREMI UN TASTO PER L\'AUDIO'); }
    suoni.motore(mondo, fase === 'partita' && !mondo.finita);
    if (fase === 'pausa') schermo.tasti(comandi.tenuti());
    schermo.aggiorna(mondo, dt);
    mixer.aggiorna();
    vista.disegna();
  }

  let prima = null, fermo = false;
  function giro(ora) {
    requestAnimationFrame(giro);
    if (fermo) return;
    const ms = prima === null ? 16.7 : ora - prima;
    prima = ora;
    fotogramma(Math.min(ms / 1000, 0.1));
    if (misura) {
      // presto si va ai grattacieli, poi viale e castello: la parte più pesante
      if (!misuraCastello && misura.secondi() > 22) { misuraCastello = true; mondo = creaMondo({ seme: 7, immortale: true }); portaAlCastello(mondo, 400); }
      // gli ultimi 15 secondi sono del boss
      if (!misuraBoss && misura.secondi() > 65) { misuraBoss = true; mondo = creaMondo({ seme: 7, immortale: true }); portaAlBoss(mondo); }
      const testo = misura.segna(ms, VERSIONE);
      if (testo) mostraEsito(testo);
    }
  }
  document.addEventListener('visibilitychange', () => {
    prima = null;
    if (document.hidden && fase === 'partita') vai('pausa');
    suoni.sospendi(document.hidden);  // a pagina nascosta i fotogrammi sono fermi: il ronzio va spento qui
  });
  // finestra ancora visibile ma senza fuoco: i tasti non arrivano più, quindi ci si ferma
  window.addEventListener('blur', () => { if (fase === 'partita') vai('pausa'); });
  $('copia').addEventListener('click', () => {
    $('esito-misura').select();
    navigator.clipboard?.writeText($('esito-misura').value).then(() => { $('copia').textContent = 'Copiato'; }, () => {});
  });
  $('chiudi').addEventListener('click', chiudiEsito);

  vai('titolo');
  requestAnimationFrame(giro);

  // Aggancio per i collaudi: la pagina va aperta con #collaudo
  if (location.hash === '#collaudo') {
    window.__gioco = {
      get fase() { return fase; }, get mondo() { return mondo; }, suoni, vista, inizia, mostraEsito, portaAlCastello: (f) => portaAlCastello(mondo, f), portaAlBoss: (obiettivi) => portaAlBoss(mondo, obiettivi),
      ferma(si) { fermo = si; prima = null; },
      // manda avanti la partita di n passi senza aspettare il tempo vero, e disegna
      avanza(n, conPilota = true, comando = { dx: 0, df: 0, fuoco: false, quota: false, bomba: false }, quote = false, muto = false) {
        const p = creaPilota({ quote });
        for (let i = 0; i < n; i++) unPasso(conPilota ? p(mondo) : comando);
        if (muto) return;  // solo i passi, senza disegnare
        schermo.aggiorna(mondo, 0);
        vista.disegna();
      },
    };
  }
}
