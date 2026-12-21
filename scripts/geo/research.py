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
            raw=resp.read(3000000).decode('utf8','replace')
        if 'appreviews' in url:
            obj=json.loads(raw)
            return (url, obj.get('query_summary'), [(r.get('recommendationid'),r['voted_up'],clean(r['review'])[:950]) for r in obj.get('reviews',[])][:10])
        if 'appdetails' in url:
            obj=next(iter(json.loads(raw).values()))['data']
            return (url,obj['name'],clean(obj['detailed_description'])[:6500],[s['path_full'] for s in obj.get('screenshots',[])[:4]],[v['name'] for v in obj.get('movies',[])])
        links=list(dict.fromkeys(s for s in re.findall(r'href="([^"]+)"',raw) if re.search('manual|video|youtube|feature|pdf|tutorial|learn|forum|simulation|physics|guide',s,re.I)))
        return (url,clean(raw)[:6200],links[:35])
    except Exception as error:
        return (url,str(error))

urls=['https://sailaway.world/','https://www.esailyachtsimulator.com/','https://apps.apple.com/es/app/sailorsim/id6822390196','https://www.boe.es/buscar/act.php?id=BOE-A-2014-10344']
for game in ['2631870','794860','5502850']:
    urls+=['https://store.steampowered.com/api/appdetails?appids='+game+'&l=english&cc=es','https://store.steampowered.com/appreviews/'+game+'?json=1&language=all&filter=all&num_per_page=10&purchase_type=all','https://store.steampowered.com/app/'+game+'/']
with ThreadPoolExecutor(4) as pool:
    for row in pool.map(inspect,urls):
        print('ESTUDIO',json.dumps(row,ensure_ascii=False))
