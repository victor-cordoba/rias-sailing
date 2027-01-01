"""Embarcaderos pequeños que OpenStreetMap no tiene, leídos en la ortofoto de 2023
del Institut Cartogràfic i Geogràfic de les Illes Balears (CC BY 4.0).

Los de piedra, sin escollera, están en src/levante-site.ts.

Uso: python3 embarcaderos.py    (después de obras.py; se puede repetir)"""
import json
from comun import MAPAS

NUEVOS = [
    ('pantalan', 2.2, 0, [16147.6, -11616, 16155.5, -11621.5]),
    ('pantalan', 1.8, 0, [-8030.5, 5862.5, -8024, 5854.5]),  # Es Jondal
]
f = MAPAS['eivissa'].salida / 'obras.json'
obras = json.loads(f.read_text())
nuevas = [{'c': c, 'f': 0, 'w': w, 'a': a, 'p': p} for c, w, a, p in NUEVOS]
obras = [o for o in obras if o not in nuevas] + nuevas
f.write_text(json.dumps(obras, separators=(',', ':')))
print(len(obras), 'obras')
