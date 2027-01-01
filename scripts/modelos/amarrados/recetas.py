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


def cargo(np, c, ro, me, ma, p, n):
    """Portacontenedores: casco pintable, puente blanco y cajas con colores gastados."""
    z, y, side = p[..., 2], p[..., 1], np.abs(n[..., 2]) < .6
    grey = c @ np.array([.3, .55, .15], np.float32)
    vivid = (c.max(-1)-c.min(-1) > .25) & (z > 4.2)
    c = np.where(vivid[..., None], (c*.55+grey[..., None]*.45)*np.array([.8, .76, .74], np.float32)+.015, c)
    c = np.where((side & (z < .75))[..., None], grey[..., None]*np.array([.38, .07, .05], np.float32), c)
    edge = (np.abs(p[..., 0]) > 6.4) | (y < -50) | (y > 57) | ((y < -36) & (np.abs(p[..., 0]) > 3))
    hull = side & (z >= .75) & (z < np.where(y < -36, 18, 8.6)) & edge & (c.min(-1) > .06) & ~vivid
    house = (y > 28) & (z > 8.2) & ~vivid & (c.min(-1) > .12)
    c = np.where(house[..., None], c*1.35, c)
    return np.where(hull[..., None], np.clip(c, .3, .74), c), np.maximum(ro, .55), np.where(vivid | hull, 0, me), np.where(hull, 1., ma)


def steamer(np, c, ro, me, ma, p, n):
    """Mercante: el naranja de casco y cubierta pasa a ser la pintura del juego."""
    c, ro, me, ma = tone('rojo', low=.4)(np, c, ro, me, ma, p, n)
    return c, np.where(ma > .5, np.maximum(ro, .5), ro), np.where(ma > .5, 0, me), ma


def cruise(np, c, ro, me, ma, p, n):
    """Ferri de 84 m: casco pintable y ventanas pintadas donde las mallas eran de milímetros."""
    x, y, z, side = np.abs(p[..., 0]), p[..., 1], p[..., 2], np.abs(n[..., 2]) < .5
    name = side & (y > 25) & (y < 34) & (z > 6.6) & (z < 10)
    c = np.where(name[..., None], np.array(WHITE, np.float32), c)
    white = c.min(-1) > .3
    pane = np.zeros(z.shape, bool)
    for z0, z1, y0, y1, step, wide in ((2.75, 3.15, -30, 36, 1.9, .42), (4.5, 5.15, -31, -27, 1.5, 1.05), (4.5, 5.15, -17, 34, 1.5, 1.05), (5.75, 6.35, -30, -13, 1.5, 1.05)):
        pane |= (z > z0) & (z < z1) & (y > y0) & (y < y1) & ((y-y0) % step < wide)
    pane &= side & white & (x > 2)
    c = np.where(pane[..., None], np.array([.03, .045, .055], np.float32), c)
    return c, np.where(pane, .12, ro), me, np.where(pane, 0, ma)


def plain(image, np):
    """Contenedores sin el rótulo: lo blanco toma el color de su caja."""
    w, h = image.size
    if not image.name.startswith('Image_0'): return
    a = np.empty(w*h*4, np.float32); image.pixels.foreach_get(a); a = a.reshape(h, w, 4)
    for x0, x1, y0, y1 in ((.615, .82, .15, .3), (.86, 1, .175, .3), (.54, .7, .02, .15), (.735, .88, .0, .155)):
        q = a[int(y0*h):int(y1*h), int(x0*w):int(x1*w), :3]
        v = q.reshape(-1, 3); s = v.max(1)-v.min(1)
        if (s > .4).sum() < 50: continue
        base = np.median(v[s > .4], 0)
        v[(v.min(1) > .25) & (np.abs(v-base).sum(1) > .35)] = base
        q[:] = v.reshape(q.shape)
    image.pixels.foreach_set(a.ravel()); image.update()


def box(lo, hi): return lambda a, b, n: all(a[k] > lo[k] and b[k] < hi[k] for k in range(3))


