"""Palmeras de los paseos y sombrillas de las playas de Roses, Llançà, Santa
Eulària y Portinatx. Escribe public/geodata/MAPA/paseos.json.

  python3 scripts/mapas/paseos.py creus|eivissa|bravasur|barcelona|maresme|garraf|daurada|dauradasur|delta [palmeras-osm.json]

Las palmeras salen de los árboles que mide el LiDAR (verde.py, que va antes)
junto a cada paseo, y de las que OpenStreetMap marca como palmera. Se quitan
de `arboles-T.bin`, para que no crezca otro árbol en el mismo sitio. Las
sombrillas llenan las zonas de hamacas leídas en la foto aérea del PNOA.
"""
import json
import math
import struct
import sys
from pathlib import Path

from comun import MAPAS

PASEOS = {
    'creus': [
        [(-8823, 2717), (-8700, 2846), (-8574, 2979), (-8548, 3006), (-8512, 3219)],
        [(-10358, -9634), (-10280, -9572), (-10194, -9553), (-10101, -9580), (-10008, -9603)],
    ],
    'eivissa': [
        [(10979, -7081), (10872, -7086), (10783, -7059), (10712, -7019), (10677, -6957), (10668, -6877), (10588, -6823),
         (10508, -6743), (10463, -6646), (10432, -6548)],
        [(2598, -17796), (2610, -17772), (2670, -17770)],
    ],
    # Paseos de Lloret y de Blanes, leídos en la ortofoto del PNOA.
    'bravasur': [
        [(-8480, 6818), (-8400, 6782), (-8330, 6745), (-8250, 6710)],
        [(-8560, 6880), (-8420, 6825), (-8300, 6768), (-8200, 6715), (-8110, 6672), (-8050, 6648), (-7960, 6608)],
        [(-13215, 9735), (-13150, 9668), (-13080, 9605), (-13000, 9545), (-12945, 9500), (-12890, 9450)],
    ],
    # Paseo Marítimo de Barcelona y las alamedas de su puerto, leídos en la ortofoto del PNOA.
    'barcelona': [
        [(-9055, 7270), (-9120, 7360), (-9190, 7530), (-9290, 7790), (-9400, 8000), (-9500, 8180), (-9590, 8420), (-9660, 8620), (-9680, 8850)],
        [(-8940, 7150), (-8990, 7190), (-9050, 7265)],
        [(-8700, 6790), (-8560, 6650), (-8330, 6480), (-8200, 6300), (-8000, 6060), (-7900, 5950), (-7640, 5600), (-7420, 5200)],
        [(-10600, 8280), (-10480, 8080), (-10350, 7880), (-10250, 7760), (-10180, 7700)],
        [(-9830, 7750), (-9790, 7900), (-9760, 8080), (-9740, 8250)],
        [(-9660, 8960), (-9560, 8975), (-9500, 8970)],
    ],
    'maresme': [
        [(2950, -1180), (3500, -1330), (4100, -1560), (4500, -1750)],
        [(-14250, 7560), (-14050, 7330), (-13900, 7180)],
    ],
    # Passeig de la Ribera de Sitges y paseo de Vilanova; paseo de Calafell.
    'garraf': [
        [(-5930, 1684), (-5970, 1692), (-6210, 1775), (-6362, 1842), (-6553, 1945), (-6802, 2052), (-7069, 2222), (-7356, 2404)],
        [(-13400, 4134), (-13201, 4055), (-13082, 3996), (-12903, 3926), (-12763, 3882), (-12604, 3836), (-12400, 3775), (-12150, 3700)],
        [(-5600, 1565), (-5520, 1520), (-5420, 1510)],
    ],
    # Passeig de Jaume I de Salou y paseo de Cambrils; en el delta, los de La Ràpita y Les Cases.
    'dauradasur': [
        [(12760, -10600), (13000, -10575), (13300, -10520), (13600, -10450)],
        [(11720, -10592), (11950, -10594), (12200, -10612), (12560, -10625)],
        [(6620, -9470), (6750, -9505), (6920, -9545), (7080, -9555)],
        [(7350, -9640), (7500, -9670), (7750, -9665), (7900, -9610)],
    ],
    'delta': [
        [(-9240, 7360), (-9100, 7290), (-8960, 7240)],
        [(-14330, 14310), (-14420, 14420), (-14560, 14600)],
    ],
    'daurada': [[(11997, -5204), (12265, -5241), (12509, -5271), (12753, -5288), (12972, -5320)]],
}
# Zonas de hamacas: contorno y si la sombrilla es de brezo.
HAMACAS = {
    # Las dos playas de Sant Martí d'Empúries, con sombrillas de brezo.
    'creus': [
        ([(-13692, 16060), (-13675, 16057), (-13670, 16076), (-13687, 16079)], 1),
        ([(-13663, 16172), (-13649, 16172), (-13648, 16192), (-13662, 16192)], 1),
    ],
    'eivissa': [
        ([(10461, -6635), (10480, -6632), (10463.5, -6595), (10448, -6599)], 0),
        ([(10448, -6576), (10465, -6575), (10465, -6562), (10448, -6565)], 0),
        ([(10452.5, -6543), (10472, -6543), (10472, -6528), (10452.5, -6528)], 0),
        ([(10502, -6730), (10532, -6730), (10510, -6700), (10494, -6701)], 0),
        ([(9281, -21181), (9302, -21175), (9297.5, -21130), (9281, -21130)], 1),
        ([(9275, -21119), (9299, -21112), (9290, -21073), (9251, -21076)], 1),
        # Poniente, leídas en la ortofoto de 2023 del ICGIB.
        ([(-15112, -2324), (-15124, -2316), (-15095, -2272), (-15076, -2280)], 0),  # Cala Tarida
        ([(-15034, -2206), (-15048, -2197), (-15018, -2170), (-14998, -2182)], 0),
        ([(-16056, 672), (-16070, 672), (-16074, 726), (-16056, 728)], 0),  # Cala Vedella
        ([(-15290, -1140), (-15306, -1140), (-15308, -1112), (-15290, -1110)], 0),  # Cala Molí
        ([(-16034, 3330), (-16043, 3335), (-16026, 3368), (-16016, 3364)], 0),  # Cala d'Hort
        ([(-14752, -5392), (-14745, -5392), (-14737, -5345), (-14748, -5342)], 0),  # Cala Bassa
        ([(-12272, -5166), (-12280, -5174), (-12236, -5208), (-12224, -5198)], 0),  # Port des Torrent
        ([(-10350, -8046), (-10366, -8046), (-10366, -8020), (-10346, -8018)], 0),  # Cala Gració
        # Tramuntana, de la misma ortofoto: las hamacas de verano, donde cabe su hilera.
        ([(10987, -20886), (10997, -20880), (10989, -20867), (10982, -20870)], 1),  # Cala d'en Serra
        ([(15697, -17277), (15706, -17265), (15772, -17303), (15764, -17316)], 0),  # Cala Sant Vicent
        ([(15778, -17322), (15785, -17310), (15842, -17345), (15836, -17356)], 0),
        ([(2603, -17808), (2598, -17822), (2660, -17843), (2665, -17829)], 0),  # Port de Sant Miquel
        # Levante y migjorn, leídas en la ortofoto del PNOA.
        ([(15874, -14860), (15884, -14860), (15896, -14831), (15884, -14829)], 0),  # Es Figueral
        ([(15889, -14815), (15899, -14817.5), (15917.5, -14782.5), (15902.5, -14777.5)], 0),
        ([(15120, -10649), (15130, -10638), (15085, -10610), (15072, -10622)], 0),  # Cala Llenya
        ([(15076, -10608), (15092, -10602), (15078, -10572), (15058, -10577)], 0),
        ([(14822, -9795), (14837, -9797), (14835, -9762), (14820, -9764)], 0),  # Cala Nova
        ([(13087, -8170), (13087, -8157), (13140, -8160), (13140, -8170)], 0),  # Cala Pada
        ([(12282, -8085), (12282, -8075), (12360, -8082), (12360, -8092)], 0),  # Niu Blau
        ([(9479, -3712), (9519, -3712), (9519, -3657), (9479, -3657)], 0),  # Cala Llonga
        ([(9479, -3632), (9519, -3632), (9519, -3602), (9479, -3602)], 0),
        ([(-8042, 5804), (-8053, 5824.5), (-8031, 5840), (-8020, 5820)], 0),  # Es Jondal
        ([(-8174, 5745), (-8183, 5755), (-8116, 5792), (-8106, 5781)], 1),
        ([(-8300, 5702), (-8300, 5726), (-8280, 5730), (-8280, 5706)], 1),
        ([(9583, -21580), (9568, -21580), (9568, -21552), (9583, -21552)], 0),  # Port de Portinatx
    ],
    # Lloret, Tossa y Canyelles, leídas en la ortofoto del PNOA.
    'bravasur': [
        ([(-8214.0, 6730.8), (-8211.0, 6745.8), (-8162.3, 6734.9), (-8165.3, 6719.9)], 0),
        ([(-8163.3, 6719.4), (-8160.3, 6734.4), (-8111.7, 6723.6), (-8114.7, 6708.6)], 0),
        ([(-8112.7, 6708.1), (-8109.7, 6723.1), (-8061.0, 6712.2), (-8064.0, 6697.2)], 0),
        ([(-8043.9, 6695.9), (-8043.6, 6700.9), (-7976.4, 6697.3), (-7976.7, 6692.3)], 0),
        ([(-7973.9, 6692.1), (-7973.6, 6697.1), (-7906.4, 6693.5), (-7906.7, 6688.5)], 0),
        ([(-7903.9, 6688.3), (-7903.6, 6693.3), (-7836.4, 6689.7), (-7836.7, 6684.7)], 0),
        ([(-7833.9, 6684.5), (-7833.6, 6689.5), (-7766.4, 6685.9), (-7766.7, 6680.9)], 0),
        ([(-7763.9, 6680.7), (-7763.6, 6685.7), (-7696.4, 6682.1), (-7696.7, 6677.1)], 0),
        ([(-1377, 4490), (-1346, 4494), (-1362, 4546), (-1379, 4543)], 0),
        ([(-5580, 6187), (-5580, 6196), (-5544, 6196), (-5544, 6187)], 0),
    ],
    # El Somorrostro: dos cuadros de sombrillas, de la misma ortofoto.
    'barcelona': [
        ([(-9034, 7292), (-9024, 7302), (-8988, 7284), (-8996, 7270)], 0),
        ([(-9084, 7338), (-9068, 7346), (-9052, 7326), (-9066, 7314)], 0),
    ],
    'maresme': [],
    'garraf': [
        ([(1996, -484), (1999, -471), (2018, -475), (2015, -488)], 0),  # Garraf
        ([(-13241, 4236), (-13241, 4248), (-13186, 4242), (-13186, 4230)], 0),  # Ribes Roges
        ([(-6240, 1808), (-6236, 1816), (-6180, 1794), (-6184, 1786)], 0),  # Sitges, la Ribera
    ],
    # Llevant de Salou y el Regueral de Cambrils.
    'dauradasur': [
        ([(12960, -10480), (12958, -10462), (13100, -10448), (13102, -10466)], 0),
        ([(13330, -10430), (13326, -10412), (13420, -10392), (13424, -10410)], 0),
        ([(7175, -9495), (7182, -9484), (7225, -9508), (7218, -9518)], 0),
        ([(7352, -9572), (7360, -9558), (7405, -9576), (7398, -9588)], 0),
        ([(7637, -9622), (7637, -9606), (7678, -9607), (7678, -9622)], 0),
    ],
    'delta': [],
    # Las filas de Calafell y las de Roda de Berà.
    'daurada': [
        ([(12241, -5204), (12242, -5195), (12376, -5212), (12375, -5221)], 0),
        ([(12430, -5230), (12431, -5221), (12558, -5243), (12557, -5252)], 0),
        ([(12600, -5257), (12601, -5248), (12777, -5273), (12776, -5282)], 0),
        ([(4783, -3201), (4780, -3190), (4812, -3181), (4815, -3192)], 1),
    ],
}
# Donde las palmeras ya las pone otro archivo: Sant Antoni, La Marina y Formentera.
YA = [(-11000, -7600, -8000, -5300), (1900, 1000, 3900, 2700), (-9000, 14000, 20000, 33000)]

