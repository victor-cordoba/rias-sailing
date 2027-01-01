"""Peñas y calas de la Costa Brava a 2 m, del LiDAR de 1 m del ICGC (CC BY 4.0).

python brava_rocas.py carpeta hueco | [zona...]   -> public/geodata/brava/<zona>.bin, .webp y -lejos.webp

El suelo del LiDAR pierde los peñascos más tiesos: junto al mar se toman del modelo
con todo, salvo casas, playas, muelles y lo que la foto enseña verde. Los dibuja
src/cliffs.ts. Foto: PNOA del IGN, CC BY 4.0 scne.es. La pendiente bajo el agua es
inventada y solo sitúa la orilla. Necesita osm.json (brava.py)."""
import base64, json, pathlib, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, binary_opening, distance_transform_edt, gaussian_filter, label, map_coordinates
import creus_norte as n
from comun import MAPAS
from icgc import L, mosaico
from relieve import costa
from teselas import rellena

n.m = m = MAPAS['brava']
# Esquina noroeste, ancho y fondo, en múltiplos de 32 m. Los mismos van en src/world-brava.ts.
n.ZONAS = ZONAS = {'riera': (2624, -7296, 640, 1056), 'tuna': (3968, -5792, 960, 1024), 'blava': (3072, -2944, 608, 1280),
                   'tamariu': (2464, -672, 544, 768), 'llafranc': (1376, 1760, 1152, 960), 'calella': (384, 2688, 992, 480),
                   'castell': (-2880, 5600, 1696, 896), 'formigues': (736, 5632, 320, 320)}

