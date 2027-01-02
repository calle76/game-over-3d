// PILOTA: giocatore automatico. Lo usano i collaudi, la schermata del titolo e il tasto Misura.
import { VELOCITA_COLPO, ASSALTO, URTO, haDanno } from './regole.js';
import { cavoA } from './palloni.js';
import { daColpire } from './boss.js';

// Davanti al castello: di fronte alla prossima torre, scansando i colpi in arrivo.
function assalto(m, pacifista) {
  const u = m.ufo, vivi = m.castello.parti.filter((p) => !p.giu);
  const p = vivi.filter((q) => q.nome !== 'corpo').sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x))[0] || vivi[0];
  const n = m.nemici.filter((q) => q.rotta === 'difesa' && q.f > u.f + 4).sort((a, b) => a.f - b.f)[0];
  let dx = n && !pacifista ? n.x + n.vx * (n.f - u.f) / (VELOCITA_COLPO + 15) - u.x : p && !pacifista ? p.x - u.x : -u.x * 0.2;
  for (const c of [...m.colpiNemici, ...m.nemici.filter((q) => q.rotta === 'difesa' && q.f - u.f < 9)]) {
    const t = (c.f - u.f) / -c.vf;
    if (t < -0.05 || t > 0.7) continue;
    const sx = u.x - (c.x + c.vx * t);
    if (Math.abs(sx) < 3 && Math.abs(u.y - c.y - (c.vy || 0) * t) < 3) dx += (sx >= 0 ? 1 : -1) * (Math.abs(u.x) > 18 ? -9 : 9);
  }
  const taglia = (v) => Math.max(-1, Math.min(1, v));
  return { dx: taglia(dx * 0.6), df: taglia(((p?.avanti > 0 && !n ? 12.8 : 8) - u.y) * 0.3), fuoco: !pacifista, quota: false, bomba: false };
}

// Contro il boss: in linea con la parte da colpire, e quando carica ci si scansa in altezza. Chi non spara resta al centro e schiva.
function duello(m, pacifista) {
  const u = m.ufo, b = m.boss, p = daColpire(b).sort((q, r) => Math.abs(q.x - u.x) - Math.abs(r.x - u.x))[0];
  const addosso = b.fase === 'combatte' && b.passo === 'carica' && b.f < 72;
  let dx = pacifista || b.fase !== 'combatte' || !p ? -u.x * 0.1 : p.x - u.x, df = ((addosso ? (b.y > 35.5 ? 30.5 : 40.5) : 35.5) - u.y) * (addosso ? 0.6 : 0.2);
  for (const c of m.colpiNemici) {
    const t = (c.f - u.f) / -c.vf;
    if (t < -0.05 || t > 1.2) continue;
    // conta dove lo porterà lo slancio, non dove si trova
    const sx = u.x + u.vx * Math.min(t, 0.5) * 0.6 - (c.x + c.vx * t), sy = u.y - (c.y + c.vy * t);
    if (Math.abs(sx) < 3.2 && Math.abs(sy) < 3) { dx += (sx >= 0 ? 1 : -1) * (Math.abs(u.x) > 18 && sx * u.x > 0 ? -12 : 12); df += (sy >= 0 ? 1 : -1) * 0.8; }
  }
  const taglia = (v) => Math.max(-1, Math.min(1, v));
  return { dx: taglia(dx * 0.6), df: taglia(df), fuoco: !pacifista && b.fase === 'combatte', quota: false, bomba: false };
}

// pacifista: non spara mai. quote: false se non deve cambiare quota da solo.
export function creaPilota({ pacifista = false, quote = true } = {}) {
  let ultimoCambio = -9;
  return (m) => {
    const u = m.ufo;
    let dx = 0, df = (22 - u.f) * 0.3;
    if (m.castello?.dentro) return assalto(m, pacifista);
    if (m.boss?.dentro) return duello(m, pacifista);
    const qui = (o) => Math.abs(o.y - u.y) < 2;
    const raccolta = m.raccolte.find(qui);
    const nemici = m.nemici.filter((n) => qui(n) && n.f > u.f + 3);
    const aTerra = m.terra.filter((b) => !b.distrutto && b.tipo !== 'cannone' && b.f > u.f + 7);
    const davanti = aTerra.filter((b) => b.f < 75);
    const capo = nemici.find((n) => n.aspetto === 'trasportatore');
    const inBasso = u.quota === 'bassa';
    if (raccolta && !pacifista) { dx = raccolta.x - u.x; df = (Math.min(raccolta.f, 50) - u.f) * 0.5; }
    else if (!pacifista && inBasso && u.bombe && davanti.length) dx = davanti.reduce((a, b) => (a.f < b.f ? a : b)).x - u.x;
    else if (nemici.length && !pacifista) {
      const n = capo || nemici.reduce((a, b) => (a.f < b.f ? a : b));
      dx = n.x + n.vx * ((n.f - u.f) / VELOCITA_COLPO) - u.x;
    } else dx = -u.x * 0.2;
    // Schiva ciò che sta per arrivare addosso.
    for (const p of [...m.colpiNemici, ...m.nemici]) {
      const lontano = p.f - u.f;
      if (!(qui(p) || p.sale) || lontano < -2 || lontano > 15) continue;
      const xArrivo = p.x + p.vx * Math.max(0, lontano / Math.max(1, -p.vf)), scarto = u.x - xArrivo, largo = (p.largo || 0) + (p.tipo === 'caccia' ? URTO.lato + 3.1 : 3.8);  // dagli aerei sta più largo che dai proiettili: le ali contano
      if (Math.abs(scarto) < largo) dx += (scarto >= 0 ? 1 : -1) * (16 - lontano) * 0.8 * (Math.abs(u.x) > 25 ? -1 : 1);
    }
    // I cavi dei palloni: fermi e sottili, ci si sposta per tempo.
    for (const p of m.palloni) {
      const lontano = p.f - u.f, scarto = u.x - cavoA(p, u.y);
      if (!p.stato && lontano > -2 && lontano < 16 && Math.abs(scarto) < 5) dx = (scarto >= 0 ? 1 : -1) * (Math.abs(u.x) > 24 && scarto * u.x > 0 ? -12 : 12);
    }
    const taglia = (v) => Math.max(-1, Math.min(1, v));
    // Scende quando ha bombe e un sito vicino, risale quando non ha più niente da fare là sotto.
    const scendere = !inBasso && u.bombe > 0 && aTerra.some((b) => b.f < 85 && b.f > 45);
    const k = m.castello, castelloVicino = k && !k.fatto && k.f < ASSALTO.entra + 70 && k.parti.some((p) => !p.giu);
    const risalire = inBasso && (!u.bombe || !aTerra.some((b) => b.f < 100)) && !castelloVicino;
    const quota = quote && !pacifista && (scendere || risalire) && !u.passaggio && u.riposoQuota <= 0 && !haDanno(u.danni, 'quota') && m.t - ultimoCambio > 6;
    if (quota) ultimoCambio = m.t;
    return { dx: taglia(dx * 0.6), df: taglia(df), fuoco: !pacifista && nemici.length > 0, quota, bomba: !pacifista && !!m.aggancio && !['cannone', 'campanile'].includes(m.aggancio.tipo) };
  };
}
