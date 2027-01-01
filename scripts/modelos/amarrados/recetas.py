"""Recetas de los barcos amarrados. Medidas en metros sobre el original ya
escalado a su eslora, con la proa hacia -Y y el punto más bajo en z=0;
`calado` es la altura de la flotación. En `repinta`, z=0 ya es el agua.

La máscara (canal rojo de la segunda textura) marca lo que el juego pinta de
un color distinto en cada barco; ahí la textura queda blanca."""
WHITE = (.78, .78, .75)
GLASS = ((.022, .032, .04), .08, 0, 0)
STEEL = ((.55, .57, .58), .3, .9, 0)


def tone(*names, blank=(), low=-.1, high=99, skip=None):
    """Deja en blanco y pintables los píxeles de esos tonos."""
    def f(np, c, ro, me, ma, p, n):
        r, g, b = c[..., 0], c[..., 1], c[..., 2]
        top, lum = c.max(-1), c @ np.array([.3, .55, .15], np.float32)
        test = dict(rojo=(r > 2.2*g) & (r > 2.2*b) & (r > .05), azul=(b > 1.7*r) & (b > 1.25*g) & (b > .06),
                    verde=(g > 1.35*r) & (g > 1.3*b) & (g > .02), amarillo=(r > 2.2*b) & (g > .45*r) & (r > .25), naranja=(r > 2*b) & (r > 1.3*g) & (r > .2),
                    blanco=(c.min(-1) > .3) & (np.abs(n[..., 2]) < .6))
        hit = np.zeros(r.shape, bool)
        for k in names: hit |= test[k]
        hit &= (p[..., 2] > low) & (p[..., 2] < high)
        if skip: hit &= ~skip(p)
        if hit.any() and 'blanco' not in names:
            k = np.clip(lum/max(np.median(lum[hit]), .01), .45, 1.25)*.74
            c = np.where(hit[..., None], k[..., None], c)
        for (x0, x1, y0, y1, z0, z1, dark) in blank:
            # Rótulos fuera: el costado de esa caja queda liso, del color medio.
            q = (p[..., 1] > y0) & (p[..., 1] < y1) & (p[..., 2] > z0) & (p[..., 2] < z1) & (np.abs(p[..., 0]) > x0) & (np.abs(p[..., 0]) < x1)
            if q.any():
                q &= np.abs(n[..., 2]) < .6
                c = np.where(q[..., None], np.median(c[q & (c.max(-1) > dark)], 0), c)
                ro, hit = np.where(q, np.median(ro[q]), ro), hit | q
        return c, ro, me, np.where(hit, 1., ma)
    return f


def outboards(np, c, ro, me, ma, p, n):
    aft = (p[..., 1] > 2.3) & (ma > .5)
    return np.where(aft[..., None], .045, c), ro, me, np.where(aft, 0, ma)


def workboat(np, c, ro, me, ma, p, n):
    """Mejillonero: casco pintable, puente blanco en lugar de amarillo."""
    c, ro, me, ma = tone('rojo')(np, c, ro, me, ma, p, n)
    house = (c[..., 0] > 1.9*c[..., 2]) & (c[..., 0] > .13) & (p[..., 2] > 1.1)
    k = np.clip(c[..., 0]/max(float(np.median(c[house][:, 0])) if house.any() else 1, .05), .5, 1.2)*.68
    return np.where(house[..., None], k[..., None]*np.array([1, .99, .95], np.float32), c), ro, me, ma


def liner(np, c, ro, me, ma, p, n):
    """Ferri sin los rótulos de su naviera: costado blanco y chimenea lisa."""
    y, z, lum = p[..., 1], p[..., 2], c.max(-1)
    text = (np.abs(p[..., 0]) > 9) & (y > 14) & (y < 40) & (z > 5) & (z < 15) & (c[..., 2] > 1.25*c[..., 0])
    c = np.where(text[..., None], np.array(WHITE, np.float32), c)
    funnel = (y > 8) & (y < 40) & (z > 21) & (z < 33) & (np.abs(n[..., 2]) < .6)
    c, ro, me, ma = tone('azul')(np, c, ro, me, ma, p, n)
    return np.where(funnel[..., None], .7, c), ro, me, np.where(funnel, 1., ma)


