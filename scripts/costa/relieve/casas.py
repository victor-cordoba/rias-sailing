"""Edificios de una tesela, leídos en la altura de objetos del vuelo LiDAR.

python casas.py recortes tesela [tesela...]

Escribe public/geodata/casas-<tesela>.bin. Diez bytes por cuerpo, en orden de
celdas de 512 m: x y z (u16, decímetros desde la esquina noroeste), fondo
y ancho (u8, medios metros), giro (u8, pi/256), altura (u8, cuartos de metro)
y color del tejado (RGB565)."""
import pathlib, struct, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, binary_opening, find_objects, gaussian_filter, label
from scipy.spatial import cKDTree

RAIZ = pathlib.Path(__file__).resolve().parents[3]
# Colores de la leyenda del servicio y altura media de cada clase, en metros.
CLASES = [((255, 255, 255), 0), ((255, 251, 0), 3.4), ((255, 145, 60), 7), ((255, 0, 0), 12), ((255, 60, 255), 17),
          ((160, 0, 130), 24), ((80, 110, 230), 34), ((20, 170, 255), 34), ((0, 0, 255), 52)]

def clases(ruta):
    c = np.asarray(Image.open(ruta).convert('RGB')).astype('i2')
    mejor, alto = np.full(c.shape[:2], 9999, 'i2'), np.zeros(c.shape[:2], 'f4')
    for color, h in CLASES:
        d = np.abs(c - np.array(color, 'i2')).sum(2).astype('i2')
        m = d < mejor
        mejor[m] = d[m]; alto[m] = h
    return alto

GIROS = np.arange(0, 90, 3) * np.pi / 180
COS, SEN = np.cos(GIROS).astype('f4'), np.sin(GIROS).astype('f4')

