"""Casas de Calella, Llafranc, Tamariu, Sa Tuna, Aiguablava, s'Alguer, Sa Riera,
La Fosca y Palamós, una a una, con el método de frontera_pueblos.py.

node --experimental-strip-types frontera_suelo.mjs carpeta brava
python brava_pueblos.py carpeta [casas] [copas]

Lee osm-e*.json (brava.py, ODbL 1.0). Alturas: LiDAR del ICGC, CC BY 4.0. Colores:
los de cada pueblo en fotografías de Wikimedia Commons, repartidos."""
import json, pathlib, sys
import frontera_pueblos as f
from brava import TESELAS
from comun import MAPAS

d = pathlib.Path(sys.argv[1]); f.m = m = MAPAS['brava']; f.LISTAS = TESELAS
f.CAJAS = json.loads((pathlib.Path(__file__).parent / 'brava-cajas.json').read_text())
# Lo que se levanta aparte en src/brava-sitios.ts: iglesia y arcos de Calella, castillo, Parador, Santa Maria y faro.
f.APARTE = [(802.6, 2705.6, 9), (3500, -2232, 38), (-3924, 7455, 17)]
blanco = [0xf4f1e9, 0xf7f4ee, 0xf1ece0, 0xf5f2ea, 0xefe8d9, 0xf6f3ec, 0xefe4cd, 0xf3efe5]
f.PINTURA = {k: blanco for k in f.CAJAS} | {
    'calella': [*blanco, *blanco[:4], 0xe9d9ae, 0xe6d3a2, 0xd9a866, 0xdcb49a],
    'tuna': [0xd6b88e, 0xf1ece0, 0xdcbfa2, 0xf4f1e9, 0xc9a184, 0xf1ece0, 0xefe4cd, 0xf4f1e9],
    'alguer': [*blanco, 0xefe2c0],
    'riera': [0xf4f1e9, 0xf1ece0, 0xe9d8b8, 0xf5f2ea, 0xe2c9a0],
    'palamos': [0xefe6d2, 0xf3efe5, 0xe6d3b0, 0xe2c79c, 0xf1ece0, 0xdfc3a4, 0xe9ddc6, 0xd9b48c]}
# Barracas de pescadores de una o dos plantas, bajo las copas.
f.TOPES = {'alguer': 5}
f.VISTAS = {k: {} for k in f.CAJAS}
if __name__ == '__main__':
    osm = [q for p in sorted(d.glob('osm-e*.json')) for q in json.loads(p.read_text())['elements']]
    osm = list({(q['type'], q['id']): q for q in osm}.values())
    for que in sys.argv[2:] or ['casas', 'copas']:
        if que == 'copas': f.vias = lambda _: []; f.copas(osm, 'pueblos.json'); continue
        s = m.salida / 'pueblos.json'; s.write_text(json.dumps({k: f.pueblo(k, osm) for k in f.CAJAS}, separators=(',', ':'))); print(s.stat().st_size // 1024, 'KB')
