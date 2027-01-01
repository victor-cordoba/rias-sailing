"""Franjas de relieve de 2 m para las costas de Ibiza que siguen a la de poniente.

python franja.py carpeta tramuntana         -> tramuntana.bin y tramuntana-C-F.webp (y así `levante` y `migjorn`)
python franja.py carpeta tramuntana 8m      -> añade a finos.txt el 8 m de sus teselas, una sola vez
python franja.py carpeta tramuntana ver     -> solo dice qué cuadros elige

Mismo método que poniente.py y mismos datos en la carpeta (`relieve`, `fino`,
`foto` y osm.json). Cambia el ruido, que es uno para toda la isla, y que una
franja cose su borde con las que ya están hechas: donde se tocan, las dos dicen
la misma cota. Lo lee src/poniente-land.ts. Silueta y cotas son las del IGN;
canales, estratos y salientes de menos de 20 m, una interpretación."""
import base64, gzip, json, math, pathlib, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter, map_coordinates
from comun import MAPAS, TESELA
import islotes
from islotes import costa, tierra
from norte_este import foto, ZONAS as NORTE_ESTE
from relieve import fino, relieve2
from teselas import rellena

MARGEN, CUADRO, PIEZA, LADO = 16, 256, 1024, 1024
# Esquina de la cuadrícula común: los orígenes caen a múltiplos de PIEZA de ella.
ESQUINA = (-17408, -16640)

class Franja:
    """Caja en metros; `puntos` son (x, z, fuerza, estratos) de la roca a lo largo
    de la costa; `fuera`, las cajas que ya tienen su propio relieve."""
    def __init__(s, nombre, caja, teselas, puntos, fuera=(), playas=(), solares=None, seco=(), calidad=52):
        s.nombre, s.teselas, s.puntos, s.fuera = nombre, teselas.split(), np.array(puntos, 'f4'), list(fuera)
        s.o, s.n, s.e, s.s = caja; s.playas, s.solares, s.seco, s.calidad = list(playas), solares, list(seco), calidad
        assert not any((v - w) % PIEZA for v, w in zip(caja, ESQUINA * 2)), 'Caja fuera de la cuadrícula'

def varaderos_de(modulo, clave):
    """Solares de los varaderos que declara un módulo de src, como en poniente.py."""
    import subprocess
    def lee():
        t = f"import('./src/{modulo}.ts').then(m=>console.log(JSON.stringify(m.{clave}.flatMap(c=>c.sheds))))"
        r = pathlib.Path(__file__).resolve().parents[2]
        for x, z, g, w, d, *_ in json.loads(subprocess.run(['node', '--experimental-strip-types', '--no-warnings', '-e', t], cwd=r, capture_output=True, check=True, text=True).stdout):
            c, s = math.cos(g), math.sin(g)
            yield [(x + c * u + s * v, z - s * u + c * v) for u, v in ((-w / 2 - 1, 1), (w / 2 + 1, 1), (w / 2 + 1, -d - 9), (-w / 2 - 1, -d - 9))]
    return lee

