"""osm.json de uno o varios mapas desde un extracto de OpenStreetMap.

python extracto.py extracto.osm.pbf carpeta mapa [mapa...]   -> carpeta/<mapa>/osm.json

Lo mismo que brava.py hace con Overpass, sin sus límites: sirve donde hay cientos de
miles de casas. Junta los anillos de fuera de las relaciones y añade las vías del tren.
© colaboradores de OpenStreetMap, ODbL 1.0."""
import json, pathlib, sys
import osmium
from comun import MAPAS

def interesa(t):
    return ('building' in t or 'building:part' in t and 'height' in t or t.get('man_made') in ('pier', 'breakwater', 'groyne', 'lighthouse', 'quay', 'tower', 'chimney', 'storage_tank') or
            'seamark:type' in t or t.get('leisure') == 'marina' or t.get('natural') in ('coastline', 'beach', 'wood') or t.get('natural') == 'water' and t.get('water') not in ('canal', 'pool', 'basin', 'reservoir', 'wastewater') or
            t.get('landuse') in ('forest', 'harbour') or t.get('place') in ('town', 'village', 'suburb', 'city') or
            t.get('historic') in ('castle', 'tower', 'citywalls') or t.get('barrier') == 'city_wall' or t.get('railway') in ('rail', 'station', 'platform'))

def main(pbf, d, mapas):
    cajas = {m.nombre: m.caja() for m in mapas}; sal = {k: [] for k in cajas}; rel, faltan = [], {}
    for r in osmium.FileProcessor(pbf, osmium.osm.RELATION):
        t = dict(r.tags)
        if t.get('type') == 'multipolygon' and interesa(t):
            w = [q.ref for q in r.members if q.type == 'w' and q.role != 'inner']; rel.append((r.id, t, w)); faltan.update((i, None) for i in w)
    def toca(k, p):
        o, s, e, n = cajas[k]; return any(o <= a <= e and s <= b <= n for a, b in p)
    def pon(i, t, p):
        for m in mapas:
            if toca(m.nombre, p): sal[m.nombre].append({'id': i, 't': t, 'p': [[round(v, 1) for v in m.metros(*a)] for a in p]})
    for q in osmium.FileProcessor(pbf, osmium.osm.NODE | osmium.osm.WAY).with_locations().with_filter(osmium.filter.EmptyTagFilter().enable_for(osmium.osm.NODE)):
        if q.is_node():
            t = dict(q.tags)
            if interesa(t): pon(f'n{q.id}', t, [(q.location.lon, q.location.lat)])
        elif q.id in faltan or 'building' in q.tags or interesa(q.tags):
            p = [(a.lon, a.lat) for a in q.nodes if a.location.valid()]
            if q.id in faltan: faltan[q.id] = p
            if p and interesa(q.tags): pon(f'w{q.id}', dict(q.tags), p)
    from brava import anillos
    for i, t, w in rel:
        p = [faltan[k] for k in w if faltan[k]]
        for k, a in enumerate(anillos(p)): pon(f'r{i}' + (f'.{k}' if k else ''), t, a)
    for k, l in sal.items():
        (d / k).mkdir(parents=True, exist_ok=True); (d / k / 'osm.json').write_text(json.dumps(l, ensure_ascii=False)); print(k, len(l), 'elementos', sum('building' in q['t'] for q in l), 'casas', flush=True)

if __name__ == '__main__': main(sys.argv[1], pathlib.Path(sys.argv[2]), [MAPAS[k] for k in sys.argv[3:]])
