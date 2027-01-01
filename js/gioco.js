// GIOCO: tiene insieme tutto. Fasi: titolo, partita, pausa, fine, misura.
import { creaMondo, passo } from './mondo.js';
import { creaPilota } from './pilota.js';
import { creaVista, QUALITA } from './vista.js';
import { creaSuoni } from './suoni.js';
import { creaComandi } from './comandi.js';
import { creaSchermo } from './schermo.js';
import { creaMisura } from './misura.js';
import { creaTempo, PASSO } from './tempo.js';

export const VERSIONE = '0.3.2';
const $ = (id) => document.getElementById(id);

function leggiQualita() {
  try { const q = localStorage.getItem('go3d-qualita'); return QUALITA.includes(q) ? q : 'media'; } catch { return 'media'; }
}

export function avviaGioco() {
  const vista = creaVista($('tela'), leggiQualita());
  const suoni = creaSuoni(), comandi = creaComandi(), schermo = creaSchermo();
  let fase = 'titolo', mondo = creaMondo({ seme: 7, immortale: true }), pilota = creaPilota({ cambioQuota: 9 });
  let misura = null, attesaFine = 0, daQuando = 0;
  let fuocoBloccato = false, toccoQuota = false, toccoFuoco = false, avvisoAudio = false;
  const tempo = creaTempo();
  $('versione').textContent = VERSIONE;
  $('qualita').textContent = leggiQualita();

  function vai(nuova) {
    fase = nuova;
    daQuando = performance.now();
    tempo.azzera();
    fuocoBloccato = true;
    toccoQuota = toccoFuoco = false;
    schermo.partita(fase === 'partita' || fase === 'pausa' || fase === 'misura');
    schermo.riquadro({ titolo: 'titolo', pausa: 'pausa', fine: 'fine', esito: 'misura' }[fase] || '');
  }
  function inizia(seme = (Math.random() * 1e9) | 0) {
    mondo = creaMondo({ seme });
    schermo.messaggio('SORVOLO AUTORIZZATO');
    avvisoAudio = false;
    attesaFine = 0;
    vai('partita');
  }
  function iniziaMisura() {
    mondo = creaMondo({ seme: 7, immortale: true });
    pilota = creaPilota({ cambioQuota: 12 });
    misura = creaMisura(vista);
    vai('misura');
  }
  function mostraFine() {
    $('rapporto').textContent =
      `MODULO 3D-1 · ESITO DEL SORVOLO\n\nAerei abbattuti .... ${mondo.abbattuti}\nPunti .............. ${mondo.punti}\n` +
      `Durata ............. ${Math.floor(mondo.t)} s\nAtti ostili ........ ${mondo.attiOstili}\n\n` +
      (mondo.attiOstili === 0 ? 'Nota dell\'ufficio: nessun atto ostile. Insolito.' : 'Nota dell\'ufficio: il mezzo non è coperto da garanzia.');
    vai('fine');
  }

  function mostraEsito(testo) { misura = null; $('esito-misura').value = testo; vai('esito'); $('chiudi').focus(); }
  function chiudiEsito() { $('copia').textContent = 'Copia'; document.activeElement?.blur(); vai('titolo'); }

  function tasti(c) {
    const t = c.premuti;
    if (t.size) suoni.avvia();
    if (t.has('KeyM')) schermo.messaggio(suoni.alternaMuto() ? 'AUDIO SPENTO' : 'AUDIO ACCESO');
    // alla fine si aspetta un secondo: chi sta ancora sparando non deve saltare il rapporto
    const via = (t.has('Space') || t.has('Enter')) && (fase !== 'fine' || performance.now() - daQuando > 1000);
    if (fase === 'titolo' || fase === 'fine') {
      if (via) inizia();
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
      for (let n = tempo.passi(dt); n > 0; n--) {
        unPasso(fase === 'partita' ? { ...c, quota: toccoQuota, fuoco: c.fuoco || toccoFuoco } : pilota(mondo));
        toccoQuota = toccoFuoco = false;
      }
      if (fase === 'partita' && mondo.finita) { attesaFine += dt; if (attesaFine > 2) { attesaFine = 0; mostraFine(); } }
    }
    // I browser accendono l'audio solo con un tasto o un clic, non col gamepad.
    if (fase === 'partita' && mondo.t > 2.5 && !avvisoAudio) { avvisoAudio = true; if (!suoni.attivo) schermo.messaggio('PREMI UN TASTO PER L\'AUDIO'); }
    suoni.motore(mondo, fase === 'partita' && !mondo.finita);
    schermo.aggiorna(mondo, dt);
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
      const testo = misura.segna(ms, VERSIONE);
      if (testo) mostraEsito(testo);
    }
  }
  document.addEventListener('visibilitychange', () => {
    prima = null;
    if (document.hidden && fase === 'partita') vai('pausa');
    suoni.sospendi(document.hidden);  // a pagina nascosta i fotogrammi sono fermi: il ronzio va spento qui
  });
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
      get fase() { return fase; }, get mondo() { return mondo; }, suoni, vista, inizia, mostraEsito,
      ferma(si) { fermo = si; prima = null; },
      // manda avanti la partita di n passi senza aspettare il tempo vero, e disegna
      avanza(n, conPilota = true, comando = { dx: 0, df: 0, fuoco: false, quota: false }) {
        const p = creaPilota({ cambioQuota: 1e9 });
        for (let i = 0; i < n; i++) unPasso(conPilota ? p(mondo) : comando);
        schermo.aggiorna(mondo, 0);
        vista.disegna();
      },
    };
  }
}
