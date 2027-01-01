"""Bosque cerrado de las teselas del norte, leído en la ortofoto de 2023.

python bosque.py recortes tesela [tesela...]

La foto da los pinares y eucaliptales oscuros, rugosos y azulados, y
arboles.py los dejaba casi todos sin plantar. mascara() los reconoce;
teselas.py les devuelve el verde con ella, y este guion añade copas a
public/geodata/arboles-<tesela>.bin donde aún no hay ninguna. Repetirlo no
añade nada. Ejecutar después de arboles.py y de pinar.py."""
import pathlib, struct, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_opening, distance_transform_edt, gaussian_filter, label
from scipy.spatial import cKDTree
from casas import RAIZ, clases

GEO = RAIZ / 'public/geodata'
# Brezo y tojo bajo: Ons, Onza y Sálvora no tienen bosque cerrado.
ISLAS = {'0-0', '1-0', '1-n1', 'n1-n3', 'n2-n4', '0-n4'}
TOPE = 13000

def azulada(t):
    """Teselas de las láminas del norte, y el sur de Ons."""
    return 'n' in t or t in ISLAS

def mascara(datos, t):
    """Bosque, en la rejilla de 2 m (2048 x 2048)."""
    if t in ISLAS: return np.zeros((2048, 2048), bool)
    f = np.asarray(Image.open(datos / f'{t}-foto.jpg'))[:4096, :4096].astype('f4'); relieve = np.load(datos / f'{t}-relieve.npy')
    r, g, b = (gaussian_filter(f[:, :, k], 5)[::2, ::2] for k in range(3))
    fina = gaussian_filter(f[:, :, 1], 1)
    rugosa = np.sqrt(np.maximum(0, gaussian_filter(fina ** 2, 6) - gaussian_filter(fina, 6) ** 2))[::2, ::2]
    luz = (r + 2 * g + b) / 4
    # El brezo es más rojo; los tejados y el asfalto, más claros y lisos.
    m = (luz < np.where(rugosa > 8, 116, 104)) & (rugosa > 3.6) & (g > r - 3) & (b < g + 19) & (relieve[:2048, :2048] > 2)
    # Las sombras de las casas y los setos sueltos son más estrechos.
    m = binary_opening(m, np.ones((8, 8)))
    # Lejos de las copas de 2009 hay monte crecido después, en manchas grandes
    # y oscuras. Lo suelto y más claro es brezo, como en el cabo de Corrubedo.
    alto = clases(datos / f'{t}-alturas.png')[:4096:2, :4096:2]
    lejos = gaussian_filter(((alto >= 7) & (alto <= 24)).astype('f4'), 25) < .03
    m &= ~lejos | (luz < 94)
    marca, n = label(m)
    area, cerca = np.bincount(marca.ravel(), minlength=n + 1) * 4, np.bincount(marca.ravel(), (~lejos).ravel(), n + 1)
    sobra = (cerca == 0) & (area < 9000); sobra[0] = False
    return m & ~sobra[marca]

def planta(datos, t):
    foto = np.asarray(Image.open(datos / f'{t}-foto.jpg')); y = np.load(datos / f'{t}-relieve.npy')[:2048, :2048]
    m = mascara(datos, t)
    alto = clases(datos / f'{t}-alturas.png')[:4096:2, :4096:2]; copa = (alto >= 7) & (alto <= 24)
    k = gaussian_filter(copa.astype('f4'), 12)
    media = np.where(k > .03, gaussian_filter(np.where(copa, alto, 0), 12) / np.maximum(.03, k), 11)
    luz = gaussian_filter(foto[:4096, :4096].astype('f4').mean(2), 4)[::2, ::2]
    mar = distance_transform_edt(y > .4) * 2 if (y <= .4).sum() > 4000 else np.full(y.shape, 9e3)
    ruta = GEO / f'arboles-{t}.bin'; viejo = ruta.read_bytes(); total = struct.unpack('<I', viejo[4:8])[0]
    a = np.frombuffer(viejo[8:], '<u2,<u2,u1,u1'); cerca = cKDTree(np.c_[a['f0'] / 10, a['f1'] / 10]) if total else None
    azar = np.random.default_rng(11); nuevas = []
    # Una copa cada 12 m en la orilla y grupos cada 27 m monte arriba.
    for paso, dentro, grupo in ((12, mar < 200, 0), (27, mar >= 200, 1)):
        v = np.arange(paso / 2, 4095, paso)
        x, z = (q.ravel() for q in np.meshgrid(v, v)); i, j = (x / 2).astype(int), (z / 2).astype(int)
        s = m[j, i] & dentro[j, i]
        if cerca: s &= cerca.query(np.c_[x, z])[0] > (9 if paso < 20 else 15)
        for n in np.nonzero(s)[0]:
            px, pz = np.clip(np.array((x[n], z[n])) + azar.uniform(-.3, .3, 2) * paso, 0, 4095.9)
            h, l = np.clip(media[j[n], i[n]], 8, 17), luz[j[n], i[n]]
            nuevas.append(struct.pack('<HHBB', int(px * 10), int(pz * 10), round(h * 4), min(15, max(0, int((l - 40) / 7))) | grupo << 4 | 1 << 5))
    azar.shuffle(nuevas); hay = len(nuevas); nuevas = nuevas[:max(0, TOPE - total)]
    todas = [viejo[8 + 6 * k:14 + 6 * k] for k in range(total)] + nuevas
    azar.shuffle(todas)
    if nuevas: ruta.write_bytes(b'ARB1' + struct.pack('<I', len(todas)) + b''.join(todas))
    print(t, 'bosque', round(float(m.sum() / max(1, (y > 2).sum())), 2), 'copas', total, '+', len(nuevas), 'de', hay, flush=True)

if __name__ == '__main__':
    for t in sys.argv[2:]: planta(pathlib.Path(sys.argv[1]), t)