def shuttle(np, c, ro, me, ma, p, n):
    """Catamarán de pasaje: fuera los dibujos y las letras del original. Costado
    blanco con una banda de color por barco, ventanas corridas y cubiertas grises."""
    x, y, z = np.abs(p[..., 0])/1.12, p[..., 1], (p[..., 2]+.85)/1.1
    up, lum, sat = np.abs(n[..., 2]), c.mean(-1), c.max(-1)-c.min(-1)
    put = lambda q, v: np.where(q[..., None], np.array(v, np.float32), c)
    ro, me, ma = np.clip(ro, .35, .9), me*0, ma*0
    # Lo que tiene color pasa a blanco; lo demás se queda en su gris.
    c = np.where(((sat > .12) & (lum > .1))[..., None], np.array(WHITE, np.float32), lum[..., None]*np.array([.98, 1, 1.02], np.float32))
    dark = lum < .13
    bridge = (z > 4.12+.4*np.clip((y+4)/3, 0, 1)) & (z < 5.15) & (y > -5.5) & (y < 1.6+(z-4.5)*1.8) & (up < .6)
    c = put((z > 3.45) & (z < 5.4) & (y < 5.2) & ~bridge, WHITE)
    deck = (up > .7) & (z > 3.6) & (z < 4.75) & (y > 1.3) & (y < 10) & (x < 2.55)
    c, ro = put(deck, (.13, .15, .16)), np.where(deck, .8, ro)
    c = put((z > 3.6) & (z < 4.75) & (y > 5) & ~deck & ((x > 2.55) | (y > 10)), WHITE)
    fore = (up > .35) & (z > 1.1) & (z < 3) & (y < -7.4) & (x < 2.95)
    c, ro = put(fore, (.17, .19, .2)), np.where(fore, .8, ro)
    step = (y > 10.3) & (z < 3) & (z > 1)
    c, ro = put(step, (.5, .52, .53)), np.where(step, .7, ro)
    c, ro = put(bridge, (.018, .028, .036)), np.where(bridge, .08, ro)
    c = put((x > 3.5) & (z > 2.2) & (z < 2.8) & (y < 10.3), WHITE)
    band = (z > 2.5) & (z < 3.5) & (x > 3.15) & (x < 3.56) & (y > -7.7+(z-2.5)*.9) & (y < 5.2) & (up < .6)
    post = np.abs((y+7.7)/1.43 % 1-.5) > .472
    edge = (z < 2.62) | (z > 3.4)
    c, ro = put(band, (.02, .032, .042)), np.where(band, .08, ro)
    c, ro = put(band & (post | edge), (.05, .055, .06)), np.where(band & (post | edge), .5, ro)
    out = n[..., 0]*np.sign(p[..., 0])
    tunnel = (x > 2.2) & (z < 2.45) & (up < .8) & (out < -.1) & (y < 10.3)
    c, ro = put(tunnel, WHITE), np.where(tunnel, .4, ro)
    side = (x > 2.9) & (z < 2.5) & (up < .93) & (y < 11.7) & ~tunnel
    c, ro = put(side, WHITE), np.where(side, .3, ro)
    t = np.clip((y-3)/9, 0, 1)
    top = 1.42+1.1*t*t*(3-2*t)
    hue = side & (z < top)
    c, ma = put(hue, (.74, .74, .74)), np.where(hue, 1., 0)
    line = side & (z > top+.1) & (z < top+.17)
    c, ma = put(line, (.74, .74, .74)), np.where(line, 1., ma)
    boot = z < .9
    return put(boot, (.022, .026, .032)), np.where(boot, .6, ro), me, np.where(boot, 0, ma)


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
    # Mercantes y pasaje grande.
    'mercante': dict(src='b7c97d', proa='+x', eslora=110, calado=7.5, tris=11000, medio=2000, lado=512, repinta=steamer),
    'portacontenedores': dict(src='6362d3', proa='-x', eslora=120, calado=11, tris=11000, medio=2000, lado=640, escala=(.95, 1, 1), imagen=plain, repinta=cargo,
                              isla=lambda a, b, n: max(b[k]-a[k] for k in range(3)) < 1.2, reparto=lambda m: 2.6 if m > 20 else 1 if m > 4 else .35),
    'ferry-rapido': dict(src='9b047b', fuera=['Color_M08_1$'], proa='+y', eslora=84, calado=2.2, tris=14000, medio=2000, lado=640, isla=lambda a, b, n: b[0] > 7.3 or a[0] < -7.3 or max(b[k]-a[k] for k in range(3)) < 1.7,
                         color={'.': (WHITE, .35, 0, 0), 'Hull_submerged': ((.25, .04, .03), .7, 0, 0), 'hull__blue': ((.02, .07, .2), .4, 0, 0), 'Glass|M08|M09|Black|DSC_': GLASS,
                                'Wood|Teak|decking|Bamboo|Tan|Limestone': ((.36, .24, .13), .75, 0, 0), 'M05|M06|M07|DimGray|metal_plates': ((.3, .31, .32), .5, 0, 0),
                                'Pool': ((.05, .22, .32), .3, 0, 0), 'I08$': ((.74, .74, .74), .35, 0, 1), 'B06|D01|Yellow|C01|C08': ((.72, .2, .03), .5, 0, 0)}, repinta=cruise),
    'catamaran-pasaje': dict(src='1325955e', proa='-y', eslora=26, calado=.85, escala=(1.12, 1, 1.1), tris=16000, medio=2400, cuadernas=17, lado=2048, liso=40, repinta=shuttle),
    'yate-grande': dict(src='de831d', proa='+x', eslora=62, calado=2.75, tris=9000, medio=1400, lado=512, fuera=['^material$', 'Sea2'],
                        color={'White': (WHITE, .2, 0, 0), 'Glass': GLASS, 'Grey': ((.06, .065, .07), .4, 0, 0)}),
}
