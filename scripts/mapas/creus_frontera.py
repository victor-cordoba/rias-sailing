"""Ampliación de Cap de Creus al norte: Colera, Portbou y Cerbère.

python creus_frontera.py carpeta osm|datos|hace|une|alturas

Dos filas de teselas nuevas, n1 y n2, sin tocar lo que ya había al sur. Usa los
guiones de siempre sobre un mapa recortado (las filas nuevas y una vieja, para
que la unión case) y deja el resultado en carpeta/salida; `une` lo cose a los
archivos del mapa. Después van `alturas`, verde.py y pisos.py con las dos teselas.

Hasta la frontera, IGN de España (CC BY 4.0 scne.es). Al otro lado, IGN de
Francia: BD ORTHO, RGE ALTI y LiDAR HD, Licence Ouverte 2.0 (Etalab).
Costa, casas y muelles: © colaboradores de OpenStreetMap, ODbL.

Orden: osm, datos (esperar a que acabe), hace, une,
  node --experimental-strip-types alturas.mjs creus carpeta 1-n1 1-n2, alturas,
  verde.py y pisos.py creus carpeta 1-n1 1-n2,
  creus_norte.py carpeta grifeu castellar colera portbou.
`une` parte de los archivos del mapa anteriores a la ampliación (main 2aa01b4).

osm-norte.json junta dos respuestas de Overpass, con `out body geom`:
  bbox 42.38,3.085,42.471,3.335: nwr de building, man_made, seamark:type, place,
  historic, tourism y amenity=place_of_worship; way de leisure=marina, natural,
  landuse, railway y highway; node natural=peak.
  bbox 42.35,3.085,42.3801,3.335: way natural=coastline y natural=beach. Sin esta,
  la costa queda abierta y la máscara del mar se derrama."""
import io, json, pathlib, runpy, subprocess, sys
import numpy as np, rasterio
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, gaussian_filter, map_coordinates
import comun, descarga
from comun import MAPAS, TESELA, Mapa

AQUI, TESELAS = pathlib.Path(__file__).resolve().parent, ('1-n1', '1-n2')
VIEJO = -12288
m = Mapa('creus', 42.285, 3.285, -16384, -20480, 6, 3, arriba=2)
FR = 'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&STYLES=&CRS=EPSG:4326'

def francia(capa, caja, w, h, formato):
    o, s, e, n = caja
    return descarga.pide(f'{FR}&LAYERS={capa}&FORMAT=image/{formato}&BBOX={s},{o},{n},{e}&WIDTH={w}&HEIGHT={h}')

def cotas(capa, x, z, lado, n):
    """n x n valores en el centro de cada casilla; NaN donde no hay vuelo."""
    with rasterio.open(io.BytesIO(francia(capa, m.caja(x, z, lado, lado), n, n, 'geotiff'))) as r: a = r.read(1).astype('f4')
    return np.where(a < -50, np.nan, a)

def osm(d):
    """De la respuesta de Overpass (osm-norte.json, `out geom`) a metros del juego."""
    sal = []
    for e in json.loads((d / 'osm-norte.json').read_text())['elements']:
        piezas = [[e]] if e['type'] == 'node' else [e['geometry']] if e['type'] == 'way' else [q['geometry'] for q in e['members'] if q.get('geometry') and q.get('role') != 'inner']
        for k, p in enumerate(piezas):
            sal.append({'id': f"{e['type'][0]}{e['id']}" + (f'.{k}' if k else ''), 't': e.get('tags', {}), 'p': [[round(v, 1) for v in m.metros(a['lon'], a['lat'])] for a in p if a]})
    (d / 'osm.json').write_text(json.dumps(sal, ensure_ascii=False)); print(len(sal), 'elementos')

