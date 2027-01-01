"""Franja continua de relieve de 2 m por la costa oeste de Ibiza.

python poniente.py carpeta            -> public/geodata/eivissa/poniente.bin y poniente-C-F.webp
python poniente.py carpeta norte      -> añade a finos.txt el 8 m de 2-3, 3-2, 3-3 y 4-2, una sola vez

Va del cap des Mossons, al norte de Santa Agnès, a la punta de sa Caixota, al este de Es
Cubells. Se guarda en piezas de hasta 1024 m con un margen de 16 m, y cada una
dice qué cuadros de 256 m son suyos; las vecinas comparten las muestras del
borde. Usa lo que deja descarga.py (`relieve`, y `fino` y `foto` de cada tesela)
y osm.json con playas y edificios. Silueta y cotas son las del IGN; canales,
estratos y salientes de menos de 20 m son una interpretación hecha con fotos
del sitio, con el tallado de islotes.py. Lo lee src/poniente-land.ts."""
import math, re
import base64, json, pathlib, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter, map_coordinates
from comun import MAPAS, TESELA
import islotes
from islotes import costa, tierra, ZONAS as HECHAS
from norte_este import foto, ZONAS as NORTE_ESTE
from relieve import fino, relieve2
from teselas import rellena

OESTE, NORTE, ESTE, SUR = -17408, -16640, -5120, 7680
MARGEN, CUADRO, PIEZA, LADO = 16, 256, 1024, 1024
TESELAS = '1-4 1-5 1-6 1-7 2-2 2-3 2-4 2-5 2-6 2-7 3-1 3-2 3-3 3-4 3-7 4-1 4-2'.split()
# Lo que ya tiene su propio relieve o su propio puerto.
FUERA = [HECHAS[n][:4] for n in ('comte', 'bosc', 'vedra')] + [NORTE_ESTE['conillera'][:4], (-10240, -7936, -7000, -4700), (-9984, 4608, -5120, 7680), (-5376, -16640, -5120, -12000)]
# Canales y estratos según la altura de la costa: caliza en bloques arriba y
# abajo, bancos tendidos de marès entre Cala Salada y Cala d'Hort.
FUERZA = ([-11200, -10700, 3700, 4700, 5900, 6400, 7200], [.95, .45, .45, 1, 1, 1, .9])
ESTRATOS = ([-11200, -10700, -9200, -8000, 3000, 4700], [.3, .7, 1, .75, .65, .2])

def ruido_global(m, x0, z0, margen=10):
    """El mismo ruido para toda la costa, recortado a la ventana que toca."""
    def ruido(forma, escala, semilla):
        h, w = (int(n / 2 / escala) + 2 * margen for n in (SUR - NORTE, ESTE - OESTE))
        g = np.random.default_rng(semilla).uniform(-1, 1, (h, w)).astype('f4')
        fs = ((z0 - NORTE) / 2 + np.arange(forma[0])) / escala + margen; cs = ((x0 - OESTE) / 2 + np.arange(forma[1])) / escala + margen
        a, b = int(fs[0]) - 9, int(cs[0]) - 9; g = g[max(0, a):int(fs[-1]) + 11, max(0, b):int(cs[-1]) + 11]
        return map_coordinates(g, np.meshgrid(fs - max(0, a), cs - max(0, b), indexing='ij'), order=3, mode='nearest').astype('f4')
    return ruido

