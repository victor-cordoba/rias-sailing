"""Dalt Vila y el puerto de Ibiza: relieve de 3 m, murallas, casas y muelles.

python dalt-vila.py carpeta

Plantas de OpenStreetMap (ODbL), relieve MDT02, altura de edificios MDSnE 2,5 m
y ortofoto PNOA del IGN (CC BY 4.0 scne.es). Lo descargado se guarda en la
carpeta. Escribe dalt-vila.bin, .json y .webp y baja el relieve de 8 m que
queda debajo (finos.txt), siempre desde la versión que había al empezar."""
import base64, gzip, io, json, math, pathlib, struct, subprocess, sys
import numpy as np, rasterio
from PIL import Image, ImageDraw
from scipy.ndimage import binary_erosion, distance_transform_edt, gaussian_filter, map_coordinates, minimum_filter
from comun import MAPAS, RAIZ
from relieve import costa
from teselas import tono

m = MAPAS['eivissa']
d = pathlib.Path(sys.argv[1]); d.mkdir(parents=True, exist_ok=True)
X0, Z0, W, H, PASO = 1976, 1120, 768, 612, 3
A0, B0, A1, B1 = 1900, 440, 3960, 1880      # relieve y alturas
AGENTE = ['-A', 'map-build/1.0']

def baja(nombre, url, *mas):
    f = d / nombre
    if not f.exists():
        r = subprocess.run(['curl', '-sS', '--fail', '--retry', '4', '-m', '100', *AGENTE, *mas, url], capture_output=True)
        if r.returncode: raise SystemExit(url + r.stderr.decode())
        f.write_bytes(r.stdout)
    return f.read_bytes()

# OpenStreetMap, por cuadros pequeños de su API
nodos, vias = {}, {}
for i in range(4):
    for j in range(4):
        o, s = 1.426 + .008 * i, 38.900 + .006 * j
        for e in json.loads(baja(f'osm-{i}{j}.json', f'https://api.openstreetmap.org/api/0.6/map.json?bbox={o:.3f},{s:.3f},{o + .008:.3f},{s + .006:.3f}'))['elements']:
            (nodos if e['type'] == 'node' else vias if e['type'] == 'way' else {})[e['id']] = e
pos = lambda i: m.metros(nodos[i]['lon'], nodos[i]['lat'])
vias = {k: (v.get('tags', {}), [pos(i) for i in v['nodes'] if i in nodos]) for k, v in vias.items()}

# Rejillas de 1 m
o, s, e, n = m.caja(A0, B0, A1 - A0, B1 - B0); b = .0006
xs, zs = np.arange(A0, A1 + 1.), np.arange(B0, B1 + 1.); lon, lat = m.grados(xs, zs)
def rejilla(nombre, url):
    with rasterio.open(io.BytesIO(baja(nombre, url))) as t: a, c = t.read(1).astype('f4'), t.bounds
    a[(a < -5) | (a > 500)] = 0
    return map_coordinates(a, np.meshgrid((c.top - lat) / (c.top - c.bottom) * a.shape[0] - .5, (lon - c.left) / (c.right - c.left) * a.shape[1] - .5, indexing='ij'), order=1, mode='nearest')
G = '?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&FORMAT=image/tiff'
suelo = rejilla('mdt02.tif', f'https://servicios.idee.es/wcs-inspire/mdt{G}&COVERAGEID=Elevacion4258_2&SUBSET=Lat({s - b},{n + b})&SUBSET=Long({o - b},{e + b})')
alto = rejilla('mdsne.tif', f'https://wcs-mds.idee.es/mds{G}&COVERAGEID=mdsn_e025&SUBSET=x({o - b},{e + b})&SUBSET=y({s - b},{n + b})&SUBSETTINGCRS=http://www.opengis.net/def/crs/EPSG/0/4258')
def en(a, x, z): return float(a[int(np.clip(round(z - B0), 0, a.shape[0] - 1)), int(np.clip(round(x - A0), 0, a.shape[1] - 1))])

# Mar: lo que queda a la izquierda de la costa se ve en el relieve ya hecho
def lee(t):
    q = gzip.decompress(base64.b64decode(t)); w, h, x, z, p = struct.unpack('<HHiiI', q[4:20]); k = w * h
    v = np.frombuffer(q, 'u1', 2 * k, 20).reshape(2, k).astype('i4'); v = v[0] | v[1] << 8
    return x, z, p, np.cumsum(((v >> 1) ^ -(v & 1)).reshape(h, w), 1) * .1 - 10