def junta(es, fr, guarda={}):
    """Foto francesa donde la española viene en blanco, con su misma luz."""
    es, fr = (np.asarray(i).astype('f4') for i in (es, fr))
    hay = lambda a: ~binary_dilation(a.min(2) > 250, iterations=6)
    a, b = hay(es), hay(fr)
    tierra = a & b & (es[..., 0] > es[..., 2] - 4) & (es.mean(2) > 25)
    if tierra.sum() > 5e4 or not guarda:
        guarda['f'] = [(es[tierra][:, c].mean(), es[tierra][:, c].std() / fr[tierra][:, c].std(), fr[tierra][:, c].mean()) for c in range(3)]
        print('ajuste', [tuple(round(float(v), 2) for v in q) for q in guarda['f']])
    otra = np.stack([p + (fr[..., c] - r) * k for c, (p, k, r) in enumerate(guarda['f'])], -1)
    w = np.clip(gaussian_filter(a.astype('f4'), 12) * 2 - 1, 0, 1)[..., None]
    return Image.fromarray(np.clip(es * w + np.where(b[..., None], otra, 40) * (1 - w), 0, 255).astype('u1'))

def datos(d):
    descarga.relieve(m, d); descarga.emodnet(m, d)
    r = np.load(d / 'relieve8.npy'); n = 1024
    # El MDT español acaba unos metros antes que el mapa.
    f = np.concatenate([np.nan_to_num(cotas('ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES', m.x0 + i * 4096 - 4, m.z0 - 4, 4096, 512)) for i in range(6)], 1)
    hueco = binary_dilation((r[:512, :3072] < .5) & (f > 3), iterations=3) & (np.arange(512) < 60)[:, None]
    r[:512, :3072] = np.where(hueco, f, r[:512, :3072]); np.save(d / 'relieve8.npy', r); print('relieve de Francia', hueco.sum())
    es = Image.new('RGB', (1536, 768)); fr = es.copy()
    def trozos(im, pide):
        for i in range(0, 24576, 4096):
            for j in range(0, 12288, 4096): im.paste(pide(i, j).resize((256, 256), Image.LANCZOS), (i // 16, j // 16))
    trozos(es, lambda i, j: descarga.foto(m, m.x0 + i, m.z0 + j, 4096, 4096, 1024, 1024))
    trozos(fr, lambda i, j: Image.open(io.BytesIO(francia('HR.ORTHOIMAGERY.ORTHOPHOTOS', m.caja(m.x0 + i, m.z0 + j, 4096, 4096), 1024, 1024, 'jpeg'))).convert('RGB'))
    junta(es, fr).save(d / 'general.png')
    for t in TESELAS:
        descarga.tesela(m, d, t, 'fino'); descarga.tesela(m, d, t, 'foto')
        x, z = m.esquina(t); fr = Image.new('RGB', (4096, 4096))
        for i in (0, 2048):
            for j in (0, 2048): fr.paste(Image.open(io.BytesIO(francia('HR.ORTHOIMAGERY.ORTHOPHOTOS', m.caja(x + i, z + j, 2048, 2048), 2048, 2048, 'jpeg'))).convert('RGB'), (i, j))
        p = d / f'{t}-foto.jpg'; es = Image.open(p).copy(); es.save(d / f'{t}-espana.jpg', quality=93)
        junta(es, fr).save(p, quality=93, subsampling=0)

def corre(guion, *a):
    MAPAS['creus'] = m; sys.argv = [guion, 'creus', *map(str, a)]
    print('==', guion, *a[1:], flush=True); runpy.run_path(str(AQUI / guion), run_name='__main__')

def hace(d):
    m.destino = d / 'salida'
    corre('relieve.py', d, 'general'); corre('relieve.py', d, 'finos', *TESELAS)
    corre('fondo.py', d); corre('teselas.py', d, 'general'); corre('teselas.py', d, *TESELAS); corre('obras.py', d)

def une(d):
    """Cose las filas nuevas encima de las de siempre, que no cambian."""
    from relieve import costa
    import gzip, struct, base64, shutil
    s, p = d / 'salida', comun.RAIZ / 'public/geodata/creus'
    # El mapa anterior, tal como está en `main`.
    antes = d / 'antes'; antes.mkdir(exist_ok=True)
    for n in ('relieve.bin', 'finos.txt', 'fondo.webp', 'mapa.webp', 'obras.json'):
        (antes / n).write_bytes(subprocess.run(['git', '-C', comun.RAIZ, 'show', f'2aa01b4:public/geodata/creus/{n}'], capture_output=True, check=True).stdout)
    def lee(f):
        c = gzip.decompress(f.read_bytes()); w, h = struct.unpack_from('<HH', c, 4); k = np.frombuffer(c, 'u1', offset=20).reshape(2, h, w).astype('i4')
        q = k[0] | k[1] << 8
        return (np.cumsum(np.where(q & 1, -(q + 1) // 2, q // 2), 1) - 100) / 10
    a, b = lee(s / 'relieve.bin'), lee(antes / 'relieve.bin'); n = 256
    print('salto en la unión del relieve: medio', round(float(abs(a[n] - b[0]).mean()), 2), 'mayor', round(float(abs(a[n] - b[0]).max()), 1))
    (p / 'relieve.bin').write_bytes(base64.b64decode(costa.vig2(m.x0, m.z0, 32, np.concatenate([a[:n], b]))))
    (p / 'finos.txt').write_text((antes / 'finos.txt').read_text().rstrip('\n') + '\n' + (s / 'finos.txt').read_text())
    for f, alto, clase in (('fondo.webp', 512, dict(lossless=True)), ('mapa.webp', 512, dict(quality=82))):
        u, v = (Image.open(q / f).convert('RGB') for q in (s, antes)); print(f, u.size, v.size)
        im = Image.new('RGB', (v.width, v.height + alto)); im.paste(u.crop((0, 0, u.width, alto)), (0, 0)); im.paste(v, (0, alto)); im.save(p / f, method=6, **clase)
    # Un muelle o dique nuevo entra si su centro cae en las filas nuevas.
    nuevas = [o for o in json.loads((s / 'obras.json').read_text()) if np.mean(o['p'][1::2]) < VIEJO]
    (p / 'obras.json').write_text(json.dumps(json.loads((antes / 'obras.json').read_text()) + nuevas, separators=(',', ':'))); print('obras nuevas', len(nuevas))
    for t in TESELAS:
        for f in (f'{t}.webp', f'casas-{t}.bin', f'arboles-{t}.bin', f'rocas-{t}.bin'):
            if (s / f).exists(): shutil.copy(s / f, p / f)

def alturas(d):
    """Alturas de casas y copas: España con alturas.py, Francia con su LiDAR HD."""
    corre('alturas.py', d, *TESELAS)
    edificios = [q['p'] for q in json.loads((d / 'osm.json').read_text()) if 'building' in q['t'] and len(q['p']) > 3]
    for t in TESELAS:
        x, z = m.esquina(t); v, c = (np.load(d / f'{t}-{k}.npy').astype('f4') for k in ('verde', 'casas'))
        h = cotas('IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G', x, z, TESELA, 2048)
        g = Image.new('1', (2048, 2048)); pinta = ImageDraw.Draw(g)
        for q in edificios: pinta.polygon([((a - x) / 2, (b - z) / 2) for a, b in q], fill=1)
        casa = binary_dilation(np.asarray(g)); h = np.nan_to_num(h); h[(h < 0) | (h > 60)] = 0
        # El vuelo español pasa la frontera, pero allí toma muchas casas por árboles.
        falta = casa & (c < 1.8) & (h > 1.8)
        np.save(d / f'{t}-verde.npy', np.where(casa, 0, v).astype('f2')); np.save(d / f'{t}-casas.npy', np.where(falta, h, c).astype('f2'))
        print(t, 'Francia', round(float((falta).mean()), 3))

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1]).resolve()
    for q in sys.argv[2:]: {'osm': osm, 'datos': datos, 'hace': hace, 'une': une, 'alturas': alturas}[q](d)
