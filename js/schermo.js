// SCHERMO: punti, vite, danni, messaggi e riquadri, scritti sopra il disegno.
import { VITE } from './regole.js';

const $ = (id) => document.getElementById(id);
const DANNI = [['scudo', 'SCUDO'], ['stabilizzatori', 'STABILIZZ.'], ['motore', 'MOTORE'], ['arma', 'ARMA'], ['quota', 'QUOTA']];
const NOMI = { scudo: 'SCUDO PERSO', stabilizzatori: 'STABILIZZATORI DANNEGGIATI', motore: 'MOTORE DANNEGGIATO',
  arma: 'ARMA DANNEGGIATA', quota: 'QUOTA BLOCCATA: SERVE UNA RIPARAZIONE', nucleo: 'NUCLEO COLPITO: UNA VITA IN MENO' };

export function creaSchermo() {
  $('danni').innerHTML = DANNI.map(([id, nome]) => `<li id="d-${id}">${nome}</li>`).join('');
  let scade = 0, prima = {};
  const scrivi = (id, testo) => { if (prima[id] !== testo) { prima[id] = testo; $(id).textContent = testo; } };
  const messaggio = (testo, tipo = '') => { $('messaggio').textContent = testo; $('messaggio').className = tipo; scade = 2.2; };

  return {
    messaggio,
    eventi(m) {
      for (const e of m.eventi) {
        if (e.tipo === 'colpito') messaggio(NOMI[e.danno], 'male');
        else if (e.tipo === 'quotaBloccata') messaggio(NOMI.quota, 'male');
        else if (e.tipo === 'evoluzione') messaggio('LA TERRA IMPARA: ' + e.nome, 'male');
        else if (e.tipo === 'quotaAnnullata') messaggio('CAMBIO QUOTA ANNULLATO');
        else if (e.tipo === 'raccolta') messaggio({ arma: 'ARMA POTENZIATA', riparazione: 'RIPARATO', medaglia: 'ENCOMIO +300' }[e.cosa], 'bene');
      }
    },
    aggiorna(m, dt) {
      const u = m.ufo;
      scrivi('punti', String(m.punti).padStart(6, '0'));
      scrivi('vite', '●'.repeat(Math.max(0, u.vite)) + '○'.repeat(VITE - Math.max(0, u.vite)));
      scrivi('arma', 'ARMA ' + u.arma);
      scrivi('quota', u.passaggio ? (u.passaggio.a === 'bassa' ? 'DISCESA' : 'SALITA') : u.quota === 'alta' ? 'QUOTA ALTA' : 'QUOTA BASSA');
      scrivi('attesa', u.attesa !== null ? `CAMBIO QUOTA FRA ${Math.ceil(u.attesa)}` : '');
      for (const [id] of DANNI) $('d-' + id).classList.toggle('rotto', u.danni.applicati.includes(id));
      if (scade > 0 && (scade -= dt) <= 0) messaggio('');
    },
    partita(si) { document.body.classList.toggle('in-partita', si); },
    riquadro(nome) { for (const r of document.querySelectorAll('.riquadro')) r.hidden = r.id !== nome; },
  };
}
