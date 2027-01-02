import type {Far} from './world.ts'

// Barcelona from the sea: the end of the Maresme, Badalona, the beaches and
// the harbours of the city. A map of its own, so that none weighs more on a
// phone. Lights have the rhythm and range of the seamarks of OpenStreetMap,
// which quote the official list. Scenery, not a chart.
const turns=(...rhythm:[number,number][])=>rhythm
export const barcelona:Far={
  id:'barcelona',name:'Barcelona',sea:'Litoral de Barcelona',origin:{lat:41.45,lon:2.305},
  bounds:{x:-16384,z:-12288,width:32768,depth:28672},
  // Garbí, the sea breeze of a summer afternoon.
  wind:{from:200,knots:12},
  water:.5,
  starts:[
    {name:'La Barceloneta',x:-8990,z:7950,look:290,course:150},
    {name:'Hotel Vela',x:-9230,z:9200,look:300,course:150},
    {name:'Port Vell',x:-10465,z:8415,look:325,course:115},
    {name:'Port Olímpic',x:-8420,z:7440,look:305,course:150},
    {name:'Bogatell',x:-7930,z:6590,look:300,course:150},
    {name:'La Mar Bella',x:-7390,z:5960,look:300,course:150},
    {name:'El Fòrum',x:-6010,z:4760,look:290,course:150},
    {name:'Badalona',x:-4560,z:1180,look:285,course:150},
    {name:'Montgat',x:-2080,z:-1340,look:310,course:110},
    {name:'El Masnou',x:860,z:-2460,look:330,course:110},
    {name:'Premià de Mar',x:5290,z:-4000,look:335,course:110},
    {name:'Vilassar de Mar',x:7560,z:-5480,look:330,course:110}
  ],
  zones:[
    {name:'El frente de la ciudad',places:[
      ['La Barceloneta','La playa de la ciudad, de las torres al hotel Vela'],
      ['Hotel Vela','El hotel con forma de vela y la bocana norte'],
      ['Port Vell','Colón, las Golondrinas y el teleférico'],
      ['Port Olímpic','Las dos torres y el Pez dorado'],
      ['Bogatell','Espigones, arena y la Sagrada Família al fondo'],
      ['La Mar Bella','Las playas del Poblenou']
    ]},
    {name:'Del Besòs a Badalona',places:[
      ['El Fòrum','La gran placa solar y las tres chimeneas'],
      ['Badalona','El Pont del Petroli, 250 metros mar adentro'],
      ['Montgat','El turó de Montgat y el tren en la orilla']
    ]},
    {name:'Baix Maresme',places:[
      ['El Masnou','El puerto y la playa de Ocata'],
      ['Premià de Mar','Puerto y playa junto a la vía'],
      ['Vilassar de Mar','Playas entre espigones']
    ]}
  ],
  landmarks:[
    {name:'Hotel W',x:-9561,z:9039,y:99},
    {name:'Torre Mapfre',x:-8971,z:6922,y:154},
    {name:'Hotel Arts',x:-9066,z:7015,y:154},
    {name:'Torre Glòries',x:-9624,z:5171,y:145},
    {name:'Sagrada Família',x:-10889,z:5160,y:172},
    {name:'Monument a Colom',x:-10604,z:8250,y:60},
    {name:'Torre Jaume I',x:-10410,z:8665,y:107},
    {name:'Torre Sant Sebastià',x:-9768,z:8543,y:78},
    {name:'Castell de Montjuïc',x:-11579,z:9596,y:185},
    {name:'Far de Montjuïc',x:-11582,z:9899,y:108},
    {name:'Tibidabo',x:-15515,z:3109,y:575},
    {name:'Torre de Collserola',x:-15897,z:3641,y:730},
    {name:'Les Tres Xemeneies',x:-5820,z:2620,y:200},
    {name:'Pont del Petroli',x:-4700,z:1120,y:8}
  ],
  beacons:[
    {name:'Montjuïc',x:-11582,z:9899,y:108,colour:'white',rhythm:turns([1,1],[1,12]),focal:108,range:'26',tower:13,look:'own'},
    {name:'Bocana nord · Verde',x:-9975,z:10253,y:13,colour:'green',rhythm:turns([.5,1.5],[.5,4.5]),range:'5',tower:6,look:'post'},
    {name:'Dic de l’Est · Rojo',x:-11003,z:10396,y:9,colour:'red',rhythm:turns([.5,1.5],[.5,1.5],[.5,4.5]),range:'3',tower:5,look:'post'},
    {name:'Bocana sud · Verde',x:-11029,z:14717,y:14,colour:'green',rhythm:turns([.5,4.5]),range:'7',tower:6,look:'post'},
    {name:'Bocana sud · Rojo',x:-11506,z:15434,y:14,colour:'red',rhythm:turns([.5,4.5]),range:'7',tower:6,look:'post'},
    {name:'El Fòrum · Rojo',x:-6397,z:4626,y:7,colour:'red',rhythm:turns([1,3]),range:'3',tower:4,look:'post'},
    {name:'El Fòrum · Verde',x:-6301,z:4559,y:9,colour:'green',rhythm:turns([1,3]),range:'5',tower:5,look:'post'},
    {name:'El Masnou · Verde',x:518,z:-2616,y:10,colour:'green',rhythm:turns([.5,2],[.5,9]),range:'5',tower:5,look:'post'},
    {name:'El Masnou · Rojo',x:619,z:-2757,y:5,colour:'red',rhythm:turns([.5,2],[.5,9]),range:'3',tower:3,look:'post'},
    {name:'Premià · Verde',x:4994,z:-4190,y:6,colour:'green',rhythm:turns([.5,2.5]),range:'5',tower:4,look:'post'}
  ],
  tiles:'6-0 7-0 4-1 5-1 6-1 2-2 3-2 4-2 5-2 2-3 1-3 1-4 2-4 0-4 0-5 1-5 0-6 1-6'.split(' '),
  // Harbours; corners and sizes, as in scripts/mapas/litoral_rocas.py.
  crags:[{name:'masnou',x:256,z:-3168,w:768,d:576,built:true},{name:'premia',x:4896,z:-4672,w:608,d:576,built:true},{name:'badalona',x:-5568,z:1344,w:608,d:768,built:true},
    {name:'forum',x:-6688,z:3616,w:704,d:1024,built:true},{name:'olimpic',x:-9120,z:6720,w:640,d:704,built:true},{name:'vell',x:-10656,z:7616,w:1376,d:1024,built:true},{name:'vela',x:-10112,z:8640,w:736,d:1056,built:true}],
  walls:[0xefe7d6,0xe8dcc4,0xe3cba6,0xd9c3a0,0xdfc3a4,0xcf9a78,0xc08a68,0xd8cdb8,0xf1ece0,0xb98a6a],
  anchorages:[{x:-8640,z:7820,r:80,n:5},{x:-4480,z:780,r:60,n:4}],
  churches:[],
  names:[{name:'Sant Adrià de Besòs',x:-6900,z:2300},{name:'Montjuïc',x:-11800,z:9000},{name:'Zona Franca',x:-13600,z:12600},{name:'Poblenou',x:-8500,z:5500},{name:'Mataró',x:11900,z:-9600},{name:'El Prat',x:-15500,z:15400}]
}
