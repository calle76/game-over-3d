// MIXER: pannello coi volumi dei suoni (tasto R). Si usa col mouse, anche mentre si gioca. I livelli restano nel browser.
import { CANALI } from './suoni.js';

const MEMORIA = 'go3d-volumi';
export function leggiVolumi() {
  try {
    const v = JSON.parse(localStorage.getItem(MEMORIA)) || {};
    return Object.fromEntries(Object.entries(v).filter(([, n]) => Number.isFinite(n) && n >= 0 && n <= 300));
  } catch { return {}; }
}

export function creaMixer(suoni, versione) {
  const el = (tag, o = {}, ...figli) => { const e = Object.assign(document.createElement(tag), o); e.append(...figli); return e; };
  const scelti = leggiVolumi(), righe = {};
  const esito = el('textarea', { readOnly: true, rows: 5, hidden: true });
  const testo = () => `VOLUMI ${versione}\n` + Object.keys(CANALI).map((n) => `${n} ${suoni.volumi[n]}`).join(', ');
  const salva = () => { try { localStorage.setItem(MEMORIA, JSON.stringify(scelti)); } catch { /* memoria del browser non disponibile */ } esito.hidden = true; copia.textContent = 'Copia i livelli'; };
  const mostra = (n) => { const v = suoni.volumi[n]; righe[n].cursore.value = v; righe[n].numero.textContent = v; };

  const elenco = el('ul');
  for (const [n, c] of Object.entries(CANALI)) {
    // tabIndex -1: il cursore non si prende mai le frecce, che guidano la navicella
    const cursore = el('input', { type: 'range', min: 0, max: 300, step: 10, tabIndex: -1, ariaLabel: c.nome }), numero = el('span', { className: 'numero' }), chi = el('i');
    cursore.addEventListener('input', () => { scelti[n] = Number(cursore.value); suoni.regola(n, scelti[n]); mostra(n); salva(); });
    const riga = el('li', {}, el('b', { textContent: c.nome }), chi, cursore, numero);
    if (c.voci.length) {
      let quale = 0;
      riga.append(el('button', { textContent: '▶', title: 'Ascolta: a ogni clic il suono dopo', tabIndex: -1, onclick: () => { suoni.prova(n, quale); quale = (quale + 1) % c.voci.length; } }));
    }
    righe[n] = { riga, cursore, numero, chi, t: 0 };
    elenco.append(riga);
  }
  const copia = el('button', { textContent: 'Copia i livelli', tabIndex: -1, onclick: () => {
    esito.value = testo(); esito.hidden = false; esito.select();
    navigator.clipboard?.writeText(esito.value).then(() => { copia.textContent = 'Copiati'; esito.blur(); }, () => {});
  } });
  const azzera = el('button', { textContent: 'Come prima', tabIndex: -1, onclick: () => { for (const n of Object.keys(CANALI)) { delete scelti[n]; suoni.regola(n); mostra(n); } salva(); } });
  const spento = el('p', { className: 'spento-audio', textContent: 'AUDIO SPENTO: premi M' });
  const pannello = el('aside', { id: 'mixer', hidden: true }, el('h2', { textContent: 'SUONI' }), spento, elenco, el('p', {}, copia, ' ', azzera), esito,
    el('p', { className: 'piccolo', textContent: 'Si salva da solo. 100 = com\'è adesso. R per chiudere.' }));
  // dopo un clic i tasti tornano alla navicella; il testo resta selezionato solo se la copia non riesce
  pannello.addEventListener('pointerup', (e) => { if (!e.target.closest('textarea')) document.activeElement?.blur(); });
  pannello.addEventListener('click', (e) => { if (e.target.closest('button') && e.target !== copia) document.activeElement?.blur(); });
  document.body.append(pannello);
  for (const n of Object.keys(CANALI)) mostra(n);

  return {
    alterna() { pannello.hidden = !pannello.hidden; if (pannello.hidden && pannello.contains(document.activeElement)) document.activeElement.blur(); },
    // una volta per fotogramma: accende il canale che sta suonando e scrive quale suono è
    aggiorna() {
      if (pannello.hidden) return;
      spento.hidden = !suoni.muto;
      const ora = performance.now();
      for (const [n, r] of Object.entries(righe)) {
        const s = suoni.sentiti[n];
        if (s && s.t !== r.t) { r.t = s.t; r.chi.textContent = s.nome; }
        r.riga.classList.toggle('suona', !!s && ora - s.t < 900);
      }
    },
  };
}
