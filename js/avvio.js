// AVVIO: fa partire il gioco, o spiega perché non può.
import { avviaGioco } from './gioco.js';

try { avviaGioco(); } catch (errore) {
  console.error(errore);
  for (const r of document.querySelectorAll('.riquadro')) r.hidden = r.id !== 'guasto';
}
