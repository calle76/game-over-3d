// REGOLE: numeri e regole pure del gioco (danni, armi, quota). Niente grafica, niente suoni.
// Unità: campo largo 54 (x da -27 a 27); "f" è la distanza in avanti, "y" l'altezza dal suolo.

export const CAMPO = { xMax: 27, fMin: 13, fMax: 57, fNascita: 82, fUscita: 3, fVisibile: 72 };  // fVisibile: bordo alto dello schermo
export const QUOTA_ALTA = 34;
export const QUOTA_BASSA = 8;
export const RIPOSO_QUOTA = 2.0;      // secondi dopo l'arrivo in cui Z non risponde: nel passaggio non si viene colpiti, sarebbe una schivata gratis
export const DURATA_PASSAGGIO = 1.2;  // secondi per scendere o salire
export const RINASCITA = 1.5;         // secondi fra l'esplosione e la navicella nuova
export const VELOCITA_UFO = 25;
export const INERZIA_UFO = 0.15;     // secondi per prendere velocità: la navicella ha un peso
// Modi di volare, si cambiano con V. Il primo è quello semplice: il tasto comanda la velocità.
// Negli altri il tasto comanda l'ala e il motore: prima ci si inclina, poi si scivola. Secondi per inclinarsi (ala),
// per prendere e perdere velocità di lato (slancio) e in avanti (spinta); aria: forza dei sobbalzi; piega: quanto si inclina.
export const VOLI = [
  { nome: 'PRONTO' },
  { nome: 'PESANTE', ala: 0.09, slancio: 0.26, spinta: 0.28, aria: 1, piega: 0.75 },
  { nome: 'SIMULAZIONE', ala: 0.18, slancio: 0.45, spinta: 0.5, aria: 2.4, piega: 1 },
];
export const SPINTA_NEMICI = 90;     // quanto in fretta un aereo può cambiare velocità di lato: niente scatti da insetto
export const VELOCITA_TERRENO = 5.5;  // ben più lento dei nemici: altrimenti sembrano fermi sul terreno e l'ombra non si muove
export const VELOCITA_COLPO = 62;
export const VELOCITA_COLPO_NEMICO = 21;  // più dei jet più veloci, se no superano i loro colpi
export const PAUSA_SPARO = 0.2;
export const INVULNERABILE = 1.5;
export const URTO = { lato: 1.6, lungo: 0.7 };  // aereo contro navicella: margine oltre la sagoma del nemico (2 di lato). Le ali disegnate si sfiorano a 5,5 fra i centri: a 3,6 si sovrappongono parecchio
export const VITE = 3;
export const LIVELLO_ARMA_MAX = 5;
export const MIRA_MAX = Math.PI / 3;  // i nemici sparano solo in un cono di 60 gradi verso il basso
export const INTERMEDI = ['stabilizzatori', 'motore', 'arma'];

export const LENTO_SE_ROTTO = 0.6;  // stabilizzatori o motore danneggiati: velocità dal lato guasto

// ---- Bombe: le porta il Trasportatore in alto, si usano in basso ----
export const BOMBE_MAX = 10, BOMBE_PER_CONVOGLIO = 5;
// Campanili: fin dove si sentono, ogni quanti secondi batte il batacchio (sempre uguale: una campana ha la sua cadenza), di quanto sale e poi scende la nota passandoci sopra (poco e per gradi: caricato sembra finto), punti, e quanto si offende la Terra (un bersaglio vale 5)
export const CAMPANE = { davanti: 46, dietro: 30, doppler: 0.05, cadenza: 1, punti: 100 };
export const MIRA_BOMBA = { lato: 3.4, da: 5, a: 44, fino: 80 };  // bersaglio agganciato: quanto di lato, da che distanza a che distanza; fino: oltre, è fuori dallo schermo

