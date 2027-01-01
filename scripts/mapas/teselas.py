"""Foto, casas, pinos y rocas de cada tesela, y mosaico general de un mapa.

python teselas.py mapa carpeta general
python teselas.py mapa carpeta tesela [tesela...]

Mismos formatos que los de scripts/costa/relieve. Las plantas de las casas
son de OpenStreetMap (ODbL); la altura sale de sus pisos si constan y, si no,
se estima por su tamaño. La de los pinos también es estimada."""
import json, pathlib, struct, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, binary_opening, distance_transform_edt, gaussian_filter, maximum_filter, zoom
from comun import MAPAS, TESELA
from relieve import corrige, relieve2
sys.path.append(str(pathlib.Path(__file__).resolve().parents[1] / 'costa/relieve'))
from casas import cuerpos

LADO = 1536
# El vuelo de Baleares es más oscuro que el de Cataluña.
LUZ = {'creus': 1.0, 'eivissa': 1.3, 'brava': 1.0, 'bravasur': 1.0, 'maresme': 1.0, 'barcelona': 1.0, 'garraf': 1.0, 'daurada': 1.0, 'dauradasur': 1.0, 'delta': 1.0}

def tono(im, luz):
    """Contraste y color que el vuelo de mediodía pierde, sin quemar lo claro."""
    lin = np.clip((im / 255) ** 2.2 * luz, 0, 1)
    gris = lin @ np.array([.3, .6, .1], 'f4')
    lin = np.clip(gris[..., None] + (lin - gris[..., None]) * 1.3, 0, 1) * np.clip(.62 + .75 * gris, .62, .95)[..., None]
    lin = lin / (1 + .75 * np.maximum(gris - .12, 0))[..., None]
    return 255 * lin ** (1 / 2.2)

def rellena(im, malo, pasos=(2, 8, 30)):
    """El mar toma el color de la orilla más cercana: el agua la pone el juego."""
    peso = (~malo).astype('f4'); malo = malo.copy()
    for s in pasos:
        k = gaussian_filter(peso, s); ya = malo & (k > .04)
        if not ya.any(): continue
        b = np.dstack([gaussian_filter(im[..., i] * peso, s) / np.maximum(k, 1e-4) for i in range(3)])
        im[ya] = b[ya] * .9; peso[ya] = 1; malo &= ~ya
    im[malo] = (112, 104, 84)
    return im

