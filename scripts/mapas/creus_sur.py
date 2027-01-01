"""Ampliación de Cap de Creus al sur: golfo de Roses, L'Escala, Montgrí y Medes.

python creus_sur.py carpeta osm|datos|hace|une|arena|islotes|rocas

Cinco filas de teselas nuevas, de la 5 a la 9, sin tocar lo que ya había al
norte. Como creus_frontera.py: los guiones de siempre sobre un mapa recortado
(la fila 4, para que la unión case, y las nuevas) y `une` lo cose a los archivos.

Relieve y foto, IGN (CC BY 4.0 scne.es); fondo, EMODnet (CC BY 4.0). Costa, casas
y muelles: © colaboradores de OpenStreetMap, ODbL.

Orden: osm, datos (esperar a que acabe), hace, une,
  node --experimental-strip-types alturas.mjs creus carpeta TESELAS,
  alturas.py, verde.py y pisos.py creus carpeta TESELAS,
  creus_sur.py carpeta arena islotes, y creus_sur.py carpeta rocas [castell barra medes].
`une` parte de los archivos del mapa anteriores a la ampliación (9a3086cc).

La carpeta lleva osm-*.json, respuestas de Overpass con `out body geom`:
  bbox 42.02,3.083,42.214,3.39: building (way y relation); nwr de man_made,
  seamark:type, place, historic, tourism y amenity=place_of_worship; way de
  leisure=marina, natural, waterway, barrier=city_wall, landuse, railway y highway.
  bbox 42.20,3.083,42.26,3.39: way de natural=coastline, beach y water, man_made
  y leisure=marina. Sin esta la costa queda abierta y la máscara del mar se derrama."""
import base64, gzip, json, math, pathlib, runpy, shutil, struct, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
import comun, descarga
from comun import MAPAS, Mapa

AQUI = pathlib.Path(__file__).resolve().parent
TESELAS = '0-5 0-6 0-7 1-7 1-8 2-8 1-9 2-9'.split()
BASE, UNION = '9a3086cc', 8192
m = Mapa('creus', 42.285, 3.285, -16384, 4096, 6, 6, arriba=-4)

def osm(d):
    sal, vistos = [], set()
    for f in sorted(d.glob('osm-*.json')):
        for e in json.loads(f.read_text())['elements']:
            if (e['type'], e['id']) in vistos: continue
            vistos.add((e['type'], e['id']))
            piezas = [[e]] if e['type'] == 'node' else [e['geometry']] if e['type'] == 'way' else [q['geometry'] for q in e['members'] if q.get('geometry') and q.get('role') != 'inner']
            for k, p in enumerate(piezas):
                sal.append({'id': f"{e['type'][0]}{e['id']}" + (f'.{k}' if k else ''), 't': e.get('tags', {}), 'p': [[round(v, 1) for v in m.metros(a['lon'], a['lat'])] for a in p if a]})
    (d / 'osm.json').write_text(json.dumps(sal, ensure_ascii=False)); print(len(sal), 'elementos')

def datos(d):
    descarga.relieve(m, d); descarga.emodnet(m, d); descarga.general(m, d)
    with ThreadPoolExecutor(4) as p: list(p.map(lambda q: descarga.tesela(m, d, *q), [(t, q) for t in TESELAS for q in ('fino', 'foto')]))

def corre(guion, *a):
    MAPAS['creus'] = m; sys.argv = [guion, 'creus', *map(str, a)]
    print('==', guion, *a[1:], flush=True); runpy.run_path(str(AQUI / guion), run_name='__main__')

def hace(d):
    m.destino = d / 'salida'
    corre('relieve.py', d, 'general'); corre('relieve.py', d, 'finos', *TESELAS)
    corre('fondo.py', d); corre('teselas.py', d, 'general'); corre('teselas.py', d, *TESELAS); corre('obras.py', d)

