// SCHERMO: tutto ciò che è scritto sta nelle fasce ai lati, lo schermo di gioco resta libero.
import { ASSALTO, VITE, BOMBE_MAX, GENERAZIONI, generazioneDopo } from './regole.js';
import { allertaDi, allarmeDi, daDietro, ordineCastello } from './mondo.js';
import { avvisoBoss, statoBoss, ordineBoss } from './boss.js';

const $ = (id) => document.getElementById(id);
const DANNI = [['scudo', 'SCUDO'], ['stabilizzatori', 'STABILIZZATORI'], ['motore', 'MOTORE'], ['arma', 'ARMA'], ['quota', 'QUOTA']];
const NOMI = { scudo: 'SCUDO PERSO', stabilizzatori: 'STABILIZZATORI DANNEGGIATI', motore: 'MOTORE DANNEGGIATO',
  arma: 'ARMA DANNEGGIATA', quota: 'QUOTA BLOCCATA: SERVE UNA RIPARAZIONE', nucleo: 'NUCLEO COLPITO: UNA VITA IN MENO' };
const LENTI = { stabilizzatori: { '-1': ': A SINISTRA VAI PIANO', 1: ': A DESTRA VAI PIANO' }, motore: { '-1': ': INDIETRO VAI PIANO', 1: ': IN AVANTI VAI PIANO' } };
// Visto da dietro avanti e indietro diventano su e giù, e il motore rotto frena lì.
function frenata(id, lato, dentro) {
  if (!lato) return '';
  return 'PIANO ' + (id === 'stabilizzatori' ? (lato > 0 ? 'A DESTRA ▶' : '◀ A SINISTRA') : dentro ? (lato > 0 ? 'A SALIRE ▲' : 'A SCENDERE ▼') : lato > 0 ? 'IN AVANTI ▲' : 'ALL\'INDIETRO ▼');
}
const SITI = [['radar', 'RADAR'], ['deposito', 'DEPOSITO'], ['antenna', 'ANTENNA']], TUTTI = [...SITI, ['castello', 'CASTELLO']];
const FATTO = { radar: 'RADAR NEUTRALIZZATI', deposito: 'DEPOSITO NEUTRALIZZATO', antenna: 'ANTENNE NEUTRALIZZATE' };

