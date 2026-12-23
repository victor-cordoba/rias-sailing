"""Shirt collar and inflatable lifejacket, grown over the simulated garments."""
from pirata import *
def camp_collar(p,jk):
    """Flat open collar that lies on the shoulders, with its two points."""
    neck=p.h('neck01')[2]
    def ok(v):
        x,y,z=abs(v[0]),v[1],v[2]
        if y>=-.005:return z>neck-.030-.10*max(0,y-.02) and x<.115
        t=(z-(neck-.100))/.105 # the point falls outwards over the chest
        return t>0 and x<.036+.075*min(1,t*1.25)
    return panel(jk,'lapel',ok,.0050,rim=.004,hem=.0032,smooth=6)
def lifejacket(p,jk):
    """Black automatic jacket: a yoke round the neck, two lobes and a belt."""
    hip=p.h('upperleg01.L')[2];neck=p.h('neck01')[2]
    def lobe(v):
        x,y,z=abs(v[0]),v[1],v[2]
        if y<.0:
            if z<hip+.150 or z>neck+.030:return False
            c=.070+.012*float(smooth01(neck-.20,neck-.02,z));w=.036+.010*float(smooth01(neck-.10,hip+.20,z))
            return abs(x-c)<w
        return z>neck-.085 and z<neck+.030 and x<.108
    L=panel(jk,'vest',lobe,lambda v:.021 if v[1]<0 else .016,rim=.020,hem=.004,smooth=26)
    def web(v):
        x,y,z=abs(v[0]),v[1],v[2]
        belt=abs(z-(hip+.175))<.026
        back=y>.02 and x<.030 and hip+.17<z<neck-.05
        return (belt or back) and x<.235
    return L,panel(jk,'web',web,.0075,rim=.003,hem=.0055,smooth=30)
def dress_up(id,p,parts):
    jk=parts['jacket']
    if p.P.get('prenda')=='hippie':parts['lapel']=camp_collar(p,jk)
    if id in('gabi','patoso'):parts['vest'],parts['web']=lifejacket(p,jk)