def general(m, d):
    im = np.asarray(Image.open(d / 'general.png')).astype('f4')
    h, w = im.shape[:2]
    y = np.load(d / 'relieve8.npy')
    y = corrige(m, d, m.x0, m.z0, 8, y)[:-1, :-1].reshape(h, 2, w, 2).mean((1, 3))
    im = rellena(tono(im, LUZ[m.nombre]), binary_dilation(y < .3))
    f = Image.fromarray(np.clip(im, 0, 255).astype('u1'))
    if w > 2048: f = f.resize((2048, round(h * 2048 / w)), Image.LANCZOS)
    f.save(m.salida / 'mapa.webp', quality=70, method=6)
    print(m.nombre, f.size, (m.salida / 'mapa.webp').stat().st_size // 1024, 'KB')

def penas(r, im, agua):
    tierra = distance_transform_edt(~agua) * 2 if agua.sum() > 4000 else np.full(r.shape, 9e3)
    s = gaussian_filter(r, 2.2); rug = np.sqrt(gaussian_filter((r - s) ** 2, 2.2))
    hierba = im[..., 1] - np.maximum(im[..., 0], im[..., 2])
    m = (rug > .16) & (tierra > 0) & (tierra < 95) & (r < 14) & (hierba < 4)
    return binary_opening(m, np.ones((7, 7))), r - s, rug, tierra

def casas(m, lista, x0, z0, foto, azar):
    """Cada planta se cubre con uno o varios rectángulos."""
    sal = []
    for q in lista:
        p = np.array(q['p']) - (x0, z0); c = p.mean(0)
        if not (0 <= c[0] < TESELA and 0 <= c[1] < TESELA) or len(p) < 4: continue
        t = q['t']
        if t.get('building') in ('roof', 'greenhouse', 'ruins', 'construction') or t.get('man_made') == 'storage_tank': continue
        a, b = p.min(0) - 1, p.max(0) + 1
        w, h = (b - a).astype(int) + 1
        if w * h > 4e5 or min(w, h) < 4: continue
        k = 2 if w * h < 4e4 else 1
        im = Image.new('1', (int(w * k), int(h * k))); ImageDraw.Draw(im).polygon([tuple((v - a) * k) for v in p], fill=1)
        f, e = np.nonzero(np.asarray(im)); area = len(f) / k ** 2
        if area < 22: continue
        try: pisos = float(t['building:levels'])
        except (KeyError, ValueError): pisos = None
        if pisos is None:
            dado = azar.random()
            if t.get('building') in ('garage', 'shed', 'hut', 'service') or area < 45: pisos = 1
            elif t.get('building') in ('industrial', 'warehouse', 'retail', 'supermarket'): pisos = 2
            elif t.get('building') in ('apartments', 'hotel'): pisos = (4 if m.nombre == 'eivissa' else 3) + (dado > .6)
            elif area > 420: pisos = 2 + (dado > .4) + (dado > .8)
            else: pisos = 1 + (dado > .42) + (dado > (.93 if m.nombre == 'eivissa' else .8))
        alto = min(60, 3 * pisos + .5 + azar.random() * .5)
        for x, z, u, v, g, _ in cuerpos(e / k + .5 / k, f / k + .5 / k):
            if min(u, v) < 2.5: continue
            x, z = x + a[0], z + a[1]
            if not (0 <= x < TESELA and 0 <= z < TESELA): continue
            i, j = int(x), int(z); r = max(1, int(min(u, v) * .3))
            color = np.median(foto[max(0, j - r):j + r + 1, max(0, i - r):i + r + 1].reshape(-1, 3), axis=0)
            if u < v: u, v, g = v, u, g + np.pi / 2
            sal.append((x, z, min(127, u), min(127, v), g % np.pi, alto, np.clip(color * (1.12 if LUZ[m.nombre] > 1 else 1), 0, 255)))
    return sal

def copas(m, bosques, foto, r, tierra, casa, azar):
    """Pinos: verde oscuro de la foto, más donde OpenStreetMap dibuja bosque."""
    n = TESELA
    R, G, B = (gaussian_filter(foto[..., k].astype('f4'), 1.2) for k in range(3))
    luz = (R + 2 * G + B) / 4 * (LUZ[m.nombre] ** (1 / 2.2))
    limite = np.where(bosques, 92, 70)
    planta = (G > R - 3) & (G > B) & (luz < limite) & ~casa
    sal = []
    for paso, lejos, minimo in ((12, 0, .34), (27, 1, .42)):
        k = n // paso; c = k * paso
        suma = lambda a: a[:c, :c].reshape(k, paso, k, paso).sum((1, 3))
        fz, fx = np.mgrid[0:n, 0:n].astype('f4'); peso = planta.astype('f4'); t = suma(peso); s = np.maximum(t, 1)
        x, z, l = suma(fx * peso) / s, suma(fz * peso) / s, suma(luz * peso) / s
        b = suma(bosques.astype('f4')) / paso ** 2
        for j, i in zip(*np.nonzero(t / paso ** 2 > minimo)):
            a, e = min(2047, int(z[j, i] / 2)), min(2047, int(x[j, i] / 2))
            if (tierra[a, e] < 800) == bool(lejos) or r[a, e] < 1.2: continue
            # Fuera del pinar, matorral y olivos bajos.
            alto = (azar.uniform(5, 10) if b[j, i] > .5 else azar.uniform(3, 5.5)) * (1 if m.nombre == 'eivissa' else .75)
            sal.append((x[j, i], z[j, i], alto, l[j, i], t[j, i] / paso ** 2, lejos))
    azar.shuffle(sal)
    # Una tesela no lleva más de lo que lleva la más poblada de la ría.
    return sal[:15000]

def tesela(m, d, t):
    x0, z0 = m.esquina(t); azar = np.random.default_rng(int(t.replace('-', '').replace('n', '9')) + 7)
    r = corrige(m, d, x0, z0, 2, relieve2(m, d, t))[:2048, :2048]
    foto = np.asarray(Image.open(d / f'{t}-foto.jpg')); agua = r < .3
    media = np.asarray(Image.fromarray(foto).resize((2048, 2048), Image.BILINEAR)).astype('f4')
    roca, alto, rug, tierra = penas(r, media, agua)
    osm = json.loads((d / 'osm.json').read_text())
    # Foto
    im = np.asarray(Image.fromarray(foto).resize((LADO, LADO), Image.LANCZOS)).astype('f4')
    y = zoom(r, LADO / 2048, order=1)[:LADO, :LADO]
    malo = binary_dilation(y < .3) | (im.max(2) < 5)
    cerca = zoom(binary_dilation(roca, iterations=10).astype('f4'), LADO / 2048, order=0)[:LADO, :LADO] > .5
    malo |= cerca & (y < 3) & (im.min(2) > 168) & (np.ptp(im, axis=2) < 26)
    f = Image.fromarray(np.clip(rellena(tono(im, LUZ[m.nombre]), malo), 0, 255).astype('u1'))
    f.save(m.salida / f'{t}.webp', quality=58, method=5)
    # Casas
    edificios = [q for q in osm if 'building' in q['t'] and len(q['p']) > 3]
    l = casas(m, edificios, x0, z0, foto, azar)
    l.sort(key=lambda p: (int(p[1] // 512), int(p[0] // 512)))
    b = bytearray(b'CAS1' + struct.pack('<I', len(l)))
    for x, z, w, e, a, h, (R, G, B) in l:
        b += struct.pack('<HHBBBBH', round(min(4095.9, x) * 10), round(min(4095.9, z) * 10), max(1, min(255, round(w * 2))), max(1, min(255, round(e * 2))),
                         round(a / np.pi * 256) % 256, max(1, min(255, round(h * 4))), int(R) >> 3 << 11 | int(G) >> 2 << 5 | int(B) >> 3)
    (m.salida / f'casas-{t}.bin').write_bytes(b)
    # Pinos
    def mascara(lista):
        g = Image.new('1', (TESELA, TESELA)); pinta = ImageDraw.Draw(g)
        for q in lista:
            if len(q['p']) > 2: pinta.polygon([(x - x0, z - z0) for x, z in q['p']], fill=1)
        return np.asarray(g)
    bosque = mascara([q for q in osm if q['t'].get('natural') == 'wood' or q['t'].get('landuse') == 'forest'])
    c = copas(m, bosque, foto, r, tierra, binary_dilation(mascara(edificios), iterations=2), azar)
    b = bytearray(b'ARB1' + struct.pack('<I', len(c)))
    for x, z, h, luz, lleno, lejos in c:
        b += struct.pack('<HHBB', round(min(4095.9, max(0, x)) * 10), round(min(4095.9, max(0, z)) * 10), min(255, round(h * 4)),
                         min(15, max(0, int((luz - 30) / 5))) | lejos << 4 | int(lleno > .75) << 5)
    (m.salida / f'arboles-{t}.bin').write_bytes(b)
    # Rocas
    v = np.where(roca, alto + azar.uniform(0, .04, alto.shape), -9)
    f, e = np.nonzero((v == maximum_filter(v, 3)) & (v > .03))
    p = [(e[i] * 2 + 1, f[i] * 2 + 1, float(np.clip(1.5 + 3.2 * rug[f[i], e[i]] + 1.2 * azar.random() ** 2, 1.6, 6))) for i in range(len(f))]
    p.sort(key=lambda q: -q[2]); p = p[:3000]
    b = bytearray(b'RCA1' + struct.pack('<I', len(p)))
    for x, z, q in p: b += struct.pack('<HHB', x * 10, z * 10, round(q * 10))
    if p: (m.salida / f'rocas-{t}.bin').write_bytes(b)
    kb = lambda n: (m.salida / n).stat().st_size // 1024
    return f"{t} foto {kb(f'{t}.webp')} KB, {len(l)} casas, {len(c)} copas, {len(p)} rocas"

if __name__ == '__main__':
    m, d = MAPAS[sys.argv[1]], pathlib.Path(sys.argv[2])
    if sys.argv[3] == 'general': general(m, d)
    else:
        with ProcessPoolExecutor(4) as p:
            for q in p.map(tesela, [m] * 99, [d] * 99, sys.argv[3:]): print(q, flush=True)