// suona: funzione che fa un rumore col nome dato
export function creaSchermo(suona) {
  $('danni').innerHTML = DANNI.map(([id, nome]) => `<li id="d-${id}"><span>${nome}</span><i></i></li>`).join('');
  $('obiettivi').innerHTML = TUTTI.map(([id, nome]) => `<li id="o-${id}">${nome}<i></i></li>`).join('');
  let prima = {};
  const scrivi = (id, testo) => { if (prima[id] !== testo) { prima[id] = testo; $(id).textContent = testo; } };
  // I monitor fanno i capricci: un disturbo ogni tanto, e con i danni qualcuno resta senza segnale per un attimo.
  const monitor = [...document.querySelectorAll('.monitor')];
  let prossimo = 5;
  const guasto = (q, tipo, ms) => { if (q.classList.contains(tipo)) return; q.classList.add(tipo); setTimeout(() => q.classList.remove(tipo), ms); };
  const disturbi = (danni, dt) => {
    prossimo -= dt;
    if (prossimo > 0) return;
    prossimo = (4 + Math.random() * 7) / (1 + danni * 0.45);
    const q = monitor[Math.floor(Math.random() * monitor.length)];
    // le comunicazioni possono saltare, mai spegnersi: servono per giocare
    if (danni >= 2 && Math.random() < 0.35 && !q.querySelector('#messaggi, #quota')) guasto(q, 'spento', 1300); else guasto(q, 'disturbo', 520);
    suona?.('disturbo');
  };
  // il più recente in cima, al massimo quattro
  const messaggio = (testo, tono = '') => {
    const li = document.createElement('li');
    li.textContent = testo; li.className = tono;
    $('messaggi').prepend(li);
    while ($('messaggi').children.length > 4) $('messaggi').lastChild.remove();
  };

  return {
    messaggio,
    pulisci() { $('messaggi').replaceChildren(); },
    eventi(m) {
      for (const e of m.eventi) {
        if (e.tipo === 'colpito') { for (const q of monitor) if (Math.random() < 0.6) guasto(q, 'disturbo', 520); messaggio((e.scontro === 'cavo' ? 'CAVO! ' : e.scontro ? 'SCONTRO! ' : '') + NOMI[e.danno] + (LENTI[e.danno]?.[e.lato] || ''), 'male'); }
        else if (e.tipo === 'comunicato') messaggio(e.testo, e.tono);
        else if (e.tipo === 'obiettivo') messaggio(FATTO[e.cosa], 'bene');
        else if (e.tipo === 'assalto') messaggio('VIALE CAVOUR. COME UNA CLOCHE: GIÙ PER SALIRE, SU PER SCENDERE. CAMBIA ALTEZZA PER SCHIVARE', 'avviso');
        else if (e.tipo === 'boss') messaggio('DA DIETRO SI GUIDA COME UNA CLOCHE: GIÙ PER SALIRE, SU PER SCENDERE', 'avviso');
        else if (e.tipo === 'quotaBloccata') messaggio(NOMI.quota, 'male');
        else if (e.tipo === 'raccolta' && e.cosa !== 'bomba') messaggio({ arma: 'ARMA POTENZIATA', riparazione: 'RIPARATO', medaglia: 'ENCOMIO +300' }[e.cosa], 'bene');
      }
    },
    aggiorna(m, dt = 0) {
      const u = m.ufo;
      scrivi('punti', String(m.punti).padStart(6, '0'));
      scrivi('vite', '●'.repeat(Math.max(0, u.vite)) + '○'.repeat(Math.max(0, VITE - u.vite)));
      scrivi('arma', `LIVELLO ${u.arma}`);
      scrivi('bombe', '●'.repeat(u.bombe) + '○'.repeat(BOMBE_MAX - u.bombe));
      scrivi('abbattuti', String(m.abbattuti));
      const k = m.castello, q = avvisoBoss(m) || allarmeDi(m);
      if (q) { scrivi('allarme-titolo', q.titolo); scrivi('allarme-testo', q.testo); }
      if (prima.allarme !== !!q) { prima.allarme = !!q; $('allarme').hidden = !q; }
      const o = ordineBoss(m) || ordineCastello(m);
      if (o) scrivi('ordine', o.testo);
      if (prima.tipoOrdine !== (o?.tipo || '')) { prima.tipoOrdine = o?.tipo || ''; $('ordine').hidden = !o; $('ordine').className = prima.tipoOrdine; }
      disturbi(u.danni.applicati.length, dt);
      scrivi('quota', m.boss ? 'BOMBARDIERE' : k?.dentro ? (k.f > ASSALTO.planata.a ? 'PLANATA' : k.f > ASSALTO.ferma + 60 ? 'VIALE CAVOUR' : 'ASSALTO') : u.passaggio ? (u.passaggio.a === 'bassa' ? 'DISCESA' : 'SALITA') : u.quota === 'alta' ? 'QUOTA ALTA' : 'QUOTA BASSA');
      scrivi('attesa', m.boss ? statoBoss(m) : k?.dentro ? (k.chiude !== null ? 'SI RISALE' : k.f > ASSALTO.ferma ? 'Z PER RISALIRE' : `SI RISALE FRA ${Math.ceil(k.resta)} · Z ORA`) : k && k.aspetta !== null && !u.passaggio ? `SCENDI CON Z: ${Math.ceil(k.aspetta)}` : '');
      for (const [id] of DANNI) $('d-' + id).classList.toggle('rotto', u.danni.applicati.includes(id));
      // da che parte si va piano resta scritto, e si accende mentre si spinge da quella parte
      for (const [id, v] of [['stabilizzatori', u.vx], ['motore', u.vf]]) {
        const lato = u.danni.dettagli[id], testo = frenata(id, lato, daDietro(m)), riga = $('d-' + id);
        if (prima['f-' + id] !== testo) { prima['f-' + id] = testo; riga.querySelector('i').textContent = testo; }
        riga.classList.toggle('frena', !!lato && v * lato > 3);
      }
      for (const [id] of TUTTI) {
        const c = id === 'castello', n = c ? m.castello.parti.filter((p) => p.giu).length : m.obiettivi[id], chiesti = c ? m.castello.parti.length : m.livello.richiesti, testo = '■'.repeat(n) + '□'.repeat(Math.max(0, chiesti - n));
        if (prima['o-' + id] === testo) continue;
        prima['o-' + id] = testo;
        $('o-' + id).querySelector('i').textContent = testo;
        $('o-' + id).classList.toggle('fatto', n >= chiesti);
      }
      const a = allertaDi(m), dopo = generazioneDopo(m.generazione, a);
      if (prima.allerta !== a) { prima.allerta = a; $('allerta').style.width = a + '%'; $('allerta').classList.toggle('alta', a >= 75); }
      scrivi('terra', dopo > m.generazione ? `AL PROSSIMO GIRO: ${GENERAZIONI[dopo].nome}` : 'NESSUN NUOVO ARMAMENTO');
    },
    avviso(testo) { $('avviso').textContent = testo; },
    tasti(elenco) { scrivi('tasti', elenco.join(' + ') || 'nessuno'); },
    inPausa(si) { document.body.classList.toggle('in-pausa', si); },
    partita(si) { document.body.classList.toggle('in-partita', si); },
    riquadro(nome) { for (const r of document.querySelectorAll('.riquadro')) r.hidden = r.id !== nome; },
  };
}
