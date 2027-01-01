// LIVELLI: che cosa arriva, quando e a che quota. Una missione nuova è soprattutto un elenco nuovo.
// t: secondi dall'inizio. finestra: per quanto tempo l'ondata aspetta chi è all'altra quota.
// siti: posizione s lungo la rotta (il terreno scorre di 5,5 al secondo; si vede da circa 100 unità prima).

// Spazi lasciati liberi da case e alberi, dove sorgono i siti (il terreno si ripete ogni 480).
export const SPIANATE = [{ s: 290, lungo: 25 }, { s: 165, lungo: 25 }, { s: 385, lungo: 25 }];

export const FERRARA = {
  nome: 'FERRARA', durata: 186, richiesti: 3,
  siti: [
    { tipo: 'radar', s: 290, cannoni: [[-12, 12], [-2.5, -13], [7, 13]] },
    { tipo: 'deposito', s: 480 + 165, cannoni: [] },
    { tipo: 'antenna', s: 480 + 385, cannoni: [[-12, 13], [-2.5, -13], [7, 12]] },
  ],
  scaletta: [
    // impara a sparare e schivare
    { t: 0.5, quota: 'alta', cosa: 'cuneo', x: 0 }, { t: 4.5, quota: 'alta', cosa: 'coppia', x: -6 }, { t: 8.5, quota: 'alta', cosa: 'fila', x: 6 },
    // primo convoglio: le bombe
    { t: 13, quota: 'alta', finestra: 12, cosa: 'convoglio', x: -4 },
    { t: 27, quota: 'alta', cosa: 'taglio', lato: 1 },
    { t: 33, quota: 'alta', cosa: 'coppia', x: 5 },
    // sotto: il radar
    { t: 40, quota: 'bassa', finestra: 10, cosa: 'elicottero', lato: -1 },
    // ritorno in alto
    { t: 56, quota: 'alta', cosa: 'cuneo', x: 7 }, { t: 60, quota: 'alta', cosa: 'taglio', lato: -1 }, { t: 64, quota: 'alta', cosa: 'fila', x: -6 }, { t: 68, quota: 'alta', cosa: 'cuneo', x: -5 },
    // secondo convoglio, con avanguardia
    { t: 74, quota: 'alta', finestra: 14, cosa: 'taglio', lato: 1 }, { t: 76, quota: 'alta', finestra: 14, cosa: 'convoglio', x: 5 },
    { t: 92, quota: 'alta', cosa: 'coppia', x: -7 },
    // sotto: il deposito, difeso dagli elicotteri
    { t: 101, quota: 'bassa', finestra: 10, cosa: 'elicottero', lato: 1 }, { t: 103, quota: 'bassa', finestra: 10, cosa: 'elicottero', lato: -1 }, { t: 106, quota: 'bassa', finestra: 8, cosa: 'elicottero', lato: 1 },
    // terzo convoglio
    { t: 117, quota: 'alta', cosa: 'cuneo', x: 0 }, { t: 120, quota: 'alta', finestra: 14, cosa: 'convoglio', x: 0 }, { t: 130, quota: 'alta', cosa: 'fila', x: 7 },
    // sotto: l'antenna, il sito più difeso
    { t: 141, quota: 'bassa', finestra: 10, cosa: 'elicottero', lato: -1 }, { t: 147, quota: 'bassa', finestra: 8, cosa: 'elicottero', lato: 1 },
    // crescendo
    { t: 160, quota: 'alta', cosa: 'cuneo', x: -7 }, { t: 163, quota: 'alta', cosa: 'taglio', lato: 1 }, { t: 166, quota: 'alta', cosa: 'taglio', lato: -1 }, { t: 169, quota: 'alta', cosa: 'fila', x: 0 }, { t: 173, quota: 'alta', cosa: 'cuneo', x: 6 },
  ],
};
// Dove stanno i quattro bersagli di un sito: [x, spostamento in avanti]
export const POSTI = [[-17, 3], [-7.5, -5], [2, 5], [11, -3]];
