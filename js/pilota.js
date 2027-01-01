// PILOTA: giocatore automatico. Lo usano i collaudi, la schermata del titolo e il tasto Misura.

import { VELOCITA_COLPO } from './regole.js';

export function creaPilota({ pacifista = false, cambioQuota = 18 } = {}) {
  let ultimoCambio = 0;
  return (m) => {
    const u = m.ufo;
    let dx = 0, df = (22 - u.f) * 0.3;
    // Bersaglio: la raccolta più vicina, se no il nemico più avanzato alla stessa quota.
    const qui = (o) => Math.abs(o.y - u.y) < 2;
    const raccolta = m.raccolte.find(qui);
    const nemici = m.nemici.filter((n) => qui(n) && n.f > u.f + 3);
    if (raccolta) { dx = raccolta.x - u.x; df = (Math.min(raccolta.f, 50) - u.f) * 0.5; }
    else if (nemici.length && !pacifista) {
      const n = nemici.reduce((a, b) => (a.f < b.f ? a : b));
      dx = n.x + n.vx * ((n.f - u.f) / VELOCITA_COLPO) - u.x;
    } else dx = -u.x * 0.2;
    // Schiva ciò che sta per arrivare addosso.
    for (const p of [...m.colpiNemici, ...m.nemici]) {
      const davanti = p.f - u.f;
      if (!qui(p) || davanti < -2 || davanti > 15) continue;
      const xArrivo = p.x + p.vx * Math.max(0, davanti / -p.vf);
      const scarto = u.x - xArrivo;
      if (Math.abs(scarto) < 3.8) dx += (scarto >= 0 ? 1 : -1) * (16 - davanti) * 0.8 * (Math.abs(u.x) > 25 ? -1 : 1);
    }
    const taglia = (v) => Math.max(-1, Math.min(1, v));
    const quota = m.t - ultimoCambio > cambioQuota && !u.passaggio && u.attesa === null;
    if (quota) ultimoCambio = m.t;
    return { dx: taglia(dx * 0.6), df: taglia(df), fuoco: !pacifista && nemici.length > 0, quota };
  };
}
