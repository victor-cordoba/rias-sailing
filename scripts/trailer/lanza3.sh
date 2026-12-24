#!/bin/bash
# lanza3.sh TAMAÑO CARPETA: graba las tomas nuevas que falten en tres carriles. Tormenta y amanecer salen del servidor 5192 (rama de la tormenta).
cd /tmp/tr
names=($(python3 -c "import json;d=json.load(open('tomas3.json'));print(' '.join(sorted(d,key=lambda k:-d[k]['dur'])))"))
n=${#names[@]}
for k in 0 1 2; do ( for ((i=k;i<n;i+=3)); do s=${names[$i]}; [ -f $2/$s/ok ] && continue
  port=5191; python3 -c "import json,sys;sys.exit(0 if json.load(open('tomas3.json'))['$s'].get('luz') in ('storm','dawn','fog') else 1)" && port=5192
  RIA_DEV_PORT=$port SIZE=$1 OUT=$2 node toma.mjs tomas3.json $s >> $2/carril$k.log 2>&1; grep -q "$s hecha" $2/carril$k.log && touch $2/$s/ok; done ) & done; wait