def planta(l, zona, paso=1):
    x, z, a, b = ZONAS[zona]; im = Image.new('1', (a // paso + 1, b // paso + 1)); pinta = ImageDraw.Draw(im)
    for q in l:
        if len(q['p']) > 2: pinta.polygon([((u - x) / paso, (v - z) / paso) for u, v in q['p']], fill=1)
    return np.asarray(im)

def verde(d, x0, z0, forma):
    """Altura de la vegetación (T-verde.npy, alturas.py) cada metro."""
    sal = np.zeros(forma, 'f4'); z, x = np.meshgrid(z0 + np.arange(forma[0]), x0 + np.arange(forma[1]), indexing='ij')
    for f in d.glob('*-verde.npy'):
        a, b = m.esquina(f.name[:-10]); q = (x >= a) & (x < a + 4096) & (z >= b) & (z < b + 4096)
        if q.any(): v = np.load(f); sal[q] = v[(z[q] - b) // 2, (x[q] - a) // 2]
    return sal

def hueco(d, t='3-3', caja=(2816, -2560, 3648, -256)):
    """El vuelo del IGN no trae árboles tras Aiguablava: salen de las dos capas del ICGC."""
    x0, z0, x1, z1 = caja; E, N = n.utm(*np.meshgrid(np.arange(x0, x1, 2) + 1, np.arange(z0, z1, 2) + 1)); q = lambda v: int(np.floor(v / L)) * L
    e0, n0, e1, n1 = q(E.min()), q(N.min()), q(E.max()) + L, q(N.max()) + L; j, i = (n1 - N).astype(int), (E - e0).astype(int)
    with ThreadPoolExecutor(2) as p: s, w = p.map(lambda v: mosaico(v, e0, n0, e1, n1, d / f'icgc-hueco-{v}.npy')[j, i], ('suelo', 'todo'))
    h = np.nan_to_num(w - s); f = d / f'{t}-verde.npy'; v = np.load(f); a, b = m.esquina(t); c = np.load(d / f'{t}-casas.npy')
    k = (slice((z0 - b) // 2, (z1 - b) // 2), slice((x0 - a) // 2, (x1 - a) // 2)); nuevo = np.where((h > .4) & (h < 22) & (c[k] < 1), h, 0)
    v[k] = np.where(v[k] > 0, v[k], nuevo); np.save(f, v); return f'hueco: {(nuevo > 2.8).mean():.2f} con árboles'

def roca(d, zona):
    x, z, a, b = ZONAS[zona]; im = n.aerea(d, zona)
    suelo, todo = n.cotas(d, zona, 'suelo', 1), n.cotas(d, zona, 'todo', 1)
    osm = json.loads((d / 'osm.json').read_text()); que = lambda f: planta([q for q in osm if f(q['t'])], zona)
    casa = binary_dilation(que(lambda t: 'building' in t), iterations=4)
    libre = binary_dilation(que(lambda t: t.get('natural') == 'beach' and t.get('surface') not in ('bare_rock', 'rock') or t.get('leisure') == 'marina' or t.get('man_made') in ('pier', 'quay')), iterations=2)
    j, i = np.meshgrid(*(np.minimum(np.arange(u) / n.PIXEL, k - 1) for u, k in zip(suelo.shape, im.shape)), indexing='ij')
    R, G, B = (map_coordinates(gaussian_filter(im[..., c], 1.5), [j, i], order=1, mode='nearest') for c in range(3))
    orilla = distance_transform_edt(np.nan_to_num(suelo) > .35)
    # Peña solo si es rosada y clara: los pinos pardos de la orilla levantarían agujas.
    sobra = np.nan_to_num(todo) - np.nan_to_num(suelo)
    pena = (sobra > .6) & (sobra < 7) & (R - G > 9) & (R > 118) & (orilla < 30) & (verde(d, x, z, suelo.shape) < 1.2) & ~casa & ~libre
    pena = binary_opening(pena, np.ones((4, 4)))
    h = np.where(pena, todo, suelo); mar = ~(h > .35)
    l, _ = label(~mar); area = np.bincount(l.ravel()); mar |= area[l] < 12
    # Charcos y arena mojada tierra adentro no son mar.
    l, _ = label(mar); area = np.bincount(l.ravel()); borde = np.unique(np.r_[l[0], l[-1], l[:, 0], l[:, -1]])
    mar &= np.isin(l, borde) | (area[l] > 400)
    h = np.where(mar, -np.minimum(6, .5 + .5 * distance_transform_edt(mar)), np.maximum(np.nan_to_num(h), .5))
    s = gaussian_filter(h, .55)[::2, ::2]; seco = ~mar[::2, ::2]; s = np.where(seco, np.maximum(s, .3), np.minimum(s, -.2))
    p = m.salida / f'{zona}.bin'; p.write_bytes(base64.b64decode(costa.vig2(x, z, 2, s)))
    jj, ii = np.meshgrid(np.arange(im.shape[0]) * n.PIXEL, np.arange(im.shape[1]) * n.PIXEL, indexing='ij')
    agua = map_coordinates(mar.astype('f4'), [jj, ii], order=1, mode='nearest') > .3
    espuma = binary_dilation(agua, iterations=9) & (im.min(2) > 185) & (np.ptp(im, axis=2) < 20)
    q = rellena(255 * np.clip((im / 255) ** 2.2 * 1.15, 0, 1) ** (1 / 2.2), binary_dilation(agua, iterations=3) | espuma, (2, 6))
    f = m.salida / f'{zona}.webp'; Image.fromarray(np.clip(q, 0, 255).astype('u1')).save(f, quality=62, method=6)
    g = Image.open(f).convert('RGB'); g.resize((g.width // 5, g.height // 5), Image.LANCZOS).save(m.salida / f'{zona}-lejos.webp', quality=70, method=6)
    return f'{zona} {s.shape} agua {mar.mean():.2f} cima {s.max():.1f}, {p.stat().st_size // 1024} KB, foto {f.stat().st_size // 1024} KB'

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1])
    for zona in sys.argv[2:] or ZONAS: print(hueco(d) if zona == 'hueco' else roca(d, zona), flush=True)
