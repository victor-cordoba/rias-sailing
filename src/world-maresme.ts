import type {Far} from './world.ts'

// The Maresme, from the delta of the Tordera to Mataró: one long beach with the
// railway beside it. A map of its own, like the two of the Costa Brava, so that
// none weighs more on a phone. Lights have the rhythm and range of the seamarks
// of OpenStreetMap, which quote the official list. Scenery, not a chart.
const turns=(...rhythm:[number,number][])=>rhythm
export const maresme:Far={
  id:'maresme',name:'Maresme',sea:'Costa del Maresme',origin:{lat:41.6,lon:2.615},
  bounds:{x:-16384,z:-12288,width:32768,depth:28672},
  // Garbí, the sea breeze of a summer afternoon.
  wind:{from:200,knots:12},
  water:.4,
  starts:[
    {name:'Calella del Maresme',x:2960,z:-790,look:298,course:110},
    {name:'Sant Pol de Mar',x:900,z:180,look:340,course:110},
    {name:'Arenys de Mar',x:-5350,z:2830,look:5,course:110},
    {name:'Mataró',x:-13420,z:7480,look:300,course:110},
    {name:'La Tordera',x:13750,z:-5050,look:345,course:150},
    {name:'Malgrat de Mar',x:10740,z:-4330,look:335,course:110},
    {name:'Santa Susanna',x:7890,z:-2780,look:335,course:110},
    {name:'Pineda de Mar',x:6500,z:-2120,look:335,course:110},
    {name:'Canet de Mar',x:-2620,z:1780,look:330,course:110},
    {name:'Caldes d’Estrac',x:-7110,z:3830,look:330,course:110},
    {name:'Port Balís',x:-9330,z:5170,look:10,course:110}
  ],
  zones:[
    {name:'De la Tordera a Calella',places:[
      ['La Tordera','El delta, entre Blanes y Malgrat'],
      ['Malgrat de Mar','Playa ancha y el tren detrás'],
      ['Santa Susanna','Hoteles y pinos junto a la arena'],
      ['Pineda de Mar','Dos kilómetros de arena recta'],
      ['Calella del Maresme','El faro, las Torretes y la playa Gran']
    ]},
    {name:'De Sant Pol a Arenys',places:[
      ['Sant Pol de Mar','Casas blancas sobre la vía y la ermita de Sant Pau'],
      ['Canet de Mar','La playa larga bajo el pueblo'],
      ['Arenys de Mar','El puerto pesquero y el club náutico'],
      ['Caldes d’Estrac','La torre dels Encantats y sus villas']
    ]},
    {name:'Hacia Mataró',places:[
      ['Port Balís','El puerto deportivo de Sant Andreu de Llavaneres'],
      ['Mataró','La ciudad, su playa y su puerto']
    ]}
  ],
  landmarks:[
    {name:'Far de Calella',x:2611,z:-905,y:50},
    {name:'Les Torretes',x:2227,z:-877,y:95},
    {name:'Ermita de Sant Pau',x:931,z:-234,y:30},
    {name:'Castell de Palafolls',x:9998,z:-8762,y:150},
    {name:'Castell de Sant Joan · Blanes',x:15243,z:-8783,y:175},
    {name:'Castell de Santa Florentina',x:-3172,z:-87,y:60},
    {name:'Torre dels Encantats',x:-7041,z:3136,y:95},
    {name:'Santa Maria de Mataró',x:-13983,z:6563,y:50},
    {name:'Montnegre',x:-1831,z:-6756,y:700}
  ],
  beacons:[
    {name:'Calella',x:2611.4,z:-904.8,y:50,colour:'white',rhythm:turns([.2,2.3],[.2,2.3],[.2,14.8]),focal:50,range:'18',tower:10,look:'own'},
    {name:'Arenys · Verde',x:-4845,z:2826,y:9,colour:'green',rhythm:turns([.5,1.5],[.5,4.5]),range:'5',tower:5,look:'post'},
    {name:'Arenys · Rojo',x:-4597,z:2496,y:6,colour:'red',rhythm:turns([.5,1.5],[.5,4.5]),range:'3',tower:4,look:'post'},
    {name:'Port Balís · Verde',x:-8978,z:4750,y:8,colour:'green',rhythm:turns([.5,1.5],[.5,1.5],[.5,1.5],[.5,5.5]),range:'5',tower:4,look:'post'},
    {name:'Port Balís · Rojo',x:-9252,z:4917,y:6,colour:'red',rhythm:turns([.5,1.5],[.5,1.5],[.5,1.5],[.5,5.5]),range:'3',tower:4,look:'post'},
    {name:'Mataró · Verde',x:-14184,z:8192,y:15,colour:'green',rhythm:turns([.5,1.5],[.5,1.5],[.5,1.5],[.5,9.5]),range:'5',tower:6,look:'post'},
    {name:'Blanes · Rojo',x:15169,z:-8156,y:7,colour:'red',rhythm:turns([1,2]),range:'5',tower:4,look:'post'}
  ],
  tiles:'7-0 7-1 6-1 6-2 5-2 4-2 4-3 3-2 3-3 1-3 2-3 2-4 1-4 0-4 0-5'.split(' '),
  // Harbours; corners and sizes, as in scripts/mapas/litoral_rocas.py.
  crags:[{name:'arenys',x:-5024,z:2176,w:768,d:736,built:true},{name:'balis',x:-9440,z:4352,w:704,d:640,built:true},{name:'mataro',x:-14400,z:7392,w:672,d:864,built:true}],
  walls:[0xf1ece0,0xefe7d6,0xe8dcc4,0xe6d3b6,0xecdcc0,0xe3cba6,0xd9b48c,0xdfc3a4,0xcf9a78,0xf3eee3],
  anchorages:[{x:-5180,z:2640,r:60,n:7},{x:4300,z:-1230,r:60,n:6},{x:-13480,z:7330,r:60,n:5}],
  churches:[],
  names:[{name:'Blanes',x:14777,z:-8451},{name:'Platja de s’Abanell',x:13850,z:-7000},{name:'Sant Andreu de Llavaneres',x:-10300,z:3900},{name:'Montnegre',x:-1831,z:-6756},{name:'Cabrera de Mar',x:-16000,z:7000}]
}