// ---- Viale Cavour e castello, visti da dietro: su e giù cambiano l'altezza, il mondo si ferma davanti alle mura ----
export const ASSALTO = {
  entra: 415, ferma: 62,            // distanza dal castello: dove comincia la scena (prima dei grattacieli) e dove ci si ferma
  anticipo: 50, ultima: 85,         // in alto: Z vale già un po' prima dei grattacieli, e fin quasi al castello
  corsa: 1.8,                       // ci si avvicina più in fretta del volo normale
  pazienza: 15,                     // secondi in cui il mondo aspetta chi è ancora in alto, come nel 2D
  planata: { da: 345, a: 290, alta: 20, bassa: 9, stretto: 5 },  // fra i grattacieli si passa alti e dritti; poi si scende da soli, ma chi tocca su o giù comanda subito
  difesa: [305, 255, 205, 150, 100], respiro: 2.5,  // a che distanza dal castello si alza ogni gruppo di difensori, e quanto passa almeno fra due
  torri: 8,                         // secondi dall'inizio: prima non sparano, anche se si è già vicini
  xMax: 21, yMin: 6.5, yMax: 15, f: 16,
  mira: { da: 3.5, apre: 0.09, tiene: 1.35 },  // aggancio dei difensori: mezza larghezza da vicino, quanto si apre con la distanza, quanto si tiene chi è già preso
  largo: 3.3,                       // mezza larghezza di una torre per i colpi
  sopra: 11, muro: 9.5, lato: 18,   // da che altezza si passa sopra le mura e si prendono le torri dietro; dove sta il muro davanti e quanto è largo
  tiene: 0.8,                       // di quanto si può riscendere senza perdere la torre agganciata
  cima: 13.5, basso: 6,             // a che altezza si colpiscono le torri e il corpo centrale
  // i cannoni: sul terrazzo di ogni torre e sul tetto dell'ingresso. dx, davanti: dal centro della parte; avvisa: da quanti secondi prima la bocca si accende; arriva: il colpo ci mette almeno così tanto, per poterlo schivare
  cannone: { torre: { dx: 0, davanti: 3.1, y: 13.5 }, corpo: { dx: 2, davanti: 11, y: 9.6 }, lungo: 2.8, avvisa: 0.6, arriva: 1.6 },
  dopo: 5,                        // secondi per godersi il crollo finale
};

// ---- Caratteri: ognuno si riconosce da come vola, e avvisa prima di fare male ----
export const PAZZO = { mira: 0.85, velocita: 34, da: 67, hp: 3, slancio: 0.4 };  // dondola le ali, sceglie dove buttarsi, poi non cambia più idea. Ferito, parte subito
export const SCORTA = { hp: 2, parte: [0.5, 0.2, 0.9] };                 // secondi dal primo colpo al convoglio: sinistra, centro, destra
export const ASSO = { lontano: 47, resta: 10, segue: 10, schiva: 24, pausaSchivata: 1.7 };  // ti sta davanti, scarta i colpi, spara a coppie
export const CACCIATORE = { lontano: 42, resta: 8, segue: 5, pausa: 2.6 };  // si ferma a mezz'aria e spara tre colpi; ferito, scappa

// ---- Palloni di sbarramento: alto = altezza del pallone; scarto = quanto più avanti lo si vede (la telecamera sta 76 sopra la navicella) ----
export const PALLONE = {
  alto: 43, scarto: 76 / (76 - 9), hp: 2, punti: 150, vento: 1.3, finito: 5,
  largo: 2.9, lungo: 4.4,           // dove i colpi lo prendono
  cavo: { lato: 2.1, lungo: 1.4 },  // navicella contro cavo: conta la parte interna delle ali, non la punta
};

