import type {Far} from './world.ts'
import {sands} from './levante-site.ts'

// Ibiza and Formentera in one piece. Origin in the town of Ibiza. Same rules
// as Cap de Creus: departures checked against the coastline, lights with the
// rhythm and range of OpenStreetMap's seamarks. Scenery, not a chart.
type Rhythm=readonly (readonly [number,number])[]
const beats=(...r:[number,number][]):Rhythm=>r
const flash=(count:number,period:number,on=.5,off=1.5):Rhythm=>
  Array.from({length:count},(_,i)=>[on,i<count-1?off:period-count*on-(count-1)*off] as const)
export const eivissa:Far={
  id:'eivissa',name:'Ibiza y Formentera',sea:'Aguas de Ibiza',origin:{lat:38.92,lon:1.41},
  bounds:{x:-22528,z:-24576,width:45056,depth:57344},
  // The summer breeze from the south, the embat.
  wind:{from:160,knots:12},
  starts:[
    {name:'Ibiza · Puerto',x:3284,z:1172,look:252,course:225},
    {name:'Dalt Vila',x:2768,z:2220,look:323,course:95},
    {name:'Illetes · Formentera',x:1468,z:18124,look:67,course:220},
    {name:'Es Freus',x:432,z:12228,look:331,course:95},
    {name:'Cala Comte',x:-16832,z:-4860,look:113,course:225},
    {name:'Es Vedrà · Poniente',x:-20764,z:4892,look:112,course:95},
    {name:'Espalmador',x:1124,z:15696,look:70,course:220},
    {name:'Cala Bassa',x:-14364,z:-6064,look:192,course:95},
    {name:'Sant Antoni',x:-10212,z:-6228,look:45,course:260},
    {name:'Sa Conillera',x:-16180,z:-7452,look:309,course:95},
    {name:'Benirràs',x:3244,z:-19340,look:136,course:50},
    {name:'Portinatx',x:9284,z:-22092,look:175,course:90},
    {name:'Tagomago',x:19292,z:-12568,look:82,course:225},
    {name:'Santa Eulària',x:11416,z:-6564,look:314,course:95},
    {name:'Ses Salines',x:-1560,z:9228,look:328,course:225},
    {name:'La Savina',x:864,z:20012,look:188,course:225},
    {name:'Cala Saona',x:-2336,z:25016,look:90,course:225},
    {name:'Faro de la Mola',x:16004,z:29352,look:310,course:95},
    {name:'Cap de Barbaria',x:-2164,z:31912,look:24,course:95},
    {name:'Ante Es Vedrà',x:-17044,z:4444,look:217,course:235},
    {name:'Cala Salada',x:-9960,z:-9950,look:75,course:210},
    {name:'Cala Tarida',x:-15330,z:-2260,look:92,course:210},
    {name:'Cala Vedella',x:-16360,z:560,look:115,course:225},
    {name:'Es Cubells',x:-12160,z:5110,look:17,course:210},
    {name:'Es Portitxol',x:-1010,z:-17470,look:180,course:50},
    {name:'Port de Sant Miquel',x:2600,z:-18300,look:180,course:20},
    {name:'Cala d’en Serra',x:11230,z:-20900,look:262,course:50},
    {name:'Cala Sant Vicent',x:15990,z:-17090,look:308,course:95},
    {name:'Es Figueral',x:15979,z:-14856,look:262,course:80},
    {name:'Pou des Lleó',x:17231,z:-12969,look:174,course:65},
    {name:'Cala Llonga',x:9689,z:-3651,look:276,course:95},
    {name:'Es Jondal',x:-8066,z:5924,look:19,course:225},
    {name:'Sa Caleta',x:-6393,z:5861,look:323,course:210}
  ],
  zones:[
    {name:'Es Vedrà',places:[
      ['Ante Es Vedrà','El peñón, de frente'],
      ['Es Vedrà · Poniente','Por fuera, con el sol detrás'],
      ['Cala Comte','Agua turquesa entre islotes'],
      ['Cala Bassa','Arena y sabinas']
    ]},
    {name:'Poniente',places:[
      ['Cala Salada','Pinos hasta el agua'],
      ['Cala Tarida','Arena entre rocas bajas'],
      ['Cala Vedella','La cala más cerrada'],
      ['Es Cubells','La iglesia sobre el acantilado']
    ]},
    {name:'Ciudad',places:[
      ['Dalt Vila','La ciudad amurallada'],
      ['Ibiza · Puerto','Dentro del puerto, bajo la catedral'],
      ['Ses Salines','La playa de las salinas'],
      ['Santa Eulària','El pueblo del río']
    ]},
    {name:'Norte',places:[
      ['Sant Antoni','La bahía de las puestas de sol'],
      ['Sa Conillera','La isla del faro'],
      ['Benirràs','La cala y su dedo de piedra'],
      ['Portinatx','Pinos y roca al norte'],
      ['Tagomago','La isla de levante']
    ]},
    {name:'Tramuntana',places:[
      ['Es Portitxol','El corro de varaderos'],
      ['Port de Sant Miquel','Entre acantilados y pinos'],
      ['Cala d’en Serra','El hotel que nunca se acabó'],
      ['Cala Sant Vicent','Arena al pie del monte']
    ]},
    {name:'Levante',places:[
      ['Es Figueral','Arena bajo los cortados'],
      ['Pou des Lleó','Varaderos sobre roca roja'],
      ['Cala Llonga','Una lengua de arena entre montes']
    ]},
    {name:'Migjorn',places:[
      ['Es Jondal','Guijarros y sombrajos'],
      ['Sa Caleta','La herradura de varaderos']
    ]},
    {name:'Formentera',places:[
      ['Illetes · Formentera','Arena blanca a los dos lados'],
      ['Espalmador','El fondeadero de arena'],
      ['Es Freus','El paso entre las dos islas'],
      ['La Savina','El puerto de la isla'],
      ['Cala Saona','Acantilados rojos'],
      ['Faro de la Mola','Cien metros de acantilado'],
      ['Cap de Barbaria','El faro del sur']
    ]}
  ],
  landmarks:[
    {name:'Es Vedrà',x:-18144,z:5952,y:376},
    {name:'Dalt Vila · Catedral',x:2315,z:1461,y:95},
    {name:'Faro de Botafoc',x:3796,z:1763,y:29},
    {name:'Faro des Penjats',x:154,z:11730,y:25},
    {name:'Faro d’en Pou',x:1005,z:13452,y:26},
    {name:'Playa de Illetes',x:1990,z:17902,y:3},
    {name:'Faro de sa Conillera',x:-17075,z:-8186,y:82},
    {name:'Faro des Moscarter',x:10660,z:-21980,y:88},
    {name:'Faro de Tagomago',x:20684,z:-12518,y:83},
    {name:'Faro de la Mola',x:15029,z:28542,y:138},
    {name:'Faro de Barbaria',x:-1771,z:31010,y:75},
    {name:'Sa Talaia',x:-11808,z:1024,y:472}
  ],
  beacons:[
    {name:'Punta Moscarter',x:10660,z:-21980,y:93,colour:'white',rhythm:flash(1,5),focal:93,range:'18',tower:52,look:'spiral'},
    {name:'Tagomago',x:20684,z:-12518,y:86,colour:'white',rhythm:beats([.6,5.4],[.6,11.4],[.6,11.4]),focal:86,range:'21',tower:23,look:'own'},
    {name:'Sa Conillera',x:-17075,z:-8186,y:85,colour:'white',rhythm:flash(4,20,.5,3),focal:85,range:'18',tower:18,look:'own'},
    {name:'Illa des Bosc · Bledes',x:-21713,z:-6655,y:28,colour:'white',rhythm:flash(3,15,.5,2.5),focal:28,range:'10',tower:10,look:'masonry'},
    {name:'Es Vedrà',x:-19140,z:6333,y:21,colour:'white',rhythm:flash(1,5),focal:21,range:'11',tower:3,look:'masonry'},
    {name:'Es Penjats',x:154.1,z:11727,y:27,colour:'white',rhythm:beats([2,2],[5,2],[1,2]),focal:27,range:'14',tower:17,look:'own'},
    {name:'Botafoc',x:3796,z:1763,y:31,colour:'white',rhythm:beats([5,2]),focal:31,range:'14',tower:16,look:'masonry'},
    {name:'D’en Pou',x:1004.5,z:13453.3,y:28,colour:'white',rhythm:beats([.5,2.5],[.5,2.5],[.5,5.5],[.5,7.5]),focal:28,range:'10',tower:25,look:'own'},
    {name:'S’Espardell',x:5910,z:12805,y:35,colour:'white',rhythm:flash(3,7.5,.4,1.2),focal:35,range:'7',tower:16,look:'masonry'},
    {name:'La Mola',x:15032,z:28541,y:142,colour:'white',rhythm:flash(1,5),focal:142,range:'23',tower:22,look:'own'},
    {name:'Cap de Barbaria',x:-1773.6,z:31011.9,y:78,colour:'white',rhythm:flash(2,15,.5,3),focal:78,range:'18',tower:19,look:'own'},
    {name:'Baix d’en Pou',x:810,z:12693,y:8,colour:'white',rhythm:beats([.35,.65]),focal:9,range:'4'},
    {name:'Es Freus · Cardinal sur',x:-187,z:12176,y:3.7,colour:'white',rhythm:[...flash(6,3.6,.3,.3),[2,4.4]]},
    {name:'Canal de la Savina · Verde',x:641,z:20443,y:3.7,colour:'green',rhythm:flash(1,6),range:'3'},
    {name:'Canal de la Savina · Rojo 1',x:1162,z:20319,y:3.7,colour:'red',rhythm:flash(1,6),range:'3'},
    {name:'Canal de la Savina · Rojo 2',x:1094,z:20455,y:3.7,colour:'red',rhythm:flash(2,15),range:'3'},
    {name:'Canal de la Savina · Rojo 3',x:999,z:20615,y:3.7,colour:'red',rhythm:flash(3,19),range:'3'},
    {name:'La Savina · Verde',x:783,z:20603,y:9,colour:'green',rhythm:flash(2,6,.5,1),range:'3',tower:5,look:'post'},
    {name:'La Savina',x:502.8,z:20518.6,y:13,colour:'white',rhythm:flash(4,16),focal:13,range:'7',tower:8,look:'own'},
    {name:'La Savina · Rojo',x:766,z:20767,y:8,colour:'red',rhythm:flash(4,15),range:'3',tower:5,look:'post'},
    {name:'Ibiza · Rojo',x:2681,z:1878,y:9,colour:'red',rhythm:flash(1,3),range:'3',tower:5,look:'post'},
    {name:'Ibiza · Verde',x:3238,z:1860,y:12,colour:'green',rhythm:flash(1,3),range:'7',tower:6,look:'post'},
    {name:'Sant Antoni · Rojo',x:-9769,z:-6170,y:9,colour:'red',rhythm:flash(2,7),range:'5',tower:5,look:'post'},
    {name:'Sant Antoni · Verde',x:-10909,z:-6008,y:9,colour:'green',rhythm:flash(2,7),range:'5',tower:5,look:'post'},
    {name:'Santa Eulària · Verde',x:11085,z:-6794,y:8,colour:'green',rhythm:flash(3,9),range:'5',tower:5,look:'post'},
    {name:'Santa Eulària · Rojo',x:11106,z:-6925,y:8,colour:'red',rhythm:flash(3,9),range:'3',tower:5,look:'post'}
  ],
  tiles:('1-7 2-7 1-6 2-6 1-3 1-4 1-5 2-4 2-5 3-4 3-5 6-6 5-6 7-6 4-8 5-8 5-7 4-7 5-9 6-9 6-10 5-10 5-11 6-11 0-4 0-5 0-7 3-7 3-3 2-3 7-5 8-4 8-5 '+
    '9-4 9-3 9-2 10-2 9-1 8-1 7-1 9-0 8-0 7-0 6-0 6-1 5-1 4-1 3-1 5-0 3-2 4-2 4-11 4-12 5-12 6-12 7-12 8-12 9-12 7-11 8-13 9-13 7-13 5-13 4-13 7-9').split(' '),
  walls:[0xf8f6f0,0xf6f4ee,0xfaf8f3,0xf3eee4,0xf7f3ea,0xf9f7f2,0xf4eee2,0xf5f1e8,0xefe6d6,0xf8f5ee],
  anchorages:[{x:1290,z:15760,r:200,n:26},{x:1560,z:18060,r:260,n:22},{x:1850,z:18010,r:170,n:18},{x:1600,z:19250,r:330,n:26},{x:-14420,z:-5760,r:150,n:12},{x:-16620,z:-4760,r:170,n:12},{x:-9230,z:-5960,r:330,n:58},{x:3560,z:-19060,r:160,n:12},{x:-1750,z:8950,r:230,n:16},{x:-2130,z:25020,r:130,n:9},{x:19700,z:-12600,r:150,n:7},{x:9330,z:-21750,r:130,n:8},{x:-15250,z:-2420,r:90,n:5},{x:-16160,z:700,r:75,n:8},{x:-15440,z:-1090,r:80,n:4},{x:-9850,z:-10040,r:70,n:4},{x:2600,z:-18000,r:70,n:5},{x:11080,z:-20840,r:45,n:3},{x:15860,z:-17200,r:80,n:5},{x:7530,z:-20010,r:80,n:5},{x:9450,z:-21592,r:38,n:6},{x:17200,z:-12880,r:60,n:4},{x:16110,z:-11560,r:45,n:3},{x:14640,z:-9040,r:90,n:7},{x:9690,z:-3650,r:90,n:7},{x:6030,z:-760,r:90,n:5},{x:4480,z:330,r:230,n:20},{x:-9190,z:5860,r:75,n:8},{x:-8140,z:5940,r:110,n:9},{x:-6790,z:5860,r:60,n:4}],
  small:[{x:14570,z:-8950,r:60},{x:16145,z:-11600,r:60},{x:17230,z:-12790,r:60},{x:-6470,z:5740,r:90},{x:-9110,z:5915,r:60},{x:-8530,z:5770,r:30}],
  churches:[{name:'Catedral de Ibiza',x:2313,z:1482,turn:1.99,length:38,width:24,height:14,tower:31,stone:true},
    {name:'Iglesia de Sant Antoni',x:-9141,z:-6787,turn:-.17,length:30,width:22,height:9,tower:15}],
  crags:[
    {name:'benirras',x:2976,z:-19808,w:960,d:1184,stone:{pale:[.42,.33,.235],warm:[.40,.235,.13],sand:true,wood:true}},
    {name:'saona',x:-2528,z:24704,w:992,d:1120,stone:{pale:[.47,.31,.185],warm:[.40,.17,.075],sand:true}},
    {name:'barbaria',x:-2336,z:30208,w:2016,d:960,stone:{pale:[.47,.375,.265],warm:[.38,.25,.145]}},
    {name:'mola',x:14496,z:27392,w:736,d:1600,stone:{pale:[.50,.395,.265],warm:[.41,.265,.14]}}
  ],
  sands,
  strips:['poniente.bin','tramuntana.bin','levante.bin','migjorn.bin'],
  fine:[
    {name:'vedra',islet:true,pale:[.35,.285,.215],warm:[.34,.215,.135]},
    {name:'bosc',islet:true,pale:[.42,.325,.23],warm:[.38,.215,.12]},
    {name:'espartar',islet:true,pale:[.43,.35,.27],warm:[.42,.28,.17]},
    {name:'bledes',islet:true,pale:[.42,.34,.265],warm:[.38,.255,.16]},
    {name:'comte',islet:false,pale:[.44,.34,.235],warm:[.41,.245,.135],sand:true},
    {name:'tagomago',islet:true,squares:true,pale:[.42,.335,.235],warm:[.40,.25,.145]},
    {name:'conillera',islet:true,squares:true,pale:[.43,.345,.245],warm:[.41,.255,.15]}
  ],
  names:[{name:'Es Cap Bernat',x:3201,z:-18996},{name:'Es Vedranell',x:-17500,z:5450},{name:'S’Espardell',x:5900,z:13000},{name:'Es Trucadors',x:1700,z:16900}]
}