def box(lo, hi): return lambda a, b, n: all(a[k] > lo[k] and b[k] < hi[k] for k in range(3))


RECETAS = {
    # Veleros, sin velas y con el aparejo de amarre hecho en hornear.py.
    'velero': dict(src=72, proa='-y', eslora=11.2, calado=1.5, tris=5200, medio=850,
                   isla=lambda a, b, n: n < 600 and (b[2] > 4.2 or b[2]-a[2] > 2),
                   repinta=tone('blanco', low=.05, high=1.0),
                   aparejo=dict(palo=-.6, cubierta=1.55, tope=15.2, proa=-5.3, popa=3.9, manga=1.6, botavara=2.65, pie=1.75)),
    'velero-regata': dict(src=259, proa='+x', eslora=9.6, calado=1.0, tris=6500, medio=900,
                          isla=lambda a, b, n: b[2] > 3.2 or (b[2]-a[2] > 1.9 and n < 2000), repinta=tone('azul'),
                          aparejo=dict(palo=-1.3, cubierta=1.3, tope=12.9, proa=-4.55, popa=2.8, manga=1.3, botavara=2.15, pie=1.05, banda=1)),
    'catamaran': dict(src=403, proa='-x', eslora=12.6, calado=.75, tris=9000, medio=1300, cuadernas=15,
                      fuera=['Object_(38|39|36|47|40|45|46|43|44)_'],
                      pieza=lambda o, m: 'banco' if 'Object_37_' in o.name else 'casa' if 'Object_35_' in o.name else 'casco',
                      pintura=dict(casco=(WHITE, .35, 0, 0), casa=(WHITE, .4, 0, 0), banco=((.45, .47, .48), .7, 0, 0), red=((.13, .14, .15), .9, 0, 0)),
                      planchas=dict(red=[[(s*.35, -4.5, 1.17), (s*1.75, -4.5, 1.17), (s*1.75, -2.15, 1.17), (s*.35, -2.15, 1.17)] for s in (-1, 1)]),
                      aparejo=dict(palo=-1.25, cubierta=2.0, tope=17.0, proa=-4.55, popa=3.9, manga=2.7, botavara=2.95, pie=1.35)),
    # Recreo a motor.
    'motora': dict(src=214, proa='-x', eslora=14.5, calado=.8, tris=9000, medio=1300, fuera=['Water', '^Cylinder_Material_0', 'BezierCurve'],
                   color={'WHite': (WHITE, .25, 0, 0), 'Couch|006|^material$': ((.6, .57, .5), .8, 0, 0), 'BlackGlass|^Black$': GLASS, 'Metal': STEEL, 'Matte': ((.03, .03, .035), .6, 0, 0)},
                   repinta=tone('blanco', low=.05, high=1.25)),
    'lancha-clasica': dict(src=143, proa='+y', eslora=12, calado=1.15, tris=9000, medio=2000,
                           color={'blinn2': ((.74, .74, .74), .18, 0, 1), 'vetri': GLASS, 'inox': STEEL, '^material|vtr_cab|lambert|lucina': (WHITE, .25, 0, 0), 'grigio': ((.33, .33, .34), .5, 0, 0),
                                  'teak': ((.5, .33, .18), .7, 0, 0), 'mogano': ((.2, .08, .03), .3, 0, 0), 'chiglia': ((.05, .05, .06), .6, 0, 0), 'nero': ((.03, .03, .03), .5, 0, 0), 'striscia': (WHITE, .3, 0, 0)}),
    'lancha-rapida': dict(src=20, proa='-x', eslora=9.6, calado=.62, tris=8500, medio=1700, fuera=['wire'],
                          color={'^04': ((.74, .74, .74), .2, 0, 1), '^02': (WHITE, .25, 0, 0), 'white_leather': ((.62, .58, .5), .75, 0, 0), 'chrome': STEEL, 'glass': GLASS, '^09|^11|_16': ((.05, .05, .055), .5, 0, 0), '_12': ((.45, .29, .15), .7, 0, 0)}),
    'lancha-consola': dict(src=186, proa='-y', eslora=6.2, calado=1.08, piso=.16, tris=6500, medio=1100, lado=512,
                           color={'white': (WHITE, .3, 0, 0), 'black': ((.025, .027, .03), .35, 0, 0), 'silver': STEEL}, repinta=tone('blanco', low=.05, high=.62)),
    'lancha-cabina': dict(src=331, proa='-y', eslora=5.9, calado=.95, tris=8000, medio=1600, color={'Glass': GLASS}, repinta=tone('amarillo')),
    'semirrigida': dict(src=85, proa='+y', eslora=6.6, calado=.5, tris=8000, medio=1200, lado=512, piso=.16, fuera=['edge_color'], repinta=outboards,
                        color={'NEUTRE': ((.7, .7, .7), .6, 0, 1), 'boudin|couleur': ((.7, .7, .7), .6, 0, 1), 'Verre': GLASS, 'Blanc|Gris_clair': (WHITE, .3, 0, 0), 'noir|Noir|Ecran|fonc': ((.03, .03, .033), .6, 0, 0), '^Zodiac_Gris$': ((.2, .2, .21), .7, 0, 0)}),
    # Pesca y trabajo.
    'pesquero-bajura': dict(src=14, proa='-y', eslora=8.2, calado=1.05, tris=8000, medio=1400,
                            repinta=tone('blanco', low=.1, high=1.3, blank=[(0, 9, -3.9, -1.9, .3, 1.02, .3)])),
    'pesquero-rojo': dict(src=248, proa='+x', eslora=9.6, calado=.9, tris=8000, medio=1400, fuera=['Water'], repinta=tone('rojo')),
    'pesquero-azul': dict(src=160, proa='-x', eslora=11, calado=1.5, tris=8500, medio=1500, repinta=tone('azul')),
    'pesquero-blanco': dict(src=64, proa='+x', eslora=12.5, calado=1., tris=8500, medio=1500, isla=box((-1, -9, -1), (1, -5.05, 1.9)), repinta=tone('rojo')),
    'arrastrero': dict(src=133, proa='+x', eslora=24, calado=2.9, tris=6000, medio=1500, repinta=tone('azul', high=2.2)),
    'bateeiro': dict(src=82, proa='-x', eslora=16, calado=.55, tris=9500, medio=2200, escala=(1, 1, .8), piso=.45, repinta=workboat),
    'remolcador': dict(src=141, proa='+y', eslora=28, calado=4.2, tris=9000, medio=1600, repinta=tone('rojo')),
    # Auxiliares y pasaje.
    'chalana': dict(src=113, proa='+x', eslora=4.2, calado=.16, piso=.13, tris=2860, medio=700, lado=512, repinta=tone('verde')),
    'bote': dict(src=51, proa='+x', eslora=6.8, calado=.5, piso=.14, tris=7500, medio=2400, repinta=tone('azul')),
    'pasaje': dict(src=322, proa='-y', eslora=14, calado=.85, tris=8000, medio=1300, escala=(1.1, 1, .82), fuera=['stickers', 'Dashh'],
                   color={'RARCC|^white': (WHITE, .35, 0, 0), 'Orange': ((.74, .74, .74), .35, 0, 1), 'Metal': STEEL}),
    'ferry': dict(src=150, proa='+y', eslora=150, calado=5, tris=12000, medio=2600, repinta=liner),
    'yate': dict(src=18, proa='-y', eslora=28, calado=1.9, tris=8534, medio=1700),
}
