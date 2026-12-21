"""Check public DEM terms and find photographic references, without packaging them."""
from html import unescape
import re
import subprocess
import urllib.request as net
import json
from concurrent.futures import ThreadPoolExecutor

def read(url):
    req = net.Request(url, headers={'User-Agent':'RiasSailingResearch/1.0 (github.com/victor-cordoba/rias-sailing)'})
    with net.urlopen(req, timeout=20) as r:
        return r.read(2500000)

def terms(url):
    try:
        data=read(url)
        if data[:4]==b'%PDF':
            txt=subprocess.check_output(['pdftotext','-','-'], input=data).decode()
            print(url, ' '.join(txt.split())[:12000])
        else:
            txt=unescape(data.decode(errors='ignore'))
            print(url, [s[:400] for s in re.findall(r'[^<>"\s]+',txt) if re.search(r'licen[cs]|\\.pdf',s,re.I)][:20])
            print(' '.join(re.sub('<[^>]+>',' ',txt).split())[:1800])
    except Exception as exc:
        print(url,exc)

def photos():
    ids='91810645|170053801|48695675|57490089|54101654|19257617|186230575|186230568|186230583|156108808|52986598|201448171|202056299|201781268|197256654'
    url='https://commons.wikimedia.org/w/api.php?action=query&pageids='+ids.replace('|','%7C')+'&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=640&format=json'
    try:
        for i,row in json.loads(read(url))['query']['pages'].items():
            f=row['imageinfo'][0]
            print('FOTO',i,row['title'],f.get('thumburl'),f.get('extmetadata',{}).get('LicenseShortName',{}).get('value'))
    except Exception as exc:
        print('Commons',exc)

with ThreadPoolExecutor(4) as pool:
    list(pool.map(terms,[
        'https://registry.opendata.aws/copernicus-dem/',
        'https://copernicus-dem-30m.s3.amazonaws.com/readme.html',
        'https://docs.sentinel-hub.com/api/latest/static/files/data/dem/resources/license/License-COPDEM-30.pdf',
        'https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM',
        'https://copernicus-dem-30m.s3.amazonaws.com/?delimiter=/&max-keys=10']))
photos()