// ---- Boss di Ferrara: bombardiere a elica. Un duello a passaggi: carica di fronte, sorpasso da dietro, virata in fondo ----
// dx, dy, df: dove sta ogni parte rispetto al centro, con df in avanti verso il muso
export const BOSS = {
  campo: { xMax: 21, yMin: 30, yMax: 41, f: 16 },
  attende: 1.8, annuncia: 2.4, ritiro: 180, dopo: 6.5,   // la telecamera scende, poi lui spunta in fondo
  carica: { da: 150, a: -30, velocita: 34, fissa: 85, x: 14, yMin: 32.4, yMax: 38.6, laterale: 15 },  // fin dove corregge la rotta: poi tira dritto e ci si scansa
  spara: { da: 142, a: 74 },                             // fra queste distanze spara: più vicino non si farebbe in tempo a schivare
  dietro: 1.2,                                           // secondi in cui non si vede: sta virando alle nostre spalle
  sorpasso: { da: -35, a: 92, svelto: 40, piano: 12, rallenta: 3.2, alto: 57, y: 29, scoperto: 34 },  // da 'scoperto' in poi il reattore si colpisce
  virata: { da: 150, raggio: 14, velocita: 40, secondi: 2.6 },
  urto: 5,                                               // quanto si ammacca lui se ci si scontra
  parti: [
    { nome: 'cannone', dx: 0, dy: -2.8, df: 12, hp: 16, punti: 500, largo: 2.8, alto: 5, pausa: 0.8, prima: 0.2 },
    { nome: 'sinistro', dx: -8.2, dy: -1.2, df: 5, hp: 6, punti: 200, largo: 2, alto: 5, pausa: 1, prima: 0.5 },
    { nome: 'destro', dx: 8.2, dy: -1.2, df: 5, hp: 6, punti: 200, largo: 2, alto: 5, pausa: 1, prima: 0.8 },
    { nome: 'reattore', dx: 0, dy: 2.8, df: 0, hp: 120, punti: 3000, largo: 2.8, alto: 5 },
    // le armi di coda: sparano all'indietro quando ci ha superato, e si colpiscono insieme al reattore
    { nome: 'torretta sinistra', dietro: true, dx: -10.3, dy: 1.2, df: 0, hp: 8, punti: 300, largo: 1.9, alto: 5, pausa: 1.3, prima: 0.2 },
    { nome: 'torretta destra', dietro: true, dx: 10.3, dy: 1.2, df: 0, hp: 8, punti: 300, largo: 1.9, alto: 5, pausa: 1.3, prima: 0.85 },
    { nome: 'razzi sinistri', dietro: true, dx: -13.9, dy: 1, df: -1, hp: 6, punti: 300, largo: 1.7, alto: 5 },
    { nome: 'razzi destri', dietro: true, dx: 13.9, dy: 1, df: -1, hp: 6, punti: 300, largo: 1.7, alto: 5 },
  ],
  coda: { da: 46, colpo: 36 },     // le torrette sparano da qui in poi, con colpi più lenti: c'è meno strada per vederli
  // i razzi partono mentre si allontana per virare: curvano verso di noi e a 'fissa' secondi dall'arrivo tirano dritto. Si abbattono.
  razzi: { colonna: 2, ogni: 0.4, velocita: 30, sterza: 24, fissa: 0.9, punti: 50, largo: 1.6 },
  colpo: 52,                       // i suoi proiettili: più veloci di lui, se no li raggiungerebbe
  ventaglio: 11, avviso: 0.4,      // quanto si aprono i tre colpi del cannone, e per quanto si vede che prende la mira
  raffica: 3,                      // danno massimo di una raffica: con l'arma 5 cadrebbe in un passaggio
  centro: 2,                       // danno del colpo centrale delle armi a ventaglio sulla parte agganciata: i laterali restano aperti, e da sole varrebbero meno della 2
  calma: 1.5,                      // chi non spara mai lo vede rallentare il fuoco, fino a tanto in più
  // I bersagli a terra lo depotenziano, non lo disarmano (regola di Ale): ogni arma continua a sparare.
  // radar: cannone più lento e impreciso, insegue e guida i razzi a un terzo; deposito: torrette e cannoncini più lenti, metà razzi; antenna: 30% di resistenza in meno
  lento: 1.4, sbaglia: [16, 8], cieco: 0.35, scarso: 1.6, fragile: 0.7,
};

