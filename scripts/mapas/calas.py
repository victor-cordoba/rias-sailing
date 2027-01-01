"""Cala Montjoi y Cala Jóncols: roca y playa a 2 m, casas y pinos.

python calas.py carpeta relieve   -> montjoi.bin/.webp y joncols.bin/.webp
python calas.py carpeta casas     -> calas.json (plantas, alturas y tejados)
python calas.py carpeta copas     -> calas-copas.bin, y retira de arboles-*.bin las estimadas
python calas.py carpeta hoja      -> carpeta/plantas-<cala>.png, para repasar plantas sobre la foto

Relieve y alturas: LiDAR de 1 m del ICGC, CC BY 4.0. Foto: PNOA del IGN,
CC BY 4.0 scne.es. Plantas: unas de OpenStreetMap (© colaboradores, ODbL 1.0) y
otras seguidas a mano sobre la foto. La carpeta lleva <cala>-osm.json
(Overpass, edificios con geometría). La pendiente bajo el agua es inventada."""
import base64, json, math, pathlib, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, binary_opening, distance_transform_edt, gaussian_filter, label, map_coordinates, maximum_filter
import creus_norte as cn
from creus_norte import PIXEL, aerea, cotas, m
from relieve import costa
from teselas import rellena, tono

CALAS = {'montjoi': (-4928, 3488, 1088, 1056), 'joncols': (-2752, 3392, 1024, 896)}
cn.ZONAS.update(CALAS)
# Casas de OpenStreetMap que valen tal cual (último tramo del número de vía) y
# altura máxima sobre el suelo: los pinos tapan algunos tejados en el vuelo.
OSM = {'montjoi': ({**{f'3369102{n}': 3.7 for n in range(76, 96)}, **{f'336910{n}': 3.7 for n in (297, 298, 299, 300, 301, 302)},
                    '336910313': 6.5, '336910365': 4, '188129237': 6.5, '188129241': 5.2, '311378638': 6, '311378639': 3.5, '311378637': 5.5,
                    '311378636': 6}),
       'joncols': {'421270134': 7.5, '421270139': 6.5, '336910268': 5.5, '590871293': 4}}
# Plantas seguidas sobre la foto: tejado (0 terraza, 1 dos aguas), techo máximo y contorno.
MANO = {'montjoi': [
    (1, 7, [(-4738.6, 3646.4), (-4723.6, 3661.2), (-4763, 3698), (-4779, 3681)]),
    (1, 7.5, [(-4761.6, 3697), (-4754.8, 3693), (-4724.4, 3722.6), (-4731, 3729.6)]),
    (1, 5, [(-4831, 3567), (-4815, 3564), (-4813, 3578), (-4829, 3582)]),
    (1, 4.2, [(-4832, 3582), (-4824, 3581), (-4822, 3593), (-4829, 3594.5)]),
    (1, 5, [(-4826, 3596), (-4819, 3595), (-4809.6, 3638), (-4816.4, 3640)]),
    (1, 3.6, [(-4815.6, 3594), (-4811.5, 3593), (-4808, 3610), (-4812.5, 3611)]),
    (1, 3.6, [(-4812, 3613), (-4808, 3612), (-4805.5, 3626), (-4810, 3627)]),
    (1, 5, [(-4697, 3700), (-4685, 3689.5), (-4674, 3701), (-4687, 3713)]),
    (1, 3.6, [(-4717, 3724.5), (-4712, 3719.5), (-4705.5, 3728), (-4711, 3732.5)]),
    (1, 3.4, [(-4449, 3766.2), (-4444.4, 3765.2), (-4442.8, 3772.6), (-4446, 3774)])],
  'joncols': [
    (1, 5.5, [(-2646, 3460), (-2624.5, 3440.5), (-2619, 3446), (-2642, 3464)]),
    (1, 7, [(-2662, 3473), (-2651, 3473), (-2650, 3496), (-2661, 3496)])]}
