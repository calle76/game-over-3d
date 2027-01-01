// LIVELLI: che cosa arriva, quando e a che quota. Una missione nuova è soprattutto un elenco nuovo.
// t: secondi dall'inizio. finestra: per quanto tempo l'ondata aspetta chi è all'altra quota.
// siti: posizione s lungo la rotta (il terreno scorre di 5,5 al secondo; si vede da circa 100 unità prima).

// Spazi lasciati liberi da case e alberi, dove sorgono i siti (il terreno si ripete ogni 480).
export const SPIANATE = [{ s: 290, lungo: 25 }, { s: 165, lungo: 25 }, { s: 25, lungo: 25 }];

// Il Castello Estense, con le torri al loro posto vero: si vola verso nord. x e avanti: distanza dal centro del castello.
export const CASTELLO = {
  s: 830, giro: -0.472, secondi: 26,
  parti: [
    { nome: 'marchesana', x: 5.5, avanti: -17, hp: 10, punti: 350 }, { nome: 'sanPaolo', x: -17, avanti: -5.5, hp: 10, punti: 350 },
    { nome: 'leoni', x: 17, avanti: 5.5, hp: 10, punti: 350 }, { nome: 'santaCaterina', x: -5.5, avanti: 17, hp: 10, punti: 350 },
    { nome: 'corpo', x: 0, avanti: -7, hp: 20, punti: 850 },
  ],
};
// Il centro storico prende il posto della campagna in questo tratto (multipli di 40, i riquadri del terreno).
export const CITTA = { da: 680, a: 920 };

export const FERRARA = {
  nome: 'FERRARA', durata: 210, richiesti: 3, castello: CASTELLO,
  siti: [
    { tipo: 'radar', s: 290, cannoni: [[-12, 12], [-2.5, -13], [7, 13]] },
    { tipo: 'deposito', s: 480 + 165, cannoni: [] },
    { tipo: 'antenna', s: 960 + 25, dx: 2, cannoni: [[-12, 13], [-2.5, -13], [7, 12]] },
  ],
  scaletta: [
    // impara a sparare e schivare
    { t: 0.5, quota: 'alta', cosa: 'cuneo', x: 0 }, { t: 4.5, quota: 'alta', cosa: 'coppia', x: -6 }, { t: 8.5, quota: 'alta', cosa: 'fila', x: 6 },
    // primo convoglio: le bombe
    { t: 11.5, quota: 'alta', finestra: 13.5, cosa: 'convoglio', x: -4 },
    { t: 27, quota: 'alta', cosa: 'taglio', lato: 1 },
    { t: 33, quota: 'alta', cosa: 'coppia', x: 5 },
    // il primo pazzo, da solo: si impara a riconoscerlo
    { t: 30.5, quota: 'alta', cosa: 'pazzo', x: -6 },
    // sotto: il radar
    { t: 40, quota: 'bassa', finestra: 10, cosa: 'elicottero', lato: -1 },
    // ritorno in alto
    { t: 56, quota: 'alta', cosa: 'cuneo', x: 7 }, { t: 60, quota: 'alta', cosa: 'taglio', lato: -1 }, { t: 64, quota: 'alta', cosa: 'fila', x: -6 }, { t: 68, quota: 'alta', cosa: 'cuneo', x: -5 }, { t: 71, quota: 'alta', cosa: 'pazzo', x: 9 },
    // secondo convoglio, con avanguardia
    { t: 74, quota: 'alta', finestra: 14, cosa: 'taglio', lato: 1 }, { t: 75, quota: 'alta', finestra: 15, cosa: 'convoglio', x: 5 },
    { t: 91, quota: 'alta', finestra: 8, cosa: 'asso', x: -7 },
    // sotto: il deposito, difeso dagli elicotteri
    { t: 101, quota: 'bassa', finestra: 10, cosa: 'elicottero', lato: 1 }, { t: 103, quota: 'bassa', finestra: 10, cosa: 'cacciatore', lato: -1 }, { t: 106, quota: 'bassa', finestra: 8, cosa: 'elicottero', lato: 1 },
    // sulla città: sotto si arriva al castello (da solo, a t 133); sopra la caccia continua
    { t: 116, quota: 'alta', cosa: 'cuneo', x: 0 }, { t: 118, quota: 'bassa', cosa: 'elicottero', lato: -1 }, { t: 121, quota: 'alta', cosa: 'taglio', lato: -1 }, { t: 124, quota: 'bassa', cosa: 'elicottero', lato: 1 }, { t: 127, quota: 'alta', cosa: 'pazzo', x: 8 }, { t: 129, quota: 'alta', cosa: 'pazzo', x: -8 }, { t: 133, quota: 'alta', cosa: 'fila', x: -6 },
    // terzo convoglio
    { t: 141, quota: 'alta', finestra: 14, cosa: 'convoglio', x: 0 }, { t: 151, quota: 'alta', finestra: 8, cosa: 'asso', x: 7 },
    // sotto: l'antenna, il sito più difeso
    { t: 163, quota: 'bassa', finestra: 10, cosa: 'elicottero', lato: -1 }, { t: 169, quota: 'bassa', finestra: 8, cosa: 'cacciatore', lato: 1 },
    // crescendo
    { t: 182, quota: 'alta', cosa: 'cuneo', x: -7 }, { t: 185, quota: 'alta', cosa: 'taglio', lato: 1 }, { t: 188, quota: 'alta', cosa: 'taglio', lato: -1 }, { t: 191, quota: 'alta', cosa: 'fila', x: 0 }, { t: 193, quota: 'alta', cosa: 'pazzo', x: -10 }, { t: 198, quota: 'alta', cosa: 'pazzo', x: 10 }, { t: 195, quota: 'alta', cosa: 'cuneo', x: 6 },
  ],
};
// Dove stanno i quattro bersagli di un sito: [x, spostamento in avanti]
export const POSTI = [[-17, 3], [-7.5, -5], [2, 5], [11, -3]];
