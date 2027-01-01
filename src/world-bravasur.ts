import type {Far} from './world.ts'

// South of the Costa Brava, from Palamós to Blanes: Platja d'Aro, Sant Feliu
// de Guíxols, Tossa and Lloret. A map of its own, like its northern half, so
// that neither weighs more on a phone. Lights have the rhythm and range of the
// seamarks of OpenStreetMap, which quote the official list. Scenery, not a chart.
const turns=(...rhythm:[number,number][])=>rhythm
// Granite: pale, pink and ochre, with sand and pines down to the water.
const granite={pale:[.54,.42,.32],warm:[.48,.29,.185],sand:true,wood:true} as const
const crag=(name:string,x:number,z:number,w:number,d:number)=>({name,x,z,w,d,small:true,stone:{...granite,pale:[...granite.pale] as [number,number,number],warm:[...granite.warm] as [number,number,number]}})
export const bravasur:Far={
  id:'bravasur',name:'Costa Brava Sur',sea:'Costa Brava',origin:{lat:41.76,lon:2.95},
  bounds:{x:-16384,z:-12288,width:32768,depth:28672},
  // Garbí, the sea breeze of a summer afternoon.
  wind:{from:200,knots:12},
  starts:[
    {name:'Tossa de Mar',x:-1040,z:4560,look:240,course:110},
    {name:'Lloret de Mar',x:-8150,z:7000,look:325,course:110},
    {name:'Blanes',x:-12880,z:9860,look:330,course:150},
    {name:'Sant Feliu de Guíxols',x:6740,z:-1860,look:355,course:150},
    {name:'S’Agaró',x:8330,z:-3100,look:35,course:150},
    {name:'Platja d’Aro',x:10080,z:-5950,look:310,course:110},
    {name:'Sant Antoni de Calonge',x:12900,z:-9050,look:350,course:110},
    {name:'Cala Rovira',x:10560,z:-6780,look:290,course:110},
    {name:'Sa Conca',x:9420,z:-4080,look:300,course:110},
    {name:'Cala Giverola',x:460,z:2640,look:315,course:150},
    {name:'Cala Canyelles',x:-5560,z:6380,look:345,course:150},
    {name:'Santa Cristina',x:-10650,z:8050,look:285,course:110},
    {name:'Cala Sant Francesc',x:-11560,z:9040,look:275,course:110}
  ],
  zones:[
    {name:'Tossa y Lloret',places:[
      ['Tossa de Mar','La muralla de la Vila Vella sobre la playa'],
      ['Lloret de Mar','Playa larga, paseo de palmeras y castillo'],
      ['Cala Giverola','Cala entre pinos, camino de Sant Feliu'],
      ['Cala Canyelles','Playa y puerto pequeño bajo las rocas']
    ]},
    {name:'Blanes',places:[
      ['Blanes','Sa Palomera, el puerto y la bahía'],
      ['Santa Cristina','La ermita y su playa entre pinos'],
      ['Cala Sant Francesc','La cala de los jardines de Marimurtra']
    ]},
    {name:'De Sant Feliu a Palamós',places:[
      ['Sant Feliu de Guíxols','El puerto y el paseo del Mar'],
      ['S’Agaró','Sant Pol, con sus casetas de colores'],
      ['Sa Conca','Arena y pinos bajo el camino de ronda'],
      ['Platja d’Aro','Dos kilómetros de arena y hoteles'],
      ['Cala Rovira','Arena gruesa y peñas rosadas'],
      ['Sant Antoni de Calonge','La bahía que llega a Palamós']
    ]}
  ],
  landmarks:[
    {name:'Far de Tossa',x:-1326,z:4934,y:60},
    {name:'Vila Vella',x:-1438,z:4868,y:30},
    {name:'Castell d’en Plaja',x:-7501,z:6743,y:37},
    {name:'Castell de Sant Joan · Lloret',x:-9171,z:7355,y:70},
    {name:'Ermita de Santa Cristina',x:-11091,z:8025,y:45},
    {name:'Sa Palomera',x:-13130,z:9930,y:20},
    {name:'Castell de Sant Joan · Blanes',x:-12581,z:9008,y:175},
    {name:'Sant Elm',x:6420,z:-1628,y:95},
    {name:'Monestir de Sant Feliu',x:6358,z:-2229,y:30},
    {name:'Cavall Bernat',x:10126,z:-6709,y:8},
    {name:'Port d’Aro',x:9225,z:-4755,y:6},
    {name:'Far de Palamós',x:14860,z:-9072,y:22}
  ],
  beacons:[
    {name:'Tossa',x:-1326.5,z:4934,y:66,colour:'white',rhythm:turns([.2,2.3],[.2,2.3],[.2,7.3],[.2,7.3]),focal:60,range:'21',tower:10,look:'own'},
    {name:'Palamós',x:14860,z:-9072,y:22,colour:'white',rhythm:turns([1.5,1.5],[1.5,1.5],[1.5,1.5],[1.5,1.5],[4.5,1.5]),focal:22,range:'18',tower:8,look:'masonry'},
    {name:'Blanes · Rojo',x:-12655,z:9635,y:7,colour:'red',rhythm:turns([1,2]),range:'5',tower:4,look:'post'},
    {name:'Blanes, dique · Rojo',x:-12541,z:9717,y:7,colour:'red',rhythm:turns([1,2]),range:'3',tower:4,look:'post'},
    {name:'Canyelles · Verde',x:-5750,z:6323,y:5,colour:'green',rhythm:turns([.3,1.5],[.3,1.5],[.3,1.5],[.3,5.3]),range:'5',tower:4,look:'post'},
    {name:'Sant Feliu · Verde',x:6878,z:-1871,y:10,colour:'green',rhythm:turns([1,1.5],[1,1.5],[1,3]),range:'5',tower:6,look:'post'},
    {name:'Port d’Aro · Verde',x:9653,z:-4547,y:6,colour:'green',rhythm:turns([1.5,2],[1.5,4]),range:'5',tower:4,look:'post'},
    {name:'Palamós, dique · Verde',x:14104,z:-9076,y:9,colour:'green',rhythm:turns([1,2]),range:'5',tower:5,look:'post'},
    {name:'Marina de Palamós · Rojo',x:15410,z:-9478,y:7,colour:'red',rhythm:turns([.5,1.5],[.5,1.5],[.5,1.5],[.5,3.5]),range:'3',tower:4,look:'post'},
    {name:'Marina de Palamós · Verde',x:15410,z:-9364,y:8,colour:'green',rhythm:turns([.5,1.5],[.5,1.5],[.5,1.5],[.5,3.5]),range:'5',tower:5,look:'post'}
  ],
  tiles:'0-5 0-6 1-4 1-5 2-4 3-3 3-4 4-2 4-3 5-2 6-0 6-1 6-2 7-0'.split(' '),
  // Corners and sizes, as in scripts/mapas/brava_sur_rocas.py.
  crags:[crag('tossa',-1728,4032,960,1056),crag('pola',-128,2272,960,864),crag('canyelles',-5888,6016,1216,544),crag('caleta',-7648,6464,1344,416),
    crag('fenals',-9440,7072,768,480),crag('cristina',-11328,7616,1184,672),crag('blanes',-12352,8928,832,832),crag('palomera',-13248,9792,224,256),
    crag('elm',6368,-2080,544,928),crag('agaro',8512,-3616,832,672),crag('conca',9088,-4512,544,512),crag('rovira',10048,-7584,1344,896)],
  walls:[0xf4f1e9,0xf1ece0,0xefe7d6,0xf3eee3,0xe8dcc4,0xe6d3b6,0xecdcc0,0xe3cba6,0xf2ecdf,0xdfc3a4],
  anchorages:[{x:-1000,z:4340,r:130,n:34},{x:-1120,z:4540,r:90,n:14},{x:8480,z:-3190,r:95,n:28},{x:-10780,z:7990,r:70,n:8},{x:-11700,z:9120,r:60,n:6},{x:400,z:2560,r:45,n:5},{x:9330,z:-4150,r:80,n:8},{x:10480,z:-6840,r:70,n:8},{x:6760,z:-2130,r:60,n:8}],
  small:[{x:-1000,z:4340,r:160},{x:8480,z:-3190,r:110},{x:400,z:2560,r:60},{x:-11700,z:9120,r:70}],
  churches:[],
  names:[{name:'Calonge',x:10350,z:-11360},{name:'Palamós',x:14754,z:-9950},{name:'Castell d’Aro',x:6720,z:-6120},{name:'Punta d’en Bosc',x:4200,z:-560},{name:'Cap de Tossa',x:-1230,z:5010},{name:'Platja de Fenals',x:-9700,z:7350},{name:'Platja de s’Abanell',x:-13900,z:11000},{name:'La Tordera',x:-14500,z:12300}]
}
