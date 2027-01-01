// SCHERMO: tutto ciò che è scritto sta nelle fasce ai lati, lo schermo di gioco resta libero.
import { VITE, BOMBE_MAX, GENERAZIONI, generazioneDopo } from './regole.js';
import { allertaDi } from './mondo.js';

const $ = (id) => document.getElementById(id);
const DANNI = [['scudo', 'SCUDO'], ['stabilizzatori', 'STABILIZZATORI'], ['motore', 'MOTORE'], ['arma', 'ARMA'], ['quota', 'QUOTA']];
const NOMI = { scudo: 'SCUDO PERSO', stabilizzatori: 'STABILIZZATORI DANNEGGIATI', motore: 'MOTORE DANNEGGIATO',
  arma: 'ARMA DANNEGGIATA', quota: 'QUOTA BLOCCATA: SERVE UNA RIPARAZIONE', nucleo: 'NUCLEO COLPITO: UNA VITA IN MENO' };
const LENTI = { stabilizzatori: { '-1': ': A SINISTRA VAI PIANO', 1: ': A DESTRA VAI PIANO' }, motore: { '-1': ': INDIETRO VAI PIANO', 1: ': IN AVANTI VAI PIANO' } };
const SITI = [['radar', 'RADAR'], ['deposito', 'DEPOSITO'], ['antenna', 'ANTENNA']];
const FATTO = { radar: 'RADAR NEUTRALIZZATI', deposito: 'DEPOSITO NEUTRALIZZATO', antenna: 'ANTENNE NEUTRALIZZATE' };

export function creaSchermo() {
  $('danni').innerHTML = DANNI.map(([id, nome]) => `<li id="d-${id}">${nome}</li>`).join('');
  $('obiettivi').innerHTML = SITI.map(([id, nome]) => `<li id="o-${id}">${nome}<i></i></li>`).join('');
  let prima = {};
  const scrivi = (id, testo) => { if (prima[id] !== testo) { prima[id] = testo; $(id).textContent = testo; } };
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
        if (e.tipo === 'colpito') messaggio(NOMI[e.danno] + (LENTI[e.danno]?.[e.lato] || ''), 'male');
        else if (e.tipo === 'comunicato') messaggio(e.testo, e.tono);
        else if (e.tipo === 'obiettivo') messaggio(FATTO[e.cosa], 'bene');
        else if (e.tipo === 'quotaBloccata') messaggio(NOMI.quota, 'male');
        else if (e.tipo === 'quotaAnnullata') messaggio('CAMBIO QUOTA ANNULLATO');
        else if (e.tipo === 'raccolta' && e.cosa !== 'bomba') messaggio({ arma: 'ARMA POTENZIATA', riparazione: 'RIPARATO', medaglia: 'ENCOMIO +300' }[e.cosa], 'bene');
      }
    },
    aggiorna(m) {
      const u = m.ufo;
      scrivi('punti', String(m.punti).padStart(6, '0'));
      scrivi('vite', '●'.repeat(Math.max(0, u.vite)) + '○'.repeat(Math.max(0, VITE - u.vite)));
      scrivi('arma', `LIVELLO ${u.arma}`);
      scrivi('bombe', '●'.repeat(u.bombe) + '○'.repeat(BOMBE_MAX - u.bombe));
      scrivi('abbattuti', String(m.abbattuti));
      scrivi('quota', u.passaggio ? (u.passaggio.a === 'bassa' ? 'DISCESA' : 'SALITA') : u.quota === 'alta' ? 'QUOTA ALTA' : 'QUOTA BASSA');
      scrivi('attesa', u.attesa !== null ? `${u.quota === 'alta' ? 'SCENDO' : 'SALGO'} FRA ${Math.ceil(u.attesa)}` : '');
      for (const [id] of DANNI) $('d-' + id).classList.toggle('rotto', u.danni.applicati.includes(id));
      for (const [id] of SITI) {
        const n = m.obiettivi[id], chiesti = m.livello.richiesti, testo = '■'.repeat(n) + '□'.repeat(Math.max(0, chiesti - n));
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
    partita(si) { document.body.classList.toggle('in-partita', si); },
    riquadro(nome) { for (const r of document.querySelectorAll('.riquadro')) r.hidden = r.id !== nome; },
  };
}