def mosaico(m, d):
    # Tierra adentro basta el de 8 m: solo cuenta para saber dónde está el mar.
    g = np.load(d / 'relieve8.npy')[(NORTE - m.z0) // 8:, (OESTE - m.x0) // 8:]
    r = np.repeat(np.repeat(g[:(SUR - NORTE) // 8 + 1, :(ESTE - OESTE) // 8 + 1], 4, 0), 4, 1)[:(SUR - NORTE) // 2 + 1, :(ESTE - OESTE) // 2 + 1].astype('f4')
    for t in TESELAS:
        x, z = m.esquina(t); a = relieve2(m, d, t); i, j = (x - OESTE) // 2, (z - NORTE) // 2
        i0, j0, i1, j1 = max(0, i), max(0, j), min(r.shape[1], i + 2049), min(r.shape[0], j + 2049)
        if i0 < i1 and j0 < j1: r[j0:j1, i0:i1] = a[j0 - j:j1 - j, i0 - i:i1 - i]
    return r

def pinta(lista, forma, holgura):
    g = Image.new('1', forma[::-1]); t = ImageDraw.Draw(g)
    for p in lista:
        if len(p) > 2: t.polygon([((x - OESTE) / 2, (z - NORTE) / 2) for x, z in p], fill=1)
    g = np.asarray(g)
    return binary_dilation(g, iterations=holgura) if holgura else g.copy()

def elige(r, suelo):
    """Cuadros con orilla, y los de detrás mientras siga el acantilado."""
    n = CUADRO // 2; H, W = (v // n for v in r.shape)
    cerca = suelo & (distance_transform_edt(suelo) * 2 < 90)
    s = gaussian_filter(r, 2); gz, gx = np.gradient(s, 2)
    pared = suelo & (np.hypot(gx, gz) > .8) & (distance_transform_edt(suelo) * 2 < 320)
    k = lambda a: a[:H * n, :W * n].reshape(H, n, W, n).sum((1, 3))
    q = (k(cerca) > 150) | (k(pared) > 2600)
    for o, a, e, b in FUERA:
        for j in range(H):
            for i in range(W):
                x, z = OESTE + i * CUADRO, NORTE + j * CUADRO
                if x < e and x + CUADRO > o and z < b and z + CUADRO > a: q[j, i] = False
    return q

def pieza(c, f):
    m, d, r, suelo, playa, casas, q = ESTADO; l = PIEZA // CUADRO
    mio = q[f * l:f * l + l, c * l:c * l + l]; js, is_ = np.nonzero(mio)
    X, Z = OESTE + c * PIEZA, NORTE + f * PIEZA
    x0, x1 = X + is_.min() * CUADRO - MARGEN, X + (is_.max() + 1) * CUADRO + MARGEN
    z0, z1 = Z + js.min() * CUADRO - MARGEN, Z + (js.max() + 1) * CUADRO + MARGEN
    # El tallado mira alrededor: se calcula con 96 m más y se recorta.
    g = 48; xa, za = x0 - 2 * g, z0 - 2 * g; w, h = (x1 - x0) // 2 + 1 + 2 * g, (z1 - z0) // 2 + 1 + 2 * g
    def corta(a, relleno=0):
        b = np.full((h, w), relleno, a.dtype); i, j = (xa - OESTE) // 2, (za - NORTE) // 2
        i0, j0, i1, j1 = max(0, i), max(0, j), min(a.shape[1], i + w), min(a.shape[0], j + h)
        b[j0 - j:j1 - j, i0 - i:i1 - i] = a[j0:j1, i0:i1]; return b
    R, S, P, K = corta(r), corta(suelo), corta(playa), corta(casas)
    islotes.ruido = ruido_global(m, xa, za)
    # Lejos del agua, el monte: se talla solo lo empinado de verdad.
    zs = za + 2 * np.arange(h); campo = lambda t: np.interp(zs, *t).astype('f4')[:, None]
    F, E = campo(FUERZA), campo(ESTRATOS)
    H = islotes.talla(np.where(S, R, 0), S, F, E)
    cuesta = np.hypot(*np.gradient(gaussian_filter(R, 2), 2))
    liso = np.clip(gaussian_filter((P | K | ((cuesta < .13) & (R < 9))).astype('f4'), 2), 0, 1)
    H = np.where(S, H * (1 - liso) + np.maximum(R, .5) * liso, H)
    p = gaussian_filter(P.astype('f4'), 2)
    H = H * (1 - p) + np.minimum(H, .12 + .085 * distance_transform_edt(S) * 2) * p
    H = np.where(S, H, -np.minimum(5, .5 + .35 * distance_transform_edt(~S) * 2))[g:-g, g:-g]; S = S[g:-g, g:-g]
    b = base64.b64decode(costa.vig2(int(x0), int(z0), 2, H))
    im = foto(m, d, int(x0), int(z0), int(x1), int(z1)).resize((LADO, LADO), Image.LANCZOS)
    a = 255 * np.clip((np.asarray(im).astype('f4') / 255) ** 2.2 * 1.7, 0, 1) ** (1 / 2.2)
    mar = np.asarray(Image.fromarray(~S[:-1, :-1]).resize((LADO, LADO)))
    a = rellena(a, binary_dilation(mar, iterations=2), (2, 6))
    o = m.salida / f'poniente-{c}-{f}.webp'; Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(o, quality=52, method=5)
    bits = sum(1 << (int(j) * l + int(i)) for j, i in zip(js, is_))
    return c, f, bits, b, S.size, o.stat().st_size

def varaderos():
    """Solar de cada varadero de `src/poniente-site.ts`, hasta tierra firme."""
    t = (pathlib.Path(__file__).resolve().parents[2] / 'src/poniente-site.ts').read_text().split('export const cubells')[0]
    for l in re.findall(r'\[(-\d+),(-?\d+),([-.\w]+),([\d.]+),([\d.]+)\]', t):
        x, z, g, w, d = (math.pi / 2 if v == 'east' else float(v) for v in l); c, s = math.cos(g), math.sin(g)
        yield [(x + c * u + s * v, z - s * u + c * v) for u, v in ((-w / 2 - 1, 1), (w / 2 + 1, 1), (w / 2 + 1, -d - 9), (-w / 2 - 1, -d - 9))]

ESTADO = None
def una(q): return pieza(*q)

def franja(m, d):
    global ESTADO
    from multiprocessing import get_context
    r = mosaico(m, d); osm = json.loads((d / 'osm.json').read_text())
    playa = pinta([q['p'] for q in osm if q['t'].get('natural') == 'beach'], r.shape, 2)
    casas = pinta([q['p'] for q in osm if 'building' in q['t']], r.shape, 3)
    # Una playa baja no llega a los 2,2 m que pide `tierra`.
    suelo = tierra(r) | playa & (r > .35)
    # Tampoco un varadero ni una casa a ras de agua: se les deja su solar.
    casetas = pinta(varaderos(), r.shape, 0); casas |= casetas
    obra = pinta([q['p'] for q in osm if 'building' in q['t']], r.shape, 1)
    suelo |= casetas | obra & (distance_transform_edt(~suelo) * 2 < 14)
    q = elige(r, suelo); ESTADO = (m, d, r, suelo, playa, casas, q)
    for f in q[:, :]: print(''.join('#' if v else '.' for v in f))
    l = PIEZA // CUADRO
    lista = [(c, f) for f in range(-(-q.shape[0] // l)) for c in range(-(-q.shape[1] // l)) if q[f * l:f * l + l, c * l:c * l + l].any()]
    with get_context('fork').Pool(4) as p: hechas = p.map(una, lista, chunksize=1)
    b = b'PON1' + struct.pack('<I', len(hechas))
    for c, f, bits, v, _, _ in hechas: b += struct.pack('<BBHI', c, f, bits, len(v)) + v
    (m.salida / 'poniente.bin').write_bytes(b)
    print(len(hechas), 'piezas', int(q.sum()), 'cuadros', sum(h[4] for h in hechas) / 1e6, 'M muestras', len(b) // 1024, 'KB de relieve', sum(h[5] for h in hechas) // 1024, 'KB de fotos')

def norte(m, d):
    """Este tramo solo tenía el relieve general, de 32 m."""
    p = m.salida / 'finos.txt'; l = p.read_text().split('\n')
    for t in ('2-3', '3-2', '3-3', '4-2'):
        q = fino(m, d, t)
        if q and q not in l: l.append(q)
    p.write_text('\n'.join(l)); print(len(l), 'parches', p.stat().st_size // 1024, 'KB')

if __name__ == '__main__':
    m, d = MAPAS['eivissa'], pathlib.Path(sys.argv[1])
    norte(m, d) if sys.argv[2:] == ['norte'] else franja(m, d)