# Edificios con pieza propia en src/calas.ts: aquí solo se reserva su suelo.
PROPIAS = {'montjoi': [[(-4828.4, 3869.4), (-4811, 3862), (-4802.4, 3859.6), (-4784, 3893), (-4793.4, 3898.6), (-4813.4, 3891.6)],
                       [(-4798, 3913), (-4784, 3918), (-4794, 3937), (-4809, 3928)]],
           'joncols': [[(-2646, 3467), (-2621, 3448), (-2612.4, 3459), (-2637, 3478.4)], [(-2618, 3566), (-2611, 3558), (-2605, 3561.6), (-2612, 3570.6)]]}

def area(p): return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2
def rectangulo(p):
    """La caja girada más justa: los bungalós llevan un contorno dentado."""
    q = np.array(p); mejor = None
    for g in np.radians(np.arange(0, 90, 1)):
        R = np.array([[math.cos(g), math.sin(g)], [-math.sin(g), math.cos(g)]]); s = q @ R.T
        a, b = s.min(0), s.max(0); v = np.prod(b - a)
        if not mejor or v < mejor[0]:
            a, b = a + (b - a) * .07, b - (b - a) * .07
            mejor = v, [tuple(np.array(t) @ R) for t in ((a[0], a[1]), (b[0], a[1]), (b[0], b[1]), (a[0], b[1]))]
    return mejor[1]
def simple(p, e=.7):
    """Sin los quiebros de menos de `e` metros."""
    p = list(p)
    while len(p) > 4:
        d = []
        for i, b in enumerate(p):
            a, c = p[i - 1], p[(i + 1) % len(p)]; l = math.dist(a, c) or 1
            d.append(abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l)
        i = int(np.argmin(d))
        if d[i] > e: break
        p.pop(i)
    return p
def plantas(d, cala):
    osm = {str(q['id']): [m.metros(a['lon'], a['lat']) for a in q['geometry']][:-1] for q in json.load(open(d / f'{cala}-osm.json'))['elements'] if q['type'] == 'way' and 'building' in q.get('tags', {})}
    for n, alto in OSM[cala].items():
        p = osm[n]; yield (0 if n in ('336910268', '590871293') else 1), alto, rectangulo(p) if len(p) > 18 else simple(p)
    yield from MANO[cala]
def mascara(d, cala, paso, holgura=0):
    x, z, a, b = CALAS[cala]; im = Image.new('1', (round(a / paso) + 1, round(b / paso) + 1)); t = ImageDraw.Draw(im)
    for p in [q[2] for q in plantas(d, cala)] + PROPIAS[cala]: t.polygon([((u - x) / paso, (v - z) / paso) for u, v in p], fill=1)
    k = np.asarray(im); return binary_dilation(k, iterations=holgura) if holgura else k
def muestra(im, forma, suave=1.5):
    j, i = np.meshgrid(*(np.minimum(np.arange(n) / PIXEL, k - 1) for n, k in zip(forma, im.shape)), indexing='ij')
    return [map_coordinates(gaussian_filter(im[..., c], suave), [j, i], order=1, mode='nearest') for c in range(3)]

