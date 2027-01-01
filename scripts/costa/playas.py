"""Arena seca de las playas de las Rías y de Formentera, leída en la foto aérea,
y cuánta gente se pone en cada una. Escribe public/geodata/playas.json y
public/geodata/eivissa/playas.json.

python playas.py rias|formentera osm.json fotos_o_cache alturas salida.json [revision.jpg]

Contornos de playa: OpenStreetMap (ODbL), consulta de Overpass con
natural=beach y «out geom tags». Foto: ortofoto PNOA 2023 de la Xunta (© Instituto
de Estudos do Territorio), con las teselas que baja relieve/fuentes.py, y
PNOA-MA del IGN (CC BY 4.0, scne.es) en Formentera. Alturas: las del juego,
con playas-alturas.mjs. El número de personas es ambientación."""
import functools, json, math, os, pathlib, subprocess, sys, urllib.parse
import cv2, numpy as np
mapa, osm, fotos, alturas, salida, *ver = sys.argv[1:]
LAT, LON = (42.244, -8.728) if mapa == 'rias' else (38.92, 1.41)
GRADO = 111195
ESCALA = GRADO * math.cos(math.radians(LAT))
# Veces que se llena: 1 es una playa corriente un día de verano.
FAMA = {'Praia de Samil': 2.6, 'Praia de Silgar': 3.6, 'Praia da Lanzada': 1.7, 'Praia de Rodas': 3.4, 'Praia América': 1.6, 'Praia de Patos': 1.5,
        'A Area de San Martiño': 1.1, 'A Area das Figueiras': 1.5, 'Praia de Baltar': 2.4, 'Praia de Rodeira': 1.8, 'Praia de Barra': 1.3, 'Praia de Nerga': 1.4,
        'Praia da Ladeira': .8, 'Praia de Melide': 1.2, 'Praia de Areas': 1.7, 'Praia de Montalbo': 1.4, 'Praia de Paxariñas': 1.8, 'Praia Area dos Cans': 2,
        'Praia da Area dos Cans': 2, 'Praia de Mellide': 1.3, 'Praia de Compostela': 1.3, 'Praia de Coroso': 1.1, 'Praia do Carril': 1.3, 'Praia de Limens': 1.8,
        'Praia de Liméns': 1.8, 'Praia de Area da Cruz': 1.5, 'Praia da Lagoa': .35, 'Praia de Area Maior': .25, 'Praia de Lariño': .4, 'Praia do Vilar': .5,
        'Ses Illetes': 4, 'Platja de Llevant': 1.6, 'Platja cala Saona': 4.2, 'Es Pujols': 3.6, "Platja Cavall d'en Borràs": 1.8, 'Platja de Migjorn': 1.8, "s'Alga": 1.3}
# Playas sin contorno en OpenStreetMap, o sin nombre.
PROPIAS = {'rias': {'Praia de Rodas': [[-14120, 1915], [-14200, 1950], [-14289, 2050], [-14305, 2276], [-14290, 2450], [-14268, 2606], [-14231, 2730], [-14190, 2810],
                                     [-14232, 2826], [-14273, 2745], [-14310, 2616], [-14332, 2455], [-14347, 2276], [-14331, 2035], [-14225, 1915], [-14130, 1890]]},
           # Las dos orillas de la lengua de arena.
           'formentera': {'Ses Illetes': [[2060, 17200], [2330, 17200], [2330, 17900], [2290, 18300], [2120, 18560], [1900, 18600], [1800, 18500], [2000, 18380], [2110, 18100]]}}
NOMBRES = {'w329436553': 'Es Pujols', 'w1380935794': 'Es Pujols', 'w737053149': None}

def n(v): return f'n{-v}' if v < 0 else str(v)
@functools.lru_cache(6)
def tesela(k):
    for d in ('sectores', 'sectores-norte', 'sectores-muros'):
        f = pathlib.Path(fotos) / d / (k + '-foto.jpg')
        if f.exists(): return cv2.imread(str(f))
