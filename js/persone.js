// PERSONE: passanti sul viale e in piazza, plotoni lungo la strada, contadini nei campi. Solo spettacolo: niente punti, niente allerta.
// Se si spara o scoppia qualcosa vicino scappano e si buttano a terra. Non vengono mai colpite: chi è troppo vicino a uno scoppio si tuffa via.
// Qui c'è come si muovono, senza grafica (gira anche in Node); le disegna comparse.js.
import { creaCaso } from './regole.js';

export const GENTE = {
  viale: [[4.7, 5.7], [7.2, 7.8]],  // le due corsie del marciapiede, a destra e a sinistra della fila di alberi: distanza dal centro del viale
  ogni: 11, fila: 2.6, colonna: 0.65, righe: 6, passoRiga: 0.95,
  passo: { passante: 0.75, soldato: 1, contadino: 0.5 }, corsa: 3.6, tuffo: 14, 
  capo: 4,     // ai due capi del viale si torna indietro prima, così resta spazio per tuffarsi
  salvo: 3.2,  // più vicino di così a uno scoppio non resta nessuno
};
const ABITI = { passante: [0x4a4f5c, 0x6e5a48, 0x8a3d34, 0xcfc4ae, 0x3c4a44, 0x7b7f86, 0xb58f5a, 0x46587a], soldato: [0x5d6344], contadino: [0xe6dfcd, 0xc9b690, 0x8fa0ae, 0xb9694e] };
const CAPPELLI = { passante: [0x2e2723, 0x3a2b20, 0x54402c, 0x6b6257, 0x1f1d1c, 0xa9865a], soldato: [0x474d33], contadino: [0xe3c878, 0xd6b766] };
const CALZONI = { passante: [0x3a3836, 0x54493d, 0x2b2f38], soldato: [0x565a40], contadino: [0x5a4c3a, 0x49515c] };

