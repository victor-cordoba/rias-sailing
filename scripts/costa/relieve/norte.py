"""Láminas al norte de la ría de Vigo: relieve a 32 m, foto general y fondo.
norte, de Ons a Corrubedo; muros, la ría de Muros y Noia, y poniente, el mar
abierto al oeste de Corrubedo, que las une.

python norte.py trabajo [relieve] [foto] [fondo] [lamina=norte|muros|poniente]

Descarga en la carpeta de trabajo el relieve de la Xunta a 8 m, la ortofoto de
2023 a 16 m y el modelo EMODnet, si no están, y escribe en public/geodata,
con el nombre de la lámina:
norte.bin    VIG2 a 32 m, gzip. Las teselas de costa que ya tengan su recorte
             de 2 m (fuentes.py) en trabajo/sectores mandan sobre el de 8 m.
norte.webp   foto general, 23 m por píxel, con el mar cubierto.
fondo-norte.webp  los mismos canales que fondo.webp (scripts/mar/fondo.py).
El fondo solo colorea el agua y frena las quillas. No es una sonda."""
import gzip, io, math, pathlib, re, sys, urllib.request
import numpy as np, rasterio
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy import ndimage as nd
import fuentes as F
from comun import crudo
from fuentes import col_fila

RAIZ = pathlib.Path(__file__).resolve().parents[3]; GEO = RAIZ / 'public/geodata'
LAMINAS = {  # esquina noroeste y tamaño; oeste, sur, este y norte en UTM; grados de EMODnet
    'norte': ((-30208, -51712, 47104, 36864), (491000, 4691000, 540000, 4729000), 'Lat(42.34,42.73)&subset=Long(-9.12,-8.50)'),
    'muros': ((-38400, -68096, 32768, 16384), (483000, 4727000, 518000, 4747000), 'Lat(42.68,42.88)&subset=Long(-9.22,-8.77)'),
    'poniente': ((-38400, -51712, 8192, 36864), (483000, 4691000, 493000, 4729000), 'Lat(42.34,42.73)&subset=Long(-9.22,-9.07)'),
}
LAMINA = next((a[7:] for a in sys.argv if a.startswith('lamina=')), 'norte')
(X0, Z0, ANCHO, FONDO), CAJA, GRADOS = LAMINAS[LAMINA]
W, S, E, N = CAJA

def descarga(t):
    a, b = t / f'{LAMINA}-mdt8.npy', t / f'{LAMINA}-foto16.png'
    if not a.exists():
        w, h = (E - W) // 8, (N - S) // 8; o = np.zeros((h, w), 'f4')
        def trozo(k):
            j, i = k; n, m = min(2000, w - i), min(2000, h - j)
            c = (W + i * 8, N - (j + m) * 8, W + (i + n) * 8, N - j * 8)
            return k, rasterio.open(io.BytesIO(F.pide('Elevacions/Mdt2_PNOA09_10/ImageServer', c, n, m, 'tiff',
                dict(pixelType='F32', noData=-9999, interpolation='RSP_BilinearInterpolation')))).read(1)
        with ThreadPoolExecutor(4) as p:
            for (j, i), q in p.map(trozo, [(j, i) for j in range(0, h, 2000) for i in range(0, w, 2000)]):
                o[j:j + q.shape[0], i:i + q.shape[1]] = q
        np.save(a, o)
    if not b.exists(): Image.fromarray(F.recorte('Raster/PNOA_2023/ImageServer', CAJA, 16, 'jpg')).save(b)
    return np.load(a), np.asarray(Image.open(b))