def foto(x0, z0, w, h):
    """Un metro por píxel, fila 0 al norte."""
    out = np.zeros((h, w, 3), np.uint8)
    guardada = pathlib.Path(alturas) / f'foto_{x0}_{z0}_{w}_{h}.png'
    if guardada.exists(): return cv2.imread(str(guardada))
    if mapa != 'rias':
        f = pathlib.Path(fotos) / f'{x0}_{z0}_{w}_{h}.jpg'
        if not f.exists():
            caja = (LAT - (z0 + h) / GRADO, LON + x0 / ESCALA, LAT - z0 / GRADO, LON + (x0 + w) / ESCALA)
            q = dict(SERVICE='WMS', VERSION='1.3.0', REQUEST='GetMap', LAYERS='OI.OrthoimageCoverage', STYLES='', CRS='EPSG:4258', BBOX=','.join(map(str, caja)), WIDTH=w, HEIGHT=h, FORMAT='image/jpeg')
            subprocess.run(['curl', '-sS', '--fail', '--retry', '3', '-m', '60', '-o', str(f), 'https://www.ign.es/wms-inspire/pnoa-ma?' + urllib.parse.urlencode(q)], check=True)
        return cv2.imread(str(f))
    for c in range((x0 + 22016) // 4096, (x0 + w + 22016) // 4096 + 1):
        for r in range((z0 + 14848) // 4096, (z0 + h + 14848) // 4096 + 1):
            t = tesela(n(c) + '-' + n(r))
            if t is None: continue
            X, Z = -22016 + 4096 * c, -14848 + 4096 * r
            a, b, p, q = max(x0, X), min(x0 + w, X + 4096), max(z0, Z), min(z0 + h, Z + 4096)
            out[p - z0:q - z0, a - x0:b - x0] = t[p - Z:q - Z, a - X:b - X]
    cv2.imwrite(str(guardada), out, [16, 1])
    return out

lista = []
for e in json.load(open(osm))['elements']:
    t = e.get('tags', {})
    if t.get('natural') not in ('beach', 'sand'): continue
    g = e.get('geometry') or max((m.get('geometry', []) for m in e.get('members', []) if m.get('role') != 'inner'), key=len, default=[])
    id = f"{e['type'][0]}{e['id']}"
    nombre = NOMBRES.get(id, t.get('name', ''))
    if len(g) > 3 and nombre is not None: lista.append((id, nombre, np.array([((p['lon'] - LON) * ESCALA, (LAT - p['lat']) * GRADO) for p in g])))
lista += [('propia' + str(i), k, np.array(p, float)) for i, (k, p) in enumerate(PROPIAS[mapa].items())]
marcos = []
for id, nombre, P in lista:
    if cv2.contourArea(P.astype('f4')) < 900: continue
    x0, z0 = (np.floor(P.min(0) / 2) * 2 - 30).astype(int).tolist()
    x1, z1 = P.max(0) + 30
    if mapa == 'rias' and not (x0 > -34000 and x1 < 16896 and z0 > -60000 and z1 < 15872): continue
    marcos.append(dict(id=id, name=nombre, x0=x0, z0=z0, w=int((x1 - x0) / 2), h=int((z1 - z0) / 2), step=2, plan=P))
os.makedirs(alturas, exist_ok=True)
pathlib.Path(alturas, 'marcos.json').write_text(json.dumps([{k: v for k, v in m.items() if k != 'plan'} for m in marcos]))
subprocess.run(['node', '--experimental-strip-types', '--no-warnings', str(pathlib.Path(__file__).with_name('playas-alturas.mjs')), mapa, alturas], check=True)

todo, vistas, total = [], [], 0
for m in marcos:
    w, h = m['w'], m['h']
    im = foto(m['x0'], m['z0'], 2 * w, 2 * h)
    y = np.fromfile(f"{alturas}/{m['id']}.f32", 'f4').reshape(h, w)
    B, G, R = np.moveaxis(cv2.resize(cv2.GaussianBlur(im, (5, 5), 0), (w, h), interpolation=cv2.INTER_AREA).astype(int), 2, 0)
    plano = np.zeros((h, w), np.uint8)
    cv2.fillPoly(plano, [((m['plan'] - [m['x0'], m['z0']]) / 2).round().astype('i4')], 1)
    alta = (y > (.9 if mapa == 'rias' else .35)) & (y < 6.5)
    a = cv2.dilate(plano, np.ones((7, 7), np.uint8)) & alta & (np.maximum(R, B) > 145) & (R - B > 2) & (R >= G - 3)
    a = cv2.morphologyEx(a.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) & alta.astype(np.uint8)
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    arena = int(a.sum()) * 4
    if arena < 350: continue
    fama = FAMA.get(m['name'], 1) * (.5 if mapa == 'rias' and m['z0'] < -47000 else 1)
    gente = min(620, max(4, 9 + arena / 300)) * fama
    if fama == 1: gente = min(70, gente)
    # Tramos de 180 m a lo largo de la playa: se llenan al acercarse.
    jj, ii = np.nonzero(a)
    eje = np.linalg.svd(np.c_[ii, jj] - [ii.mean(), jj.mean()], full_matrices=False)[2][0] if len(ii) < 60000 else np.array([0, 1] if h > w else [1, 0])
    s = ii * eje[0] + jj * eje[1]
    tramos = max(1, round((s.max() - s.min()) / 90))
    k = np.minimum(tramos - 1, ((s - s.min()) / (s.max() - s.min() + 1e-6) * tramos).astype(int))
    dibujo = []
    for t in range(tramos):
        trozo = np.zeros_like(a)
        trozo[jj[k == t], ii[k == t]] = 1
        azar = .6 + .8 * (math.sin(m['x0'] * 1.3 + t * 7.7) * 437.5 % 1)
        for c in cv2.findContours(trozo, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
            area = cv2.contourArea(c) * 4
            if area < 220: continue
            q = cv2.approxPolyDP(c, 1.5, True)[:, 0, :]
            if len(q) < 4: continue
            pax = round(gente * area / arena * azar)
            if pax < 2: continue
            r = [[int(m['x0'] + 2 * i + 1), int(m['z0'] + 2 * j + 1)] for i, j in q]
            dibujo.append(r); total += pax
            todo.append([m['name'], pax, [v for a, b in zip([[0, 0]] + r, r) for v in (b[0] - a[0], b[1] - a[1])]])  # el primer punto y los pasos
    if ver and dibujo and (m['name'] in FAMA):
        for r in dibujo: cv2.polylines(im, [np.array(r, 'i4') - np.array([m['x0'], m['z0']])], True, (0, 0, 255), 2)
        e = min(460 / im.shape[1], 300 / im.shape[0])
        im = cv2.resize(im, None, fx=e, fy=e, interpolation=cv2.INTER_AREA)
        p = np.zeros((320, 460, 3), np.uint8); p[18:18 + im.shape[0], :im.shape[1]] = im[:302]
        cv2.putText(p, m['name'] + ' ' + str(round(gente)), (4, 13), 0, .45, (255,) * 3, 1); vistas.append(p)
pathlib.Path(salida).write_text(json.dumps(todo, ensure_ascii=False, separators=(',', ':')))
print(len(marcos), 'playas,', len(todo), 'tramos,', total, 'personas,', os.path.getsize(salida), 'bytes')
if vistas:
    while len(vistas) % 4: vistas.append(np.zeros_like(vistas[0]))
    cv2.imwrite(ver[0], np.vstack([np.hstack(vistas[i:i + 4]) for i in range(0, len(vistas), 4)]), [1, 78])
