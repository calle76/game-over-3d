// COMANDI: tastiera (I/J/K/L, WASD, frecce) e gamepad.

const DIREZIONI = {
  KeyJ: [-1, 0], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyL: [1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
  KeyI: [0, 1], KeyW: [0, 1], ArrowUp: [0, 1], KeyK: [0, -1], KeyS: [0, -1], ArrowDown: [0, -1],
};

export function creaComandi() {
  const giu = new Set();
  let appena = new Set(), padPrima = [];
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Su un bottone o nel testo della misura i tasti fanno il loro mestiere (Esc escluso)
    if (e.code !== 'Escape' && e.target.closest?.('button, textarea')) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!e.repeat) appena.add(e.code);
    giu.add(e.code);
  });
  window.addEventListener('keyup', (e) => giu.delete(e.code));
  window.addEventListener('blur', () => giu.clear());

  return {
    tenuti: () => [...giu].map((t) => t.replace('Key', '').replace('Arrow', 'freccia ').replace('Space', 'SPAZIO')),
    // Da chiamare una volta per fotogramma.
    leggi() {
      const premuti = appena;
      appena = new Set();
      // anche i tasti già rilasciati: un tocco brevissimo non si perde
      const attivi = new Set([...giu, ...premuti]);
      let dx = 0, df = 0, fuoco = attivi.has('Space');
      for (const t of attivi) if (DIREZIONI[t]) { dx += DIREZIONI[t][0]; df += DIREZIONI[t][1]; }
      const pad = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
      if (pad) {
        const [x = 0, y = 0] = pad.axes, tasto = (i) => !!pad.buttons[i]?.pressed;
        if (Math.hypot(x, y) > 0.2) { dx += x; df -= y; }
        dx += tasto(15) - tasto(14); df += tasto(12) - tasto(13);
        fuoco = fuoco || tasto(0) || tasto(7);
        const nuovo = (i, nome) => { if (tasto(i) && !padPrima[i]) premuti.add(nome); };
        nuovo(0, 'Space'); nuovo(2, 'KeyZ'); nuovo(3, 'KeyZ'); nuovo(1, 'KeyX'); nuovo(9, 'KeyP');
        padPrima = pad.buttons.map((b) => b.pressed);
      }
      const taglia = (v) => Math.max(-1, Math.min(1, v));
      return { dx: taglia(dx), df: taglia(df), fuoco, quota: premuti.has('KeyZ'), bomba: premuti.has('KeyX'), premuti };
    },
  };
}
