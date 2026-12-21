"""Public publisher pages, media links and user reviews for the design study."""
import json
from concurrent.futures import ThreadPoolExecutor
from html import unescape
import re
from urllib.request import Request,urlopen

def clean(s):
    s=re.sub('<(script|style).*?</\\1>',' ',s,flags=re.DOTALL)
    return ' '.join(unescape(re.sub('<[^>]*>',' ',s)).split())

def inspect(url):
    try:
        req=Request(url,headers={'User-Agent':'RiasSailingResearch/1.0 (github.com/victor-cordoba/rias-sailing)'})
        with urlopen(req,timeout=15) as resp:
            data=resp.read(4500000)
            raw=data.decode('utf8','replace')
        if raw[:4]=='%PDF':
            import subprocess
            return (url,subprocess.check_output(['pdftotext','-','-'],input=data).decode('utf8','ignore')[:2500])
        if 'appreviews' in url:
            obj=json.loads(raw)
            return (url, obj.get('query_summary'), [(r.get('recommendationid'),r['voted_up'],clean(r['review'])[:950]) for r in obj.get('reviews',[])][:10])
        if 'appdetails' in url:
            obj=next(iter(json.loads(raw).values()))['data']
            return (url,obj['name'],clean(obj['detailed_description'])[:6500],[s['path_full'] for s in obj.get('screenshots',[])[:4]],[v['name'] for v in obj.get('movies',[])])
        links=list(dict.fromkeys(s for s in re.findall(r"""(?:href|onclick)=["']([^'"]+)['"]""",raw) if re.search('manual|video|youtube|feature|pdf|tutorial|learn|forum|simulation|physics|guide|doc|weather|tide|support|sail|menu',s,re.I)))
        return (url,clean(raw)[:6200],links[:35])
    except Exception as error:
        return (url,str(error))

urls=['https://sailaway.world/','https://store.steampowered.com/manual/2631870/', 'https://sailaway.world/documentation','https://www.esailyachtsimulator.com/the-world-of-esail/learn-to-sail/','https://www.esailyachtsimulator.com/videos-and-gallery/']
for game in ['2631870','794860','5502850']:
    urls+=['https://steamcommunity.com/app/'+game+'/reviews/?browsefilter=toprated&filterLanguage=all','https://store.steampowered.com/appreviews/'+game+'?json=1']
with ThreadPoolExecutor(4) as pool:
    for row in pool.map(inspect,urls):
        print('ESTUDIO',json.dumps(row,ensure_ascii=False))
