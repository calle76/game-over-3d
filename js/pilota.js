// PILOTA: giocatore automatico. Lo usano i collaudi, la schermata del titolo e il tasto Misura.
import { VELOCITA_COLPO, haDanno } from './regole.js';

// pacifista: non spara mai. quote: false se non deve cambiare quota da solo.
export function creaPilota({ pacifista = false, quote = true } = {}) {
  let ultimoCambio = -9;
  return (m) => {
    const u = m.ufo;
    let dx = 0, df = (22 - u.f) * 0.3;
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
      const xArrivo = p.x + p.vx * Math.max(0, lontano / -p.vf), scarto = u.x - xArrivo, largo = (p.largo || 0) + 3.8;
      if (Math.abs(scarto) < largo) dx += (scarto >= 0 ? 1 : -1) * (16 - lontano) * 0.8 * (Math.abs(u.x) > 25 ? -1 : 1);
    }
    const taglia = (v) => Math.max(-1, Math.min(1, v));
    // Scende quando ha bombe e un sito vicino, risale quando non ha più niente da fare là sotto.
    const scendere = !inBasso && u.bombe > 0 && aTerra.some((b) => b.f < 85 && b.f > 45);
    const risalire = inBasso && (!u.bombe || !aTerra.some((b) => b.f < 100));
    const quota = quote && !pacifista && (scendere || risalire) && !u.passaggio && u.attesa === null && !haDanno(u.danni, 'quota') && m.t - ultimoCambio > 6;
    if (quota) ultimoCambio = m.t;
    return { dx: taglia(dx * 0.6), df: taglia(df), fuoco: !pacifista && nemici.length > 0, quota, bomba: !pacifista && !!m.aggancio && m.aggancio.tipo !== 'cannone' };
  };
}
