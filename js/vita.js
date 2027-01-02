// VITA: mezzi sulle strade e stormi di piccioni. Solo spettacolo: non danno punti e non cambiano la partita.
// Qui c'è come si muovono, senza grafica (gira anche in Node); li disegna comparse.js.
import { creaCaso } from './regole.js';

const IN_CAMPAGNA = 9, CORSIA = { campagna: 0.72, viale: 1.5 }, FILA = 4.5;  // FILA: distanza minima fra due mezzi in coda
const LUNGO = { camion: 3.7, auto: 2.2, bici: 1.4 };
const ANDATURA = { camion: 2.4, auto: 3.6, bici: 1.3 };
const TINTE = { camion: [0x6a6a55, 0x5d6152, 0x766e5c], auto: [0x8c2f26, 0x35506b, 0xd6cba8, 0x4d5a44, 0x2e2e30, 0xa08a5c], bici: [0x7a3b30, 0x39485a, 0xb7a988, 0x3d3a36] };

// posti: { strada(s), quotaStrada(s), viale(s) -> x; citta: { da, a }, tratto: { da, a } del viale, stormi: [...]; gente(s, lato): c'è un plotone sul ciglio }
export function creaVita(posti, seme = 46) {
  const caso = creaCaso(seme), scegli = (l) => l[Math.floor(caso() * l.length)];
  const mezzi = [], botte = [], stormi = posti.stormi.map((q) => ({
    ...q, t: null,
    uccelli: Array.from({ length: q.quanti }, () => { const a = caso() * 6.3, d = Math.sqrt(caso()) * q.largo; return { dx: Math.cos(a) * d, ds: Math.sin(a) * d, fase: caso() * 1.6, lontano: 0.55 + caso() * 0.6, su: (caso() - 0.5) * 5, attesa: caso() * 0.9, x: 0, s: 0, y: 0, gira: 0, ali: 0 }; }),
  }));
  let prima = true;
  const xDi = (m, s) => (m.via === 'viale' ? posti.viale(s) : posti.strada(s));

  function nuovo(via, s, tipo = scegli(['camion', 'camion', 'auto', 'auto', 'auto', 'bici']), fermo = false) {
    // fa: che cosa fa per la paura (fugge, accosta, inchioda); fuori: quanto è uscito di corsia; storto: di quanto è di traverso, verso la sua destra
    const verso = caso() < 0.5 ? 1 : -1, m = { via, s, tipo, verso, fermo, v: 0, x: 0, y: 0, gira: 0, rotto: 0, fa: null, da: 0, fuori: 0, storto: 0, incidente: false, capo: null, traverso: 0.3 + caso() * 0.45, passo: ANDATURA[tipo] * (0.8 + caso() * 0.4), colore: scegli(TINTE[tipo]) };
    if (mezzi.some((q) => q.via === via && Math.abs(q.s - s) < 7)) return null;
    m.v = fermo ? 0 : m.passo;
    mezzi.push(m); sistema(m);
    // ogni tanto uno gli sta attaccato dietro: se quello davanti inchioda, lo tampona
    const dietro = s - verso * 5.2;
    if (!fermo && tipo !== 'bici' && caso() < 0.45 && (via === 'viale' || inCampagna(dietro)) && !mezzi.some((q) => q !== m && q.via === via && Math.abs(q.s - dietro) < 5)) {
      const q = { ...m, s: dietro, tipo: 'auto', capo: m, colore: scegli(TINTE.auto), traverso: 0.3 + caso() * 0.45 };
      mezzi.push(q); sistema(q);
    }
    return m;
  }
  function sistema(m) {
    const lato = m.fermo ? 2.75 : CORSIA[m.via] + (m.tipo === 'bici' ? 0.45 : 0) + m.fuori * 1.3;
    m.x = xDi(m, m.s) + m.verso * lato;
    m.y = m.via === 'viale' ? 0 : posti.quotaStrada(m.s);
    m.gira = -Math.atan2(xDi(m, m.s + 1.5) - xDi(m, m.s - 1.5), 3) + (m.verso < 0 ? Math.PI : 0) - m.storto;
  }
  const inCampagna = (s) => s < posti.citta.da - 9 || s > posti.citta.a + 9;
  // Arriva la navicella: ognuno decide una volta sola. Le bici tirano dritto.
  function spaventa(m) {
    const occupato = mezzi.some((q) => q !== m && q.via === m.via && q.verso === m.verso && (q.fermo || q.fa === 'accosta') && Math.abs(q.s - m.s - m.verso * 3) < 6), k = caso(), gente = m.via === 'campagna' && posti.gente?.(m.s + m.verso * 4, m.verso), seguito = mezzi.some((q) => q.capo === m);
    m.fa = m.tipo === 'bici' || m.capo ? 'niente' : seguito && k < 0.65 ? 'inchioda' : k < 0.5 && !occupato && !gente ? 'accosta' : 'fugge';
  }

  return {
    mezzi, stormi,
    botte,  // tamponamenti appena successi, da mostrare: { x, y, s }. Li svuota chi disegna
    // u: { f, bassa } la navicella. Restituisce i nomi dei suoni da fare.
    aggiorna(scorrimento, u, dt) {
      const suoni = [];
      if (prima) {  // il viale si popola una volta sola: chi si muove, e chi ha parcheggiato
        prima = false;
        const { da, a } = posti.tratto;
        for (let s = da + 10; s < a - 6; s += 13 + caso() * 7) nuovo('viale', s);
        for (let s = da + 16; s < a - 6; s += 42 + caso() * 20) if (!(s + 4 > posti.tratto.stretto)) nuovo('viale', s, 'auto', true);
        for (let i = 0; i < 40 && mezzi.filter((m) => m.via === 'campagna').length < IN_CAMPAGNA; i++) { const s = scorrimento + caso() * 190; if (inCampagna(s)) nuovo('campagna', s); }
      }
      for (let i = mezzi.length - 1; i >= 0; i--) {
        const m = mezzi[i], f = m.s - scorrimento;
        if (m.via === 'campagna' && (f < -14 || f > 260)) { mezzi.splice(i, 1); continue; }
        if (f < -14 || f > 320) continue;
        if (m.rotto) { m.rotto += dt; continue; }
        if (m.fermo || m.incidente) continue;
        if (!m.fa && u.bassa && f > u.f - 6 && f < u.f + 42) { spaventa(m); if (m.fa === 'inchioda') suoni.push('clacson'); }
        if (m.fa) m.da += dt;
        const inchioda = m.fa === 'inchioda' && m.da < 2.8;
        if (m.fa === 'accosta') {  // sterza verso il ciglio, frena e resta messo male
          m.fuori = Math.min(1, m.fuori + m.v * dt * 0.42);
          m.storto = m.traverso * Math.min(1, m.da * 1.6);
        }
        // in coda: davanti a un altro mezzo, a un relitto o alla fine della strada si frena
        let libero = m.via === 'viale' ? (m.verso > 0 ? posti.tratto.a - m.s : m.s - posti.tratto.da)
          : m.verso > 0 ? (m.s < posti.citta.da ? posti.citta.da - 8 - m.s : 1e9) : (m.s > posti.citta.a ? m.s - posti.citta.a - 8 : 1e9);
        for (const q of mezzi) if (q !== m && q.via === m.via && !q.fermo && q.verso === m.verso && !(q.fa === 'accosta' && q.fuori > 0.6)) {
          const d = (q.s - m.s) * m.verso, tocca = (LUNGO[m.tipo] + LUNGO[q.tipo]) / 2;
          if (d <= 0) continue;
          const distratto = m.capo === q && !q.incidente && !q.rotto;  // chi sta attaccato frena tardi
          libero = Math.min(libero, d - (!distratto ? FILA : q.fa === 'inchioda' ? tocca - 0.4 : tocca + 0.8));
          if (distratto && d < tocca && m.v - q.v > 0.5) {
            for (const [z, k] of [[m, 1], [q, -0.6]]) { z.incidente = true; z.v = 0; z.storto = z.traverso * (z.tipo === 'camion' ? Math.abs(k) * 0.3 : k); }  // il camion è lungo: di traverso toccherebbe chi arriva di fronte
            q.s += q.verso * 0.5; sistema(q);
            botte.push({ x: (m.x + q.x) / 2, y: m.y, s: (m.s + q.s) / 2 });
            if (f < 110) suoni.push('botta');
          }
        }
        if (m.incidente) { sistema(m); continue; }
        if (m.capo && (m.capo.rotto || m.capo.fa === 'accosta')) m.capo = null;
        const voluta = Math.min((m.fa === 'accosta' || inchioda ? 0 : m.passo * (m.fa === 'fugge' ? 2 : 1)), Math.max(0, libero) * 1.2);
        m.v += (voluta - m.v) * Math.min(1, dt * (inchioda ? 9 : m.fa === 'accosta' ? 1.5 : m.capo ? 2.5 : voluta < m.v ? 6 : 2));
        m.s += m.verso * m.v * dt;
        sistema(m);
      }
      // i nuovi nascono oltre il bordo dello schermo
      if (mezzi.filter((m) => m.via === 'campagna').length < IN_CAMPAGNA) { const s = scorrimento + 130 + caso() * 70; if (inCampagna(s)) nuovo('campagna', s); }

      for (const q of stormi) {
        const f = q.s - scorrimento;
        if (f < -60 || f > 320) { q.visto = false; continue; }
        q.visto = true;
        if (q.t === null && f < u.f + (u.bassa ? q.fuga : 12)) { q.t = 0; suoni.push('ali'); }
        if (q.t !== null) q.t += dt;
        const meta = q.verso || q;
        for (const b of q.uccelli) {
          // prima posati, poi si alzano tutti insieme e girano in tondo
          const t = Math.max(0, (q.t ?? 0) - b.attesa), k = 1 - Math.exp(-t * 0.8), a = b.fase + t * 0.95, r = q.gira * b.lontano * k;
          const x = (q.x + b.dx) * (1 - k) + (meta.x + Math.cos(a) * r + b.dx * 0.3) * k, s = (q.s + b.ds) * (1 - k) + (meta.s + Math.sin(a) * r + b.ds * 0.3) * k;
          if (t > 0 && dt > 0) b.gira = -Math.atan2(x - b.x, s - b.s); else b.gira = b.fase * 4;
          b.x = x; b.s = s; b.y = 0.15 + k * (q.alto + b.su) + Math.sin(t * 1.4 + b.fase * 4) * k;
          b.ali = t > 0 ? Math.sin(t * 24 + b.fase * 9) : -0.15;  // da -1 a 1; posati: ali chiuse
        }
      }
      return suoni;
    },
    // Qualcosa è scoppiato a terra: il mezzo più vicino entro il raggio salta. Restituisce il mezzo, o null.
    colpisci(x, s, raggio) {
      const m = mezzi.filter((q) => !q.rotto).map((q) => [Math.hypot(q.x - x, q.s - s), q]).filter(([d]) => d < raggio + 1).sort((a, b) => a[0] - b[0])[0]?.[1];
      if (!m) return null;
      m.rotto = 1e-6; m.v = 0;
      return m;
    },
  };
}
