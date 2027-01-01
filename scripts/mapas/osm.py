"""Edificios, muelles, escolleras y faros de OpenStreetMap para un mapa.

python osm.py mapa extracto.osm.pbf carpeta

Escribe osm.json con metros del juego. © colaboradores de OpenStreetMap,
ODbL 1.0: lo derivado se publica con la misma licencia en este repositorio."""
import json, pathlib, sys
import osmium
from comun import MAPAS

CLASES = ('building', 'man_made', 'seamark:type', 'leisure', 'natural', 'place')

def interesa(t):
    return ('building' in t or t.get('man_made') in ('pier', 'breakwater', 'groyne', 'lighthouse', 'quay', 'windmill', 'tower') or
            'seamark:type' in t or t.get('leisure') == 'marina' or t.get('natural') in ('coastline', 'beach', 'wood') or
            t.get('landuse') in ('forest', 'harbour') or t.get('place') in ('town', 'village', 'islet', 'island', 'hamlet', 'city') or
            t.get('historic') in ('castle', 'tower', 'citywalls') or t.get('barrier') == 'city_wall')

def leer(m, pbf):
    o, s, e, n = m.caja()
    dentro = lambda lon, lat: o <= lon <= e and s <= lat <= n
    salida = []
    fp = osmium.FileProcessor(pbf).with_locations().with_filter(osmium.filter.KeyFilter(
        'building', 'man_made', 'seamark:type', 'leisure', 'natural', 'landuse', 'place', 'historic', 'barrier'))
    for q in fp:
        t = q.tags
        if not interesa(t): continue
        if q.is_node():
            lon, lat = q.location.lon, q.location.lat
            if dentro(lon, lat): salida.append({'id': f'n{q.id}', 't': dict(t), 'p': [m.metros(lon, lat)]})
        elif q.is_way():
            p = [(a.lon, a.lat) for a in q.nodes if a.location.valid()]
            if p and any(dentro(*a) for a in p):
                salida.append({'id': f'w{q.id}', 't': dict(t), 'p': [m.metros(*a) for a in p]})
    return salida

if __name__ == '__main__':
    m = MAPAS[sys.argv[1]]
    l = leer(m, sys.argv[2])
    for q in l: q['p'] = [[round(x, 1), round(z, 1)] for x, z in q['p']]
    (pathlib.Path(sys.argv[3]) / 'osm.json').write_text(json.dumps(l, ensure_ascii=False))
    print(m.nombre, len(l))