def relieve(d, cala):
    x, z, a, b = CALAS[cala]; im = aerea(d, cala)
    suelo, todo = cotas(d, cala, 'suelo', 1), cotas(d, cala, 'todo', 1)
    R, G, B = muestra(im, suelo.shape)
    # Peñas tiesas que el suelo del LiDAR pierde: claras. Lo oscuro son copas y su sombra.
    pena = (todo - suelo > .6) & (todo - suelo < 9) & (G < np.maximum(R, B) + 1) & (R + 2 * G + B > 400) & ~mascara(d, cala, 1, 4)
    # Entre pinos, una copa clara también parece peña: ahí no se toca el suelo.
    pinar = gaussian_filter(((np.nan_to_num(todo - suelo) > 2) & (G > R - 12) & (R + 2 * G + B < 480)).astype('f4'), 9)
    pena &= pinar < .10
    pueblo = (slice(0, 420), slice(0, 430)) if cala == 'montjoi' else (slice(0, 190), slice(0, 250))
    pena[pueblo] = False; pena = binary_opening(pena, np.ones((2, 2)))
    h = np.where(pena, todo, suelo); mar = ~(h > .12)
    n, _ = label(~mar); mar |= np.bincount(n.ravel())[n] < 7
    h = np.where(mar, -np.minimum(4, .35 + .5 * distance_transform_edt(mar)), np.maximum(h, .35))
    s = gaussian_filter(h, .65)[::2, ::2]; s = np.where(~mar[::2, ::2], np.maximum(s, .15), np.minimum(s, -.1))
    p = m.salida / f'{cala}.bin'; p.write_bytes(base64.b64decode(costa.vig2(x, z, 2, s)))
    lleno = np.where(mar, 0, h); hondo = np.clip(1 + .13 * (lleno - gaussian_filter(lleno, 3)), .72, 1.16)
    jj, ii = np.meshgrid(np.arange(im.shape[0]) * PIXEL, np.arange(im.shape[1]) * PIXEL, indexing='ij')
    hondo = map_coordinates(hondo, [jj, ii], order=1, mode='nearest')
    agua = map_coordinates(mar.astype('f4'), [jj, ii], order=1, mode='nearest') > .3
    espuma = binary_dilation(agua, iterations=7) & (im.min(2) > 190) & (np.ptp(im, axis=2) < 20)
    # Las copas y su sombra, pintadas en el suelo, se aclaran hacia la tierra de
    # alrededor: encima van los pinos de verdad.
    copa = map_coordinates(gaussian_filter(((np.nan_to_num(todo - suelo) > 1.4) & ~pena).astype('f4'), 1), [jj, ii], order=1, mode='nearest')
    luz = im @ np.array([.3, .6, .1], 'f4'); sombra = np.clip(copa * 1.3, 0, 1) * np.clip((105 - luz) / 40, 0, 1) * .72
    grano = np.clip(luz / np.maximum(gaussian_filter(luz, 6), 20), .7, 1.35)
    im = im * (1 - sombra[..., None]) + np.array([146, 124, 100], 'f4') * (grano * sombra)[..., None]
    q = rellena(tono(im, 1) * hondo[..., None], agua | binary_dilation(espuma, iterations=2))
    f = m.salida / f'{cala}.webp'; Image.fromarray(np.clip(q, 0, 255).astype('u1')).save(f, quality=60, method=6)
    print(cala, s.shape, 'agua', round(float(mar.mean()), 2), 'cima', round(float(s.max())), 'peñas', int(pena.sum()), p.stat().st_size // 1024, 'KB, foto', f.stat().st_size // 1024, 'KB')

def casas(d):
    sal = []
    for cala in CALAS:
        x, z, a, b = CALAS[cala]; im = aerea(d, cala); suelo, todo = (np.nan_to_num(cotas(d, cala, k, 1)) for k in ('suelo', 'todo'))
        seco = np.isfinite(cotas(d, cala, 'suelo', 1)); R, G, B = muestra(im, suelo.shape, 1)
        lista = list(plantas(d, cala)); cuerpos = [q[2] for q in lista]
        for tejado, alto, p in lista:
            k = Image.new('1', (a + 1, b + 1)); ImageDraw.Draw(k).polygon([(u - x, v - z) for u, v in p], fill=1); k = np.asarray(k)
            g = float(np.median(suelo[k])); h = np.percentile(todo[k] - suelo[k], 60); cima = g + min(alto, max(2.9, h))
            luz = (R + 2 * G + B)[k]; c = luz > np.percentile(luz, 45); color = [int(np.median(t[k][c])) for t in (R, G, B)]
            largo = max(zip(p, p[1:] + p[:1]), key=lambda s: math.dist(*s)); eje = math.degrees(math.atan2(largo[1][1] - largo[0][1], largo[1][0] - largo[0][0]))
            giro = 1 if sum(s[0] * t[1] - t[0] * s[1] for s, t in zip(p, p[1:] + p[:1])) > 0 else -1; lados = ''
            for s, t in zip(p, p[1:] + p[:1]):
                l = math.dist(s, t); nx, nz = giro * (t[1] - s[1]) / l, -giro * (t[0] - s[0]) / l; lado = '1'
                for r in range(3, 170, 3):
                    u, v = int((s[0] + t[0]) / 2 + nx * r - x), int((s[1] + t[1]) / 2 + nz * r - z)
                    if not (0 <= u < a and 0 <= v < b): break
                    if not seco[v, u]: lado = '2'; break
                lados += lado
            sal.append([round(cima * 10), tejado, round(eje) % 180, color[0] >> 3 << 11 | color[1] >> 2 << 5 | color[2] >> 3, lados, [round(t * 10) for s in p for t in s]])
            print(cala, tejado, 'suelo', round(g, 1), 'mide', round(float(h), 1), 'queda', round(cima - g, 1), color, lados, round(area(p)))
    f = m.salida / 'calas.json'; f.write_text(json.dumps({'casas': sal}, separators=(',', ':'))); print(len(sal), 'casas', f.stat().st_size, 'bytes')

def copas(d):
    """Una copa por cada cima verde del LiDAR: x y z en decímetros desde la esquina de su cala, alto, ancho y tono."""
    trozos = []
    for k, cala in enumerate(CALAS):
        x, z, a, b = CALAS[cala]; suelo, todo = (cotas(d, cala, q, 1) for q in ('suelo', 'todo')); R, G, B = muestra(aerea(d, cala), suelo.shape)
        c = np.nan_to_num(todo - suelo); c[(c > 19) | mascara(d, cala, 1, 1) | (suelo < .9)] = 0
        # La roca es clara y rojiza; un olivo o un lentisco, apagado pero nunca claro.
        verde = (G > R - 15) & (G > B - 6) & (R + 2 * G + B < 480); s = gaussian_filter(np.where(verde, c, 0), .9)
        pico = (s == maximum_filter(s, 5)) & (s > 1.1); f, e = np.nonzero(pico)
        # Ancho de copa: hasta dónde llega el verde alto alrededor de la cima.
        lleno = gaussian_filter((s > 1.1).astype('f4'), 2.2)
        filas = [(x0, z0, c[max(0, z0 - 1):z0 + 2, max(0, x0 - 1):x0 + 2].max(), lleno[z0, x0], (R[z0, x0] + 2 * G[z0, x0] + B[z0, x0]) / 4) for z0, x0 in zip(f, e)]
        filas = [q for q in filas if q[2] > 2.1]
        for x0, z0, h, l, luz in filas: trozos.append(struct.pack('<HHBBBB', x0 * 10 + int(luz * 7) % 9, z0 * 10 + int(luz * 11) % 9, min(255, round(h * 12)), min(255, round(max(2.4, min(9, h * (.62 + .5 * l) + .6)) * 20)), min(255, int(luz)), k))
        print(cala, len(filas), 'copas; alto medio', round(float(np.mean([q[2] for q in filas])), 1), 'de más de 5 m', sum(q[2] > 5 for q in filas))
    trozos = [trozos[i] for i in np.random.default_rng(5).permutation(len(trozos))]
    (m.salida / 'calas-copas.bin').write_bytes(b''.join(trozos)); print(len(trozos), 'copas', len(trozos) * 8 // 1024, 'KB')
    for t in ('2-3', '3-3', '2-4', '3-4'):
        f = m.salida / f'arboles-{t}.bin'; v = f.read_bytes(); x0, z0 = m.esquina(t); q = [v[o:o + 6] for o in range(8, len(v), 6)]
        def fuera(r):
            u, w = struct.unpack_from('<HH', r); u, w = x0 + u / 10, z0 + w / 10
            return not any(x < u < x + a and z < w < z + b for x, z, a, b in CALAS.values())
        r = [s for s in q if fuera(s)]; f.write_bytes(b'ARB1' + struct.pack('<I', len(r)) + b''.join(r)); print(t, 'de', len(q), 'a', len(r))

def hoja(d):
    for cala, (x, z, a, b) in CALAS.items():
        im = Image.fromarray(aerea(d, cala).astype('u1')); t = ImageDraw.Draw(im)
        for p in [q[2] for q in plantas(d, cala)] + PROPIAS[cala]: t.polygon([((u - x) / PIXEL, (v - z) / PIXEL) for u, v in p], outline='cyan')
        im.crop((0, 0, 800, 750)).resize((1600, 1500)).save(d / f'plantas-{cala}.png')

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1])
    for q in sys.argv[2:]: [relieve(d, c) for c in CALAS] if q == 'relieve' else {'casas': casas, 'copas': copas, 'hoja': hoja}[q](d)
