"""Monterreal: relieve de 8 m, foto de 0,75 m, trazado de la muralla y copas.

python baiona.py recortes texturas   (recortes de fuentes.py, texturas de Poly Haven)"""
import json, pathlib, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter, label, map_coordinates, maximum_filter, median_filter
from comun import dentro, orilla, vig2
from fuentes import ZONAS

RAIZ = pathlib.Path(__file__).resolve().parents[3]
recortes, texturas = map(pathlib.Path, sys.argv[1:3])
OX, OZ = ZONAS['baiona'][:2]
X0, Z0, ANCHO, FILAS = -10432, 12736, 85, 109
# Trazado sobre la ortofoto, en metros desde la esquina del recorte.
MURO = [(437, 373), (475, 352), (495, 344), (510, 357), (519, 370), (522, 386), (550, 405), (570, 419), (580, 440),
        (600, 471), (625, 505), (636, 527), (679, 549), (725, 537), (770, 532), (794, 529), (801, 545), (808, 566),
        (800, 575), (775, 614), (742, 621), (710, 629), (665, 654), (651, 663), (640, 700), (646, 731), (641, 785), (641, 838),
        (567, 822), (530, 800), (511, 777), (506, 762), (502, 747), (505, 712), (496, 705), (496, 699), (484, 695),
        (506, 662), (509, 645), (494, 602), (492, 599), (507, 560), (529, 535), (500, 487), (482, 462), (462, 440), (437, 419)]
BAJO = [(495, 705), (498, 769), (490, 771), (486, 789), (504, 795), (549, 826), (551, 845), (568, 833), (630, 857), (650, 852)]
CORACHA = [(800, 575), (839, 583)]

r = np.load(recortes / 'baiona-relieve.npy')
suave = median_filter(r, 3)
def cota(px, pz, campo=suave):
    return map_coordinates(campo, [np.asarray(pz, float) / 2, np.asarray(px, float) / 2], order=1, mode='nearest')

def uno(p):
    return float(cota([p[0]], [p[1]])[0])

# Cada paño toma el suelo de dentro y de fuera del relieve de 2 m.
def paño(linea, cerrada, alto):
    p = np.array(linea, float); n = len(p); salida = []
    for i in range(n):
        a = p[(i - 1) % n] if cerrada or i else p[i]; b = p[(i + 1) % n] if cerrada or i < n - 1 else p[i]
        t = (b - a) / np.hypot(*(b - a)); fuera = np.array([t[1], -t[0]])
        d = max(uno(p[i] - fuera * k) for k in (4, 7, 10)); f = min(uno(p[i] + fuera * k) for k in (3, 6, 9))
        salida.append([float(p[i][0] + OX), float(p[i][1] + OZ), round(float(max(d + 1.1, f + alto)), 1), round(float(f), 1)])
    return salida
muro, bajo, coracha = paño(MURO, True, 8), paño(BAJO, False, 4.5), paño(CORACHA, False, 5)
print('coronación', min(p[2] for p in muro), max(p[2] for p in muro), 'altura', [round(p[2] - p[3], 1) for p in muro])

# Club de yates: su explanada y su muelle son obra (src/club-walls.ts). El
# relieve de debajo toma la arena, la roca o el aparcamiento de alrededor,
# para que la malla de 8 m no suba en rampa contra la sillería.
PLANO = json.loads((RAIZ / 'src/club-plan.json').read_text())
def sin_club(r):
    zz, xx = np.mgrid[0:r.shape[0], 0:r.shape[1]] * 2
    en = lambda nombre: dentro([(x - OX, z - OZ) for x, z in PLANO[nombre]], xx, zz)[0]
    r = np.where(en('yard'), np.maximum(r, 5.7), r)
    obra = binary_dilation(en('upper') | en('lower'), iterations=2)
    i, j = distance_transform_edt(obra, return_indices=True)[1]
    return np.where(obra, np.minimum(r[i, j], 5.8), r)

# Relieve. Detrás del muro el suelo baja al nivel de fuera: la sillería se
# ve entera y el escalón de la malla queda escondido tras ella.
xs, zs = np.meshgrid(X0 + 8 * np.arange(ANCHO), Z0 + 8 * np.arange(FILAS))
px, pz = xs - OX, zs - OZ
en, dist = dentro(MURO, px, pz)
h = cota(px, pz, orilla(median_filter(sin_club(r), 3)))
bajada = gaussian_filter(-maximum_filter(-suave, 13), 4)
h = np.where(en & (dist < 9), np.minimum(h, cota(px, pz, bajada) + .4), h)
k = np.clip((dist - 8) / 14, 0, 1)
h = np.where(~en, h * k + np.minimum(h, cota(px, pz, bajada) + .8) * (1 - k), h)
(RAIZ / 'src/baiona.b64').write_text(vig2(X0, Z0, 8, h) + '\n')

