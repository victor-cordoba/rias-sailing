"""Puertos del Maresme, Barcelona, el Garraf la Costa Daurada y el Delta a 2 m, con el método de brava_rocas.py: el
borde de los muelles sale del LiDAR de 1 m del ICGC y el suelo, de la foto del PNOA.

python litoral_rocas.py maresme|barcelona|garraf|daurada|dauradasur|delta carpeta [zona...]   -> public/geodata/MAPA/<zona>.bin y .webp"""
import json, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, gaussian_filter, grey_opening
import brava_rocas as r
import creus_norte as n
from comun import MAPAS

# Esquina noroeste, ancho y fondo, en múltiplos de 32 m. Los mismos van en src/world-*.ts.
ZONAS = {
    'maresme': {'arenys': (-5024, 2176, 768, 736), 'balis': (-9440, 4352, 704, 640), 'mataro': (-14400, 7392, 672, 864)},
    'barcelona': {'masnou': (256, -3168, 768, 576), 'premia': (4896, -4672, 608, 576), 'badalona': (-5568, 1344, 608, 768),
                  'forum': (-6688, 3616, 704, 1024), 'olimpic': (-9120, 6720, 640, 704), 'vell': (-10656, 7616, 1376, 1024),
                  'vela': (-10112, 8640, 736, 1056)},
    'garraf': {'ginesta': (3200, -1344, 1088, 768), 'garraf': (1536, -672, 768, 896), 'vallcarca': (-1792, 800, 832, 736),
               'aiguadolc': (-4928, 1632, 608, 448), 'sitges': (-5984, 1440, 704, 480), 'vilanova': (-12800, 3648, 1024, 1312)},
    'daurada': {'segur': (15040, -5632, 384, 800), 'comaruga': (8352, -4320, 320, 320), 'roda': (4608, -3456, 768, 576),
                'torredembarra': (-2656, 256, 1024, 704), 'tamarit': (-5568, 960, 576, 320), 'tarraco': (-14752, 2496, 1056, 1408)},
    'dauradasur': {'salou': (12320, -10656, 512, 384), 'farsalou': (15744, -9088, 1216, 832), 'cambrils': (6464, -9600, 864, 800),
                   'hospitalet': (-4928, -1248, 960, 544), 'calafat': (-11072, 5440, 448, 576), 'alfama': (-12544, 7072, 608, 672),
                   'ametlla': (-15168, 10560, 640, 928), 'estany': (-15968, 11968, 512, 640)},
    'delta': {'ampolla': (256, -14976, 1056, 928), 'rapita': (-9088, 6432, 1504, 1504), 'ciment': (-12992, 11584, 960, 736),
              'cases': (-14400, 13952, 512, 448)}}

def arena(d, f, x, z, lado, alto):
    """Donde la foto pilló el agua sobre la playa de OSM, o sombra, va la arena del resto."""
    im = Image.open(f).convert('RGB'); q = np.asarray(im).astype('f4'); h, w = q.shape[:2]; m = Image.new('1', (w, h)); pinta = ImageDraw.Draw(m)
    for o in json.loads((d / 'osm.json').read_text()):
        if o['t'].get('natural') == 'beach' and len(o['p']) > 2: pinta.polygon([((u - x) * w / lado, (v - z) * h / alto) for u, v in o['p']], fill=1)
    k = binary_dilation(np.asarray(m), iterations=2)
    if not k.any(): return 0
    clara = k & (q.mean(2) > 150) & (q[..., 0] > q[..., 2] + 8); tono = np.median(q[clara], 0) if clara.sum() > 50 else np.array([206, 186, 156.])
    mala = k & ((q.mean(2) < 150) | (q[..., 0] < q[..., 2] + 8)); a = gaussian_filter(mala.astype('f4'), 1.2)[..., None].clip(0, 1); a = np.maximum(a * k[..., None], mala[..., None])
    q = q + (tono - q) * a * .92
    # En los puertos del Garraf y la Daurada la arena sale más blanca que la de al lado: toma su tono.
    if lado < 4096 and r.m.salida.name in ('garraf', 'daurada', 'dauradasur', 'delta'): q *= 1 - gaussian_filter(k.astype('f4'), 1)[..., None] * np.array([.02, .09, .2])
    Image.fromarray(q.clip(0, 255).astype('u1')).save(f, quality=70, method=6); return int(mala.sum())

def puerto(d, zona, cotas=n.cotas):
    """En un puerto no hay peñas: toldos, grúas y setos que el vuelo toma por suelo se
    allanan, y el hormigón, que en la foto sale quemado, baja a su gris."""
    def llanas(*q):
        h = cotas(*q); v = np.nan_to_num(h); a = grey_opening(v, size=(19, 19)); return np.where((v < 10) & (v > .5), np.maximum(a, np.minimum(v, 1.2)), h)
    n.cotas = llanas; r.verde = lambda d, x, z, forma: np.full(forma, 9, 'f4')
    dicho = r.roca(d, zona); f = r.m.salida / f'{zona}.webp'; q = (np.asarray(Image.open(f).convert('RGB')) / 255.) ** 2.2
    gris = q.mean(2, keepdims=True); q = (gris + (q - gris) * .8) * (1 - .42 * np.clip((gris - .12) / .4, 0, 1))
    # La costa de Tarragona es de piedra dorada, y a pleno sol la foto la da blanca.
    if r.m.salida.name in ('daurada', 'dauradasur'): q *= 1 - np.array([0, .13, .34]) * np.clip((q[..., :1] - q[..., 1:2] + .02) / .05, 0, 1)
    Image.fromarray((255 * q.clip(0, 1) ** (1 / 2.2)).astype('u1')).save(f, quality=62, method=6); return dicho + f', arena {arena(d, f, *r.ZONAS[zona])}'

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[2]); n.m = r.m = MAPAS[sys.argv[1]]; n.ZONAS = r.ZONAS = ZONAS[sys.argv[1]]
    if sys.argv[3:] == ['playas']:
        from litoral import TODAS
        for k in TODAS[sys.argv[1]]: print(k, arena(d, r.m.salida / f'{k}.webp', *r.m.esquina(k), 4096, 4096), flush=True)
        sys.exit()
    for zona in sys.argv[3:] or r.ZONAS: print(puerto(d, zona), flush=True); (r.m.salida / f'{zona}-lejos.webp').unlink()
