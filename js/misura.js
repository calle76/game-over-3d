// MISURA: 75 secondi sempre uguali, guidati dal pilota, per sapere se il gioco va liscio su un PC.

export function creaMisura(vista) {
  const tempi = [];
  let totale = 0;
  return {
    secondi: () => totale / 1000,
    // Restituisce il testo finale quando ha finito, altrimenti null.
    segna(ms, versione) {
      totale += ms;
      if (totale > 5000) tempi.push(ms);  // i primi 5 secondi servono a scaldarsi
      if (totale < 80000) return null;
      const t = tempi.slice().sort((a, b) => a - b);
      const q = (k) => t[Math.min(t.length - 1, Math.floor(t.length * k))];
      const oltre = t.filter((x) => x > 100).length, i = vista.info();
      const liscio = q(0.5) <= 17.5 && q(0.95) <= 25 && oltre === 0;
      const giocabile = q(0.5) <= 33.4 && q(0.95) <= 50;
      return [
        `GAME OVER 3D ${versione} - ESITO: ${liscio ? 'LISCIO' : giocabile ? 'GIOCABILE, NON LISCIO' : 'SCATTA'}`,
        `Fotogrammi al secondo: ${(t.length / (t.reduce((a, b) => a + b, 0) / 1000)).toFixed(1)} (contati ${t.length})`,
        `Mediana ${q(0.5).toFixed(1)} ms, 95% ${q(0.95).toFixed(1)}, 99% ${q(0.99).toFixed(1)}, massimo ${t[t.length - 1].toFixed(1)}`,
        `Oltre 100 ms: ${oltre}`,
        `Qualità ${i.qualita}, disegno ${i.disegno}, triangoli ${i.triangoli}, chiamate ${i.chiamate}`,
        `Scheda: ${i.scheda}`,
        `Browser: ${navigator.userAgent}`,
      ].join('\n');
    },
  };
}
