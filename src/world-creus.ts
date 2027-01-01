import type {Far} from './world.ts'

// Cap de Creus, from the French border at Portbou to Roses. Origin off Cadaqués. Departures were
// checked against the coastline of OpenStreetMap; lights carry the rhythm and
// range of its seamarks, which quote the official list. Scenery, not a chart.
const white=(...rhythm:[number,number][])=>rhythm
export const creus:Far={
  id:'creus',name:'Cap de Creus',sea:'Cap de Creus',origin:{lat:42.285,lon:3.285},
  bounds:{x:-16384,z:-20480,width:24576,depth:28672},
  // Two rows of tiles were added to the north, n1 and n2: the rest keep their names.
  net:{x:-16384,z:-12288},
  // Tramontana, kept to a pleasant breeze: the player sets the gale.
  wind:{from:350,knots:13},
  starts:[
    {name:'Cadaqués',x:-124,z:164,look:314,course:285},
    {name:'Portlligat',x:500,z:-980,look:289,course:55},
    {name:'Cala Nans',x:572,z:1776,look:295,course:55},
    {name:'Port de la Selva',x:-7240,z:-6452,look:135,course:45},
    {name:'Roses',x:-8204,z:4660,look:329,course:285},
    {name:'S’Encalladora',x:2712,z:-4728,look:187,course:285},
    {name:'Tudela · Cala Culip',x:820,z:-5340,look:211,course:55},
    {name:'Cala Guillola',x:1892,z:-2116,look:323,course:55},
    {name:'Cala Montjoi',x:-4500,z:4130,look:333,course:105},
    {name:'Cala Jóncols',x:-2230,z:3900,look:318,course:70},
    {name:'Llançà',x:-9628,z:-10120,look:219,course:55},
    {name:'Ante el Cap de Creus',x:4596,z:-2704,look:297,course:285},
    // New departures go last: a kept voyage remembers its place by number.
    {name:'Platja de Grifeu',x:-10480,z:-10610,look:290,course:75},
    {name:'Colera',x:-10330,z:-13480,look:275,course:65},
    {name:'Portbou',x:-10010,z:-15890,look:250,course:80},
    {name:'Cerbère',x:-9500,z:-17530,look:285,course:75}
  ],
  zones:[
    {name:'Cadaqués',places:[
      ['Cadaqués','El pueblo blanco y su iglesia'],
      ['Portlligat','La cala de la casa de Dalí'],
      ['Cala Nans','El faro de la entrada']
    ]},
    {name:'El cabo',places:[
      ['Ante el Cap de Creus','El faro, en lo alto de la roca'],
      ['S’Encalladora','El paso entre la isla y el cabo'],
      ['Tudela · Cala Culip','Rocas que parecen animales'],
      ['Cala Guillola','Un fondeadero entre peñas']
    ]},
    {name:'Golfo de Roses',places:[
      ['Roses','La bahía y su ciudadela'],
      ['Cala Montjoi','Pinos hasta la orilla y la casa de elBulli'],
      ['Cala Jóncols','Al abrigo de la tramontana']
    ]},
    {name:'Norte',places:[
      ['Port de la Selva','Un pueblo pescador al socaire'],
      ['Llançà','Su puerto, al pie del Castellar'],
      ['Platja de Grifeu','Arena y pinos junto al camino de ronda']
    ]},
    {name:'La frontera',places:[
      ['Colera','El puente de hierro sobre el pueblo'],
      ['Portbou','La estación y la iglesia, al fondo de la bahía'],
      ['Cerbère','Al otro lado, ya en Francia']
    ]}
  ],
  landmarks:[
    {name:'Faro de Cap de Creus',x:2541,z:-3776,y:86},
    {name:'Iglesia de Cadaqués',x:-768,z:-346,y:54},
    {name:'Faro de Cala Nans',x:135,z:1571,y:33},
    {name:'Casa de Dalí · Portlligat',x:86,z:-908,y:15},
    {name:'Illa de s’Encalladora',x:2632,z:-4059,y:20},
    {name:'Cap de Norfeu',x:-1952,z:5024,y:138},
    {name:'Faro de Roses',x:-8379,z:4363,y:22},
    {name:'Sant Pere de Rodes',x:-9854,z:-4268,y:510},
    {name:'Faro de s’Arenella',x:-8061,z:-7383,y:20},
    {name:'Port de la Selva',x:-6604,z:-5817,y:8},
    {name:'El Castellar de Llançà',x:-9905,z:-9745,y:28},
    {name:'Puente de Colera',x:-10870,z:-13161,y:25},
    {name:'Estación de Portbou',x:-10469,z:-15532,y:46},
    {name:'Santa Maria de Portbou',x:-10452,z:-15690,y:63},
    {name:'Cap Cerbère',x:-8911,z:-17182,y:56},
    {name:'Torre de Querroig',x:-13502,z:-17029,y:671}
  ],
  beacons:[
    {name:'Cap de Creus',x:2540.6,z:-3776.2,y:87,colour:'white',rhythm:white([.3,2.2],[.3,7.2]),focal:87,range:'20',tower:11,look:'own'},
    {name:'Cala Nans',x:135,z:1571,y:33,colour:'white',rhythm:white([.5,2.5],[.5,2.5],[.5,2.5],[.5,6.5],[.5,8.5]),focal:33,range:'8',tower:7,look:'masonry'},
    {name:'S’Arenella',x:-8061,z:-7383,y:22,colour:'white',rhythm:white([.5,4.5]),focal:22,range:'13',tower:13,look:'masonry'},
    {name:'Roses',x:-8379,z:4363,y:24,colour:'white',rhythm:white([1.5,1.5],[1.5,1.5],[1.5,1.5],[4.5,1.5]),focal:24,range:'12',tower:11,look:'masonry'},
    {name:'Port de la Selva',x:-6971,z:-6211,y:9,colour:'red',rhythm:white([.5,1.5],[.5,1.5],[.5,1.5],[.5,3.5]),range:'5',tower:5,look:'post'},
    {name:'Roses · Verde',x:-8890,z:3725,y:8,colour:'green',rhythm:white([1,3]),range:'5',tower:5,look:'post'},
    {name:'Roses · Rojo',x:-8725,z:3610,y:7,colour:'red',rhythm:white([1,6]),range:'3',tower:4,look:'post'},
    {name:'Santa Margarida · Rojo',x:-11080,z:3008,y:7,colour:'red',rhythm:white([.4,.8],[.4,2.4]),range:'3',tower:4,look:'post'},
    {name:'Santa Margarida · Verde',x:-11052,z:3074,y:7,colour:'green',rhythm:white([.4,.8],[.4,2.4]),range:'3',tower:4,look:'post'},
    {name:'Empuriabrava · Verde',x:-12236,z:4365,y:8,colour:'green',rhythm:white([.5,1],[.5,1],[.5,3.5]),range:'5',tower:5,look:'post'},
    {name:'Empuriabrava · Rojo',x:-12280,z:4421,y:8,colour:'red',rhythm:white([.5,1],[.5,1],[.5,3.5]),range:'4',tower:5,look:'post'},
    {name:'Cap Cerbère',x:-8911,z:-17182,y:55,colour:'white',rhythm:white([.1,3.9]),focal:55,range:'15',tower:10,look:'own'},
    {name:'Cerbère',x:-9673,z:-17284,y:12,colour:'white',rhythm:white([1,1],[1,3]),focal:12,range:'9',tower:5,look:'post'}
  ],
  tiles:'1-0 1-1 2-1 3-1 4-1 3-2 4-2 0-3 1-3 2-3 3-3 4-3 0-4 1-4 2-4 3-4 1-n1 1-n2'.split(' '),
  crags:[{name:'cabo',x:1984,z:-4512,w:1312,d:1408},{name:'tudela',x:256,z:-5056,w:1728,d:736},{name:'port',x:-7040,z:-6464,w:416,d:704,built:true},
    {name:'montjoi',x:-4928,z:3488,w:1088,d:1056,beach:true},{name:'joncols',x:-2752,z:3392,w:1024,d:896,beach:true},
    {name:'grifeu',x:-10784,z:-10912,w:448,d:608,beach:true,hill:true},{name:'castellar',x:-10016,z:-9856,w:256,d:256},
    {name:'colera',x:-10720,z:-13760,w:800,d:704,beach:true,hill:true},{name:'portbou',x:-10304,z:-16224,w:768,d:704,beach:true,hill:true},
    {name:'cerbere',x:-9888,z:-17664,w:352,d:384,beach:true,hill:true}],
  walls:[0xf3efe6,0xf6f3ec,0xefe8da,0xf2ece0,0xe9dfcb,0xf5f1e8,0xefe7d8,0xe6d8c0,0xf1eadc,0xeee6d8],
  anchorages:[{x:-420,z:-170,r:210,n:46},{x:250,z:-1010,r:190,n:30},{x:-7000,z:-6150,r:190,n:22},{x:-2310,z:3745,r:105,n:9},{x:-4610,z:4060,r:150,n:20},{x:1600,z:-2440,r:120,n:5}],
  churches:[{name:'Santa Maria de Roses',x:-8786,z:2560,turn:-.95,length:46,width:23,height:12,tower:20},
    {name:'Sant Vicenç de Llançà',x:-10972,z:-8676,turn:1.57,length:38,width:18,height:12,tower:22,stone:true}],
  small:[{x:190,z:-960,r:130},{x:-650,z:-250,r:60}],
  names:[{name:'Cap Ras',x:-9600,z:-11600},{name:'Cap de Portbou',x:-9400,z:-16200},{name:'Platja de Garbet',x:-10600,z:-12100},{name:'Cap de Norfeu',x:-2290,z:5250},{name:'Cap de Creus',x:2900,z:-3600}]
}
