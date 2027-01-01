"""Ampliación de Cap de Creus al sur: golfo de Roses, L'Escala, Montgrí y Medes.

python creus_sur.py carpeta osm|datos|hace|une|rocas

Cinco filas de teselas nuevas, de la 5 a la 9, sin tocar lo que ya había al
norte. Como creus_frontera.py: los guiones de siempre sobre un mapa recortado
(la fila 4, para que la unión case, y las nuevas) y `une` lo cose a los archivos.

Relieve y foto, IGN (CC BY 4.0 scne.es); fondo, EMODnet (CC BY 4.0). Costa, casas
y muelles: © colaboradores de OpenStreetMap, ODbL.

Orden: osm, datos (esperar a que acabe), hace, une,
  node --experimental-strip-types alturas.mjs creus carpeta TESELAS,
  alturas.py, verde.py y pisos.py creus carpeta TESELAS,
  creus_sur.py carpeta rocas [castell barra medes].
`une` parte de los archivos del mapa anteriores a la ampliación (9a3086cc).

La carpeta lleva osm-*.json, respuestas de Overpass con `out body geom`:
  bbox 42.02,3.083,42.214,3.39: building (way y relation); nwr de man_made,
  seamark:type, place, historic, tourism y amenity=place_of_worship; way de
  leisure=marina, natural, waterway, barrier=city_wall, landuse, railway y highway.
  bbox 42.20,3.083,42.26,3.39: way de natural=coastline, beach y water, man_made
  y leisure=marina. Sin esta la costa queda abierta y la máscara del mar se derrama."""
import base64, gzip, json, pathlib, runpy, shutil, struct, subprocess, sys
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
    (p / 'obras.json').write_text(json.dumps(json.loads((antes / 'obras.json').read_text()) + nuevas, separators=(',', ':'))); print('obras nuevas', len(nuevas))
    for t in TESELAS:
        for f in (f'{t}.webp', f'casas-{t}.bin', f'arboles-{t}.bin', f'rocas-{t}.bin'):
            if (s / f).exists(): shutil.copy(s / f, p / f)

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
        print(zona, s.shape, 'agua', round(float(mar.mean()), 2), 'cima', round(float(s.max()), 1), p.stat().st_size // 1024, 'KB, foto', f.stat().st_size // 1024, 'KB', q.shape, flush=True)

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1]).resolve()
    for q in sys.argv[2:3] if sys.argv[2] == 'rocas' else sys.argv[2:]: {'osm': osm, 'datos': datos, 'hace': hace, 'une': une, 'rocas': rocas}[q](d)