def rectangulo(xs, zs):
    """Giro de menor área que encierra los puntos, sin su 1,5 % más suelto."""
    n = len(xs); paso = max(1, n // 350)
    x0, z0 = xs.mean(), zs.mean()
    x, z = (xs[::paso] - x0).astype('f4')[:, None], (zs[::paso] - z0).astype('f4')[:, None]
    u, v = np.sort(x * COS + z * SEN, 0), np.sort(z * COS - x * SEN, 0)
    k = int(len(u) * .015)
    u0, u1, v0, v1 = u[k] - .5, u[-1 - k] + .5, v[k] - .5, v[-1 - k] + .5
    i = int(np.argmin((u1 - u0) * (v1 - v0)))
    uc, vc = (u0[i] + u1[i]) / 2, (v0[i] + v1[i]) / 2
    w, d = float(u1[i] - u0[i]), float(v1[i] - v0[i])
    return w * d, x0 + uc * COS[i] - vc * SEN[i], z0 + uc * SEN[i] + vc * COS[i], w, d, GIROS[i]

def cuerpos(xs, zs, nivel=0):
    area, x, z, w, d, a = rectangulo(xs, zs)
    if len(xs) / area < .7 and len(xs) > 70 and nivel < 4 or max(w, d) > 120:
        # Una planta en L, en U o en hilera se parte por su lado mayor.
        u = (xs - x) * np.cos(a) + (zs - z) * np.sin(a) if w >= d else (zs - z) * np.cos(a) - (xs - x) * np.sin(a)
        cortes = np.linspace(-max(w, d) * .3, max(w, d) * .3, 9)
        def coste(k):
            m = u < k
            return 1e9 if m.sum() < 25 or (~m).sum() < 25 else rectangulo(xs[m], zs[m])[0] + rectangulo(xs[~m], zs[~m])[0]
        c = [coste(k) for k in cortes]; k = cortes[int(np.argmin(c))]
        if min(c) < area * .93 or max(w, d) > 120:
            m = u < k
            if m.any() and (~m).any():
                return cuerpos(xs[m], zs[m], nivel + 1) + cuerpos(xs[~m], zs[~m], nivel + 1)
    return [(x, z, w, d, a, len(xs) / area)]

def casas(alto, foto, relieve):
    n = 4096
    alto, foto = alto[:n, :n], foto[:n, :n]
    liso = np.dstack([gaussian_filter(foto[..., k].astype('f4'), 1.4) for k in range(3)])
    r, g, b = liso[..., 0], liso[..., 1], liso[..., 2]
    verde = (g > r + 2) & (g > b + 2)
    oscuro = liso.mean(2) < 62
    suelo = np.repeat(np.repeat(relieve[:n // 2, :n // 2], 2, 0), 2, 1)
    salida = []
    # Primero los volúmenes altos y luego lo bajo que queda, sin sus aleros.
    libre = np.ones(alto.shape, bool)
    for minimo in (28, 14, 10, 5, 2):
        m = (alto >= minimo) & libre & ~verde & (suelo > .6)
        m = binary_opening(m, np.ones((4, 4)))
        marca, total = label(m)
        for i, caja in enumerate(find_objects(marca), 1):
            f, c = np.nonzero(marca[caja] == i)
            if len(f) < (34 if minimo < 5 else 40): continue
            f = f + caja[0].start; c = c + caja[1].start
            if oscuro[f, c].mean() > .75 and minimo < 28: continue
            for x, z, w, d, a, lleno in cuerpos(c + .5, f + .5):
                if min(w, d) < 4 or lleno < .5 or max(w, d) / min(w, d) > 14: continue
                j, k = int(np.clip(z, 0, n - 1)), int(np.clip(x, 0, n - 1))
                # Solo se mira la foto dentro de este cuerpo.
                q = np.abs(f - z) + np.abs(c - x) < w + d
                ff, cc = f[q], c[q]
                u = (cc + .5 - x) * np.cos(a) + (ff + .5 - z) * np.sin(a); v = (ff + .5 - z) * np.cos(a) - (cc + .5 - x) * np.sin(a)
                s = (np.abs(u) < w * .42) & (np.abs(v) < d * .42)
                if s.sum() < 12: continue
                color = np.median(foto[ff[s], cc[s]], axis=0)
                dentro = alto[ff[s], cc[s]]
                h = float(np.mean(dentro))
                # Un tejado alto es liso; las copas y las torres eléctricas, no.
                if h > 9 and (dentro.std() > .28 * h or w * d < 70 or lleno < .64): continue
                if h > 9 and (liso[ff[s], cc[s]].mean(1) < 85).mean() > .6 and w * d < 260: continue
                if h > 9 and w * d < 500:
                    # Alrededor de un árbol hay más copas; al lado de un bloque, calle.
                    v0, v1, u0, u1 = max(0, j - 30), j + 30, max(0, k - 30), k + 30
                    if (verde | oscuro)[v0:v1, u0:u1].mean() > .55: continue
                if w < d: w, d, a = d, w, a + np.pi / 2
                salida.append((x, z, min(127, w), min(127, d), a % np.pi, h, color))
        libre &= ~binary_dilation(m, iterations=3)
    return sin_rocas(salida, relieve)

def sin_rocas(lista, relieve):
    """Un peñasco sale del vuelo como una casa gris, suelta y en cuesta."""
    if not lista: return lista
    s = gaussian_filter(relieve, 3); gz, gx = np.gradient(s, 2)
    cuesta = np.hypot(gx, gz)
    p = np.array([(q[0], q[1]) for q in lista])
    arbol = cKDTree(p); vecinos = np.array([len(v) for v in arbol.query_ball_point(p, 90)]) - 1
    teja = np.array([float(q[6][0]) - float(q[6][2]) > 22 for q in lista])
    # Cuántos tejados rojos hay cerca: donde hay teja, hay aldea.
    aldea = np.array([teja[v].sum() for v in arbol.query_ball_point(p, 130)])
    bien = []
    for i, q in enumerate(lista):
        c = cuesta[min(2047, int(q[1] / 2)), min(2047, int(q[0] / 2))]
        gris, grande = not teja[i], q[2] * q[3] > 260
        if gris and not grande and (aldea[i] < 2 or vecinos[i] < 3): continue
        if c > .42 and not (teja[i] and aldea[i] > 3): continue
        bien.append(q)
    return bien

def escribe(nombre, lista):
    lista.sort(key=lambda p: (int(p[1] // 512), int(p[0] // 512)))
    b = bytearray(b'CAS1' + struct.pack('<I', len(lista)))
    for x, z, w, d, a, h, (r, g, l) in lista:
        b += struct.pack('<HHBBBBH', round(min(4095.9, x) * 10), round(min(4095.9, z) * 10), round(w * 2), round(d * 2),
                         round(a / np.pi * 256) % 256, min(255, round(h * 4)), int(r) >> 3 << 11 | int(g) >> 2 << 5 | int(l) >> 3)
    (RAIZ / f'public/geodata/casas-{nombre}.bin').write_bytes(b)

# Al oeste de aquí, en la Costa da Vela, solo hay peñas (metros en la tesela).
ACANTILADO = {'2-2': 3040}

# Casco viejo de Carril: la clase de 10 a 15 m mide la cumbrera de casas de dos
# y tres plantas, que con la altura media salían de cuatro o de seis. Tesela:
# oeste, norte, este y sur dentro de ella. Los bloques grandes no se tocan.
CASCOS = {'4-n7': (1560, 2000, 2000, 2520)}

def casco(t, x, z, w, d, h):
    oeste, norte, este, sur = CASCOS.get(t, (0, 0, 0, 0))
    if h < 11.5 or w * d > 320 or not (oeste < x < este and norte < z < sur): return h
    return 8.6 if h < 15 else 11.4

# Orilla del cabo de Corrubedo: las «casas» grises son peñas con la espuma encima.
PENAS = {'n2-n6': (300, 2560, 1080, 3400)}

def pena(t, x, z):
    oeste, norte, este, sur = PENAS.get(t, (0, 0, 0, 0))
    return oeste < x < este and norte < z < sur

if __name__ == '__main__':
    datos = pathlib.Path(sys.argv[1])
    for t in sys.argv[2:]:
        foto = np.asarray(Image.open(datos / f'{t}-foto.jpg'))
        l = casas(clases(datos / f'{t}-alturas.png'), foto, np.load(datos / f'{t}-relieve.npy'))
        l = [q for q in l if q[0] > ACANTILADO.get(t, 0)]
        l = [(*q[:5], casco(t, *q[:4], q[5]), q[6]) for q in l if not pena(t, *q[:2])]
        escribe(t, l)
        print(t, len(l), 'cuerpos')
