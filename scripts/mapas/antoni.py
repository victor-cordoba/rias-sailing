"""Hoteles, bloques y palmeras de la bahía de Sant Antoni, con su planta y sus pisos.

python antoni.py zona.json

`zona.json` es un extracto de OpenStreetMap (ODbL) ya en metros del juego:
[{t: etiquetas, p: [[x, z], ...]}]. Escribe antoni.json y retira de las
teselas de casas las cajas que esos edificios sustituyen; por eso va siempre
después de teselas.py. También baja a un piso los restaurantes de Cala Comte,
que OpenStreetMap da sin altura. Lo que no tiene pisos se estima."""
import json, struct, sys
import numpy as np
from comun import MAPAS

m = MAPAS['eivissa']
CAJA = (-11950, -8150, -8450, -5150)
# Centro, radio y altura de cubierta de lo que se ve desde el agua en Comte.
BAJAS = [(-16116, -4838, 30, 4.2), (-16243, -4784, 25, 3.9), (-16368, -4752, 25, 3.6), (-16650, -4320, 70, 6.8)]

def pisos(t):
    try: return float(t.get('building:levels', '').split(';')[0].split('-')[0])
    except ValueError: return 0

def dentro(p, x, z):
    c = False
    for (ax, az), (bx, bz) in zip(p, p[1:] + p[:1]):
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: c = not c
    return c

def area(p): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2

def limpia(p):
    """Contorno abierto, sin puntos en línea y en sentido fijo."""
    p = [tuple(q) for q in p]
    if p[0] == p[-1]: p = p[:-1]
    cambia = True
    while cambia and len(p) > 4:
        cambia = False
        for i in range(len(p)):
            a, b, c = (np.array(p[(i + k) % len(p)]) for k in (-1, 0, 1))
            l = np.hypot(*(c - a))
            if np.hypot(*(b - a)) < .25 or l > 0 and abs((c - a)[0] * (b - a)[1] - (c - a)[1] * (b - a)[0]) / l < .22:
                del p[i]; cambia = True; break
    return p if area(p) > 0 else p[::-1]

E = json.load(open(sys.argv[1]))
plantas, partes, palmeras = [], [], []
for q in E:
    t, p = q['t'], q['p']
    if len(p) > 3 and p[0] == p[-1] and ('building' in t or 'building:part' in t):
        c = np.mean(p[:-1], 0)
        if CAJA[0] < c[0] < CAJA[2] and CAJA[1] < c[1] < CAJA[3]: (partes if 'building:part' in t else plantas).append((t, limpia(p), c))
sal, fuera = [], []
def pone(t, p, n, hotel):
    if abs(area(p)) < 14 or len(p) < 3: return
    suelo = float(t.get('building:min_level', 0) or 0)
    sal.append([int(hotel), round(suelo), round(n), *(round(v * 10) for s in p for v in s)])
for t, p, c in plantas:
    if t.get('building') in ('roof', 'construction', 'ruins'): continue
    suyas = [q for q in partes if dentro(p, *q[2])]
    hotel = t.get('tourism') == 'hotel' or t.get('building') in ('hotel', 'apartments')
    n = pisos(t)
    if sum(pisos(q[0]) > 0 for q in suyas):
        fuera.append(p)
        for u, r, _ in suyas: 
            if pisos(u) and u['building:part'] != 'roof': pone(u, r, pisos(u), hotel or pisos(u) > 4)
    elif n >= 4 or hotel or t.get('building') == 'church':
        if t.get('building') == 'church' or t.get('amenity') == 'place_of_worship': fuera.append(p); continue
        fuera.append(p); pone(t, p, n or (5 if abs(area(p)) > 350 else 3), True)

# Palmeras: las filas de árboles junto al agua y el paseo marítimo.
def fila(p, paso):
    for a, b in zip(p, p[1:]):
        l = np.hypot(b[0] - a[0], b[1] - a[1]); n = int(l // paso)
        for k in range(n): yield a[0] + (b[0] - a[0]) * (k + .5) / n, a[1] + (b[1] - a[1]) * (k + .5) / n
costa = np.array([v for q in E if q['t'].get('natural') == 'coastline' for v in q['p']])
for q in E:
    t, p = q['t'], q['p']
    if t.get('leaf_type') in ('needleleaved', 'broadleaved'): continue
    if t.get('natural') == 'tree': l = [p[0]]
    elif t.get('natural') == 'tree_row': l = list(fila(p, 8))
    elif 'Paseo Marítimo' in t.get('name', '') and len(p) > 20: l = list(fila(p, 13))
    else: continue
    for x, z in l:
        if CAJA[0] < x < CAJA[2] and CAJA[1] < z < CAJA[3] and np.hypot(*(costa - (x, z)).T).min() < 260 and not any(dentro(r, x, z) for r in fuera) \
                and all(np.hypot(x - a, z - b) > 5 for a, b in palmeras): palmeras.append((x, z))
(m.salida / 'antoni.json').write_text(json.dumps({'casas': sal, 'palmeras': [round(v * 10) for s in palmeras for v in s]}, separators=(',', ':')))
print(len(sal), 'cuerpos,', len(palmeras), 'palmeras,', (m.salida / 'antoni.json').stat().st_size // 1024, 'KB')

for tesela in ('1-4', '2-4', '3-4'):
    f = m.salida / f'casas-{tesela}.bin'; b = f.read_bytes(); x0, z0 = m.esquina(tesela)
    queda = []; total = struct.unpack_from('<I', b, 4)[0]
    for i in range(total):
        r = bytearray(b[8 + 10 * i:18 + 10 * i]); x, z = struct.unpack_from('<HH', r)
        x, z = x0 + x / 10, z0 + z / 10
        if any(dentro(p, x, z) for p in fuera): continue
        for cx, cz, radio, alto in BAJAS:
            if np.hypot(x - cx, z - cz) < radio: r[7] = min(r[7], round(alto * 4))
        queda.append(bytes(r))
    f.write_bytes(b'CAS1' + struct.pack('<I', len(queda)) + b''.join(queda))
    print(tesela, total, '→', len(queda), 'casas')
