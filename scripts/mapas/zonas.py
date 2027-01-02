# Dibuja public/ajustes/zonas.svg, la costa de la pantalla de zonas.
#   python3 scripts/mapas/zonas.py ne_10m_land.geojson
# Costa de Natural Earth a 1:10.000.000, de dominio público. El encuadre es el
# de `frame` en src/arrival.ts: si cambia uno, cambia el otro.
import json,sys
L,R,T,B=-10.2,4.7,44.3,38.3
W,H=720,round(720*(T-B)/((R-L)*.755))
def clip(p):
    for ax,lim,s in((0,L-1,1),(0,R+1,-1),(1,B-1,1),(1,T+1,-1)):
        o=[]
        for i in range(len(p)):
            a,b=p[i-1],p[i];ia=s*(a[ax]-lim)>=0;ib=s*(b[ax]-lim)>=0
            if ia!=ib:
                t=(lim-a[ax])/(b[ax]-a[ax]);o.append((a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])))
            if ib:o.append(b)
        p=o
        if not p:return p
    return p
def dp(p,e):
    if len(p)<3:return p
    (ax,ay),(bx,by)=p[0],p[-1];d=((bx-ax)**2+(by-ay)**2)**.5
    m,k=0,0
    for i in range(1,len(p)-1):
        x,y=p[i];q=abs((bx-ax)*(ay-y)-(ax-x)*(by-ay))/d if d else ((x-ax)**2+(y-ay)**2)**.5
        if q>m:m,k=q,i
    return dp(p[:k+1],e)[:-1]+dp(p[k:],e) if m>e else [p[0],p[-1]]
d=''
for f in json.load(open(sys.argv[1]))['features']:
    g=f['geometry'];ps=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
    for poly in ps:
        p=clip([(c[0],c[1]) for c in poly[0]])
        if len(p)<4:continue
        q=[((x-L)/(R-L)*W,(T-y)/(T-B)*H) for x,y in p]
        h=len(q)//2;q=dp(q[:h+1],.7)[:-1]+dp(q[h:]+q[:1],.7)[:-1]
        if len(q)<4:continue
        d+='M'+' '.join('%g,%g'%(round(c[0],1),round(c[1],1)) for c in q)+'z'
open('public/ajustes/zonas.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><path fill="#eadfc0" stroke="#fff9df" stroke-width="2.5" stroke-linejoin="round" d="{d}"/></svg>\n')
print(W,H,len(d))
