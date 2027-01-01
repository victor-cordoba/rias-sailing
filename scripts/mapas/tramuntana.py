"""Hoteles del norte de Ibiza: los que bajan en terrazas y los de balcones corridos.

python tramuntana.py carpeta      -> src/tramuntana-hotels.ts, sobre las casas-T.bin originales

Plantas de OpenStreetMap (ODbL, osm.json de la carpeta); los pisos salen de la
altura que midió el LiDAR, que ya está en casas-T.bin. Retira de ahí las cajas
que sustituye: por eso va después de alturas.py y pisos.py, y no se repite sin
volver a sacar esas teselas. Las terrazas de los dos hoteles de Port de Sant
Miquel, su fondo y su sentido se leyeron en la ortofoto de 2023 del ICGIB.
Quita también de rocas-T.bin las piedras que caían sobre la arena de las playas."""
import json, pathlib, struct, sys
import numpy as np
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union
from comun import MAPAS, RAIZ

# id, pisos si la caja de casas no vale.
LLANOS = {'w92254412': 3, 'w96415746': 5, 'w1290073740': 3, 'w241967694': 0, 'w241967699': 0, 'w124362535': 0, 'w392716184': 0, 'w392716951': 4,
          'w574787364': 0, 'w574789157': 0, 'w1215770935': 3, 'w1248068573': 3, 'w1248068574': 3, 'w1248068575': 3, 'w1248068578': 3, 'w1248068579': 4,
          'w1248068580': 3, 'w1248068582': 0, 'w1248068597': 0, 'w1248082777': 0, 'w1248082802': 0, 'w1248082803': 3, 'w1248082804': 0, 'w1248082810': 0}
# Hotel de tejado rojo de Cala Sant Vicent, que OpenStreetMap da como relación.
A_MANO = [([(15639, -17337), (15656, -17341), (15669, -17308), (15647, -17302), (15641, -17311)], 5),
          ([(15653, -17345), (15666, -17354), (15695, -17340), (15685, -17321), (15657, -17338)], 5)]
# Hoteles en terrazas: recorte, hacia dónde retroceden, primer y último retranqueo, pisos y cota del primero.
TERRAZAS = [('Galeón', 'w92251405', None, (1, .06), 4, 8, 28), ('Cartago', 'w92253971', (2600, -17900, 2900, -17797), (1, 0), 4, 8, 14),
            ('Cartago sur', 'w92253971', (2600, -17797, 2900, -17700), (.78, -.63), 4.2, 9, 12)]

def puntos(p): return [[round(x, 1), round(z, 1)] for x, z in p.exterior.coords[:-1]]
def sentido(p):
    p = p.simplify(.4); a = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p.exterior.coords, p.exterior.coords[1:]))
    return p if a > 0 else p.reverse()
def mayor(p): return max(p.geoms, key=lambda q: q.area) if hasattr(p, 'geoms') else p

m, d = MAPAS['eivissa'], pathlib.Path(sys.argv[1])
osm = {q['id']: Polygon(q['p']).buffer(0) for q in json.loads((d / 'osm.json').read_text()) if 'building' in q['t'] and len(q['p']) > 3}
quita = unary_union([osm[k] for k in LLANOS] + [osm[t[1]] for t in TERRAZAS] + [Polygon(p) for p, _ in A_MANO]).buffer(1)
alto = {k: 0 for k in LLANOS}
for t in ('6-1', '7-0', '7-1', '9-1'):
    f = m.salida / f'casas-{t}.bin'; b = f.read_bytes(); x0, z0 = m.esquina(t); queda = []
    for i in range(struct.unpack_from('<I', b, 4)[0]):
        r = b[8 + 10 * i:18 + 10 * i]; x, z = struct.unpack_from('<HH', r); q = Point(x0 + x / 10, z0 + z / 10)
        if not quita.contains(q): queda.append(r); continue
        for k in alto:
            if osm[k].buffer(1).contains(q): alto[k] = max(alto[k], r[7] / 4)
    f.write_bytes(b'CAS1' + struct.pack('<I', len(queda)) + b''.join(queda)); print(t, struct.unpack_from('<I', b, 4)[0], '→', len(queda))
