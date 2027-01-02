import type {Far} from './world.ts'

// From the delta of the Llobregat to Cubelles: the long beaches of Castelldefels,
// the limestone of the Garraf with the railway on its foot, Sitges and Vilanova.
// A map of its own, so that none weighs more on a phone. Lights have the rhythm
// and range of the seamarks of OpenStreetMap, which quote the official list.
// Scenery, not a chart.
const turns=(...rhythm:[number,number][])=>rhythm
export const garraf:Far={
  id:'garraf',name:'Garraf',sea:'Costa del Garraf',origin:{lat:41.25,lon:1.88},
  bounds:{x:-20480,z:-12288,width:40960,depth:28672},
  // Garbí, the sea breeze of a summer afternoon.
  wind:{from:200,knots:12},
  water:.4,
  starts:[
    {name:'Sitges',x:-6030,z:2110,look:42,course:110},
    {name:'Cala de Garraf',x:2290,z:-200,look:325,course:110},
    {name:'Port Ginesta',x:3240,z:-400,look:30,course:110},
    {name:'Castelldefels',x:7250,z:-1020,look:350,course:110},
    {name:'Gavà Mar',x:12150,z:-1380,look:350,course:110},
    {name:'El Prat',x:17150,z:-2650,look:320,course:150},
    {name:'Vallcarca',x:-700,z:1480,look:290,course:110},
    {name:'Aiguadolç',x:-4560,z:2270,look:340,course:110},
    {name:'Terramar',x:-7150,z:2960,look:330,course:110},
    {name:'Far de Sant Cristòfol',x:-11560,z:4130,look:325,course:110},
    {name:'Port de Vilanova',x:-12420,z:5170,look:355,course:110},
    {name:'Ribes Roges',x:-13150,z:4640,look:350,course:150},
    {name:'Cubelles',x:-16450,z:5930,look:330,course:110}
  ],
  zones:[
    {name:'El Baix Llobregat',places:[
      ['El Prat','Playas abiertas y los aviones del aeropuerto'],
      ['Gavà Mar','Pinos y villas detrás de la arena'],
      ['Castelldefels','Cinco kilómetros de playa y el castillo al fondo']
    ]},
    {name:'El macizo del Garraf',places:[
      ['Port Ginesta','El puerto grande al pie de la montaña'],
      ['Cala de Garraf','Las casetas verdes y blancas sobre la arena'],
      ['Vallcarca','El muelle y la cementera entre acantilados']
    ]},
    {name:'Sitges',places:[
      ['Aiguadolç','El puerto deportivo y los hoteles'],
      ['Sitges','La iglesia sobre la Punta, entre dos playas'],
      ['Terramar','El paseo de las villas y los espigones']
    ]},
    {name:'Vilanova y Cubelles',places:[
      ['Far de Sant Cristòfol','El faro y la playa del Far'],
      ['Port de Vilanova','Pesqueros, lonja y veleros'],
      ['Ribes Roges','La playa de la Torre Blava'],
      ['Cubelles','Playa larga junto al Foix']
    ]}
  ],
  landmarks:[
    {name:'Sant Bartomeu i Santa Tecla',x:-5712,z:1702,y:45},
    {name:'Casetes del Garraf',x:1965,z:-470,y:8},
    {name:'Castell de Castelldefels',x:8207,z:-3809,y:75},
    {name:'Aeroport de Barcelona',x:15971,z:-4254,y:40},
    {name:'Cementera de Vallcarca',x:-1700,z:920,y:110},
    {name:'Hotel Melià Sitges',x:-4690,z:1480,y:45},
    {name:'Ermita de Sant Sebastià',x:-5227,z:1507,y:20},
    {name:'Far de Sant Cristòfol',x:-11933,z:3674,y:27},
    {name:'Torre Blava',x:-12936,z:3945,y:14},
    {name:'Estació de Garraf',x:1886,z:-498,y:20}
  ],
  beacons:[
    {name:'Sant Cristòfol',x:-11933,z:3674.3,y:27,colour:'white',rhythm:turns([.2,1.5],[.2,1.5],[.2,4.4]),focal:27,range:'19',tower:21,look:'own'},
    {name:'Vilanova · Rojo',x:-12616,z:4660,y:15,colour:'red',rhythm:turns([.5,2],[.5,4]),range:'3',tower:6,look:'post'},
    {name:'Vilanova · Verde',x:-12576,z:4885,y:18,colour:'green',rhythm:turns([.5,1.5],[.5,4.5]),range:'5',tower:8,look:'post'},
    {name:'Vallcarca · Verde',x:-1193,z:1475,y:10,colour:'green',rhythm:turns([.5,1.5],[.5,1.5],[.5,1.5],[.5,6.5]),range:'4',tower:5,look:'post'},
    {name:'Garraf · Rojo',x:1675,z:79,y:4,colour:'red',rhythm:turns([.5,1.5],[.5,1.5],[.5,4.5]),range:'3',tower:3,look:'post'},
    {name:'Garraf · Verde',x:1604,z:142,y:7,colour:'green',rhythm:turns([.5,1.5],[.5,1.5],[.5,4.5]),range:'5',tower:4,look:'post'},
    {name:'Ginesta · Rojo',x:3422,z:-740,y:5,colour:'red',rhythm:turns([.5,1.5],[.5,7.5]),range:'3',tower:3,look:'post'},
    {name:'Ginesta · Verde',x:3410,z:-641,y:8,colour:'green',rhythm:turns([.5,1.5],[.5,7.5]),range:'5',tower:4,look:'post'}
  ],
  tiles:'9-1 9-2 8-1 8-2 7-2 6-2 5-2 5-3 4-2 4-3 3-3 2-3 2-4 1-3 1-4 0-4'.split(' '),
  // Harbours and the point of Sitges; corners and sizes, as in scripts/mapas/litoral_rocas.py.
  crags:[{name:'ginesta',x:3200,z:-1344,w:1088,d:768,built:true},{name:'garraf',x:1536,z:-672,w:768,d:896,built:true},{name:'vallcarca',x:-1792,z:800,w:832,d:736,built:true},
    {name:'aiguadolc',x:-4928,z:1632,w:608,d:448,built:true},{name:'sitges',x:-5984,z:1440,w:704,d:480,built:true},{name:'vilanova',x:-12800,z:3648,w:1024,d:1312,built:true}],
  walls:[0xf4f1e9,0xf1ece0,0xefe7d6,0xe8dcc4,0xe6d3b6,0xe3cba6,0xdfc3a4,0xcf9a78,0xf3eee3,0xd9c3a0],
  anchorages:[{x:-6150,z:2080,r:80,n:6},{x:2420,z:-420,r:50,n:5},{x:-13050,z:4620,r:60,n:4},{x:-1560,z:1300,r:35,n:2}],
  churches:[],
  names:[{name:'Massís del Garraf',x:2000,z:-5000},{name:'Viladecans',x:13000,z:-7600},{name:'Aeroport',x:15900,z:-4900},{name:'Sant Pere de Ribes',x:-9000,z:-900},{name:'Cunit',x:-19900,z:5900},{name:'Barcelona',x:19300,z:-11200}]
}