// ---- La Terra impara: più si distrugge, più il giro dopo è duro. Chi non tocca niente non la sveglia. ----
export const GENERAZIONI = [
  { aspetto: 'elica', velocita: 13, pausa: 2.1, hp: 1, punti: 100, nome: 'CACCIA A ELICA' },
  { aspetto: 'pattuglia', velocita: 15, pausa: 1.8, hp: 2, punti: 150, nome: 'PRIMI JET' },
  { aspetto: 'scorta', velocita: 16.5, pausa: 1.6, hp: 3, punti: 200, nome: 'JET A FRECCIA' },
  { aspetto: 'kamikaze', velocita: 18.5, pausa: 1.5, hp: 3, punti: 250, nome: 'CACCIA NERI' },
];
// Tutto conta, ma poco (Ale): un giro pieno sta attorno a 70, e oltre 75 ci va solo chi si accanisce anche su campanili e cannoni. Quanto pesa ogni cosa distrutta:
export const OFFESE = { bersaglio: 2.5, campanile: 3, castello: 8, boss: 5, aereo: 0.15, cannone: 1, pallone: 0.5, casa: 0.1, mezzo: 0.5, albero: 0.1 };
export const allerta = (conto) => Math.min(100, Math.round(Object.entries(conto).reduce((somma, [cosa, quanti]) => somma + OFFESE[cosa] * quanti, 0)));
export function generazioneDopo(generazione, allertaFinale) {
  const passo = allertaFinale >= 75 ? 2 : allertaFinale >= 20 ? 1 : 0;
  return Math.min(GENERAZIONI.length - 1, generazione + passo);
}
// Premio di fine livello, in base ai bersagli a terra distrutti
export function premio(bersagli) { return bersagli >= 10 ? 'vita' : bersagli >= 7 ? 'bombe10' : bersagli >= 4 ? 'bombe5' : null; }

// Numeri a caso ripetibili: stesso seme, stessa partita.
export function creaCaso(seme) {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mescola(lista, caso) {
  const l = lista.slice();
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(caso() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

// ---- Danni: scudo, poi i tre intermedi a caso, poi quota, poi nucleo (una vita) ----
export function creaDanni(caso) {
  return { applicati: [], daColpire: mescola(INTERMEDI, caso), dettagli: {} };
}

export function haDanno(d, nome) { return d.applicati.includes(nome); }

// Applica il danno successivo e ne restituisce il nome.
export function subisci(d, caso) {
  if (!haDanno(d, 'scudo')) { d.applicati.push('scudo'); return 'scudo'; }
  if (d.daColpire.length > 0) {
    const nome = d.daColpire.shift();
    d.applicati.push(nome);
    d.dettagli[nome] = caso() < 0.5 ? -1 : 1;  // lato o verso in cui si perde spinta
    return nome;
  }
  if (!haDanno(d, 'quota')) { d.applicati.push('quota'); return 'quota'; }
  return 'nucleo';
}

// Ripara: la quota sempre per prima, altrimenti l'ultimo danno subito. null se integro.
export function ripara(d) {
  if (d.applicati.length === 0) return null;
  const i = d.applicati.indexOf('quota');
  const nome = i >= 0 ? d.applicati.splice(i, 1)[0] : d.applicati.pop();
  if (INTERMEDI.includes(nome)) { d.daColpire.push(nome); delete d.dettagli[nome]; }
  return nome;
}

// ---- Armi: per ogni livello, i colpi di una raffica ----
export function raffica(livello) {
  const gradi = (g, danno = 1) => ({ dx: 0, angolo: (g * Math.PI) / 180, danno });
  switch (livello) {
    case 1: return [gradi(0)];
    case 2: return [{ dx: -0.7, angolo: 0, danno: 1 }, { dx: 0.7, angolo: 0, danno: 1 }];
    case 3: return [gradi(0), gradi(-18), gradi(18)];
    case 4: return [gradi(0), gradi(-14), gradi(14), gradi(-30), gradi(30)];
    default: return [-1, 0, 1].map((dx) => ({ dx, angolo: 0, danno: 2 }));
  }
}

// Probabilità che un aereo abbattuto lasci una riparazione: alta se la quota è bloccata.
export function probabilitaRiparazione(d) { return haDanno(d, 'quota') ? 0.5 : 0.15; }
