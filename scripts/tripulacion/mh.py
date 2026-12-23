import struct,json,gzip,numpy as np,functools
import os
# Carpeta con base.pack, targets.pack, proxies/ y textures/ (datos CC0 de MakeHuman)
A=os.environ.get('MAKEHUMAN','datos/')
TMP=os.environ.get('TRIPULACION_TMP','/tmp')
OUTPUT=os.environ.get('TRIPULACION_SALIDA') or os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/tripulacion/')
@functools.lru_cache(None)
def pack(p):
    b=gzip.open(A+p).read();n=struct.unpack_from('<I',b,4)[0];j=json.loads(b[8:8+n])
    o=8+n
    b=b[o:];o=0
    out={}
    for a in j['arrays']:
        t={'Uint8Array':'u1','Int8Array':'i1','Uint16Array':'<u2','Int16Array':'<i2','Uint32Array':'<u4','Int32Array':'<i4','Float32Array':'<f4'}[a['type']]
        out[a['name']]=np.frombuffer(b,t,a['length'],o+a['offset'])
    return j['meta'],out
def targets():
    m,a=pack('targets.pack');return m['targets'],a
def body(mix):
    m,a=pack('base.pack');v=a['positions'].reshape(-1,3).astype(float).copy()
    T,t=targets()
    for k,w in mix.items():
        s,c,sc=T[k];q=slice(s,s+c)
        d=np.stack([(t[x+'lo'][q].astype(np.uint16)|(t[x+'hi'][q].astype(np.uint16)<<8)).cumsum(dtype=np.uint16).astype(np.int16) for x in 'xyz'],1)*sc
        np.add.at(v,np.cumsum(t['idx'][q].astype(int)),d*w)
    return v
def proxy(name,v):
    m,a=pack('proxies/'+name+'.pack')
    return m,a
