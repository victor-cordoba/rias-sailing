"""Plantas de casas: limpia el contorno y corta las que hacen ele o u."""
import math
from shapely.geometry import LineString, Point
from shapely.geometry.polygon import orient
from shapely.ops import split

def limpia(p):
    p = p.simplify(.25)
    return orient(p, -1.0) if p.geom_type == 'Polygon' else None
def parte(p, n=0):
    """Una planta en ele o en u se corta por sus rincones."""
    if n > 5 or p.area < 90 or p.area / p.convex_hull.area > .87: return [p]
    q = list(orient(p, 1.0).exterior.coords)[:-1]; k = len(q); mejor = None
    for i in range(k):
        a, b, c = q[i - 1], q[i], q[(i + 1) % k]
        if (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) >= -1e-6: continue
        for o in (a, c):
            l = math.hypot(b[0] - o[0], b[1] - o[1])
            if l < .5: continue
            u = ((b[0] - o[0]) / l, (b[1] - o[1]) / l)
            corte = LineString([(b[0] - u[0] * .01, b[1] - u[1] * .01), (b[0] + u[0] * 200, b[1] + u[1] * 200)]).intersection(p)
            if corte.is_empty: continue
            if corte.geom_type != 'LineString': corte = min(corte.geoms, key=lambda g: g.distance(Point(b)))
            if corte.geom_type != 'LineString': continue
            s, t = corte.coords[0], corte.coords[-1]
            corte = LineString([(s[0] - u[0] * .1, s[1] - u[1] * .1), (t[0] + u[0] * .1, t[1] + u[1] * .1)])
            t = [g for g in split(p, corte).geoms if g.geom_type == 'Polygon']
            if len(t) < 2 or min(g.area for g in t) < 14: continue
            v = sum(g.area ** 2 / g.convex_hull.area for g in t) / p.area - corte.length * .002
            if not mejor or v > mejor[0]: mejor = v, t
    return [r for g in mejor[1] for r in parte(g, n + 1)] if mejor else [p]