def puntos(paso, medio):
    return np.meshgrid(X0 + paso * np.arange(ANCHO // paso + (not medio)) + paso / 2 * medio,
                       Z0 + paso * np.arange(FONDO // paso + (not medio)) + paso / 2 * medio)

def cota(mdt, paso, medio=True):
    """Relieve en la cuadrícula del juego, con el mar a 0."""
    x, z = puntos(paso, medio); e, n = F.utm(x, z)
    return nd.map_coordinates(np.where(mdt < -50, 0, mdt), [(N - n) / 8 - .5, (e - W) / 8 - .5], order=1, mode='nearest').astype('f4')

def teselas(t):
    for p in sorted((t / 'sectores').glob('*n*-relieve.npy')): yield p.name[:-12], p

def signo(h, paso):
    """Cota con pendiente bajo el agua, para situar la orilla entre vértices.
    Las lagunas y las salinas de tierra adentro no son mar."""
    agua = h < .3
    marca, _ = nd.label(agua); fuera = np.unique(np.concatenate([marca[:, 0], marca[-1]] if LAMINA == 'norte' else [marca[:, 0]]))
    mar = np.isin(marca, fuera[fuera > 0])
    h = np.where(agua & ~mar, .6, h)
    return np.where(mar, -np.minimum(6, .3 + .1 * paso * nd.distance_transform_edt(mar)), np.maximum(h, .3)), mar

def detalle(t):
    """Toda la lámina a 8 m, con los recortes de 2 m donde los hay."""
    mdt, _ = descarga(t); h = cota(mdt, 8)
    for clave, p in teselas(t):
        x, z, *_ = F.tesela(clave); i, j = int(x - X0) // 8, int(z - Z0) // 8
        if i < 0 or j < 0 or i + 512 > h.shape[1]: continue
        r = np.load(p)[:2048, :2048]
        # La mediana de cada celda de 8 m no adelgaza diques ni ensancha canales.
        m = np.median(r.reshape(512, 4, 512, 4).transpose(0, 2, 1, 3).reshape(512, 512, 16), 2)
        if j + 512 <= h.shape[0]: h[j:j + 512, i:i + 512] = m
    return h

def sur():
    """Primera fila del relieve de la lámina del sur: la de la ría de Vigo
    (src/vigo.b64, VIG1) o, para muros, la de norte.bin (VIG2)."""
    import base64, struct
    if LAMINA != 'norte':
        b = gzip.decompress((GEO / 'norte.bin').read_bytes())
        w, f, x, z, paso = struct.unpack('<HHiiI', b[4:20]); n = w * f
        v = np.frombuffer(b[20:20 + n], 'u1')[:w].astype(int) | np.frombuffer(b[20 + n:], 'u1')[:w].astype(int) << 8
        return x, (np.cumsum((v >> 1) ^ -(v & 1)) * .1 - 10).astype('f4')
    b = gzip.decompress(base64.b64decode((RAIZ / 'src/vigo.b64').read_text()))
    w, f, x, z, paso = struct.unpack('<HHiiI', b[4:20]); n = w * f
    v = np.frombuffer(b[20:20 + n], 'u1')[:w].astype(int) | np.frombuffer(b[20 + n:], 'u1')[:w].astype(int) << 8
    y = np.cumsum((v >> 1) ^ -(v & 1)).astype('f4'); mar = y == 0
    falda = np.maximum(2, np.maximum(np.roll(y, 1), np.roll(y, -1)))
    return x, np.where(mar, -falda, y)

def relieve(t):
    h, _ = signo(detalle(t), 8)
    # Cada vértice promedia su entorno: con el signo bajo el agua, la orilla
    # de los triángulos cae donde la media cruza el cero.
    g = np.pad(h, 2, mode='edge'); c = np.cumsum(np.cumsum(np.pad(g, ((1, 0), (1, 0))), 0, dtype='f8'), 1)
    m = (c[4:, 4:] - c[:-4, 4:] - c[4:, :-4] + c[:-4, :-4]) / 16
    v = m[::4, ::4].astype('f4')
    # La lámina del sur manda en la costura, con relevo en 320 m.
    x, fila = sur(); i = (x - X0) // 32; fila = fila[:v.shape[1] - i]
    for k in range(10):
        p = (1 - k / 10) ** 2 * (3 - 2 * (1 - k / 10)); j = -1 - k
        v[j, i:i + len(fila)] = v[j, i:i + len(fila)] * (1 - p) + np.clip(fila, -6, None) * p
    v[-1, i:i + len(fila)] = fila
    # A un metro basta tierra adentro: pesa la mitad.
    v = np.where(v > 25, np.round(v), np.round(v, 1))
    (GEO / f'{LAMINA}.bin').write_bytes(gzip.compress(crudo(X0, Z0, 32, v), 9, mtime=0))
    print('relieve', v.shape, float(v.min()), float(v.max()), (GEO / f'{LAMINA}.bin').stat().st_size // 1024, 'KB', 'tierra', round(float((v > 0).mean()), 3))

def tapa(im, malo, tonos=(1.5, 5, 18)):
    """El mar toma el color de la orilla: el agua la dibuja el juego."""
    peso = (~malo).astype('f4')
    for s in tonos:
        k = nd.gaussian_filter(peso, s); ya = malo & (k > .04)
        if not ya.any(): continue
        r = np.dstack([nd.gaussian_filter(im[..., i] * peso, s) / np.maximum(k, 1e-4) for i in range(3)])
        im[ya] = r[ya] * .9; peso[ya] = 1; malo = malo & ~ya
    im[malo] = (93, 108, 86)
    return im

def iguala(im, mar):
    """Lleva la foto general al tono de los sectores ya hechos (teselas.py),
    para que el paso de una a otros no se note desde lejos."""
    px = im.shape[1] / ANCHO; general, sector = [], []
    for p in GEO.glob('*.webp'):
        if not re.fullmatch(r'n?\d+-n\d+', p.stem): continue
        c, r = col_fila(p.stem)
        x, z = -22016 + 4096 * c - X0, -14848 + 4096 * r - Z0
        caja = [round(v * px) for v in (x, z, x + 4096, z + 4096)]
        if min(caja) < 0 or caja[2] > im.shape[1] or caja[3] > im.shape[0]: continue
        a = im[caja[1]:caja[3], caja[0]:caja[2]]; tierra = ~mar[caja[1]:caja[3], caja[0]:caja[2]]
        b = np.asarray(Image.open(p).convert('RGB').resize((a.shape[1], a.shape[0]), Image.BOX)).astype('f4')
        general.append(a[tierra]); sector.append(b[tierra])
    if not general: return im
    a, b = np.concatenate(general), np.concatenate(sector)
    k = np.clip(b.std(0) / a.std(0), .7, 1.4)
    print('tono', len(general), 'sectores, ganancia', k.round(2), 'medias', a.mean(0).round(), b.mean(0).round())
    return (im - a.mean(0)) * k + b.mean(0)

def despeja(im, mar):
    """La calima tiñe de azul el monte: a 23 m por píxel, lo oscuro de tierra
    es bosque. Mismo verde que sin_velo() en teselas.py."""
    luz = im @ np.array([.3, .6, .1]); k = np.clip((98 - luz) / 22, 0, 1) * np.clip((im[..., 1] - im[..., 0] + 5) / 5, 0, 1) * ~mar
    im = im.copy(); im[..., 2] -= np.maximum(0, im[..., 2] - .90 * im[..., 1]) * np.clip((125 - luz) / 45, 0, 1)
    k = k[..., None]
    return im * (1 - k) + luz[..., None] * np.array([.69, .82, .62]) * k

def foto(t):
    _, f = descarga(t); lado = (round(ANCHO / 23), round(FONDO / 23))
    x, z = np.meshgrid(X0 + ANCHO * (np.arange(lado[0]) + .5) / lado[0], Z0 + FONDO * (np.arange(lado[1]) + .5) / lado[1])
    e, n = F.utm(x, z)
    liso = nd.gaussian_filter(f.astype('f4'), (.5, .5, 0))
    im = np.dstack([nd.map_coordinates(liso[..., k], [(N - n) / 16 - .5, (e - W) / 16 - .5], order=1, mode='nearest') for k in range(3)])
    h, mar = signo(detalle(t), 8)
    m = nd.map_coordinates(mar.astype('f4'), [(z - Z0) / 8 - .5, (x - X0) / 8 - .5], order=1, mode='nearest') > .35
    im = tapa(im, nd.binary_dilation(m))
    im = despeja(iguala(im, m), m)
    Image.fromarray(np.clip(im, 0, 255).astype('u1')).save(GEO / f'{LAMINA}.webp', quality=72, method=6)
    print('foto', im.shape, (GEO / f'{LAMINA}.webp').stat().st_size // 1024, 'KB')

def emodnet(t):
    """Profundidad en metros, prolongada hacia la orilla, y su encaje en grados."""
    tif = t / f'emodnet-{LAMINA}.tif'
    if not tif.exists():
        urllib.request.urlretrieve('https://ows.emodnet-bathymetry.eu/wcs?service=WCS&version=2.0.1&request=GetCoverage'
            '&CoverageId=emodnet__mean&format=image/tiff&subset=' + GRADOS, tif)
    with rasterio.open(tif) as r: dem, m = r.read(1), r.transform
    agua = dem < -.4; cerca = nd.distance_transform_edt(~agua, return_distances=False, return_indices=True)
    return nd.gaussian_filter(-dem[tuple(cerca)], .7), m

def fondo(t):
    dem, m = emodnet(t)
    h, mar = signo(detalle(t), 8); seco = ~mar
    orilla = 8 * (nd.distance_transform_edt(mar) - nd.distance_transform_edt(seco)) - np.where(seco, -4, 4)
    orilla = nd.gaussian_filter(orilla, 1.1).astype('f4')
    x, z = X0 + 8 * np.arange(h.shape[1]) + 4, Z0 + 8 * np.arange(h.shape[0]) + 4
    u = (-8.728 + x / F.ESCALA - m.c) / m.a - .5; v = (42.244 - z / F.GRADO - m.f) / m.e - .5
    hondo = nd.map_coordinates(dem, np.meshgrid(v, u, indexing='ij'), order=1, mode='nearest').astype('f4')
    # Playas: orilla baja y clara en la ortofoto.
    _, f = descarga(t); gx, gz = puntos(8, True); e, n = F.utm(gx, gz)
    c = [nd.map_coordinates(f[..., k], [(N - n) / 16 - .5, (e - W) / 16 - .5], order=1, mode='nearest').astype('f4') for k in range(3)]
    clara = (np.minimum.reduce(c) > 138) & (c[0] - c[2] > -2) & seco & (h < 7)
    borde = seco & (orilla > -45)
    parte = nd.uniform_filter((clara & borde).astype('f4'), 13) / np.maximum(nd.uniform_filter(borde.astype('f4'), 13), 1e-3)
    parte = np.where(borde, np.clip((parte - .3) / .4, 0, 1), 0)
    k = nd.distance_transform_edt(~borde, return_distances=False, return_indices=True)
    playa = nd.gaussian_filter(parte[tuple(k)], 3) * np.clip(1.6 - orilla / 260, 0, 1)
    playa = np.clip(np.maximum(playa, np.clip((orilla - 60) / 140, 0, 1) * .75), 0, 1)
    d = np.maximum(orilla, 0); suave = .045 * d; roca = .16 * np.minimum(d, 30) + .06 * d
    perfil = roca + (suave - roca) * playa
    s = np.clip((d - 50) / 190, 0, 1); s = s * s * (3 - 2 * s)
    prof = np.maximum(perfil * (1 - s) + np.maximum(hondo, 1.2) * s, 0)
    media = lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2).mean((1, 3))
    o = np.stack([255 * np.sqrt(np.clip(media(prof) / 40, 0, 1)), 255 * media(playa), np.clip(media(orilla) + 128, 0, 255)], -1)
    im = Image.fromarray(np.round(o).astype('u1')); im.save(GEO / f'fondo-{LAMINA}.webp', lossless=True, method=6)
    print('fondo', im.size, (GEO / f'fondo-{LAMINA}.webp').stat().st_size // 1024, 'KB')

def mar_abierto(t):
    """Poniente no tiene tierra: fondo plano para las quillas, un solo color en
    la foto y la profundidad de EMODnet."""
    v = np.full((FONDO // 32 + 1, ANCHO // 32 + 1), -6, 'f4')
    (GEO / f'{LAMINA}.bin').write_bytes(gzip.compress(crudo(X0, Z0, 32, v), 9, mtime=0))
    Image.new('RGB', (128, 576), (93, 108, 86)).save(GEO / f'{LAMINA}.webp', quality=72)
    dem, m = emodnet(t); x, z = puntos(16, True)
    prof = nd.map_coordinates(dem, [(42.244 - z / F.GRADO - m.f) / m.e - .5, (-8.728 + x / F.ESCALA - m.c) / m.a - .5], order=1, mode='nearest')
    o = np.stack([255 * np.sqrt(np.clip(prof / 40, 0, 1)), np.full(prof.shape, 191.), np.full(prof.shape, 255.)], -1)
    Image.fromarray(np.round(o).astype('u1')).save(GEO / f'fondo-{LAMINA}.webp', lossless=True, method=6)
    print('poniente', v.shape, 'fondo de', round(float(prof.min())), 'a', round(float(prof.max())), 'm')

if __name__ == '__main__':
    t = pathlib.Path(sys.argv[1]); que = [a for a in sys.argv[2:] if '=' not in a] or ['relieve', 'foto', 'fondo']
    for q in ['mar_abierto'] if LAMINA == 'poniente' else que: globals()[q](t)
