"""Las zapatillas de MakeHuman son fotos: aquí se borran las marcas del fabricante."""
import numpy as np
from scipy import ndimage as nd
def unbranded(name,T):
    T=T.copy();yy,xx=np.mgrid[:T.shape[0],:T.shape[1]]
    def clone(x0,x1,y0,y1,dx,dy):
        m=nd.gaussian_filter(((xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1)).astype('f4'),2.5)[...,None]
        T[:]=T*(1-m)+np.roll(T,(-dy,-dx),(0,1))*m
    def fill(x0,x1,y0,y1,pick):
        s=np.s_[y0:y1,x0:x1];L=T[s];bad=nd.binary_dilation(pick(L),iterations=4);good=~bad
        w=nd.gaussian_filter(good.astype('f4'),9)+1e-4;soft=np.stack([nd.gaussian_filter(L[...,i]*good,9)/w for i in range(3)],-1)
        grain=np.random.default_rng(5).normal(0,.012,L.shape[:2])[...,None];m=nd.gaussian_filter(bad.astype('f4'),1.2)[...,None];T[s]=np.clip(L*(1-m)+(soft+grain)*m,0,1)
    if '06' in name:clone(466,542,808,850,0,40);clone(570,636,866,918,-196,0)
    if '05' in name:
        lum=lambda L:L.mean(-1)
        for b in((222,392,545,740),(596,800,548,690),(596,764,680,726)):fill(*b,lambda L:lum(L)<.42)
        fill(455,548,508,566,lambda L:L[...,1]-L[...,0]>.05);T[155:225,262:326]=np.median(T[225:245,262:326],(0,1))
    return T