# Foto: sin espuma ni mar sobre la roca, que luego recorren las olas del juego.
foto = np.asarray(Image.open(recortes / 'baiona-foto.png'), 'f4')
w, a = 896, 1152
u, v = np.meshgrid((np.arange(w) + .5) / w * 8 * (ANCHO - 1), (np.arange(a) + .5) / a * 8 * (FILAS - 1))
f, c = (v + Z0 - OZ) * 2, (u + X0 - OX) * 2
im = np.dstack([map_coordinates(gaussian_filter(foto[..., k], .6), [f, c], order=1) for k in range(3)])
y = map_coordinates(suave, [f / 4, c / 4], order=1)
azul = im[..., 2] > im[..., 0] + 6
blanco = (im.min(2) > 175) & (np.ptp(im, axis=2) < 28)
malo = binary_dilation((y < 5.5) & (azul | blanco), iterations=2) | (y < .4)
playa = (u + X0 - OX > 672) & (v + Z0 - OZ > 650)
malo &= ~(playa & (y > .4) & ~azul)
peso = (~malo).astype('f4')
for s in (3, 9, 30, 90):
    k = gaussian_filter(peso, s)
    relleno = np.dstack([gaussian_filter(im[..., i] * peso, s) / np.maximum(k, 1e-4) for i in range(3)])
    ya = malo & (k > .06)
    im[ya] = relleno[ya]; peso[ya] = 1; malo &= ~ya
im[malo] = (150, 138, 122)
Image.fromarray(np.clip(im, 0, 255).astype('u1')).save(RAIZ / 'public/geodata/monterreal.webp', quality=80, method=6)

# Copas: puntos altos y verdes del vuelo LiDAR, uno por cada 6 m.
clase = np.asarray(Image.open(recortes / 'baiona-alturas.png'), int)
tabla = [((255, 255, 255), 0), ((255, 251, 0), 3), ((255, 145, 60), 7), ((255, 0, 0), 12), ((255, 60, 255), 17), ((160, 0, 130), 23)]
colores = np.unique(clase.reshape(-1, 3), axis=0); print('leyenda', colores.tolist()[:12])
alto = np.zeros(clase.shape[:2])
cerca = np.array([[np.abs(clase - np.array(t[0])).sum(2)] for t in tabla])[:, 0].argmin(0)
alto = np.array([t[1] for t in tabla])[cerca]
verde = np.dstack([foto[::2, ::2, k][:clase.shape[0], :clase.shape[1]] for k in range(3)])
liso = np.dstack([gaussian_filter(verde[..., k], 1.5) for k in range(3)])
planta = (liso[..., 0] < liso[..., 1] + 3) & (liso.mean(2) < 118)
copas = []
for j in range(0, clase.shape[0] - 6, 6):
    for i in range(0, clase.shape[1] - 6, 6):
        if not (380 < i < 860 and 230 < j < 960): continue
        m = alto[j:j + 6, i:i + 6] * planta[j:j + 6, i:i + 6]
        if (m > 4).sum() < 11: continue
        fj, fi = np.nonzero(m > 4); x, z = i + fi.mean(), j + fj.mean()
        d = dentro(MURO, np.array(x), np.array(z))
        if d[1] < 3.5: continue
        copas.append([round(float(x + OX)), round(float(z + OZ)), round(float(np.percentile(m[m > 4], 70)))])
print('copas', len(copas))
(RAIZ / 'src/monterreal-trace.ts').write_text(
    '// Generado por scripts/costa/relieve/baiona.py. Relieve, alturas y ortofoto:\n'
    '// © Instituto de Estudos do Territorio. Xunta de Galicia.\n'
    '// Muros: x, z, coronación y pie exterior. Copas: x, z y altura.\n'
    + ''.join(f'export const {n}:number[][]={json.dumps(p, separators=(",", ":"))}\n' for n, p in
              [('curtain', muro), ('outwork', bajo), ('spur', coracha), ('canopy', copas)]))

# Sillería: albedo llevado al granito gris de Monterreal, y su relieve.
d = np.asarray(Image.open(texturas / 'mw-Diffuse.jpg').resize((1024, 1024), 3), 'f4') / 255
o = np.asarray(Image.open(texturas / 'mw-AO.jpg').convert('L').resize((1024, 1024), 3), 'f4') / 255
g = d @ (.3, .6, .1); g = g / g.mean()
tono = d / d.mean((0, 1))
piedra = np.clip(.52 * g[..., None] ** .8 * (.3 * tono / np.maximum(g[..., None], .2) + .7) * np.array([1.03, 1, .92]) * (.35 + .65 * o[..., None]), 0, 1)
Image.fromarray((piedra * 255).astype('u1')).save(RAIZ / 'public/geodata/muralla.webp', quality=76, method=6)
Image.open(texturas / 'mw-nor_gl.jpg').convert('RGB').resize((1024, 1024), 3).save(RAIZ / 'public/geodata/muralla-relieve.webp', quality=72, method=6)
