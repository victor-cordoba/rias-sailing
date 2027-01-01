import type {Far} from './world.ts'

// Costa Brava, from the Medes to Palamós: Begur, Calella and Llafranc. A map
// of its own, so that the one of Creus carries nothing more. Lights have the
// rhythm and range of the seamarks of OpenStreetMap, which quote the official
// list. Scenery, not a chart.
const turns=(...rhythm:[number,number][])=>rhythm
// Granite: pale, pink and ochre, with sand and pines down to the water.
const granite={pale:[.54,.42,.32],warm:[.48,.29,.185],sand:true,wood:true} as const
const crag=(name:string,x:number,z:number,w:number,d:number)=>({name,x,z,w,d,small:true,stone:{...granite,pale:[...granite.pale] as [number,number,number],warm:[...granite.warm] as [number,number,number]}})
export const brava:Far={
  id:'brava',name:'Costa Brava',sea:'Costa Brava',origin:{lat:41.914,lon:3.176},
  bounds:{x:-12288,z:-16384,width:24576,depth:28672},
  // Garbí, the sea breeze of a summer afternoon.
  wind:{from:200,knots:12},
  starts:[
    {name:'Calella de Palafrugell',x:900,z:3130,look:340,course:110},
    {name:'Llafranc',x:1740,z:2520,look:325,course:115},
    {name:'Tamariu',x:3060,z:-310,look:262,course:95},
    {name:'Aiguablava',x:3600,z:-2490,look:225,course:85},
    {name:'Sa Tuna',x:4640,z:-5480,look:212,course:80},
    {name:'Sa Riera',x:3160,z:-6760,look:225,course:85},
    {name:'Platja de Pals',x:2800,z:-8500,look:265,course:90},
    {name:'Illes Formigues',x:1060,z:5860,look:300,course:110},
    {name:'Castell · Cala s’Alguer',x:-1650,z:5990,look:325,course:130},
    {name:'La Fosca',x:-2420,z:6420,look:295,course:130},
    {name:'Palamós',x:-4560,z:7720,look:35,course:260}
  ],
  zones:[
    {name:'Calella y Llafranc',places:[
      ['Calella de Palafrugell','Casas blancas y arcos sobre la arena'],
      ['Llafranc','La playa y el puerto, bajo el faro'],
      ['Tamariu','Una cala entre pinos'],
      ['Illes Formigues','Peñas bajas frente a la costa']
    ]},
    {name:'Calas de Begur',places:[
      ['Aiguablava','Agua clara al pie del Parador'],
      ['Sa Tuna','Casas de pescadores junto al agua'],
      ['Sa Riera','La cala que mira a las Medes'],
      ['Platja de Pals','Arena larga hasta L’Estartit']
    ]},
    {name:'Palamós',places:[
      ['Castell · Cala s’Alguer','Playa sin casas y barracas de colores'],
      ['La Fosca','La roca que parte la playa'],
      ['Palamós','El puerto y el barrio viejo']
    ]}
  ],
  landmarks:[
    {name:'Far de Sant Sebastià',x:2194,z:1992,y:167},
    {name:'Les Voltes · Calella',x:742,z:2838,y:6},
    {name:'Sant Pere de Calella',x:803,z:2705,y:40},
    {name:'Castell de Begur',x:2691,z:-4716,y:256},
    {name:'Parador d’Aiguablava',x:3500,z:-2232,y:50},
    {name:'Illa Roja',x:2864,z:-7002,y:22},
    {name:'Cap Roig',x:122,z:4080,y:45},
    {name:'Illes Formigues',x:801,z:5712,y:10},
    {name:'Cala s’Alguer',x:-2000,z:5765,y:6},
    {name:'Castell de Sant Esteve',x:-2352,z:6195,y:22},
    {name:'Santa Maria de Palamós',x:-3924,z:7455,y:40},
    {name:'Far de Palamós',x:-3874,z:8049,y:22}
  ],
  beacons:[
    {name:'Sant Sebastià',x:2187.3,z:1994,y:167,colour:'white',rhythm:turns([.2,4.8]),focal:167,range:'32',tower:12,look:'own'},
    {name:'Palamós',x:-3874,z:8049,y:22,colour:'white',rhythm:turns([1.5,1.5],[1.5,1.5],[1.5,1.5],[1.5,1.5],[4.5,1.5]),focal:22,range:'18',tower:8,look:'own'},
    {name:'Illes Formigues',x:800,z:5708,y:14,colour:'white',rhythm:turns([.5,1.5],[.5,1.5],[.5,4.5]),focal:14,range:'6',tower:6,look:'post'},
    {name:'Llafranc · Verde',x:1623,z:2339,y:6,colour:'green',rhythm:turns([.5,1],[.5,1],[.5,7.5]),range:'5',tower:4,look:'post'},
    {name:'Aiguablava · Verde',x:3422,z:-2641,y:6,colour:'green',rhythm:turns([1,2],[1,6]),range:'3',tower:4,look:'post'},
    {name:'Palamós · Rojo',x:-4172,z:7866,y:8,colour:'red',rhythm:turns([.5,1.5],[.5,4.5]),range:'3',tower:4,look:'post'},
    {name:'Palamós · Verde',x:-4630,z:8048,y:9,colour:'green',rhythm:turns([.5,2.5]),range:'5',tower:5,look:'post'},
    {name:'Marina de Palamós · Rojo',x:-3328,z:7646,y:7,colour:'red',rhythm:turns([.5,1.5],[.5,1.5],[.5,1.5],[.5,3.5]),range:'3',tower:4,look:'post'},
    {name:'Marina de Palamós · Verde',x:-3328,z:7760,y:8,colour:'green',rhythm:turns([.5,1.5],[.5,1.5],[.5,1.5],[.5,3.5]),range:'5',tower:5,look:'post'}
  ],
  tiles:'2-0 3-0 3-1 3-2 4-2 3-3 4-3 3-4 2-5 1-5 3-5'.split(' '),
  // Corners and sizes, as in scripts/mapas/brava_rocas.py.
  crags:[crag('riera',2624,-7296,640,1056),crag('tuna',3968,-5792,960,1024),crag('blava',3072,-2944,608,1280),crag('tamariu',2464,-672,544,768),
    crag('llafranc',1376,1760,1152,960),crag('calella',384,2688,992,480),crag('castell',-2880,5600,1696,896),crag('formigues',736,5632,320,320)],
  walls:[0xf4f1e9,0xf7f4ee,0xefe7d6,0xf3eee3,0xe8dcc4,0xf5f2ea,0xecdcc0,0xe3cba6,0xf2ecdf,0xe6d3b6],
  anchorages:[{x:900,z:3010,r:130,n:38},{x:690,z:2950,r:60,n:12},{x:1590,z:2420,r:95,n:22},{x:2810,z:-280,r:110,n:20},{x:3350,z:-2460,r:130,n:28},{x:4600,z:-5200,r:65,n:16},{x:3010,z:-6640,r:60,n:10},{x:-2030,z:5860,r:55,n:7},{x:-2560,z:6270,r:70,n:9}],
  small:[{x:690,z:2950,r:70},{x:2700,z:-400,r:90},{x:4600,z:-5200,r:70},{x:3010,z:-6640,r:70},{x:-2030,z:5860,r:80}],
  churches:[{name:'Sant Pere de Begur',x:2601,z:-4484.4,turn:-1.56,length:33,width:20,height:12,tower:21,stone:true},
    {name:'Santa Maria de Palamós',x:-3924,z:7455,turn:3.14,length:38,width:25,height:14,tower:29,stone:true}],
  names:[{name:'L’Estartit',x:2300,z:-15100},{name:'Illes Medes',x:4200,z:-14700},{name:'Cap de Begur',x:4700,z:-4100},{name:'Cap Roig',x:420,z:4150},{name:'Cap de Planes',x:250,z:5250},{name:'Sant Antoni de Calonge',x:-5900,z:7900}]
}
