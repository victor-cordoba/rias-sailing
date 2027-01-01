"""Recortes del relieve, la foto aérea y la altura de objetos de la Xunta,
llevados a la cuadrícula del juego (metros, x este, z sur).

python fuentes.py zona directorio

Fuente: Información Xeográfica de Galicia, IDEG (MDT 2 m, alturas de obxectos
PNOA 2009-2010 y ortofoto PNOA 2023). Citar: «Cartografía cedida por
© Instituto de Estudos do Territorio. Xunta de Galicia»."""
import io, json, math, pathlib, subprocess, sys, urllib.parse
import numpy as np, rasterio
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import map_coordinates

BASE = 'https://ideg.xunta.gal/servizos/rest/services/'
GRADO = 111195
ESCALA = GRADO * math.cos(math.radians(42.244))
UTM = Transformer.from_crs(4258, 25829, always_xy=True)
ZONAS = {  # oeste, norte, este, sur
    'baiona': (-10624, 12640, -9024, 14240),
    'coruxo': (-6400, 4352, -2304, 8448),
    'cies': (-15960, -1300, -13660, 5700),
}

def col_fila(nombre):
    """«4-4» o, al norte y al oeste de la primera lámina, «3-n2»: n es menos."""
    return [int(v.replace('n', '-')) for v in nombre.split('-')]

def tesela(nombre):
    c, f = col_fila(nombre)
    x, z = -22016 + 4096 * c, -14848 + 4096 * f
    return x, z, x + 4096, z + 4096

def utm(x, z):
    return UTM.transform(-8.728 + x / ESCALA, 42.244 - z / GRADO)

def pide(servicio, caja, ancho, alto, tipo, extra):
    ruta = 'exportImage' if servicio.endswith('ImageServer') else 'export'
    q = dict(bbox=','.join(map(str, caja)), bboxSR=25829, imageSR=25829, size=f'{ancho},{alto}', format=tipo, f='image', **extra)
    r = subprocess.run(['curl', '-sS', '--fail', '--retry', '4', '--retry-all-errors', '-m', '110',
                        BASE + servicio + '/' + ruta + '?' + urllib.parse.urlencode(q)], capture_output=True)
    if r.returncode:
        raise SystemExit(servicio + ': ' + r.stderr.decode()[-300:])
    return r.stdout

def recorte(servicio, caja, paso, tipo, **extra):
    """Trozos de 2000 píxeles como mucho, unidos. Fila 0 al norte."""
    oeste, sur, este, norte = caja
    ancho, alto = round((este - oeste) / paso), round((norte - sur) / paso)
    todo = None
    for j in range(0, alto, 2000):
        for i in range(0, ancho, 2000):
            w, h = min(2000, ancho - i), min(2000, alto - j)
            c = (oeste + i * paso, norte - (j + h) * paso, oeste + (i + w) * paso, norte - j * paso)
            datos = pide(servicio, c, w, h, tipo, extra)
            if tipo == 'tiff':
                with rasterio.open(io.BytesIO(datos)) as t:
                    trozo = t.read(1).astype('f4')
            else:
                trozo = np.asarray(Image.open(io.BytesIO(datos)).convert('RGB'))
            if todo is None:
                todo = np.zeros((alto, ancho) + trozo.shape[2:], trozo.dtype)
            todo[j:j + h, i:i + w] = trozo
    return todo

def cuadricula(zona, paso):
    x0, z0, x1, z1 = zona
    return np.meshgrid(np.arange(x0, x1 + paso / 2, paso), np.arange(z0, z1 + paso / 2, paso))

if __name__ == '__main__':
    nombre, destino = sys.argv[1], pathlib.Path(sys.argv[2])
    destino.mkdir(parents=True, exist_ok=True)
    # Una tesela del juego se pide por columna y fila, por ejemplo «4-4».
    zona = ZONAS.get(nombre) or tesela(nombre)
    foto = .5 if nombre == 'baiona' else 1
    ex, ny = utm(*(a.ravel() for a in np.meshgrid([zona[0], zona[2]], [zona[1], zona[3]])))
    caja = [math.floor(min(ex) / 10 - 2) * 10, math.floor(min(ny) / 10 - 2) * 10, math.ceil(max(ex) / 10 + 2) * 10, math.ceil(max(ny) / 10 + 2) * 10]
    def lleva(r, paso, xs, zs, orden):
        e, n = utm(xs, zs)
        fila, col = (caja[3] - n) / paso - .5, (e - caja[0]) / paso - .5
        if r.ndim == 3:
            return np.dstack([map_coordinates(r[..., k], [fila, col], order=orden, mode='nearest') for k in range(3)])
        return map_coordinates(r, [fila, col], order=orden, mode='nearest')
    mdt = recorte('Elevacions/Mdt2_PNOA09_10/ImageServer', caja, 2, 'tiff', pixelType='F32', noData=-9999, interpolation='RSP_NearestNeighbor')
    mdt = np.where(mdt < -100, 0, mdt)
    np.save(destino / f'{nombre}-relieve.npy', lleva(mdt, 2, *cuadricula(zona, 2), 1).astype('f4'))
    alt = recorte('Elevacions/AlturaObxectos_PNOA09_10/MapServer', caja, 1, 'png', transparent='false')
    Image.fromarray(lleva(alt, 1, *cuadricula(zona, 1), 0).astype('u1')).save(destino / f'{nombre}-alturas.png')
    pnoa = recorte('Raster/PNOA_2023/ImageServer', caja, foto, 'jpg')
    imagen = Image.fromarray(lleva(pnoa, foto, *cuadricula(zona, foto), 1).astype('u1'))
    imagen.save(destino / f'{nombre}-foto.png') if nombre in ZONAS else imagen.save(destino / f'{nombre}-foto.jpg', quality=93, subsampling=0)
    print(nombre, caja, 'relieve', float(mdt.min()), float(mdt.max()))
