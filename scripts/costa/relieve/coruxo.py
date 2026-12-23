"""Arbolado de Coruxo en celdas de 16 m, leído en la foto de 2023.

python coruxo.py recortes   (teselas 4-4 y 4-5 de fuentes.py)
T, copas en más de media celda. t, copas sueltas."""
import pathlib, re, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

RAIZ = pathlib.Path(__file__).resolve().parents[3]
datos = pathlib.Path(sys.argv[1])
f = RAIZ / 'src/coruxo-index.ts'
filas = re.findall(r"^\s*'([.rtT]*)'", f.read_text(), re.M)
O, N, P, ancho, alto = -5600, 4592, 16, len(filas[0]), len(filas)
foto = np.vstack([np.asarray(Image.open(datos / f'{t}-foto.jpg'))[:4096, :4096] for t in ('4-4', '4-5')]).astype('f4')
s = np.dstack([gaussian_filter(foto[..., k], 1.5) for k in range(3)])
copa = (s[..., 1] > s[..., 0] + 3) & (s.mean(2) < 92)
salida = []
resto = f.read_text(); resto = resto[resto.index('export const lagoon'):]
for j in range(alto):
    z = N + P * j - 1536
    fila = ''
    for i in range(ancho):
        x = O + P * i + 5632
        m = copa[max(0, z - 8):z + 8, max(0, x - 8):x + 8]
        p = m.mean() if m.size else 0
        fila += 'T' if p > .5 else 't' if p > .22 else '.'
    salida.append(fila)
print(ancho, alto, {c: ''.join(salida).count(c) for c in 'Tt.'})
f.write_text('// Generado por scripts/costa/relieve/coruxo.py desde la ortofoto PNOA 2023.\n// © Instituto de Estudos do Territorio. Xunta de Galicia. Solo indica copas.\n'
             f'export const plots={{west:{O},north:{N},step:{P},rows:[\n' + ''.join(f"  '{r}',\n" for r in salida) + ']}\n' + resto)
