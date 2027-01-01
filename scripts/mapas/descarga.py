"""Relieve y ortofoto del IGN y fondo de EMODnet para un mapa.

python descarga.py mapa carpeta relieve|general|emodnet|fino|foto [tesela...]

MDT05 y MDT02 (WCS) y PNOA máxima actualidad (WMS), CC BY 4.0 scne.es;
EMODnet Bathymetry, CC BY 4.0. Lo ya descargado no se vuelve a pedir."""
import io, math, pathlib, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from PIL import Image
from scipy.ndimage import map_coordinates
from comun import MAPAS, TESELA

WCS = 'https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&FORMAT=image/tiff'
WMS = ('https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=OI.OrthoimageCoverage'
       '&STYLES=&CRS=EPSG:4326&FORMAT=image/jpeg')
MAR = 'https://ows.emodnet-bathymetry.eu/wcs?service=WCS&version=2.0.1&request=GetCoverage&CoverageId=emodnet__mean&format=image/tiff'

def pide(url):
    r = subprocess.run(['curl', '-sS', '--fail', '--retry', '6', '--retry-all-errors', '-m', '100', url], capture_output=True)
    if r.returncode or r.stdout[:5] == b'<?xml':
        raise SystemExit(url + '\n' + (r.stderr or r.stdout).decode(errors='replace')[-400:])
    return r.stdout

def alturas(m, caja, paso, xs, zs):
    """Alturas del MDT en la rejilla pedida, interpoladas en grados."""
    o, s, e, n = caja
    borde = .0006
    datos = pide(f'{WCS}&COVERAGEID=Elevacion4258_{paso}&SUBSET=Lat({s - borde},{n + borde})&SUBSET=Long({o - borde},{e + borde})')
    with rasterio.open(io.BytesIO(datos)) as t:
        a, b = t.read(1).astype('f4'), t.bounds
    a[(a < -50) | (a > 2500)] = 0
    lon, lat = m.grados(xs, zs)
    fila = (b.top - lat) / (b.top - b.bottom) * a.shape[0] - .5
    col = (lon - b.left) / (b.right - b.left) * a.shape[1] - .5
    return map_coordinates(a, np.meshgrid(fila, col, indexing='ij'), order=1, mode='nearest')

def relieve(m, d):
    """Todo el mapa a 8 m, desde el MDT05, en trozos de dos teselas."""
    lado = 2 * TESELA
    w, h = m.ancho // 8 + 1, m.fondo // 8 + 1
    todo = np.zeros((h, w), 'f4')
    trozos = [(i, j) for j in range(0, m.fondo, lado) for i in range(0, m.ancho, lado)]
    def uno(q):
        i, j = q
        xs = m.x0 + np.arange(i, min(i + lado, m.ancho) + 1, 8)
        zs = m.z0 + np.arange(j, min(j + lado, m.fondo) + 1, 8)
        caja = m.caja(xs[0], zs[0], xs[-1] - xs[0], zs[-1] - zs[0])
        todo[j // 8:j // 8 + len(zs), i // 8:i // 8 + len(xs)] = alturas(m, caja, 5, xs, zs)
    with ThreadPoolExecutor(6) as p: list(p.map(uno, trozos))
    np.save(d / 'relieve8.npy', todo)
    print('relieve', todo.shape, todo.min(), todo.max())

def foto(m, x, z, ancho, fondo, w, h):
    o, s, e, n = m.caja(x, z, ancho, fondo)
    return Image.open(io.BytesIO(pide(f'{WMS}&BBOX={s},{o},{n},{e}&WIDTH={w}&HEIGHT={h}'))).convert('RGB')

def general(m, d):
    """Mosaico de todo el mapa a 16 m por píxel."""
    im = Image.new('RGB', (m.ancho // 16, m.fondo // 16))
    lado = 2 * TESELA
    def uno(q):
        i, j = q
        a, b = min(lado, m.ancho - i), min(lado, m.fondo - j)
        im.paste(foto(m, m.x0 + i, m.z0 + j, a, b, a // 4, b // 4).resize((a // 16, b // 16), Image.LANCZOS), (i // 16, j // 16))
    with ThreadPoolExecutor(6) as p: list(p.map(uno, [(i, j) for j in range(0, m.fondo, lado) for i in range(0, m.ancho, lado)]))
    im.save(d / 'general.png')
    print('general', im.size)

def emodnet(m, d):
    o, s, e, n = m.caja()
    (d / 'emodnet.tif').write_bytes(pide(f'{MAR}&subset=Lat({s - .01},{n + .01})&subset=Long({o - .01},{e + .01})'))
    print('emodnet')

def tesela(m, d, t, que):
    x, z = m.esquina(t)
    if que == 'fino' and not (d / f'{t}-relieve.npy').exists():
        xs, zs = x + np.arange(0, TESELA + 1, 2), z + np.arange(0, TESELA + 1, 2)
        np.save(d / f'{t}-relieve.npy', alturas(m, m.caja(x, z, TESELA, TESELA), 2, xs, zs))
    if que == 'foto' and not (d / f'{t}-foto.jpg').exists():
        # En cuartos: entero, el servidor responde a veces con un error 500. Si falla un cuarto, en trozos más pequeños.
        im = Image.new('RGB', (4096, 4096))
        def cuadro(i, j, lado):
            try: im.paste(foto(m, x + i, z + j, lado, lado, lado, lado), (i, j))
            except SystemExit:
                if lado <= 512: raise
                for a in (0, lado // 2):
                    for b in (0, lado // 2): cuadro(i + a, j + b, lado // 2)
        for i in (0, 2048):
            for j in (0, 2048): cuadro(i, j, 2048)
        im.save(d / f'{t}-foto.jpg', quality=93, subsampling=0)
    print(que, t, flush=True)

if __name__ == '__main__':
    m, d, que = MAPAS[sys.argv[1]], pathlib.Path(sys.argv[2]), sys.argv[3]
    d.mkdir(parents=True, exist_ok=True)
    if que in ('fino', 'foto'):
        with ThreadPoolExecutor(6) as p: list(p.map(lambda t: tesela(m, d, t, que), sys.argv[4:]))
    else:
        {'relieve': relieve, 'general': general, 'emodnet': emodnet}[que](m, d)
