import type {Far} from './world.ts'

// The Ebro Delta, from L'Ampolla to the border at the Sénia: two bays closed
// by sand, mussel farms on stilts, rice down to the sea, the mouth of the
// river and the last harbours of Catalonia. Lights have the rhythm and range
// of the seamarks of OpenStreetMap, which quote the official list. Scenery,
// not a chart: the bars of the delta move every winter.
const turns=(...rhythm:[number,number][])=>rhythm
export const delta:Far={
  id:'delta',name:'Delta de l’Ebre',sea:'Delta de l’Ebre',origin:{lat:40.68,lon:.7},
  bounds:{x:-18432,z:-18432,width:36864,depth:36864},
  // Garbí, the sea breeze of a summer afternoon.
  wind:{from:200,knots:12},
  water:.75,
  starts:[
    {name:'L’Ampolla',x:1110,z:-14290,look:325,course:110},
    {name:'Cap Roig',x:2880,z:-15250,look:320,course:110},
    {name:'Badia del Fangar',x:4392,z:-10550,look:240,course:290},
    {name:'Far del Fangar',x:5750,z:-12630,look:175,course:290},
    {name:'Riumar',x:11900,z:-5830,look:215,course:290},
    {name:'Gola de l’Ebre',x:14840,z:-5300,look:270,course:110},
    {name:'Illa de Buda',x:15700,z:-2700,look:270,course:110},
    {name:'Els Eucaliptus',x:7310,z:3230,look:320,course:110},
    {name:'El Trabucador',x:2160,z:8160,look:300,course:110},
    {name:'Punta de la Banya',x:-2980,z:13780,look:330,course:110},
    {name:'Badia dels Alfacs',x:-4850,z:7030,look:345,course:110},
    {name:'La Ràpita',x:-8990,z:7590,look:325,course:110},
    {name:'Les Cases d’Alcanar',x:-13820,z:14400,look:300,course:110},
    {name:'Sòl de Riu',x:-15260,z:17040,look:290,course:110}
  ],
  zones:[
    {name:'L’Ampolla y el Fangar',places:[
      ['Cap Roig','Calas rojas entre pinos, al pie de las casas'],
      ['L’Ampolla','El pueblo y su puerto, donde empieza el delta'],
      ['Badia del Fangar','Las muscleras, sobre pilotes'],
      ['Far del Fangar','El faro solo en medio de la arena']
    ]},
    {name:'La boca del Ebro',places:[
      ['Riumar','Dunas y casas bajas'],
      ['Gola de l’Ebre','Donde el río sale al mar'],
      ['Illa de Buda','Lagunas y cañas a ras de agua'],
      ['Els Eucaliptus','Playa larga con los arrozales detrás']
    ]},
    {name:'Els Alfacs',places:[
      ['El Trabucador','Seis kilómetros de arena entre dos mares'],
      ['Punta de la Banya','El faro y las dunas del extremo sur'],
      ['Badia dels Alfacs','Más muscleras, al abrigo de todo'],
      ['La Ràpita','El puerto mayor del delta, bajo el Montsià']
    ]},
    {name:'El final de Cataluña',places:[
      ['Les Cases d’Alcanar','Barcas, casas de colores y langostinos'],
      ['Sòl de Riu','La torre y la boca del Sénia']
    ]}
  ],
  landmarks:[
    {name:'Sant Joan Baptista',x:792,z:-14770,y:25},
    {name:'Far del Fangar',x:5773,z:-12284,y:23},
    {name:'Mirador del Zigurat',x:13285,z:-4436,y:9},
    {name:'Torre de Sant Joan',x:628,z:4971,y:10},
    {name:'Far de la Banya',x:-3250,z:13294,y:30},
    {name:'Santa Maria Trinitat',x:-9102,z:6721,y:45},
    {name:'Torre de la Guardiola',x:-9625,z:6273,y:119},
    {name:'Cementera d’Alcanar',x:-13030,z:11640,y:30},
    {name:'Torre de Sòl de Riu',x:-15990,z:17471,y:22}
  ],
  beacons:[
    {name:'El Fangar',x:5773,z:-12284,y:20,colour:'white',rhythm:turns([.8,1.2],[.8,2.4],[.8,6]),focal:20,range:'12',tower:20,look:'own'},
    {name:'Punta de la Banya',x:-3250,z:13294,y:27,colour:'white',rhythm:turns([1,2],[1,8]),focal:27,range:'12',tower:27,look:'own'},
    {name:'La Ràpita',x:-9676,z:8040,y:10,colour:'red',rhythm:turns([1,1],[1,1],[1,1],[1,3]),focal:10,range:'11',tower:9,look:'own'},
    {name:'La Corballera',x:-8792,z:11549,y:13,colour:'green',rhythm:turns([1,2]),range:'5',tower:11,look:'post'},
    {name:'L’Ampolla · Verde',x:892,z:-14193,y:10,colour:'green',rhythm:turns([1,3]),range:'5',tower:6,look:'post'},
    {name:'L’Ampolla · Rojo',x:809,z:-14382,y:4,colour:'red',rhythm:turns([1,4]),range:'3',tower:3,look:'post'},
    {name:'La Ràpita · Espigón',x:-8051,z:7884,y:8,colour:'red',rhythm:turns([.5,1.5],[.5,5.5]),range:'5',tower:5,look:'post'},
    {name:'La Ràpita · Verde',x:-8512,z:7353,y:5,colour:'green',rhythm:turns([1,4]),range:'3',tower:3,look:'post'},
    {name:'Alcanar · Verde',x:-12476,z:11918,y:8,colour:'green',rhythm:turns([1,4]),range:'5',tower:5,look:'post'},
    {name:'Alcanar · Rojo',x:-12116,z:12052,y:10,colour:'red',rhythm:turns([1,4]),range:'5',tower:5,look:'post'},
    {name:'Les Cases · Verde',x:-14140,z:14255,y:7,colour:'green',rhythm:turns([1,3]),range:'3',tower:4,look:'post'},
    {name:'Les Cases · Rojo',x:-13989,z:14240,y:8,colour:'red',rhythm:turns([.5,1.5],[.5,7.5]),range:'5',tower:5,look:'post'}
  ],
  tiles:'5-0 4-0 4-1 5-1 6-1 5-2 6-2 7-2 7-3 8-3 6-3 5-3 7-4 6-4 6-5 5-5 4-5 3-5 2-6 3-6 4-6 5-6 4-7 3-7 2-7 1-7 1-6 0-7 0-8 1-8'.split(' '),
  // The harbours; corners and sizes, as in scripts/mapas/litoral_rocas.py.
  crags:[{name:'ampolla',x:256,z:-14976,w:1056,d:928,built:true},{name:'rapita',x:-9088,z:6432,w:1504,d:1504,built:true},{name:'ciment',x:-12992,z:11584,w:960,d:736,built:true},{name:'cases',x:-14400,z:13952,w:512,d:448,built:true}],
  walls:[0xf4f1e9,0xf1ece0,0xefe4cd,0xe6d3b0,0xe3cba6,0xf4f1e9,0xefe8d9,0xdfc3a4,0xe9ddc6,0xd9b48c],
  anchorages:[{x:2050,z:-14350,r:60,n:4},{x:-9350,z:8350,r:70,n:4},{x:-1500,z:11200,r:80,n:4}],
  churches:[],
  names:[{name:'Deltebre',x:1700,z:-4400},{name:'Sant Jaume d’Enveja',x:1600,z:-2900},{name:'Amposta',x:-10100,z:-3600},{name:'Serra del Montsià',x:-13500,z:5500},{name:'Poble Nou del Delta',x:-800,z:3700},{name:'Alcanar',x:-18000,z:15200}]
}