original = d / 'finos-antes.txt'
if not original.exists(): original.write_bytes((m.salida / 'finos.txt').read_bytes())
parches = original.read_text().split()
costas = [p for t, p in vias.values() if t.get('natural') == 'coastline']
im = Image.new('1', (len(xs), len(zs))); pinta = ImageDraw.Draw(im)
for p in costas: pinta.line([(x - A0, z - B0) for x, z in p], fill=1, width=2)
from scipy.ndimage import label
marca, _ = label(~np.asarray(im)); mar = marca == marca[1700 - B0, 2900 - A0]
isla = np.zeros_like(mar)
for p in costas:
    if p[0] == p[-1]:
        q = Image.new('1', im.size); ImageDraw.Draw(q).polygon([(x - A0, z - B0) for x, z in p], fill=1); isla |= np.asarray(q)
mar &= ~isla

# Murallas: adarve por dentro, pie por fuera
muros = []
def muro(p, dentro, tope, cortes={}, nivel={}):
    """dentro: +1 si el recinto queda a la izquierda del avance."""
    tramos = []
    for i, (a, c) in enumerate(zip(p, p[1:])):
        l = math.dist(a, c)
        if l < 1: continue
        u, v = (c[0] - a[0]) / l, (c[1] - a[1]) / l; nx, nz = -v * dentro, u * dentro
        k = max(2, round(l / 7) + 1); t = np.linspace(0, 1, k)
        q = [(a[0] + u * l * f, a[1] + v * l * f) for f in t]
        g = [(x + (.5 - f) * min(5, l * .3) * u, z + (.5 - f) * min(5, l * .3) * v) for (x, z), f in zip(q, t)]
        ad = np.array([max(en(suelo, x + nx * r, z + nz * r) for r in (4, 6, 8)) for x, z in g])
        pie = np.array([min(en(suelo, x - nx * r, z - nz * r) for r in (3, 5, 7)) for x, z in g])
        # Cada lienzo tiene la coronación recta, como el real.
        if k > 2:
            r = np.polyfit(t, ad, 1); ad = np.clip(np.polyval(r, t), ad.min() - 1, ad.max() + 1)
        # El MDT recorta el baluarte de Santa Llúcia: su adarve sale de las fotos.
        if i in nivel: ad = np.full(k, nivel[i])
        h = cortes.get(i, tope); ad = np.maximum(ad, pie + 3.2); pie = np.maximum(pie, ad - h)
        tramos.append([q, ad, pie])
    cerrado = p[0] == p[-1]
    for i in range(len(tramos)):
        if not i and not cerrado: continue
        a, c = tramos[i - 1][1], tramos[i][1]
        if abs(a[-1] - c[0]) < 4.5: a[-1] = c[0] = (a[-1] + c[0]) / 2
    for q in tramos: q[2] = np.minimum(q[2], q[1] - 3)  # Ninguna esquina baja de 3 m
    muros.append((dentro, tramos))
recinto = vias[47854892][1]
area = sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(recinto, recinto[1:]))
muro(recinto, 1 if area > 0 else -1, 22, {**{i: 5 for i in range(4, 17)}, 17: 9}, {18: 31.5, 19: 31.5, 20: 30.5, 21: 30, 22: 27})
castillo = vias[607136377][1]
area = sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(castillo, castillo[1:]))
muro(castillo, 1 if area > 0 else -1, 12)
for k in (173543030, 607136381):
    p = vias[k][1]; a, c = p[0], p[-1]
    muro(p, 1 if (c[0] - a[0]) * (1485 - a[1]) - (c[1] - a[1]) * (2285 - a[0]) > 0 else -1, 10)

# Relieve propio de 3 m con el escalón de cada muro en su sitio
xx, zz = np.meshgrid(np.arange(X0, X0 + W + 1, PASO), np.arange(Z0, Z0 + H + 1, PASO))
fila, col = zz - B0, xx - A0
y = gaussian_filter(suelo, .8)[fila, col]; agua = mar[fila, col]
def a_muro(px, pz):
    mejor = np.full(px.shape, 99.); lado = np.zeros(px.shape); ad = np.zeros(px.shape); pie = np.zeros(px.shape)
    for dentro, tramos in muros:
        for q, a, c in tramos:
            for i in range(len(q) - 1):
                (x, z), (x2, z2) = q[i], q[i + 1]; l = math.dist(q[i], q[i + 1]); u, v = (x2 - x) / l, (z2 - z) / l
                f = np.clip(((px - x) * u + (pz - z) * v) / l, 0, 1); r = np.hypot(px - x - u * l * f, pz - z - v * l * f)
                k = r < mejor; mejor[k] = r[k]
                lado[k] = ((-(px - x) * v + (pz - z) * u) * dentro)[k]
                ad[k] = (a[i] + (a[i + 1] - a[i]) * f)[k]; pie[k] = (c[i] + (c[i + 1] - c[i]) * f)[k]
    return np.where(lado > 0, mejor, -mejor), ad, pie
