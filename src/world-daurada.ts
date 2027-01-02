import type {Far} from './world.ts'

// The Costa Daurada from Cunit to the harbour of Tarragona: long golden beaches,
// the railway behind them, the castle of Tamarit on its rock and the Roman city
// over the sea. A map of its own, so that none weighs more on a phone. Lights
// have the rhythm and range of the seamarks of OpenStreetMap, which quote the
// official list. Scenery, not a chart.
const turns=(...rhythm:[number,number][])=>rhythm
export const daurada:Far={
  id:'daurada',name:'Costa Daurada',sea:'Costa Daurada',origin:{lat:41.14,lon:1.425},
  bounds:{x:-18432,z:-12288,width:36864,depth:28672},
  // Garbí, the sea breeze of a summer afternoon.
  wind:{from:200,knots:12},
  water:.4,
  starts:[
    {name:'Tarragona',x:-13680,z:3350,look:315,course:150},
    {name:'Tamarit',x:-5060,z:1480,look:325,course:110},
    {name:'Port de Tarragona',x:-14390,z:4010,look:330,course:110},
    {name:'L’Arrabassada',x:-12350,z:2790,look:335,course:110},
    {name:'Platja Llarga',x:-9750,z:1740,look:340,course:110},
    {name:'Cala de la Móra',x:-6620,z:1900,look:310,course:110},
    {name:'Altafulla',x:-3950,z:1180,look:345,course:110},
    {name:'Torredembarra',x:-2230,z:1290,look:330,course:110},
    {name:'Roc de Sant Gaietà',x:4700,z:-2690,look:340,course:110},
    {name:'Coma-ruga',x:8180,z:-3700,look:345,course:110},
    {name:'Calafell',x:12400,z:-4600,look:340,course:110},
    {name:'Segur de Calafell',x:14900,z:-4560,look:20,course:110},
    {name:'Cunit',x:17250,z:-5160,look:335,course:150}
  ],
  zones:[
    {name:'Tarragona',places:[
      ['Tarragona','El anfiteatro romano, el Miracle y la catedral'],
      ['Port de Tarragona','La marina, los tinglados y las grúas'],
      ['L’Arrabassada','Playa entre dos puntas, con la Savinosa al lado'],
      ['Platja Llarga','Tres kilómetros de arena entre pinos']
    ]},
    {name:'Tamarit y Torredembarra',places:[
      ['Cala de la Móra','La playa y la torre de la Móra'],
      ['Tamarit','El castillo sobre la roca, con la playa al pie'],
      ['Altafulla','Les Botigues de Mar y el castillo'],
      ['Torredembarra','El faro blanco de la punta de la Galera']
    ]},
    {name:'El Baix Penedès',places:[
      ['Roc de Sant Gaietà','Casas sobre la roca y el puerto de Roda'],
      ['Coma-ruga','El puerto, las playas y los hoteles'],
      ['Calafell','La playa de los pescadores y el castillo'],
      ['Segur de Calafell','El puerto entre dos playas'],
      ['Cunit','Espigones y pinos']
    ]}
  ],
  landmarks:[
    {name:'Anfiteatre romà',x:-13920,z:2830,y:22},
    {name:'Catedral de Tarragona',x:-13976,z:2311,y:115},
    {name:'Torre del Pretori',x:-13982,z:2606,y:60},
    {name:'Castell de Tamarit',x:-5345,z:1100,y:35},
    {name:'Castell d’Altafulla',x:-4119,z:-302,y:55},
    {name:'Far de Torredembarra',x:-2526.5,z:863.7,y:58},
    {name:'Roc de Sant Gaietà',x:4700,z:-3200,y:18},
    {name:'Castell de Calafell',x:12011,z:-6845,y:85},
    {name:'Far de la Banya',x:-16674,z:5832,y:20},
    {name:'Torre de la Móra',x:-6957,z:1575,y:35},
    {name:'Torre del Rellotge',x:-15889,z:4476,y:18}
  ],
  beacons:[
    {name:'Torredembarra',x:-2526.5,z:863.7,y:58,colour:'white',rhythm:turns([.2,4.8],[.2,4.8],[.2,4.8],[.2,4.8],[.2,9.8]),focal:58,range:'19',tower:38,look:'own'},
    {name:'Torredembarra · Verde',x:-1982,z:804,y:10,colour:'green',rhythm:turns([.5,.5],[.5,.5],[.5,.5],[.5,6.5]),range:'5',tower:5,look:'post'},
    {name:'Tarragona · Morro',x:-17713,z:6818,y:22,colour:'green',rhythm:turns([1.5,3.5]),range:'10',tower:12,look:'post'},
    {name:'Tarragona · Rojo',x:-18190,z:6436,y:12,colour:'red',rhythm:turns([1,4]),range:'7',tower:7,look:'post'},
    {name:'Marina Tàrraco · Verde',x:-14544,z:3804,y:7,colour:'green',rhythm:turns([1,2],[1,6]),range:'5',tower:4,look:'post'},
    {name:'Marina Tàrraco · Rojo',x:-14543,z:3719,y:4,colour:'red',rhythm:turns([1,2],[1,6]),range:'3',tower:3,look:'post'},
    {name:'Coma-ruga · Rojo',x:8589,z:-4101,y:7,colour:'red',rhythm:turns([.5,4.5]),range:'5',tower:4,look:'post'},
    {name:'Segur · Verde',x:15283,z:-4870,y:8,colour:'green',rhythm:turns([.5,1.5],[.5,1.5],[.5,1.5],[.5,5.5]),range:'5',tower:4,look:'post'}
  ],
  tiles:'8-1 7-1 6-1 6-2 5-2 4-2 4-3 3-2 3-3 2-3 1-3 0-3 0-4'.split(' '),
  // Harbours, Tamarit and the Roman front; corners and sizes, as in scripts/mapas/litoral_rocas.py.
  crags:[{name:'segur',x:15040,z:-5632,w:384,d:800,built:true},{name:'comaruga',x:8352,z:-4320,w:320,d:320,built:true},{name:'roda',x:4608,z:-3456,w:768,d:576,built:true},
    {name:'torredembarra',x:-2656,z:256,w:1024,d:704,built:true},{name:'tamarit',x:-5568,z:960,w:576,d:320,built:true},{name:'tarraco',x:-14752,z:2496,w:1056,d:1408,built:true}],
  walls:[0xefe7d6,0xe8dcc4,0xe3cba6,0xd9c3a0,0xdfc3a4,0xcf9a78,0xc08a68,0xf1ece0,0xd9b48c,0xe6d3b0],
  anchorages:[{x:-4880,z:1300,r:60,n:5},{x:-13380,z:3230,r:70,n:4},{x:12650,z:-4900,r:60,n:5}],
  churches:[],
  names:[{name:'El Vendrell',x:8100,z:-8900},{name:'Creixell',x:1400,z:-3000},{name:'Salou',x:-17900,z:7400},{name:'Les Gavarres',x:-15500,z:-2500},{name:'Vilanova i la Geltrú',x:17900,z:-7400}]
}
