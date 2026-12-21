"""Check public DEM terms and find photographic references, without packaging them."""
from html import unescape
import re
import base64
import urllib.request as net
import json


def read(url):
    req = net.Request(url, headers={'User-Agent':'RiasSailingResearch/1.0 (github.com/victor-cordoba/rias-sailing)'})
    with net.urlopen(req, timeout=20) as r:
        return r.read(2500000)

def photos():
    ids='156108808|201448171|57490089|48695675|19257617|186230568|52986598'
    url='https://commons.wikimedia.org/w/api.php?action=query&pageids='+ids.replace('|','%7C')+'&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=640&format=json'
    try:
        for i,row in json.loads(read(url))['query']['pages'].items():
            f=row['imageinfo'][0]
            try:
                thumb=read(f['thumburl'])
                if thumb[:2]==b'\xff\xd8' and len(thumb)<210000:
                    data=base64.b64encode(thumb).decode()
                    for j in range(0,len(data),1500):
                        print('REFERENCIA',i,data[j:j+1500])
            except Exception as error:
                print('Thumbnail',i,error)
            print('FOTO',i,row['title'],f.get('thumburl'),f.get('extmetadata',{}).get('LicenseShortName',{}).get('value'))
    except Exception as exc:
        print('Commons',exc)

photos()