dist, ad, pie = a_muro(xx.astype('f4'), zz.astype('f4'))
y = np.where((dist > -5) & (dist < 1.8), np.minimum(y, pie), y)
y = np.where((dist >= 1.8) & (dist < 7), ad - .15, y)
zona = Image.new('1', (xx.shape[1], xx.shape[0])); pinta = ImageDraw.Draw(zona)
g = lambda p: [((x - X0) / PASO, (z - Z0) / PASO) for x, z in p]
pinta.polygon(g(recinto), fill=1)
pinta.polygon(g([(2380, 1172), (2500, 1180), (2620, 1190), (2702, 1212), (2708, 1236), (2744, 1300), (2560, 1400), (2560, 1570), (2380, 1530), (2380, 1480)]), fill=1)
zona = np.asarray(zona) | ((dist > -22) & (dist < 30) & (xx < 2700))
y = np.where(agua, -3, np.maximum(y, .5))
v = np.where(zona, y, -9.9); v[0] = v[-1] = -9.9; v[:, 0] = v[:, -1] = -9.9
(m.salida / 'dalt-vila.bin').write_bytes(base64.b64decode(costa.vig2(X0, Z0, PASO, v)))

# El relieve de 8 m se aparta bajo el fino; los muelles quedan llanos
lleno = np.zeros(suelo.shape, bool); hondo = np.full(suelo.shape, 99., 'f4')
den = np.meshgrid((zs - Z0) / PASO, (xs - X0) / PASO, indexing='ij')
lleno = map_coordinates(zona.astype('f4'), den, order=1, cval=0) > .99
fondo = map_coordinates(np.where(zona, y, 99), den, order=0, cval=99)
fondo = minimum_filter(fondo, 21); dentro = distance_transform_edt(lleno) > 9
puertos = [vias[110393191][1], vias[455495387][1], *(p for k, (t, p) in vias.items() if k in (455497574, 455497566, 455497573, 455497572, 455495383))]
im = Image.new('1', (len(xs), len(zs))); pinta = ImageDraw.Draw(im)
def es_muelle(x, z): return (2150 < x < 2860 and 440 < z < 1190 and z < 1172 + max(0, 2690 - x) - max(0, x - 2700)) or (2790 < x < 3430 and 560 < z < 1160) or (3220 < x < 3742 and 1235 < z < 1880)
def tramos_de(p):
    l = []
    for q in p:
        if es_muelle(*q): l.append(q)
        elif l: yield l; l = []
    if l: yield l
muelles = [t for p in puertos for t in tramos_de(p) if len(t) > 1]
for p in muelles: pinta.line([(x - A0, z - B0) for x, z in p], fill=1)
llano = distance_transform_edt(~np.asarray(im)) < 26
nuevos = []
for t in parches:
    x, z, p, h = lee(t)
    px, pz = np.meshgrid(x + p * np.arange(h.shape[1]), z + p * np.arange(h.shape[0]))
    k = (px >= A0) & (px <= A1) & (pz >= B0) & (pz <= B1)
    if not k.any(): nuevos.append(t); continue
    i, j = pz[k] - B0, px[k] - A0; a = h[k]
    a = np.where(dentro[i, j] & (a > .6), np.maximum(.6, np.minimum(a, fondo[i, j] - 1.2)), a)
    a = np.where(llano[i, j] & (a > 1.5), 1.5, a); h[k] = a
    nuevos.append(costa.vig2(x, z, p, h))
(m.salida / 'finos.txt').write_text('\n'.join(nuevos))

# El muelle de La Marina es un muro vertical, no una escollera: sale de obras.json
f = m.salida / 'obras.json'; obras = json.loads(f.read_text())
q = [o for o in obras if not (o['c'] == 'dique' and o['a'] and abs(o['p'][0] - 2405.5) < .2 and abs(o['p'][1] - 1079.5) < .2)]
f.write_text(json.dumps(q, separators=(',', ':')))

