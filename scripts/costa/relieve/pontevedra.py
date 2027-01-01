"""Retales a 8 m de Combarro, Marín, Tambo y las playas vecinas.

python pontevedra.py recortes

Como parche.py, con una diferencia: el vuelo es de 2009 y el muelle comercial
de Marín y la nave frigorífica crecieron después. Su planta se lee en la
ortofoto de 2023 y su cota es la del muelle contiguo.

La orilla de los muelles se retira 10 m: el muro lo pone la obra, y así el
suavizado no deja una rampa de arena por fuera. También planta Tambo, que en la
ortofoto sale borrosa: copas cada 12 m donde el vuelo de 2009 mide árboles
o la foto es oscura, en
arboles-<tesela>.bin. Hay que repetirlo si se rehace esa tesela."""
import pathlib, struct, sys, tempfile
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from casas import RAIZ, clases
from comun import dentro
from fuentes import tesela
from parche import parche

OBRA = {'5-n1': [
    ([(2362, -17343), (2440, -17647), (2490, -17636), (2490, -17310)], 3.6),
    ([(2158, -17240), (2223, -17232), (2212, -17136), (2150, -17142)], 2.6)]}
# Muros de muelle: oeste, norte, este, sur. Fuera, la orilla es natural.
MUROS = {'5-n1': [(1444, -17700, 2560, -16560)], '6-n1': [(2560, -18100, 3480, -16560)],
         '5-n2': [(1690, -20735, 2080, -20300)]}
TAMBO = (1260, -18930, 1930, -18190)
RETALES = [
    ('5-n2', 1408, -21248, 2080, -20256, 'combarro'), ('5-n1', 1376, -17728, 2528, -16544, 'marin-oeste'),
    ('6-n1', 2592, -18112, 3616, -16544, 'marin-este'), ('5-n1', 1184, -18912, 2016, -18112, 'tambo'),
    ('5-n1', 448, -16576, 1216, -15552, 'mogor-portocelo'), ('5-n2', 288, -20064, 1216, -19520, 'chancelas')]

def tambo(origen, clave):
    x0, z0, *_ = tesela(clave)
    p = RAIZ / f'public/geodata/arboles-{clave}.bin'; b = p.read_bytes()
    n = struct.unpack('<I', b[4:8])[0]
    en = lambda x, z: TAMBO[0] < x < TAMBO[2] and TAMBO[1] < z < TAMBO[3]
    lista = [q for q in (b[8 + 6 * i:14 + 6 * i] for i in range(n))
             if not en(x0 + struct.unpack('<H', q[:2])[0] / 10, z0 + struct.unpack('<H', q[2:4])[0] / 10)]
    antes = len(lista); azar = np.random.default_rng(1207)
    alto, h = clases(origen / f'{clave}-alturas.png'), np.load(origen / f'{clave}-relieve.npy')
    foto = np.asarray(Image.open(origen / f'{clave}-foto.jpg'))
    for z in range(max(TAMBO[1] - z0, 12), min(TAMBO[3] - z0, 4084), 12):
        for x in range(TAMBO[0] - x0, TAMBO[2] - x0, 12):
            u, v = x + azar.uniform(-4, 4), z + azar.uniform(-4, 4)
            copa = alto[int(v) - 6:int(v) + 6, int(u) - 6:int(u) + 6]; lleno = (copa >= 3).mean()
            if h[int(v) // 2, int(u) // 2] < 3.5: continue
            if lleno >= .3: m = min(19., float(np.sqrt((copa[copa >= 3] ** 2).mean())))
            elif foto[int(v), int(u)].mean() < 92: m, lleno = azar.uniform(7, 13), 1  # monte crecido después
            else: continue
            lista.append(struct.pack('<HHBB', round(u * 10), round(v * 10), round(max(4, m) * 4), int(azar.integers(1, 7)) | int(lleno > .75) << 5))
    # La foto borrosa deja el monte azulado: se lleva al verde del pinar.
    f = RAIZ / f'public/geodata/{clave}.webp'; im = Image.open(f).convert('RGB'); k = im.width / 4096
    caja = [round(v * k) for v in (TAMBO[0] - x0, max(0, TAMBO[1] - z0), TAMBO[2] - x0, min(4096, TAMBO[3] - z0))]
    c = np.asarray(im.crop(caja)).astype('f4'); luz = c.mean(2, keepdims=True)
    azul = np.clip((118 - luz) / 30, 0, 1) * np.clip((c[..., 2:] - c[..., :1] + 6) / 12, 0, 1)
    if azul.mean() > .2:
        im.paste(Image.fromarray(np.clip(c * (1 - azul) + luz * np.array([.84, .96, .62]) * azul, 0, 255).astype('u1')), caja[:2])
        im.save(f, quality=74, method=6)
    orden = azar.permutation(len(lista))
    p.write_bytes(b'ARB1' + struct.pack('<I', len(lista)) + b''.join(lista[i] for i in orden))
    print('Tambo', clave, len(lista) - antes, 'copas')

if __name__ == '__main__':
    origen = pathlib.Path(sys.argv[1])
    with tempfile.TemporaryDirectory() as t:
        for clave in {r[0] for r in RETALES}:
            h = np.load(origen / f'{clave}-relieve.npy')
            x0, z0, *_ = tesela(clave)
            x, z = np.meshgrid(x0 + 2. * np.arange(h.shape[1]), z0 + 2. * np.arange(h.shape[0]))
            for planta, cota in OBRA.get(clave, []):
                h[dentro(planta, x, z)[0] & (h < cota)] = cota
            hondo = distance_transform_edt(h >= .3) * 2
            for oeste, norte, este, sur in MUROS[clave]:
                h[(x > oeste) & (x < este) & (z > norte) & (z < sur) & (hondo <= 10)] = 0
            np.save(pathlib.Path(t) / f'{clave}-relieve.npy', h)
        for clave, *cotas, nombre in RETALES:
            parche(t, clave, *cotas, nombre)
    tambo(origen, '5-n1')