def ruido_global(xa, za):
    """El mismo ruido para toda la isla: cada bloque de 32 nudos sale de su semilla."""
    B = 32
    def ruido(forma, escala, semilla):
        fs = (za + 65536) / 2 / escala + np.arange(forma[0]) / escala; cs = (xa + 65536) / 2 / escala + np.arange(forma[1]) / escala
        a, b = int(fs[0]) - 9, int(cs[0]) - 9; h, w = int(fs[-1]) + 11 - a, int(cs[-1]) + 11 - b
        g = np.empty((h, w), 'f4')
        for j in range(a // B, (a + h - 1) // B + 1):
            for i in range(b // B, (b + w - 1) // B + 1):
                q = np.random.default_rng((semilla, round(escala * 10), j, i)).uniform(-1, 1, (B, B))
                y, x = j * B - a, i * B - b; y0, x0, y1, x1 = max(0, y), max(0, x), min(h, y + B), min(w, x + B)
                g[y0:y1, x0:x1] = q[y0 - y:y1 - y, x0 - x:x1 - x]
        return map_coordinates(g, np.meshgrid(fs - a, cs - b, indexing='ij'), order=3, mode='nearest').astype('f4')
    return ruido

def mosaico(m, d, F):
    # Tierra adentro basta el de 8 m: solo cuenta para saber dónde está el mar.
    g = np.load(d / 'relieve8.npy'); H, W = (F.s - F.n) // 2 + 1, (F.e - F.o) // 2 + 1
    g = g[(F.n - m.z0) // 8:(F.s - m.z0) // 8 + 1, (F.o - m.x0) // 8:(F.e - m.x0) // 8 + 1]
    r = np.repeat(np.repeat(g, 4, 0), 4, 1)[:H, :W].astype('f4')
    for t in F.teselas:
        x, z = m.esquina(t); a = relieve2(m, d, t); i, j = (x - F.o) // 2, (z - F.n) // 2
        i0, j0, i1, j1 = max(0, i), max(0, j), min(W, i + 2049), min(H, j + 2049)
        if i0 < i1 and j0 < j1: r[j0:j1, i0:i1] = a[j0 - j:j1 - j, i0 - i:i1 - i]
    return r

def pinta(F, lista, forma, holgura):
    g = Image.new('1', forma[::-1]); t = ImageDraw.Draw(g)
    for p in lista:
        if len(p) > 2: t.polygon([((x - F.o) / 2, (z - F.n) / 2) for x, z in p], fill=1)
    g = np.asarray(g)
    return binary_dilation(g, iterations=holgura) if holgura else g.copy()

def elige(F, r, suelo, hechos):
    """Cuadros con orilla, y los de detrás mientras siga el acantilado."""
    n = CUADRO // 2; H, W = (v // n for v in r.shape); lejos = distance_transform_edt(suelo) * 2
    cerca = suelo & (lejos < 90)
    s = gaussian_filter(r, 2); gz, gx = np.gradient(s, 2)
    pared = suelo & (np.hypot(gx, gz) > .8) & (lejos < 320)
    k = lambda a: a[:H * n, :W * n].reshape(H, n, W, n).sum((1, 3))
    q = (k(cerca) > 150) | (k(pared) > 2600)
    for j in range(H):
        for i in range(W):
            x, z = F.o + i * CUADRO, F.n + j * CUADRO
            if (x, z) in hechos or any(x < e and x + CUADRO > o and z < b and z + CUADRO > a for o, a, e, b in F.fuera): q[j, i] = False
    return q

def hechas(m, nombre):
    """Piezas de las otras franjas: cuadros suyos y sus cotas."""
    cuadros, piezas = set(), []
    for p in sorted(m.salida.glob('*.bin')):
        b = p.read_bytes()
        if p.stem == nombre or b[:4] not in (b'PON1', b'FRA1'): continue
        (o, n), at = (ESQUINA, 8) if b[:4] == b'PON1' else (struct.unpack_from('<ii', b, 4), 16)
        for _ in range(struct.unpack_from('<I', b, at - 4)[0]):
            c, f, bits, t = struct.unpack_from('<BBHI', b, at)
            mios = {(o + (4 * c + k % 4) * CUADRO, n + (4 * f + k // 4) * CUADRO) for k in range(16) if bits >> k & 1}
            cuadros |= mios; piezas.append((mios, b[at + 8:at + 8 + t])); at += 8 + t
    return cuadros, piezas

def abre(datos):
    v = gzip.decompress(datos); w, h, x0, z0, paso = struct.unpack_from('<HHiiI', v, 4); n = w * h
    a = np.frombuffer(v, 'u1', n, 20).astype('i4') | np.frombuffer(v, 'u1', n, 20 + n).astype('i4') << 8
    return np.cumsum(((a >> 1) ^ -(a & 1)).reshape(h, w), 1) * .1 - 10, x0, z0

def cose(H, x0, z0, piezas):
    """La cota de las vecinas en el borde, y su diferencia repartida en 48 m."""
    h, w = H.shape; meta = np.full(H.shape, np.nan, 'f4')
    for cuadros, datos in piezas:
        c = [(x, z) for x, z in cuadros if x <= x0 + 2 * w and x + CUADRO >= x0 and z <= z0 + 2 * h and z + CUADRO >= z0]
        if not c: continue
        a, ax, az = abre(datos)
        for x, z in c:
            i0, j0, i1, j1 = max(0, (x - x0) // 2), max(0, (z - z0) // 2), min(w, (x - x0) // 2 + 129), min(h, (z - z0) // 2 + 129)
            if i0 < i1 and j0 < j1:
                i, j = (x0 - ax) // 2, (z0 - az) // 2; meta[j0:j1, i0:i1] = a[j0 + j:j1 + j, i0 + i:i1 + i]
    fija = np.isfinite(meta)
    if not fija.any(): return H
    lejos, (f, c) = distance_transform_edt(~fija, return_indices=True)
    t = np.clip(1 - lejos * 2 / 48, 0, 1); t = t * t * (3 - 2 * t)
    return np.where(fija, meta, H + np.where(fija, meta - H, 0)[f, c] * t)

def pieza(c, f):
    m, d, F, r, suelo, playa, casas, q, piezas = ESTADO; l = PIEZA // CUADRO
    js, is_ = np.nonzero(q[f * l:f * l + l, c * l:c * l + l])
    X, Z = F.o + c * PIEZA, F.n + f * PIEZA
    x0, x1 = int(X + is_.min() * CUADRO - MARGEN), int(X + (is_.max() + 1) * CUADRO + MARGEN)
    z0, z1 = int(Z + js.min() * CUADRO - MARGEN), int(Z + (js.max() + 1) * CUADRO + MARGEN)
    # El tallado mira alrededor: se calcula con 96 m más y se recorta.
    g = 48; xa, za = x0 - 2 * g, z0 - 2 * g; w, h = (x1 - x0) // 2 + 1 + 2 * g, (z1 - z0) // 2 + 1 + 2 * g
    def corta(a, relleno=0):
        b = np.full((h, w), relleno, a.dtype); i, j = (xa - F.o) // 2, (za - F.n) // 2
        i0, j0, i1, j1 = max(0, i), max(0, j), min(a.shape[1], i + w), min(a.shape[0], j + h)
        b[j0 - j:j1 - j, i0 - i:i1 - i] = a[j0:j1, i0:i1]; return b
    R, S, P, K = corta(r), corta(suelo), corta(playa), corta(casas)
    islotes.ruido = ruido_global(xa, za)
    xs, zs = np.meshgrid(xa + 2. * np.arange(w), za + 2. * np.arange(h))
    peso = [1 / ((xs - p[0]) ** 2 + (zs - p[1]) ** 2 + 2e4) ** 1.5 for p in F.puntos]; suma = sum(peso)
    fuerza, estratos = (sum(p[k] * v for p, v in zip(F.puntos, peso)) / suma for k in (2, 3))
    H = islotes.talla(np.where(S, R, 0), S, fuerza.astype('f4'), estratos.astype('f4'))
    cuesta = np.hypot(*np.gradient(gaussian_filter(R, 2), 2))
    liso = np.clip(gaussian_filter((P | K | ((cuesta < .13) & (R < 9))).astype('f4'), 2), 0, 1)
    H = np.where(S, H * (1 - liso) + np.maximum(R, .5) * liso, H)
    p = gaussian_filter(P.astype('f4'), 2)
    H = H * (1 - p) + np.minimum(H, .12 + .085 * distance_transform_edt(S) * 2) * p
    H = np.where(S, H, -np.minimum(5, .5 + .35 * distance_transform_edt(~S) * 2))[g:-g, g:-g]; S = S[g:-g, g:-g]
    b = base64.b64decode(costa.vig2(x0, z0, 2, cose(H, x0, z0, piezas)))
    im = foto(m, d, x0, z0, x1, z1).resize((LADO, LADO), Image.LANCZOS)
    a = 255 * np.clip((np.asarray(im).astype('f4') / 255) ** 2.2 * 1.7, 0, 1) ** (1 / 2.2)
    mar = np.asarray(Image.fromarray(~S[:-1, :-1]).resize((LADO, LADO)))
    a = rellena(a, binary_dilation(mar, iterations=2), (2, 6))
    o = m.salida / f'{F.nombre}-{c}-{f}.webp'; Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(o, quality=F.calidad, method=5)
    return c, f, sum(1 << (int(j) * l + int(i)) for j, i in zip(js, is_)), b, S.size, o.stat().st_size

ESTADO = None
def una(q): return pieza(*q)

def franja(m, d, F, solo_ver=False):
    global ESTADO
    from multiprocessing import get_context
    r = mosaico(m, d, F); osm = json.loads((d / 'osm.json').read_text()); cuadros, piezas = hechas(m, F.nombre)
    en = lambda q: any(F.o <= x <= F.e and F.n <= z <= F.s for x, z in q['p'])
    osm = [q for q in osm if len(q['p']) > 2 and en(q)]
    playa = pinta(F, [q['p'] for q in osm if q['t'].get('natural') == 'beach'] + F.playas, r.shape, 2)
    edificios = [q['p'] for q in osm if 'building' in q['t']]
    casas, obra = pinta(F, edificios, r.shape, 3), pinta(F, edificios, r.shape, 1)
    # Una playa baja no llega a los 2,2 m que pide `tierra`; un varadero, tampoco.
    suelo = tierra(r) | playa & (r > .35)
    casetas = pinta(F, F.solares() if F.solares else [], r.shape, 0); casas |= casetas
    suelo |= casetas | obra & (distance_transform_edt(~suelo) * 2 < 14)
    # Salinas y campos hundidos detrás de una playa: suelo llano, no mar.
    if F.seco: suelo |= pinta(F, F.seco, r.shape, 0)
    q = elige(F, r, suelo, cuadros); ESTADO = (m, d, F, r, suelo, playa, casas, q, piezas)
    for f in q: print(''.join('#' if v else '.' for v in f))
    l = PIEZA // CUADRO
    lista = [(c, f) for f in range(-(-q.shape[0] // l)) for c in range(-(-q.shape[1] // l)) if q[f * l:f * l + l, c * l:c * l + l].any()]
    print(len(lista), 'piezas', int(q.sum()), 'cuadros')
    if solo_ver: return
    for p in m.salida.glob(F.nombre + '-*.webp'): p.unlink()
    with get_context('fork').Pool(4) as p: listas = p.map(una, lista, chunksize=1)
    b = b'FRA1' + struct.pack('<iiI', F.o, F.n, len(listas))
    for c, f, bits, v, _, _ in listas: b += struct.pack('<BBHI', c, f, bits, len(v)) + v
    (m.salida / f'{F.nombre}.bin').write_bytes(b)
    print(sum(h[4] for h in listas) / 1e6, 'M muestras', len(b) // 1024, 'KB de relieve', sum(h[5] for h in listas) // 1024, 'KB de fotos')

def ocho(m, d, F):
    """El 8 m de las teselas que solo tenían el relieve general, de 32 m."""
    p = m.salida / 'finos.txt'; l = p.read_text().split('\n'); ya = {abre(base64.b64decode(q))[1:] for q in l if q}
    tesela = lambda x, z: ((x - m.x0) // TESELA, (z - m.z0) // TESELA); ya = {tesela(*q) for q in ya}
    for t in F.teselas:
        if tuple(map(int, t.split('-'))) in ya: continue
        q = fino(m, d, t)
        if q: l.append(q)
    p.write_text('\n'.join(l)); print(len(l), 'parches', p.stat().st_size // 1024, 'KB')

BENIRRAS = (*NORTE_ESTE['benirras'][:4],)
FRANJAS = (
    # Del cap des Mossons a la punta al sur de Cala Sant Vicent (z < -15872).
    Franja('tramuntana', (-6144, -22784, 18432, -14592), '4-1 4-2 5-0 5-1 5-2 6-0 6-1 7-0 7-1 8-0 8-1 9-0 9-1 9-2',
           [(-5300, -15500, .95, .3), (-3600, -17000, .9, .3), (-1000, -17300, .8, .4), (1200, -19000, .95, .3), (2400, -18200, .6, .6),
            (3300, -19300, .6, .15), (5500, -20200, .8, .4), (7500, -20000, .4, .8), (9300, -21300, .4, .9), (10600, -22000, .7, .6),
            (11000, -20900, .5, .6), (12400, -19800, .8, .3), (14500, -19900, .8, .3), (16500, -19000, .7, .4), (17000, -17900, .6, .5),
            (15700, -17200, .4, .5), (15600, -15872, .6, .5)], [BENIRRAS, (14336, -15872, 18432, -14592)]),
    # De ahí a Talamanca. El puerto de Santa Eulària y el de la ciudad tienen su obra.
    Franja('levante', (3072, -16640, 18432, 1792), '6-6 7-5 7-6 8-4 8-5 9-1 9-2 9-3 9-4 10-2',
           [(15400, -15872, .6, .5), (15750, -15000, .3, .4), (16900, -13900, .5, .7), (18200, -12800, .7, .6), (17600, -11700, .8, .5), (16000, -11300, .5, .7),
            (14900, -10000, .35, .8), (14700, -8000, .2, .9), (12300, -8000, .25, .8), (10600, -5400, .7, .4), (10200, -3200, 1, .3), (8500, -2300, .9, .4),
            (7000, -900, .7, .6), (5000, 600, .45, .8)],
           [(3072, -16640, 18432, -15872), (10880, -7424, 11520, -6656), (3072, -1024, 3584, 1792), (3072, 512, 4608, 1792)], solares=varaderos_de('levante-site', 'coves')),
    # De Es Cubells a los almacenes de ses Salines.
    Franja('migjorn', (-10240, 3840, -2048, 9984), '2-7 3-7 4-7 4-8',
           [(-9984, 4900, 1, .9), (-9300, 6200, .55, .7), (-8200, 5800, .35, .6), (-7700, 6800, .8, .5), (-6700, 5800, .5, .9), (-5000, 5900, .1, .2), (-3600, 8300, .3, .4),
            (-3200, 9500, .8, .5)],
           [(-10240, 3840, -9984, 9984), (-2560, 3840, -2048, 9984)], seco=[[(-5600, 5000), (-5350, 5600), (-4450, 6250), (-3750, 7350), (-3500, 7800), (-2048, 7800), (-2048, 5000)]], solares=varaderos_de('levante-site', 'coves')),
)

if __name__ == '__main__':
    m, d = MAPAS['eivissa'], pathlib.Path(sys.argv[1]); F = next(f for f in FRANJAS if f.nombre == sys.argv[2]); que = sys.argv[3:]
    if que == ['8m']: ocho(m, d, F)
    else: franja(m, d, F, que == ['ver'])