# Ni peñas sobre el pavimento de los muelles
f = m.salida / 'rocas-6-6.bin'; q = f.read_bytes(); x, z = m.esquina('6-6')
rocas = [r for r in struct.iter_unpack('<HHB', q[8:])
         if not ((x + r[0] / 10 < 2690 and z + r[1] / 10 < 1215) or (3350 < x + r[0] / 10 < 3745 and 1200 < z + r[1] / 10 < 1800))]
f.write_bytes(b'RCA1' + struct.pack('<I', len(rocas)) + b''.join(struct.pack('<HHB', *r) for r in rocas))
print('rocas', struct.unpack('<I', q[4:8])[0], '->', len(rocas))

# Foto del recinto
c = m.caja(X0, Z0, W, H)
foto = Image.open(io.BytesIO(baja('zona.jpg', 'https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4326&FORMAT=image/jpeg'
    f'&BBOX={c[1]},{c[0]},{c[3]},{c[2]}&WIDTH=1920&HEIGHT=1530'))).convert('RGB')
f = np.asarray(foto).astype('f4')
Image.fromarray(np.clip(tono(np.asarray(foto.resize((1280, 1020), Image.LANCZOS)).astype('f4'), 1.3), 0, 255).astype('u1')).save(m.salida / 'dalt-vila.webp', quality=62, method=6)

# Casas: planta real, altura medida y color de cubierta
casas = []
piso = np.where(dist > 0, y, y)
def cota(x, z):
    i, j = (z - Z0) / PASO, (x - X0) / PASO
    if 1 < i < y.shape[0] - 2 and 1 < j < y.shape[1] - 2 and zona[int(round(i)), int(round(j))]: return float(y[int(round(i)), int(round(j))])
    return en(suelo, x, z)
for k, (t, p) in sorted(vias.items()):
    if 'building' not in t or len(p) < 4 or p[0] != p[-1] or k == 173542977: continue
    cx, cz = sum(q[0] for q in p[1:]) / (len(p) - 1), sum(q[1] for q in p[1:]) / (len(p) - 1)
    if not (1985 < cx < 2790 and 1040 < cz < 1590): continue
    w = np.array(p[1:]); area = sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(p, p[1:])) / 2
    if abs(area) < 14: continue
    if area < 0: w = w[::-1]
    im = Image.new('1', (len(xs), len(zs))); ImageDraw.Draw(im).polygon([(x - A0, z - B0) for x, z in w], fill=1)
    i0, j0 = int(w[:, 1].min() - B0), int(w[:, 0].min() - A0); q = np.asarray(im)[i0 - 2:i0 + 130, j0 - 2:j0 + 130]
    if binary_erosion(q).sum() > 9: q = binary_erosion(q)
    h = alto[i0 - 2:i0 + 130, j0 - 2:j0 + 130][q]
    if not len(h): continue
    h = float(np.percentile(h, 65)); h = h if h > 2.4 else 3.1 * float(t.get('building:levels', 2) or 2)
    base = min(cota(x, z) for x, z in w); medio = cota(cx, cz)
    i1, j1 = (np.nonzero(q)[0] + i0 - 2 + B0 - Z0) * 2.5, (np.nonzero(q)[1] + j0 - 2 + A0 - X0) * 2.5
    ok = (i1 >= 0) & (i1 < 1530) & (j1 >= 0) & (j1 < 1920)
    R, V, A = np.median(f[i1[ok].astype(int), j1[ok].astype(int)], 0) if ok.any() else (150, 125, 110)
    teja = R - A > 34 and abs(area) < 420
    w = np.round(w * 10).astype(int); dif = np.diff(w, axis=0).ravel().tolist()
    casas.append([k, round(base * 10), round((max(medio, base) + h) * 10), int(teja), int(R) << 16 | int(V) << 8 | int(A), *w[0].tolist(), *dif])
datos = {'casas': casas, 'muros': [[g[0], [[round(r * 10) for (x, z), a, c in zip(*q) for r in (x, z, a, c)] for q in g[1]]] for g in muros],
         'muelles': [[round(v * 10) for q in p for v in q] for p in muelles]}
(m.salida / 'dalt-vila.json').write_text(json.dumps(datos, separators=(',', ':')))
for n in ('bin', 'json', 'webp'): print(n, (m.salida / f'dalt-vila.{n}').stat().st_size // 1024, 'KB')
print(len(casas), 'casas', sum(c[3] for c in casas), 'de teja', zona.sum(), 'vértices', 'finos', (m.salida / 'finos.txt').stat().st_size // 1024)