FILAS = {'barcelona': (0, 1, 2, 3), 'garraf': (0, 1, 2), 'daurada': (0,), 'dauradasur': (0, 1, 2, 3), 'delta': (0, 1)}


def lejos(x, z, linea):
    d = 1e9
    for (a, b), (c, e) in zip(linea, linea[1:]):
        t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)))
        d = min(d, math.hypot(x - a - t * (c - a), z - b - t * (e - b)))
    return d


def dentro(x, z, p):
    r = False
    for (a, b), (c, e) in zip(p, p[1:] + p[:1]):
        if (b > z) != (e > z) and x < (c - a) * (z - b) / (e - b) + a:
            r = not r
    return r


def main():
    mapa = MAPAS[sys.argv[1]]
    carpeta = Path(__file__).resolve().parents[2] / 'public/geodata' / sys.argv[1]
    destino = carpeta / 'paseos.json'
    # Repetido, parte de las palmeras que ya había: sus árboles ya no están.
    antes = json.loads(destino.read_text())['palmeras'] if destino.exists() else []
    palmas = [(antes[i] / 10, antes[i + 1] / 10, antes[i + 2] / 10) for i in range(0, len(antes), 3)]
    if len(sys.argv) > 2 and sys.argv[2].endswith('.json'):
        for e in json.loads(Path(sys.argv[2]).read_text()):
            if e.get('tags', {}).get('leaf_type') != 'palm' or e['type'] != 'node':
                continue
            x, z = mapa.metros(e['lon'], e['lat'])
            if any(a < x < c and b < z < d for a, b, c, d in YA) or any(math.hypot(x - p, z - q) < 2 for p, q, _ in palmas):
                continue
            palmas.append((x, z, 7.5))
    for f in sorted(carpeta.glob('arboles-*.bin')):
        x1, z1 = mapa.esquina(f.stem.split('-', 1)[1])
        d = f.read_bytes()
        n = struct.unpack_from('<I', d, 4)[0]
        quedan = []
        for k in range(n):
            s = d[8 + 6 * k:14 + 6 * k]
            x, z, h, _ = struct.unpack('<HHBB', s)
            x, z, h = x1 + x / 10, z1 + z / 10, h / 4
            if any(lejos(x, z, p) < 13 for p in PASEOS[sys.argv[1]]):
                if all(math.hypot(x - p, z - q) > 3.5 for p, q, _ in palmas):
                    palmas.append((x, z, max(5.5, min(13, h))))
                continue
            if any(abs(x - p) < 3 and abs(z - q) < 3 for p, q, _ in palmas):
                continue
            quedan.append(s)
        if len(quedan) < n:
            f.write_bytes(d[:4] + struct.pack('<I', len(quedan)) + b''.join(quedan))
            print(f.name, n, '->', len(quedan))
    # Las filas del Paseo Marítimo, como en las fotos: cada 9 m y sobre suelo seco y libre.
    # Necesitan la carpeta de alturas.py: python paseos.py barcelona carpeta
    if sys.argv[1] in FILAS and len(sys.argv) > 2:
        import numpy as np
        capas = {}

        def libre(x, z):
            i, j = math.floor((x - mapa.x0) / 4096), math.floor((z - mapa.z0) / 4096)
            k = f'{i}-{j}'
            if k not in capas:
                capas[k] = [np.load(Path(sys.argv[2]) / f'{k}-{v}.npy', mmap_mode='r') for v in ('relieve', 'casas')]
            s, c = capas[k]
            f = lambda q: q[int((z - mapa.z0 - j * 4096) * q.shape[0] / 4096), int((x - mapa.x0 - i * 4096) * q.shape[1] / 4096)]
            return f(s) > 2 and f(c) < 1

        for n in FILAS[sys.argv[1]]:
            linea, resto = PASEOS[sys.argv[1]][n], 0
            for (a, b), (c, e) in zip(linea, linea[1:]):
                l = math.hypot(c - a, e - b)
                ux, uz = (c - a) / l, (e - b) / l
                while resto < l:
                    for lado in (-5, 5):
                        x, z = a + ux * resto - uz * lado, b + uz * resto + ux * lado
                        if libre(x, z) and all(math.hypot(x - p, z - q) > 6 for p, q, _ in palmas):
                            palmas.append((x, z, 10 + 3 * (math.sin(x * 7 + z * 3) * .5 + .5)))
                    resto += 9
                resto -= l
    sombrillas = []
    for p, brezo in HAMACAS[sys.argv[1]]:
        # Filas paralelas al lado que mira al mar, el segundo del contorno.
        (a, b), (c, e) = p[1], p[2]
        l = math.hypot(c - a, e - b)
        ux, uz = (c - a) / l, (e - b) / l
        for u in range(-20, 20):
            for v in range(-20, 20):
                x = a + ux * u * 3.6 - uz * v * 4.6
                z = b + uz * u * 3.6 + ux * v * 4.6
                if dentro(x, z, p):
                    h = math.sin(x * 12.9898 + z * 78.233) * 43758.5453 % 1
                    sombrillas += [round(10 * (x + h * .5)), round(10 * (z + h * .4)), round(math.degrees(math.atan2(-uz, ux))) % 360 * 2 + brezo]
    destino.write_text(json.dumps({'palmeras': [round(10 * v) for p in palmas for v in p], 'sombrillas': sombrillas}, separators=(',', ':')) + '\n')
    print(len(palmas), 'palmeras', len(sombrillas) // 3, 'sombrillas')


main()