def une(d):
    """Cose las filas nuevas debajo de las de siempre, que no cambian."""
    from relieve import costa
    s, p = d / 'salida', comun.RAIZ / 'public/geodata/creus'
    antes = d / 'antes'; antes.mkdir(exist_ok=True)
    for n in ('relieve.bin', 'finos.txt', 'mapa.webp', 'obras.json'):
        (antes / n).write_bytes(subprocess.run(['git', '-C', comun.RAIZ, 'show', f'{BASE}:public/geodata/creus/{n}'], capture_output=True, check=True).stdout)
    def lee(f):
        c = gzip.decompress(f.read_bytes()); w, h = struct.unpack_from('<HH', c, 4); k = np.frombuffer(c, 'u1', offset=20).reshape(2, h, w).astype('i4')
        q = k[0] | k[1] << 8
        return (np.cumsum(np.where(q & 1, -(q + 1) // 2, q // 2), 1) - 100) / 10
    a, b = lee(antes / 'relieve.bin'), lee(s / 'relieve.bin'); n = (UNION - m.z0) // 32
    print('salto en la unión del relieve: medio', round(float(abs(a[-1] - b[n]).mean()), 2), 'mayor', round(float(abs(a[-1] - b[n]).max()), 1))
    (p / 'relieve.bin').write_bytes(base64.b64decode(costa.vig2(m.x0, UNION - 32 * (len(a) - 1), 32, np.concatenate([a, b[n + 1:]]))))
    (p / 'finos.txt').write_text((antes / 'finos.txt').read_text().rstrip('\n') + '\n' + (s / 'finos.txt').read_text())
    # La foto general es una; el fondo del sur va aparte y solo se baja al acercarse.
    alto = (UNION - m.z0) // 16
    u, v = (Image.open(q / 'mapa.webp').convert('RGB') for q in (antes, s)); v = v.crop((0, alto, v.width, v.height))
    im = Image.new('RGB', (u.width, u.height + v.height)); im.paste(u, (0, 0)); im.paste(v, (0, u.height)); im.save(p / 'mapa.webp', method=6, quality=82); print('mapa', im.size)
    v = Image.open(s / 'fondo.webp').convert('RGB'); v.crop((0, alto, v.width, v.height)).save(p / 'fondo-sur.webp', method=6, lossless=True)
    nuevas = [o for o in json.loads((s / 'obras.json').read_text()) if np.mean(o['p'][1::2]) >= UNION]
    # Los dedos de entre barco y barco no dejan sitio a los barcos en el juego: queda el pantalán.
    dedo = lambda o: o['c'] == 'pantalan' and o['f'] and len(o['p']) < 8 and math.dist(o['p'][:2], o['p'][-2:]) < 18
    # La escollera al norte de Sant Martí d'Empúries está enterrada: en la foto solo hay playa.
    nuevas = [o for o in nuevas if not (o['c'] == 'dique' and 15500 < min(o['p'][1::2]) < 15600 and min(o['p'][::2]) < -13900)]
    nuevas = [o if o['a'] or o['p'][:2] == o['p'][-2:] else o | {'p': recta(o['p'])} for o in nuevas if not dedo(o)]
    (p / 'obras.json').write_text(json.dumps(json.loads((antes / 'obras.json').read_text()) + nuevas, separators=(',', ':'))); print('obras nuevas', len(nuevas))
    for t in TESELAS:
        for f in (f'{t}.webp', f'casas-{t}.bin', f'arboles-{t}.bin', f'rocas-{t}.bin'):
            if (s / f).exists(): shutil.copy(s / f, p / f)

def recta(p, e=.6):
    """Quita los puntos de una línea que apenas la doblan: en cada tramo suelto no cabía un barco."""
    if len(p) < 6: return p
    (a, b), (c, f) = p[:2], p[-2:]; l = math.hypot(c - a, f - b) or 1
    k, d = max(((i, abs((p[i] - a) * (f - b) - (p[i + 1] - b) * (c - a)) / l) for i in range(2, len(p) - 2, 2)), key=lambda q: q[1])
    return p[:2] + p[-2:] if d < e else recta(p[:k + 2], e)[:-2] + recta(p[k:], e)

def arena(d):
    """Sombrillas, toldos y barcas varadas que `teselas.py` tomó por rocas: quita las que tienen arena clara casi todo alrededor."""
    for t in TESELAS[:5] + ['2-9']:
        p = MAPAS['creus'].salida / f'rocas-{t}.bin'
        if not p.exists(): continue
        b = p.read_bytes(); a = np.asarray(Image.open(MAPAS['creus'].salida / f'{t}.webp').convert('RGB')).astype('f4'); n = a.shape[0]; e = n / 4096
        clara = (a[..., 0] > 150) & (a[..., 1] > 130) & (a[..., 0] - a[..., 2] > 12)
        l, k = [b[i:i + 5] for i in range(8, len(b), 5)], []
        for s in l:
            x, z, r = struct.unpack('<HHB', s); q = [(x / 10 + (r / 10 + o) * math.cos(g), z / 10 + (r / 10 + o) * math.sin(g)) for o in (3, 6) for g in np.arange(0, 6.28, .4)]
            v = [clara[min(n - 1, max(0, int(w * e))), min(n - 1, max(0, int(u * e)))] for u, w in q]
            if np.mean(v) < .33 or t == '2-9' and x > 12900: k.append(s)  # Allí la caliza es tan clara como la arena.
        p.write_bytes(b[:4] + struct.pack('<I', len(k)) + b''.join(k)); print('rocas', t, len(l), '->', len(k))

def islotes(d):
    """Retoques a mano: quita el verde que el LiDAR creyó ver en las peñas de Empúries y baja el quiosco de Cala Montgó, que midió un árbol."""
    p = MAPAS['creus'].salida / 'casas-1-7.bin'; b = bytearray(p.read_bytes())
    for i in range(8, len(b), 10):
        if struct.unpack_from('<HH', b, i) == (27212, 33148): b[i + 7] = 12
    p.write_bytes(b)
    # En la Meda Gran solo hay árboles junto al faro: lo demás son matas.
    p = MAPAS['creus'].salida / 'arboles-2-9.bin'; b = p.read_bytes(); l = [b[i:i + 6] for i in range(8, len(b), 6)]; lugar = lambda s: [c / 10 + o for c, o in zip(struct.unpack_from('<HH', s), (-8192, 24576))]
    l = [s for s in l if not (lugar(s)[0] > -5470 and lugar(s)[1] > 25850 and math.dist(lugar(s), (-5230, 26400)) > 110)]
    p.write_bytes(b[:4] + struct.pack('<I', len(l)) + b''.join(l))
    for t, z0 in (('0-6', 12288), ('0-7', 16384)):
        for n, k in (('arboles', 10), ('matas', 16)):
            p = MAPAS['creus'].salida / f'{n}-{t}.bin'; b = p.read_bytes(); l = [b[i:i + 6] for i in range(8, len(b), 6)]
            l = [s for s in l if not (-13335 < struct.unpack_from('<H', s)[0] / k - 16384 < -13240 and 16455 < struct.unpack_from('<H', s, 2)[0] / k + z0 < 16665)]
            p.write_bytes(b[:4] + struct.pack('<I', len(l)) + b''.join(l))

def rocas(d):
    """Cap Castell, la Barra y las Medes a 2 m, del LiDAR de 1 m del ICGC (CC BY 4.0).

    El suelo pierde los peñascos más tiesos, como el Carall Bernat: se toman del
    modelo con todo, salvo donde la foto enseña verde. Los dibuja src/cliffs.ts."""
    import creus_norte as n
    from relieve import costa
    from teselas import rellena
    from scipy.ndimage import binary_dilation, binary_opening, distance_transform_edt, gaussian_filter, label, map_coordinates
    for zona in sys.argv[3:] or ('castell', 'barra', 'medes'):
        x, z, a, b = n.ZONAS[zona]; im = n.aerea(d, zona)
        suelo, todo = n.cotas(d, zona, 'suelo', 1), n.cotas(d, zona, 'todo', 1)
        j, i = np.meshgrid(*(np.minimum(np.arange(u) / n.PIXEL, k - 1) for u, k in zip(suelo.shape, im.shape)), indexing='ij')
        R, G, B = (map_coordinates(gaussian_filter(im[..., c], 1.5), [j, i], order=1, mode='nearest') for c in range(3))
        pena = (np.nan_to_num(todo) - np.nan_to_num(suelo) > .6) & (G < np.maximum(R, B) + 1)
        pena = binary_opening(pena, np.ones((3, 3)))
        X, Z = np.meshgrid(x + np.arange(suelo.shape[1]), z + np.arange(suelo.shape[0]))
        pena &= np.hypot(X + 5215, Z - 26359) > 22  # El faro lo pone el juego.
        if zona == 'barra': pena &= (X > -6180) | (Z < 25000)  # Casas de L'Estartit.
        h = np.where(pena, todo, suelo); mar = ~(h > .35)
        l, _ = label(~mar); area = np.bincount(l.ravel()); mar |= area[l] < 20
        h = np.where(mar, -np.minimum(6, .5 + .5 * distance_transform_edt(mar)), np.maximum(h, .5))
        s = gaussian_filter(h, .55)[::2, ::2]; seco = ~mar[::2, ::2]; s = np.where(seco, np.maximum(s, .3), np.minimum(s, -.2))
        p = n.m.salida / f'{zona}.bin'; p.write_bytes(base64.b64decode(costa.vig2(x, z, 2, s)))
        jj, ii = np.meshgrid(np.arange(im.shape[0]) * n.PIXEL, np.arange(im.shape[1]) * n.PIXEL, indexing='ij')
        agua = map_coordinates(mar.astype('f4'), [jj, ii], order=1, mode='nearest') > .3
        q = rellena(255 * np.clip((im / 255) ** 2.2 * 1.15, 0, 1) ** (1 / 2.2), binary_dilation(agua, iterations=3), (2, 6))
        f = n.m.salida / f'{zona}.webp'; Image.fromarray(np.clip(q, 0, 255).astype('u1')).save(f, quality=62, method=6)
        g = Image.open(f).convert('RGB'); g.resize((g.width // 5, g.height // 5), Image.LANCZOS).save(n.m.salida / f'{zona}-lejos.webp', quality=70, method=6)
        print(zona, s.shape, 'agua', round(float(mar.mean()), 2), 'cima', round(float(s.max()), 1), p.stat().st_size // 1024, 'KB, foto', f.stat().st_size // 1024, 'KB', q.shape, flush=True)

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1]).resolve()
    for q in sys.argv[2:3] if sys.argv[2] == 'rocas' else sys.argv[2:]: {'osm': osm, 'datos': datos, 'hace': hace, 'une': une, 'arena': arena, 'islotes': islotes, 'rocas': rocas}[q](d)
