"""Relieve general a 32 m y detalle a 8 m de un mapa, en formato VIG2.

python relieve.py mapa carpeta general
python relieve.py mapa carpeta finos tesela [tesela...]

Solo es mar lo que queda fuera de la línea de costa de OpenStreetMap: salinas
y lagunas se quedan como suelo llano con su foto. La pendiente bajo el agua es inventada
y solo sirve para situar la orilla. No es batimetría."""
import base64, json, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, gaussian_filter, label, map_coordinates
from comun import MAPAS, TESELA
import importlib.util
_c = importlib.util.spec_from_file_location('costa_comun', pathlib.Path(__file__).resolve().parents[1] / 'costa/relieve/comun.py')
costa = importlib.util.module_from_spec(_c); _c.loader.exec_module(costa)

# Puente de Deltebre a Sant Jaume d'Enveja, en metros del mapa delta.
PUENTE = 4400

def mar(m, d):
    """Máscara del mar a 4 m: lo que queda fuera de la costa de OpenStreetMap.

    El MDT trae oleaje de hasta un metro sobre el agua y no vale para esto."""
    f = d / 'mar4.npy'
    if f.exists(): return np.load(f)
    w, h = m.ancho // 4 + 1, m.fondo // 4 + 1
    lienzo = Image.new('1', (w, h)); pinta = ImageDraw.Draw(lienzo)
    for q in json.loads((d / 'osm.json').read_text()):
        if q['t'].get('natural') == 'coastline':
            pinta.line([((x - m.x0) / 4, (z - m.z0) / 4) for x, z in q['p']], fill=1, width=2)
    marca, _ = label(~np.asarray(lienzo))
    # La esquina sureste es siempre mar abierto, y la noreste también, salvo al sur de Palamós.
    a = marca == marca[-1, -1]
    assert not a[0, 0] if m.nombre in ('bravasur', 'maresme', 'barcelona', 'garraf', 'daurada', 'dauradasur', 'delta') else a[0, -1], 'La costa no cierra'
    a = binary_dilation(a)
    if m.nombre == 'delta': a |= lagunas(m, d, a.shape)
    np.save(f, a)
    return a

def lagunas(m, d, forma):
    """El Ebro, de Deltebre al mar, y las lagunas del Delta: agua a ras del mar."""
    lienzo = Image.new('1', forma[::-1]); pinta = ImageDraw.Draw(lienzo)
    for q in json.loads((d / 'osm.json').read_text()):
        if q['t'].get('natural') != 'water' or len(q['p']) < 4: continue
        x, z = np.array(q['p']).T
        if abs((x[:-1] * z[1:] - x[1:] * z[:-1]).sum()) / 2 < 5e4 or not (-7000 < x.mean() and -12500 < z.mean() < 8000) or 'canal' in (q['t'].get('water'), q['t'].get('waterway')): continue
        pinta.polygon([((a - m.x0) / 4, (b - m.z0) / 4) for a, b in q['p']], fill=1)
    a = np.asarray(lienzo).copy()
    # Aguas arriba del puente de Deltebre el río se queda en la foto.
    a[:int((-500 - m.z0) / 4), :int((PUENTE - m.x0) / 4)] &= np.indices(forma)[0][:int((-500 - m.z0) / 4), :int((PUENTE - m.x0) / 4)] < (-9500 - m.z0) / 4
    return a

def corrige(m, d, x0, z0, paso, r):
    """Cero en el mar y al menos 60 cm en tierra, con la costa dibujada."""
    a = mar(m, d)
    k = lambda v, o, n: np.clip(np.round((v - o) / 4).astype(int), 0, n - 1)
    f, c = k(z0 + paso * np.arange(r.shape[0]), m.z0, a.shape[0]), k(x0 + paso * np.arange(r.shape[1]), m.x0, a.shape[1])
    return np.where(a[f][:, c], 0, np.maximum(r, .6))

def general(m, d):
    r = np.load(d / 'relieve8.npy')
    r = corrige(m, d, m.x0, m.z0, 8, np.minimum(r, 2000))
    h = costa.orilla(r, 8)
    # Un vértice cada cuatro: se promedia antes para no dejar picos sueltos.
    s = np.where(r < .3, h, np.maximum(gaussian_filter(h, 1.3), np.minimum(h, 1.2)))[::4, ::4]
    texto = costa.vig2(m.x0, m.z0, 32, s)
    p = m.salida / 'relieve.bin'; p.write_bytes(base64.b64decode(texto))
    print(m.nombre, s.shape, 'agua', round(float((s <= 0).mean()), 3), p.stat().st_size // 1024, 'KB', 'cima', s.max())

def relieve2(m, d, t):
    """Relieve de 2 m de una tesela. El MDT02 tiene huecos a cero en algún cabo:
    ahí vale el de 5 m."""
    x, z = m.esquina(t)
    r = np.load(d / f'{t}-relieve.npy')
    g = np.load(d / 'relieve8.npy')
    i, j = (x - m.x0) // 8, (z - m.z0) // 8
    b = np.pad(np.minimum(g[j:j + 514, i:i + 514], 2000), ((0, 1), (0, 1)), 'edge')
    n = np.arange(r.shape[0]) / 4
    b = map_coordinates(b, np.meshgrid(n, n, indexing='ij'), order=1, mode='nearest')
    hueco = (b > 3) & (r < .5)
    if hueco.sum() < 300: return r
    w = gaussian_filter(binary_dilation(hueco, iterations=12).astype('f4'), 4)
    return np.where(hueco, b, r * (1 - w) + b * w)

def fino(m, d, t):
    x, z = m.esquina(t)
    r = corrige(m, d, x, z, 2, relieve2(m, d, t))
    agua = r < .3
    # Caja que abarca la orilla y 250 m más, dentro de la tesela.
    b = 128  # bloques de 256 m
    f, c = [], []
    for j in range(0, 2048, b):
        for i in range(0, 2048, b):
            q = agua[j:j + b, i:i + b]
            if q.any() and not q.all(): f.append(j // b); c.append(i // b)
    if not f: return
    caja = lambda v: (max(32, min(v) * 256 - 128), min(TESELA - 32, (max(v) + 1) * 256 + 128))
    (x0, x1), (z0, z1) = caja(c), caja(f)
    h = gaussian_filter(costa.orilla(r), 1.1)
    h = np.where(~agua & (h < .2), .2, h)
    s = h[z0 // 2:z1 // 2 + 1:4, x0 // 2:x1 // 2 + 1:4]
    print(t, s.shape, 'agua', round(float((s <= 0).mean()), 2), flush=True)
    return costa.vig2(x + x0, z + z0, 8, s)

if __name__ == '__main__':
    m, d = MAPAS[sys.argv[1]], pathlib.Path(sys.argv[2])
    if sys.argv[3] == 'general': general(m, d)
    else:
        l = [q for q in (fino(m, d, t) for t in sys.argv[4:]) if q]
        p = m.salida / 'finos.txt'; p.write_text('\n'.join(l))
        print(len(l), 'parches', p.stat().st_size // 1024, 'KB')