llanos = [[pisos or max(2, round(alto[k] / 3)), puntos(sentido(mayor(osm[k])))] for k, pisos in LLANOS.items()]
llanos += [[n, puntos(sentido(Polygon(p)))] for p, n in A_MANO]
escalones = []
for nombre, k, caja, v, paso, pisos, cota in TERRAZAS:
    p = osm[k].intersection(box(*caja)) if caja else osm[k]; p = mayor(p).simplify(.4); v = np.array(v) / np.hypot(*v); t = np.array([-v[1], v[0]])
    base = min(np.dot(q, v) for q in p.exterior.coords); plantas = []
    for f in range(pisos):
        c = base + paso * f + .05; semi = Polygon([v * c + t * 9e4, v * c - t * 9e4, v * (c + 900) - t * 9e4, v * (c + 900) + t * 9e4])
        q = sentido(mayor(p.intersection(semi))); e = puntos(q); frentes = []
        # Lados que miran al mar: los del corte llevan terraza; los de la fachada, balcón.
        for a, b in zip(e, e[1:] + e[:1]):
            u = np.subtract(b, a); l = np.hypot(*u)
            if l > 5 and np.dot((u[1] / l, -u[0] / l), v) < -.7: frentes.append([*a, *b, int(f and abs(np.dot(a, v) - c) < .6 and abs(np.dot(b, v) - c) < .6)])
        plantas.append({'p': e, 'f': frentes})
    escalones.append({'name': nombre, 'y': cota, 'step': paso, 'back': [round(float(c), 3) for c in v], 'floors': plantas})
s = ("// Generado por scripts/mapas/tramuntana.py. Plantas de OpenStreetMap (ODbL).\n// Hoteles de balcones corridos: pisos y planta, en metros del mapa.\n"
     "export const flats:readonly (readonly [number,readonly (readonly [number,number])[]])[]=" + json.dumps(llanos, separators=(',', ':')) +
     "\n/** Hotels stepping up the slope: each floor with its plan and its open fronts. */\n"
     "export type Terraced={name:string,y:number,step:number,back:[number,number],floors:{p:[number,number][],f:number[][]}[]}\n"
     "export const terraced:Terraced[]=" + json.dumps(escalones, ensure_ascii=False, separators=(',', ':')) + "\n")
# La arena de estas playas está limpia en la ortofoto; las de cantos conservan sus piedras.
ARENA = {'Platja Cala Sant Vicent', 'Cala Sant Miquel', 'Cala des Moltons', 'Portinatx Playa Porto', "Portinatx S'Arenal Petit", 'Cala Xarraca', 'Cala de Xuclar', "Cala d'en Serra"}
PLAYAS = {q['t']['name']: Polygon(q['p']).buffer(0) for q in json.loads((d / 'osm.json').read_text()) if q['t'].get('natural') == 'beach' and q['t'].get('name') in ARENA}
# Las toallas dejan libre el sitio de las hamacas de paseos.json.
camas = json.loads((m.salida / 'paseos.json').read_text())['sombrillas']
camas = [Point(camas[i] / 10, camas[i + 1] / 10) for i in range(0, len(camas) - 2, 3)]
libre = {k: puntos(mayor(p.buffer(-.8)).simplify(.6)) for k, p in sorted(PLAYAS.items())}
s += ("/** Dry sand, by the name the beach has in OpenStreetMap, and the parasols with beds on it. */\nexport const sands=" + json.dumps(libre, ensure_ascii=False, separators=(',', ':')) +
      " as unknown as Readonly<Record<string,readonly (readonly [number,number])[]>>\nexport const beds=" +
      json.dumps([[round(q.x), round(q.y)] for q in camas if any(p.contains(q) for p in PLAYAS.values())], separators=(',', ':')) + " as unknown as readonly (readonly [number,number])[]\n"); print({k: round(Polygon(p).area) for k, p in libre.items()})
(RAIZ / 'src/tramuntana-hotels.ts').write_text(s); print(len(s) // 1024, 'KB', [(e['name'], [len(q['f']) for q in e['floors']]) for e in escalones], [l[0] for l in llanos])
arena = unary_union([p.buffer(14 if 'Vicent' in k else 6) for k, p in PLAYAS.items()])
for t in ('5-1', '6-1', '7-0', '7-1', '8-0', '8-1', '9-1'):
    f = m.salida / f'rocas-{t}.bin'; b = f.read_bytes(); w, n = m.esquina(t)
    l = [b[i:i + 5] for i in range(8, len(b), 5)]
    k = [r for r in l if not arena.contains(Point(w + struct.unpack_from('<H', r)[0] / 10, n + struct.unpack_from('<H', r, 2)[0] / 10))]
    f.write_bytes(b[:4] + struct.pack('<I', len(k)) + b''.join(k)); print('rocas', t, len(l), '→', len(k))
