// LIVELLI: che cosa arriva, quando e a che quota. Una missione nuova è soprattutto un elenco nuovo.
// t: secondi dall'inizio. finestra: per quanto tempo l'ondata aspetta chi è all'altra quota.
// siti: posizione s lungo la rotta (il terreno scorre di 5,5 al secondo; si vede da circa 100 unità prima).

// Spazi lasciati liberi da case e alberi, dove sorgono i siti (il terreno si ripete ogni 480).
export const SPIANATE = [{ s: 290, lungo: 25 }, { s: 165, lungo: 25 }, { s: 25, lungo: 25 }];

// Il Castello Estense, con le torri al loro posto vero: ci si arriva da viale Cavour. x e avanti: distanza dal centro del castello.
// Prima le torri davanti: quelle dietro sono coperte.
export const CASTELLO = {
  s: 1060, giro: 1.69, secondi: 26,
  parti: [
    { nome: 'santaCaterina', x: -11, avanti: -14, hp: 10, punti: 350 }, { nome: 'sanPaolo', x: 14, avanti: -11, hp: 10, punti: 350 },
    { nome: 'leoni', x: -14, avanti: 11, hp: 10, punti: 350 }, { nome: 'marchesana', x: 11, avanti: 14, hp: 10, punti: 350 },
    { nome: 'corpo', x: 0, avanti: -7, hp: 20, punti: 850 },
  ],
};
// I due grattacieli all'imbocco del viale e, oltre il castello, l'arco in fondo alla Giovecca e le mura.
export const GRATTACIELI = 718, ARCO = 1158, MURA = 1182;
// La città prende il posto della campagna in questo tratto (multipli di 40, i riquadri del terreno).
export const CITTA = { da: 680, a: 1200 };

// Piccioni: posati in s, x; si alzano quando la navicella bassa arriva a distanza 'fuga' e girano in tondo (raggio 'gira', altezza 'alto'), attorno a 'verso' se c'è.
export const STORMI = [
  { s: 105, x: -2, quanti: 22, largo: 5, fuga: 40, gira: 9, alto: 9 }, { s: 430, x: 6, quanti: 18, largo: 6, fuga: 34, gira: 8, alto: 6 }, { s: 585, x: -2, quanti: 22, largo: 5, fuga: 40, gira: 9, alto: 9 },
  // in mezzo al viale, poi lo slargo davanti al castello: salgono fra le torri
  { s: 890, x: 0, quanti: 30, largo: 4.5, fuga: 62, gira: 9, alto: 11 }, { s: 1022, x: 6, quanti: 48, largo: 8, fuga: 92, gira: 19, alto: 19, verso: { x: 0, s: 1054 } },
  { s: 1330, x: 4, quanti: 18, largo: 6, fuga: 34, gira: 8, alto: 6 },
];

// I campanili della campagna, che si ripete ogni `giro`. Dove passa la navicella stanno sotto la quota bassa; ai lati sono alti davvero.
// pieve: chiesetta isolata, da costruire tutta (negli altri paesi la chiesa c'è già).
export const CAMPANILI = {
  giro: 480, posti: [
    { x: 1, s: 100.6, h: 6.9 }, { x: 45, s: 330.6, h: 11 }, { x: -46, s: 410, h: 12, pieve: true }, { x: -40, s: 205, h: 10, pieve: true },
    { x: -13, s: 58, h: 6.9, pieve: true }, { x: 6, s: 447, h: 6.9, pieve: true }, { x: -9, s: 327, h: 6.9, pieve: true }, { x: -9, s: 181, h: 6.9, pieve: true },
  ],
};
// Quelli che scampanano e si possono zittire, al loro posto vero: uno subito dopo ogni sito, dove si è già in basso e può avanzare una bomba.
export const CAMPANE = [{ x: -9, s: 327 }, { x: -9, s: 661 }, { x: -9, s: 1287 }];

export const FERRARA = {
  nome: 'FERRARA', durata: 263, richiesti: 3, boss: true, castello: CASTELLO, campane: CAMPANE,
  siti: [
    { tipo: 'radar', s: 290, cannoni: [[-12, 12], [-2.5, -13], [7, 13]] },
    { tipo: 'deposito', s: 480 + 165, cannoni: [] },
    { tipo: 'antenna', s: 960 + 290, dx: 2, cannoni: [[-12, 13], [-2.5, -13], [7, 12]] },
  ],
  // Palloni di sbarramento, l'ultima difesa: file sfalsate [x, s], fra un cavo e l'altro si passa sempre.
  palloni: [[-13, 1382], [9, 1384], [-25, 1398], [-2, 1400], [20, 1399], [-14, 1416], [8, 1414], [25, 1417], [-4, 1431], [16, 1432]],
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
    // sulla città: sotto si entra fra i grattacieli (da soli, a t 117) e si scende viale Cavour; sopra la caccia continua
    { t: 124, quota: 'alta', cosa: 'cuneo', x: 0 }, { t: 129, quota: 'alta', cosa: 'taglio', lato: -1 }, { t: 134, quota: 'alta', cosa: 'pazzo', x: 8 }, { t: 137, quota: 'alta', cosa: 'pazzo', x: -8 }, { t: 142, quota: 'alta', cosa: 'fila', x: -6 }, { t: 148, quota: 'alta', cosa: 'coppia', x: 4 },
    { t: 153, quota: 'alta', cosa: 'taglio', lato: 1 }, { t: 158, quota: 'alta', cosa: 'cuneo', x: -7 }, { t: 163, quota: 'alta', cosa: 'asso', x: 6 }, { t: 171, quota: 'alta', cosa: 'pazzo', x: 0 }, { t: 176, quota: 'alta', cosa: 'fila', x: 7 }, { t: 181, quota: 'alta', cosa: 'taglio', lato: -1 },
    // terzo convoglio
    { t: 189, quota: 'alta', finestra: 14, cosa: 'convoglio', x: 0 }, { t: 199, quota: 'alta', finestra: 8, cosa: 'asso', x: 7 },
    // sotto: l'antenna, il sito più difeso
    { t: 211, quota: 'bassa', finestra: 10, cosa: 'elicottero', lato: -1 }, { t: 217, quota: 'bassa', finestra: 8, cosa: 'cacciatore', lato: 1 },
    // crescendo
    { t: 230, quota: 'alta', cosa: 'cuneo', x: -7 }, { t: 233, quota: 'alta', cosa: 'taglio', lato: 1 }, { t: 236, quota: 'alta', cosa: 'taglio', lato: -1 }, { t: 239, quota: 'alta', cosa: 'fila', x: 0 }, { t: 241, quota: 'alta', cosa: 'pazzo', x: -10 }, { t: 246, quota: 'alta', cosa: 'pazzo', x: 10 }, { t: 243, quota: 'alta', cosa: 'cuneo', x: 6 },
  ],
};
// Dove stanno i quattro bersagli di un sito: [x, spostamento in avanti]
export const POSTI = [[-17, 3], [-7.5, -5], [2, 5], [11, -3]];
