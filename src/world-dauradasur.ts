import type {Far} from './world.ts'

// The south of the Costa Daurada, from Salou to L'Ametlla de Mar: hotels and
// beaches, the red and white light of the cape, the harbour of Cambrils, the
// two plants of Vandellòs under bare hills and the small coves of the south.
// A map of its own, so that none weighs more on a phone. Lights have the
// rhythm and range of the seamarks of OpenStreetMap, which quote the official
// list. Scenery, not a chart.
const turns=(...rhythm:[number,number][])=>rhythm
export const dauradasur:Far={
  id:'dauradasur',name:'Costa Daurada Sur',sea:'Costa Daurada',origin:{lat:40.98,lon:.98},
  bounds:{x:-20480,z:-16384,width:40960,depth:32768},
  // Garbí, the sea breeze of a summer afternoon.
  wind:{from:200,knots:12},
  water:.3,
  starts:[
    {name:'Salou',x:12900,z:-10200,look:330,course:110},
    {name:'Cap de Salou',x:16220,z:-8230,look:335,course:110},
    {name:'La Pineda',x:17260,z:-10730,look:290,course:110},
    {name:'Cala Crancs',x:15480,z:-8260,look:20,course:110},
    {name:'Cambrils',x:7040,z:-8890,look:340,course:110},
    {name:'Miami Platja',x:-2950,z:-3050,look:315,course:110},
    {name:'L’Hospitalet de l’Infant',x:-4210,z:-680,look:320,course:110},
    {name:'Platja del Torn',x:-7290,z:1500,look:310,course:110},
    {name:'Vandellòs',x:-9050,z:3480,look:330,course:110},
    {name:'L’Almadrava',x:-10100,z:4690,look:290,course:110},
    {name:'Calafat',x:-10670,z:6030,look:290,course:110},
    {name:'Sant Jordi d’Alfama',x:-12190,z:7780,look:300,course:110},
    {name:'L’Ametlla de Mar',x:-14720,z:11430,look:325,course:110},
    {name:'Port de l’Estany',x:-15590,z:12520,look:310,course:110},
    {name:'Cala Santes Creus',x:-16580,z:13390,look:310,course:110}
  ],
  zones:[
    {name:'Salou y Cambrils',places:[
      ['La Pineda','La playa ancha entre el cabo y el puerto de Tarragona'],
      ['Cap de Salou','El faro rojo y blanco entre pinos'],
      ['Cala Crancs','Calas de roca dorada bajo los hoteles'],
      ['Salou','La playa de Llevant, las palmeras y las montañas rusas detrás'],
      ['Cambrils','El puerto de pescadores y la Torre del Port']
    ]},
    {name:'De Miami Platja a Vandellòs',places:[
      ['Miami Platja','Calas al pie de las urbanizaciones'],
      ['L’Hospitalet de l’Infant','El puerto deportivo y la playa de l’Arenal'],
      ['Platja del Torn','Arena y dunas bajo un monte verde'],
      ['Vandellòs','La cúpula de la central y la torre verde de Vandellòs I'],
      ['L’Almadrava','Casas a ras de playa']
    ]},
    {name:'L’Ametlla de Mar',places:[
      ['Calafat','Un puerto pequeño metido en la roca'],
      ['Sant Jordi d’Alfama','El castillo sobre la cala'],
      ['L’Ametlla de Mar','La Cala, el pueblo de pescadores sobre su puerto'],
      ['Port de l’Estany','Una ría estrecha con barcas'],
      ['Cala Santes Creus','Pinos hasta el agua']
    ]}
  ],
  landmarks:[
    {name:'Far de Salou',x:16110,z:-8424,y:45},
    {name:'PortAventura',x:15184,z:-11946,y:120},
    {name:'Torre del Port',x:6717,z:-9494,y:22},
    {name:'Torre de l’Esquirol',x:8813,z:-9383,y:17},
    {name:'Torreó de Miami',x:-2804,z:-3448,y:31},
    {name:'Torre del Torn',x:-7473,z:1511,y:18},
    {name:'Vandellòs I',x:-8723,z:2803,y:71},
    {name:'Vandellòs II',x:-9624,z:3256,y:91},
    {name:'Castell de Sant Jordi d’Alfama',x:-12418,z:7630,y:16},
    {name:'L’Ametlla de Mar',x:-14881,z:10764,y:35}
  ],
  beacons:[
    {name:'Salou',x:16110,z:-8424,y:43,colour:'white',rhythm:turns([.2,3.1],[.2,3.1],[.2,3.1],[.2,9.9]),focal:43,range:'23',tower:11,look:'own'},
    {name:'Port de Salou · Rojo',x:12588,z:-10433,y:4,colour:'red',rhythm:turns([.5,1.5],[.5,5.5]),range:'3',tower:3,look:'post'},
    {name:'Port de Salou · Verde',x:12574,z:-10368,y:7,colour:'green',rhythm:turns([.5,1.5],[.5,5.5]),range:'5',tower:4,look:'post'},
    {name:'Cambrils · Verde',x:6750,z:-8906,y:15,colour:'green',rhythm:turns([1,3]),range:'5',tower:9,look:'post'},
    {name:'Cambrils · Rojo',x:6884,z:-9195,y:13,colour:'red',rhythm:turns([.5,1.5],[.5,5.5]),range:'3',tower:8,look:'post'},
    {name:'Hospitalet · Verde',x:-4444,z:-776,y:10,colour:'green',rhythm:turns([.5,1.5],[.5,1.5],[.5,1.5],[.5,3.5]),range:'5',tower:5,look:'post'},
    {name:'Hospitalet · Rojo',x:-4428,z:-870,y:5,colour:'red',rhythm:turns([.5,1.5]),range:'3',tower:3,look:'post'},
    {name:'Calafat · Verde',x:-10859,z:5969,y:9,colour:'green',rhythm:turns([1,4]),range:'5',tower:5,look:'post'},
    {name:'Calafat · Rojo',x:-10902,z:5888,y:5,colour:'red',rhythm:turns([.5,1.5],[.5,7.5]),range:'3',tower:3,look:'post'},
    {name:'Alfama · Verde',x:-12116,z:7382,y:8,colour:'green',rhythm:turns([.5,1.5],[.5,4.5]),range:'5',tower:4,look:'post'},
    {name:'L’Ametlla · Verde',x:-14877,z:11395,y:15,colour:'green',rhythm:turns([.5,1.5],[.5,1.5],[.5,4.5]),range:'5',tower:7,look:'post'},
    {name:'L’Ametlla · Rojo',x:-14939,z:11198,y:8,colour:'red',rhythm:turns([.5,1.5],[.5,4.5]),range:'3',tower:5,look:'post'},
    {name:'L’Estany · Verde',x:-15634,z:12357,y:8,colour:'green',rhythm:turns([.5,1.5],[.5,1.5],[.5,6.5]),range:'3',tower:4,look:'post'}
  ],
  tiles:'9-0 9-1 8-1 7-1 6-1 5-1 5-2 4-2 4-3 3-3 3-4 2-4 2-5 1-5 1-6 0-6 1-7 0-7'.split(' '),
  // Harbours and the rocks of the cape; corners and sizes, as in scripts/mapas/litoral_rocas.py.
  crags:[{name:'salou',x:12320,z:-10656,w:512,d:384,built:true},{name:'farsalou',x:15744,z:-9088,w:1216,d:832,built:true},{name:'cambrils',x:6464,z:-9600,w:864,d:800,built:true},
    {name:'hospitalet',x:-4928,z:-1248,w:960,d:544,built:true},{name:'calafat',x:-11072,z:5440,w:448,d:576,built:true},{name:'alfama',x:-12544,z:7072,w:608,d:672,built:true},
    {name:'ametlla',x:-15168,z:10560,w:640,d:928,built:true},{name:'estany',x:-15968,z:11968,w:512,d:640,built:true}],
  walls:[0xf1ece0,0xefe4cd,0xe8dcc4,0xe6d3b0,0xe3cba6,0xf4f1e9,0xdfc3a4,0xefe8d9,0xd9b48c,0xe9ddc6],
  anchorages:[{x:13500,z:-10250,r:80,n:6},{x:15300,z:-8420,r:50,n:3},{x:-12080,z:7700,r:45,n:3},{x:-7000,z:1550,r:60,n:4}],
  churches:[],
  names:[{name:'Reus',x:9500,z:-16000},{name:'Mont-roig del Camp',x:-2500,z:-11000},{name:'Serra de Llaberia',x:-9500,z:-6500},{name:'Coll de Balaguer',x:-9800,z:600},{name:'El Perelló',x:-19500,z:10500},{name:'Vila-seca',x:16900,z:-13900}]
}