// posti: { strada(s), viale(s) -> x; tratto: { da, a } del viale; piazza: { x, s, lx, ls, quanti };
//          campi: [{ x, s }] dove si lavora; marce: [{ s, lato, verso }] da dove parte un plotone; libero(x, s): ci si può camminare }
export function creaPersone(posti, seme = 1946) {
  const caso = creaCaso(seme), scegli = (l) => l[Math.floor(caso() * l.length)];
  const gente = [], plotoni = [];
  function nuova(tipo, altro) {
    const p = { tipo, x: 0, s: 0, y: 0, gira: caso() * 6.3, fa: 'calma', t: caso() * 5, resta: 0, attesa: 0, giu: 0, piega: 0, fase: caso() * 6.3, v: 0, dx: 0, ds: 0, meta: 0,
      gonna: tipo === 'passante' && caso() < 0.45, alta: 0.92 + caso() * 0.16, colore: scegli(ABITI[tipo]), cappello: scegli(CAPPELLI[tipo]), calzoni: scegli(CALZONI[tipo]), passo: GENTE.passo[tipo] * (0.8 + caso() * 0.4), ...altro };
    gente.push(p);
    return p;
  }
  const { da, a } = posti.tratto, suViale = (p) => { p.x = posti.viale(p.s) + p.lato * p.o; };
  for (let s = da + GENTE.capo + 1; s < a - GENTE.capo - 1; s += GENTE.ogni * (0.6 + caso() * 0.8)) for (const lato of [-1, 1]) {
    if (caso() < 0.2) continue;
    const corsia = scegli(GENTE.viale), verso = caso() < 0.5 ? 1 : -1, passo = GENTE.passo.passante * (0.8 + caso() * 0.4), due = caso() < 0.35;
    for (let i = 0; i <= (due ? 1 : 0); i++) suViale(nuova('passante', { luogo: 'viale', lato, corsia, o: due ? corsia[0] + 0.05 + i * 0.55 : corsia[0] + caso() * (corsia[1] - corsia[0]), s: s + lato, verso, passo }));
  }
  const q = posti.piazza, inPiazza = (x, s) => Math.abs(x - q.x) < q.lx && Math.abs(s - q.s) < q.ls && posti.libero(x, s);
  for (let i = 0, prove = 0; q && i < q.quanti && prove < 200; prove++) {
    const x = q.x + (caso() * 2 - 1) * q.lx, s = q.s + (caso() * 2 - 1) * q.ls;
    if (inPiazza(x, s)) { nuova('passante', { luogo: 'piazza', x, s }); i++; }
  }
  for (const c of posti.campi) for (let i = 0, n = 2 + Math.floor(caso() * 2.4); i < n; i++) {
    const x = c.x + (caso() - 0.5) * 5, s = c.s + (i - n / 2) * 1.5 + caso() * 0.5;
    if (posti.libero(x, s)) nuova('contadino', { luogo: 'campo', x, s });
  }
  for (const c of posti.marce) {
    const z = { ...c, uomini: [] };
    for (let r = 0; r < GENTE.righe; r++) for (const k of [0, 1]) z.uomini.push(nuova('soldato', { luogo: 'marcia', plotone: z, r, k, fase: r * 0.12, alta: 1 }));
    for (const p of z.uomini) { const [x, s] = posto(p); p.x = x; p.s = s; }
    plotoni.push(z);
  }
  // il posto di un soldato nella colonna
  function posto(p) { const z = p.plotone, s = z.s - z.verso * p.r * GENTE.passoRiga; return [posti.strada(s) + z.lato * (GENTE.fila + p.k * GENTE.colonna), s]; }

  const puo = (p, x, s) => (p.luogo === 'piazza' ? inPiazza(x, s) : posti.libero(x, s));
  // Un passo in quella direzione, se lì si può andare. Sul viale si resta nella propria corsia. Dice se ci si è mossi lungo la rotta.
  function muovi(p, dx, ds) {
    if (p.luogo === 'viale') {
      const c = p.fa === 'tuffo' ? 0 : GENTE.capo, s = ds < 0 ? Math.max(Math.min(p.s, da + c), p.s + ds) : Math.min(Math.max(p.s, a - c), p.s + ds), fatto = Math.abs(s - p.s) > Math.abs(ds) * 0.5;
      p.o = Math.max(p.corsia[0], Math.min(p.corsia[1], p.o + dx * p.lato)); p.s = s; suViale(p);
      return fatto;
    }
    if (puo(p, p.x + dx, p.s + ds)) { p.x += dx; p.s += ds; return true; }
    if (Math.abs(ds) > 1e-6 && puo(p, p.x, p.s + ds)) { p.s += ds; return true; }
    if (Math.abs(dx) > 1e-6 && puo(p, p.x + dx, p.s)) { p.x += dx; return true; }
    return false;
  }
  // verso dove si scappa: via dal pericolo, ognuno un po' a modo suo
  function via(p, x, s) {
    let dx = p.x - x, ds = p.s - s; const d = Math.hypot(dx, ds);
    if (d < 0.3) { dx = Math.cos(p.fase); ds = Math.sin(p.fase); } else { dx /= d; ds /= d; }
    if (p.luogo === 'viale') { dx = 0.25 * Math.sign(dx); ds = ds < 0 ? -1 : 1; }
    const b = (p.fase % 1 - 0.5) * 0.6, c = Math.cos(b), e = Math.sin(b);
    p.dx = p.luogo === 'viale' ? dx : dx * c - ds * e; p.ds = p.luogo === 'viale' ? ds : dx * e + ds * c;
  }
  // Il tuffo: la prima direzione, partendo da quella opposta allo scoppio, che porta dritto fuori pericolo senza ostacoli. p.meta: quanto è lungo
  function scansa(p, x, s) {
    via(p, x, s);
    const viale = p.luogo === 'viale', dritto = Math.atan2(p.dx, p.ds), prova = viale ? [0, Math.PI] : [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2, -2, 2.4, -2.4, 2.8, -2.8, Math.PI];
    let meglio = { lontano: -1 };
    for (const g of prova) {
      const dx = viale ? 0 : Math.sin(dritto + g), ds = viale ? p.ds * Math.cos(g) : Math.cos(dritto + g);
      let l = 0, lontano = Math.hypot(p.x - x, p.s - s);
      while (lontano < GENTE.salvo && l < 8) {
        const s1 = p.s + ds * (l + 0.25), x1 = viale ? posti.viale(s1) + p.lato * p.o : p.x + dx * (l + 0.25);
        if (viale ? s1 < da || s1 > a : !puo(p, x1, s1)) break;
        l += 0.25; lontano = Math.hypot(x1 - x, s1 - s);
      }
      if (lontano > meglio.lontano) meglio = { lontano, dx, ds, l };
      if (lontano >= GENTE.salvo) break;
    }
    p.dx = meglio.dx; p.ds = meglio.ds; p.meta = meglio.l;
  }
  const guarda = (p, dt, quanto = 8) => { const g = -Math.atan2(p.dx, p.ds), d = Math.atan2(Math.sin(g - p.gira), Math.cos(g - p.gira)); p.gira += d * Math.min(1, dt * quanto); };
  const cambia = (p, fa) => { p.fa = fa; p.t = 0; p.posto = false; };
  // Se da quella parte non si passa si prova a girare: prima poco, poi tornando indietro. Chi scappa non torna mai verso il pericolo.
  function corre(p, v, dt) {
    for (const g of [0, 0.7, -0.7, 1.5, -1.5, 2.3, -2.3, Math.PI]) {
      if (p.fa === 'fugge' && Math.abs(g) > 1.6) break;
      const c = Math.cos(g), e = Math.sin(g), dx = p.dx * c - p.ds * e, ds = p.dx * e + p.ds * c;
      if (p.luogo === 'viale' && g && g !== Math.PI) continue;
      if (muovi(p, dx * v * dt, ds * v * dt)) { if (g) { p.dx = dx; p.ds = ds; } return true; }
    }
    return false;
  }

  function calmo(p, dt) {
    if (p.tipo === 'contadino') {  // zappa piegato; ogni tanto si sposta di un passo o si raddrizza la schiena
      const c = p.t % 9;
      if (c < 1.2) { if (!p.va) { const g = caso() * 6.3; p.dx = Math.cos(g); p.ds = Math.sin(g); p.va = true; } p.v = muovi(p, p.dx * p.passo * dt, p.ds * p.passo * dt) ? p.passo : 0; guarda(p, dt, 5); p.piega += (0.25 - p.piega) * Math.min(1, dt * 4); }
      else { p.va = false; p.v = 0; const vuole = c > 8 ? 0 : 0.85 + 0.35 * Math.sin(p.t * 4.2 + p.fase); p.piega += (vuole - p.piega) * Math.min(1, dt * 9); }
      return;
    }
    p.piega += (0 - p.piega) * Math.min(1, dt * 5);
    if (p.tipo === 'soldato') {
      const [x, s] = posto(p), dx = x - p.x, ds = s - p.s, d = Math.hypot(dx, ds);
      if (d < 0.12) { p.x = x; p.s = s; p.v = p.plotone.marcia ? p.passo : 0; const z = p.plotone; p.dx = posti.strada(s + z.verso * 0.5) - posti.strada(s); p.ds = z.verso * 0.5; p.posto = true; }
      else { const v = Math.min(2, d / Math.max(dt, 1e-6)); p.dx = dx / d; p.ds = ds / d; p.v = corre(p, v, dt) ? v : 0; p.posto = false; }
      guarda(p, dt); return;
    }
    if (p.luogo === 'viale') {
      p.dx = 0; p.ds = p.verso; p.v = p.passo;
      if (!muovi(p, 0, p.verso * p.passo * dt)) p.verso *= -1;
      guarda(p, dt, 5); return;
    }
    // in piazza: due passi, una sosta
    if (p.t % 8 < 5) { if (!p.va) { const g = caso() * 6.3; p.dx = Math.cos(g); p.ds = Math.sin(g); p.va = true; } p.v = corre(p, p.passo, dt) ? p.passo : 0; guarda(p, dt, 5); } else { p.va = false; p.v = 0; }
  }

  return {
    gente, plotoni,
    // C'è un plotone su questo ciglio, qui o poco più avanti? I mezzi spaventati non ci si buttano sopra.
    sulCiglio(s, lato) { return plotoni.some((z) => z.lato === lato && Math.abs(z.s - z.verso * 2.5 - s) < 20); },
    // Spari o scoppi in x, s: chi è entro il raggio scappa e si butta a terra. scoppio: chi ci sta proprio sopra si tuffa via.
    spavento(x, s, raggio, scoppio = false) {
      for (const p of gente) {
        if (Math.abs(p.s - s) > raggio) continue;
        const d = Math.hypot(p.x - x, p.s - s);
        if (d > raggio) continue;
        if (scoppio && d < GENTE.salvo) { scansa(p, x, s); cambia(p, 'tuffo'); p.resta = 3 + caso() * 3; continue; }
        if (p.fa === 'terra' || p.fa === 'tuffo') { p.resta = Math.max(p.resta, p.t + 2 + caso() * 2); continue; }
        if (p.fa === 'fugge') continue;
        via(p, x, s); cambia(p, 'fugge'); p.attesa = caso() * 0.25; p.resta = 2.5 + caso() * 3;
        p.corre = p.attesa + (p.tipo === 'soldato' ? 0.3 + caso() * 0.6 : 0.5 + caso() * 1.1);
      }
    },
    aggiorna(scorrimento, dt) {
      const vicino = (s, lontano) => s > scorrimento - 12 && s < scorrimento + lontano;
      for (const z of plotoni) {
        if (!vicino(z.s, 140)) continue;
        // si riparte solo quando sono tutti di nuovo in colonna; davanti a un ostacolo ci si ferma. Chi non trova la strada non blocca gli altri per sempre
        const s = z.s + z.verso * GENTE.passo.soldato * dt, davanti = s + z.verso * 0.6;
        z.marcia = z.uomini.every((p) => p.fa === 'calma' && (p.posto || p.t > 14)) && [0, 1].every((k) => posti.libero(posti.strada(davanti) + z.lato * (GENTE.fila + k * GENTE.colonna), davanti));
        if (z.marcia) z.s = s;
      }
      for (const p of gente) {
        if (!vicino(p.s, p.luogo === 'viale' || p.luogo === 'piazza' ? 320 : 140)) continue;
        p.t += dt;
        const sdraiato = p.giu > 0.5;  // prima ci si alza, poi si cammina o si corre
        if (p.fa === 'calma') { if (sdraiato) p.v = 0; else calmo(p, dt); }
        else if (p.fa === 'fugge') {
          if (sdraiato) p.t = Math.min(p.t, p.attesa);
          if (p.t > p.attesa) { if (!corre(p, GENTE.corsa, dt)) p.corre = 0; p.v = GENTE.corsa; p.piega += (0.35 - p.piega) * Math.min(1, dt * 8); guarda(p, dt, 14); }
          if (p.t > p.corre) cambia(p, 'terra');
        } else if (p.fa === 'tuffo') {
          const v = Math.min(p.meta, GENTE.tuffo * dt); p.v = 0; p.meta -= v; guarda(p, dt, 20);
          if (!muovi(p, p.dx * v, p.ds * v) || p.meta <= 0) cambia(p, 'terra');
        } else if (p.fa === 'terra') { p.v = 0; p.piega *= Math.max(0, 1 - dt * 8); if (p.t > p.resta) { cambia(p, 'calma'); p.t = caso() * 5; } }
        const steso = p.fa === 'terra' || p.fa === 'tuffo';
        p.giu = Math.max(0, Math.min(1, p.giu + (steso ? dt * 5 : -dt * 1.4)));
        p.fase += p.v * dt * 7;
      }
    },
  };
}
