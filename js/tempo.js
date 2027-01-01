// TEMPO: quanti passi di partita fare a ogni fotogramma, perché il gioco vada
// alla stessa velocità su schermi a 50, 60, 75, 120 o 144 Hz.
export const PASSO = 1 / 60;

export function creaTempo() {
  let resto = 0;
  return {
    azzera() { resto = 0; },
    // Si accetta un passo anche con un quarto di anticipo (il debito resta in "resto"):
    // così a 60 Hz i piccoli sbalzi dello schermo non fanno saltare o raddoppiare i passi.
    passi(dt) {
      resto = Math.min(resto + dt, PASSO * 4);
      let n = 0;
      while (resto >= PASSO * 0.75) { resto -= PASSO; n++; }
      return n;
    },
  };
}
