"""Fondo de un mapa para el color del agua y la quilla.

python fondo.py mapa carpeta

Mismos canales que public/geodata/fondo.webp, 16 m por píxel: R, raíz de la
profundidad / 40 m. G, arena. B, distancia a la orilla + 128, hacia el mar.
Lejos de tierra manda EMODnet (CC BY 4.0); junto a la orilla, un perfil
estimado. La arena sale de las playas de OpenStreetMap y de lo claro que se ve
el fondo en la ortofoto. No es una sonda ni sirve para navegar."""
import json, pathlib, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from comun import MAPAS
from relieve import mar

m, d = MAPAS[sys.argv[1]], pathlib.Path(sys.argv[2])
W, H = m.ancho // 8, m.fondo // 8
agua = mar(m, d)[:2 * H, :2 * W].reshape(H, 2, W, 2).mean((1, 3))
seco = agua < .5
orilla = 8 * (nd.distance_transform_edt(~seco) - nd.distance_transform_edt(seco)) - np.where(seco, -4, 4)
orilla = nd.gaussian_filter(orilla, 1.1).astype('f4')

im = Image.open(d / 'emodnet.tif'); g = im.tag_v2[34264]; dem = np.array(im)
hay = dem < -.4
cerca = nd.distance_transform_edt(~hay, return_distances=False, return_indices=True)
dem = nd.gaussian_filter(-dem[tuple(cerca)], .7)
x, z = m.x0 + 8 * np.arange(W) + 4, m.z0 + 8 * np.arange(H) + 4
lon, lat = m.grados(x, z)
hondo = nd.map_coordinates(dem, np.meshgrid((lat - g[7]) / g[5] - .5, (lon - g[3]) / g[0] - .5, indexing='ij'), order=1, mode='nearest').astype('f4')

# Playas dibujadas, hacia el agua desde su arena.
lienzo = Image.new('L', (W, H)); pinta = ImageDraw.Draw(lienzo)
for q in json.loads((d / 'osm.json').read_text()):
    if q['t'].get('natural') == 'beach' and len(q['p']) > 2 and q['t'].get('surface') not in ('pebbles', 'rock', 'shingle', 'stone'):
        pinta.polygon([((a - m.x0) / 8, (b - m.z0) / 8) for a, b in q['p']], fill=255, outline=255)
playa = nd.binary_dilation(np.asarray(lienzo) > 0, iterations=2)
borde = seco & (orilla > -45)
i = nd.distance_transform_edt(~borde, return_distances=False, return_indices=True)
arena = nd.gaussian_filter((playa & borde)[tuple(i)].astype('f4'), 4) * np.clip(1.7 - orilla / 260, 0, 1)

# Lo que enseña la foto a través del agua clara: arena turquesa frente a la
# posidonia y la roca, oscuras. Se compara con el agua honda de alrededor.
foto = np.asarray(Image.open(d / 'general.png').resize((W, H), Image.BILINEAR)).astype('f4')
claro = (foto[..., 1] + foto[..., 2]) / 2
vale = ~seco & (orilla > 20) & (claro > 12) & ~nd.binary_dilation(foto.min(2) > 225, iterations=3) & ~nd.binary_dilation(foto.max(2) < 4, iterations=3)
lejos = vale & (orilla > 350) & (orilla < 1500)
media = nd.gaussian_filter(np.where(lejos, claro, 0), 60) / np.maximum(nd.gaussian_filter(lejos.astype('f4'), 60), 1e-3)
brillo = np.where(vale & (media > 5), np.clip((claro - media - 9) / 30, 0, 1), 0)
i = nd.distance_transform_edt(~vale, return_distances=False, return_indices=True)
brillo = nd.gaussian_filter(brillo[tuple(i)], 1.5) * np.clip(1.4 - orilla / 900, 0, 1)
arena = np.clip(np.maximum(np.maximum(arena * .85, brillo), np.clip((orilla - 400) / 600, 0, 1) * .35), 0, 1)

lejos = np.maximum(orilla, 0)
suave, recio = .028 * lejos, .2 * np.minimum(lejos, 30) + .07 * lejos
perfil = recio + (suave - recio) * arena
t = np.clip((lejos - 60) / 260, 0, 1); t = t * t * (3 - 2 * t)
prof = np.maximum(perfil * (1 - t) + np.maximum(hondo, 1.6) * t, 0)
mitad = lambda a: a.reshape(H // 2, 2, W // 2, 2).mean((1, 3))
sal = np.stack([255 * np.sqrt(np.clip(mitad(prof) / 40, 0, 1)), 255 * mitad(arena), np.clip(mitad(orilla) + 128, 0, 255)], -1)
f = Image.fromarray(np.round(sal).astype('u1'))
f.save(m.salida / 'fondo.webp', lossless=True, method=6)
f.save(d / 'fondo.png')
print(m.nombre, f.size, (m.salida / 'fondo.webp').stat().st_size // 1024, 'KB')
