"""Prepara js/pianta.js: il centro di Ferrara da OpenStreetMap, ridotto a quello che serve al gioco.
Uso: python3 strumenti/pianta.py scaricato.json   (risposta di Overpass in json, "out geom", attorno a 44.8376, 11.6196)
Dati (c) contributori di OpenStreetMap, licenza ODbL. Il gioco vola verso nord: x = est, s = nord. Un'unità = 2 metri."""
import json, math, pathlib, sys

LAT, LON, K = 44.83763, 11.61956, 0.5
X, GIU, SU = 88, -148, 88
CASTELLO = {265042100, 265042101, 265042102, 265042105, 1549744, 1518312977, 1518312978, 1518312980, 1421346406}
LARGHE = {'primary': 5, 'secondary': 5, 'tertiary': 4.2, 'residential': 3, 'living_street': 3, 'pedestrian': 3.4, 'unclassified': 3, 'service': 2, 'footway': 1, 'cycleway': 1.2}


def punti(g):
    return [((p['lon'] - LON) * 78900 * K, (p['lat'] - LAT) * 111200 * K) for p in g]


def semplice(p, tol):
    if len(p) < 3:
        return p
    (ax, ay), (bx, by) = p[0], p[-1]
    d = math.hypot(bx - ax, by - ay)
    dist = [abs((by - ay) * (x - ax) - (bx - ax) * (y - ay)) / d if d > 1e-6 else math.hypot(x - ax, y - ay) for x, y in p]
    i = max(range(len(p)), key=dist.__getitem__)
    return [p[0], p[-1]] if dist[i] < tol else semplice(p[:i + 1], tol)[:-1] + semplice(p[i:], tol)


def area(p):
    return sum(p[i][0] * p[i - 1][1] - p[i - 1][0] * p[i][1] for i in range(len(p))) / 2


def chiuso(p, tol=0.35):
    p = semplice(p, tol)
    return p[:-1] if p[0] == p[-1] else p


def unisci(pezzi):  # i contorni delle relazioni arrivano a pezzi
    pezzi, giri = [list(p) for p in pezzi], []
    while pezzi:
        g = pezzi.pop()
        while g[0] != g[-1]:
            k = next((i for i, q in enumerate(pezzi) if q[0] == g[-1] or q[-1] == g[-1]), None)
            if k is None:
                break
            q = pezzi.pop(k)
            g += (q if q[0] == g[-1] else q[::-1])[1:]
        giri.append(g)
    return giri


def dentro(p):
    cx, cy = sum(a for a, _ in p) / len(p), sum(b for _, b in p) / len(p)
    return abs(cx) < X and GIU < cy < SU


piatto = lambda p: [round(v * 10) for q in p for v in q]
case, vie, verde, acqua = [], [], [], None
for e in json.load(open(sys.argv[1]))['elements']:
    t = e.get('tags', {})
    if e['type'] == 'way':
        fuori, buchi = [punti(e['geometry'])], []
    else:
        ruolo = lambda r: unisci([punti(m['geometry']) for m in e['members'] if m.get('role') == r and 'geometry' in m])
        fuori, buchi = ruolo('outer'), ruolo('inner')
    if t.get('natural') == 'water' and e['type'] == 'relation':
        acqua = [piatto(chiuso(max(fuori, key=lambda p: abs(area(p))), 0.25))] + [piatto(chiuso(b, 0.25)) for b in buchi]
    elif 'building' in t and e['id'] not in CASTELLO:
        for g in fuori:
            g = chiuso(g)
            if len(g) < 3 or abs(area(g)) < 5 or not dentro(g):
                continue
            try:
                h = float(t.get('height', 0)) or float(t.get('building:levels', 0)) * 3.3
            except ValueError:
                h = 0
            tipo = 2 if 'Cattedrale' in t.get('name', '') else 1 if t['building'] in ('church', 'cathedral') else 0
            interni = [piatto(b) for b in map(chiuso, buchi) if len(b) > 2 and abs(area(b)) > 6]
            case.append([tipo, round(h), piatto(g)] + interni)
    elif 'highway' in t and e['type'] == 'way' and t['highway'] in LARGHE:
        g = semplice(fuori[0], 0.3)
        if any(abs(x) < X + 20 and GIU - 20 < y < SU + 20 for x, y in g):
            vie.append([LARGHE[t['highway']], piatto(g)])
    elif 'leisure' in t and dentro(fuori[0]):
        verde.append(piatto(chiuso(fuori[0])))
testa = '// PIANTA: il centro di Ferrara. Dati (c) contributori di OpenStreetMap, licenza ODbL (openstreetmap.org/copyright).\n// Scritto da strumenti/pianta.py: non si modifica a mano. Decimi di unità; x = est, s = nord, zero = centro del castello.\n'
riga = lambda nome, v: f'export const {nome} = {json.dumps(v, separators=(",", ":"))};\n'
pathlib.Path(__file__).resolve().parent.parent.joinpath('js/pianta.js').write_text(
    testa + '// case: [tipo (1 chiesa, 2 cattedrale), altezza in metri o 0, contorno, cortili...]\n' + riga('CASE', case) + '// vie: [larghezza, tracciato]\n' + riga('VIE', vie) + riga('VERDE', verde) + '// fossato: contorno, poi le isole\n' + riga('FOSSATO', acqua))
print(len(case), 'case', len(vie), 'vie', len(verde), 'verdi', len(acqua), 'anelli d\'acqua')
