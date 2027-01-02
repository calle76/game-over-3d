// ROVINE: case e alberi che crollano quando qualcosa ci cade sopra. Sono cuciti in poche forme grandi:
// qui ci si ricorda quali vertici appartengono a ciascuno, li si schiaccia e poi si rimettono a posto.
// Una voce: { x, z, r (raggio), h (altezza), da, a (vertici), tipo: 'casa' | 'albero' }, nelle coordinate della sua forma.
export function creaRovine() {
  const reti = [];
  function rompi(rete, v) {
    const p = rete.geometry.attributes.position, c = rete.geometry.attributes.color, n = (v.a - v.da) * 3, i0 = v.da * 3;
    v.prima = { p: p.array.slice(i0, i0 + n), c: c.array.slice(i0, i0 + n) };
    const casa = v.tipo === 'casa';
    for (let i = i0; i < i0 + n; i += 3) {
      const x = p.array[i], y = p.array[i + 1], z = p.array[i + 2];
      // lo stesso angolo cade sempre nello stesso modo, così i muri non si strappano
      const k = Math.abs(Math.sin(x * 12.9 + z * 78.2 + (y > 0.1 ? 3 : 0)) * 437.5) % 1;
      if (casa) {
        p.array[i + 1] = y * (0.12 + 0.4 * k);
        if (y > 0.1) { p.array[i] = x + (k - 0.5) * 1.3; p.array[i + 2] = z + ((k * 7) % 1 - 0.5) * 1.3; }
      } else {  // l'albero resta un tronco bruciato
        p.array[i] = v.x + (x - v.x) * 0.3; p.array[i + 2] = v.z + (z - v.z) * 0.3; p.array[i + 1] = y * 0.6;
      }
      const buio = casa ? 0.22 + 0.25 * k : 0.16;
      for (let j = 0; j < 3; j++) c.array[i + j] *= buio;
    }
    aggiorna(rete, i0, n);
  }
  function aggiorna(rete, da, n) {
    for (const nome of ['position', 'color']) { const q = rete.geometry.attributes[nome]; q.addUpdateRange(da, n); q.needsUpdate = true; }
  }
  function ripara(rete) {
    if (!rete.userData.rotte) return;
    rete.userData.rotte = 0;
    for (const v of rete.userData.voci) {
      if (!v.prima) continue;
      rete.geometry.attributes.position.array.set(v.prima.p, v.da * 3); rete.geometry.attributes.color.array.set(v.prima.c, v.da * 3);
      aggiorna(rete, v.da * 3, v.prima.p.length);
      v.prima = null;
    }
  }
  return {
    // madre: l'oggetto che si sposta con il terreno
    aggiungi(rete, voci, madre) {
      rete.userData.voci = voci; rete.userData.madre = madre;
      for (const nome of ['position', 'color']) rete.geometry.attributes[nome].onUpload(() => rete.geometry.attributes[nome].clearUpdateRanges());
      reti.push(rete);
    },
    // Che cosa c'è nel punto x, z (del mondo) più in alto di y, entro un raggio: lo rompe e dice che cos'era.
    colpisci(x, z, y = 0, raggio = 0, massimo = 1, campane = false) {  // i campanili cadono solo sotto una bomba, e chi suona lo decide la partita: uno crollato che suona ancora sarebbe assurdo
      const presi = [];
      for (const rete of reti) {
        const madre = rete.userData.madre;
        if (!madre.visible || !rete.visible) continue;
        const zl = z - madre.position.z;
        for (const v of rete.userData.voci) {
          if (presi.length >= massimo) return presi;
          if (v.prima || !!v.campana !== campane || y > v.h || Math.hypot(v.x - x, v.z - zl) > v.r + raggio) continue;
          rompi(rete, v);
          rete.userData.rotte = 1;
          presi.push({ tipo: v.tipo, x: v.x, z: v.z + madre.position.z, h: v.h, r: v.r });
        }
      }
      return presi;
    },
    // La casa ancora in piedi più vicina a un punto, entro un raggio, o null: chi precipita lì vicino ci finisce sopra.
    casaVicina(x, z, raggio) {
      let casa = null, d = raggio;
      for (const rete of reti) {
        const madre = rete.userData.madre;
        if (!madre.visible || !rete.visible) continue;
        for (const v of rete.userData.voci) {
          if (v.tipo !== 'casa' || v.prima || v.campana) continue;
          const q = Math.hypot(v.x - x, v.z + madre.position.z - z);
          if (q < d) { d = q; casa = { x: v.x, z: v.z + madre.position.z, h: v.h }; }
        }
      }
      return casa;
    },
    // Ciò che è uscito dallo schermo torna intero: la campagna si ripete.
    ripristina(tutto = false) { for (const rete of reti) if (rete.userData.rotte && (tutto || !rete.visible || !rete.userData.madre.visible)) ripara(rete); },
  };
}
