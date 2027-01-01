// Plans of the harbours between Rianxo and A Pobra do Caramiñal, in metres of
// the game. Edges of quays, moles and sheds and the berths of the boats are read
// on the 2023 orthophoto and the 2 m relief of the Xunta (© Instituto de Estudos
// do Territorio. Xunta de Galicia); the pontoons, from OpenStreetMap (ODbL).
// Heights of sheds, colours and superstructures are scenery, not surveyed.
export type P=readonly [x:number,z:number]
const white=0xf1efe6,tile=0xa9694e

/** Seaward edge of each quay, with the sea on the left, its depth and its top. */
export const quays:{line:P[],depth:number,top:number}[]=[
  // A Pobra: fishing quay, sea wall of the Alameda, central pier and car park.
  {line:[[-16848,-40643],[-16988,-40597],[-17098,-40553]],depth:14,top:3.7},
  {line:[[-17098,-40553],[-17151,-40492],[-17193,-40439],[-17222,-40405],[-17230,-40371],[-17230,-40318],[-17222,-40297],[-17198,-40284]],depth:7,top:3.7},
  {line:[[-17198,-40284],[-16969,-40270],[-16962,-40258],[-16941,-40208]],depth:11,top:3.5},
  {line:[[-16964,-40197],[-16977,-40245],[-16988,-40250],[-17175,-40258],[-17180,-40250],[-17186,-40192],[-17184,-40155],[-17167,-40050],[-17164,-40020]],depth:11,top:3.5},
  // The long platform at the end of its breakwater, and the road to it.
  {line:[[-16698,-40118],[-16754,-40458]],depth:14,top:3.7},
  {line:[[-16751,-40446],[-16733,-40449],[-16723,-40463],[-16727,-40497],[-16741,-40518],[-16785,-40576],[-16848,-40643]],depth:9,top:3.7},
  // Cabo de Cruz: yard of the marina, mussel quay, the quays by the town.
  {line:[[-13082,-41606],[-13150,-41613],[-13203,-41618]],depth:62,top:3.9},
  {line:[[-13203,-41618],[-13199,-41674]],depth:12,top:3.9},
  {line:[[-13357,-41230],[-13387,-41110]],depth:14,top:3.5},
  {line:[[-13387,-41110],[-13362,-41097],[-13355,-41103],[-13200,-41021]],depth:16,top:3.5},
  {line:[[-13200,-41021],[-13200,-41095],[-13177,-41095],[-13203,-41178]],depth:10,top:3.5},
  {line:[[-13182,-41200],[-13192,-41218]],depth:9,top:3.7},
  {line:[[-13170,-41240],[-13122,-41307],[-13110,-41307],[-13109,-41245]],depth:8,top:3.8},
  // Escarabote.
  {line:[[-14313,-43735],[-14300,-43705],[-14397,-43634]],depth:10,top:3.4},
  {line:[[-14388,-43636],[-14378,-43563]],depth:9,top:3.4},
  {line:[[-14222,-43856],[-14187,-43804],[-14240,-43766]],depth:10,top:4.6},
  // Rianxo: fishing basin, north quay and the promenade of the old town.
  {line:[[-7771,-44718],[-7772,-44861]],depth:12,top:3.7},
  {line:[[-7749,-44876],[-7747,-45036]],depth:12,top:3.7},
  {line:[[-7790,-45053],[-7794,-45146]],depth:12,top:3.6},
  {line:[[-7794,-45156],[-7706,-45155],[-7624,-45159],[-7579,-45194],[-7571,-45232],[-7556,-45273],[-7541,-45333]],depth:9,top:3.7},
  {line:[[-7541,-45333],[-7500,-45450],[-7455,-45575]],depth:8,top:4.1},
  // Bodión: the cannery quays and their pier.
  {line:[[-10494,-45305],[-10532,-45127]],depth:72,top:4.2},
  {line:[[-10569,-45131],[-10596,-45046],[-10609,-44962],[-10654,-44935]],depth:12,top:4},
  {line:[[-10672,-44906],[-10682,-44924],[-10700,-44934],[-10718,-44900],[-10786,-44930]],depth:12,top:3.8}
]
/** Rubble dikes on their axis, from the root to the head: width of the crest,
 *  rows of stone to the left and to the right (none beside a quay), and the
 *  side of the wave wall, −1 left, 1 right. */
export const dikes:{line:P[],width:number,top:number,left:number,right:number,wall:number}[]=[
  {line:[[-13105,-41674],[-13150,-41679],[-13300,-41691],[-13380,-41696],[-13385,-41690],[-13420,-41540],[-13417,-41526],[-13367,-41476]],width:8,top:4.1,left:3,right:5,wall:1},
  {line:[[-13205,-40992],[-13300,-41047],[-13410,-41109],[-13558,-41186],[-13562,-41196],[-13507,-41442]],width:12,top:3.9,left:5,right:3,wall:-1},
  {line:[[-13400,-41108],[-13379,-41236]],width:11,top:3.5,left:3,right:0,wall:0},
  {line:[[-14352,-43527],[-14300,-43530],[-14268,-43535],[-14193,-43573]],width:11,top:3.9,left:0,right:4,wall:1},
  {line:[[-7716,-44712],[-8049,-44712],[-8059,-44722],[-8059,-44842],[-8044,-45040],[-8040,-45153],[-8003,-45152]],width:9,top:3.8,left:3,right:2,wall:-1},
  {line:[[-7790,-45151.5],[-7918,-45151.5]],width:9,top:4,left:2,right:2,wall:0},
  {line:[[-7892.5,-45158],[-7891,-45260]],width:5,top:3.4,left:3,right:3,wall:0},
  {line:[[-7447,-44646],[-7465,-44535]],width:3,top:2.4,left:2,right:2,wall:0}
]
/** Loose armour with the sea on the left. */
export const armour:{line:P[],top:number,rows:number,wall:number}[]=[
  {line:[[-16900,-40739],[-16833,-40661],[-16722,-40539],[-16706,-40497],[-16696,-40434],[-16656,-40234],[-16648,-40171],[-16656,-40147],[-16696,-40135]],top:3.9,rows:5,wall:1.3},
  {line:[[-13150,-40957],[-13205,-40986]],top:3.9,rows:4,wall:1.2},
  {line:[[-7711,-44706],[-7708,-44650],[-7705,-44594],[-7680,-44588],[-7652,-44556],[-7612,-44556]],top:3.4,rows:3,wall:0}
]
/** Piers built in the water, on their axis: from the shore outwards. */
export const moles:{from:P,to:P,width:number,top:number,piles?:boolean}[]=[
  {from:[-16952,-40216],to:[-16952,-40190],width:23,top:3.5},
  {from:[-17093,-40550],to:[-17088,-40540],width:5,top:2.6},
  {from:[-7540,-45332],to:[-7630,-45394],width:5,top:3.9,piles:true},
  {from:[-7661,-45355],to:[-7604,-45436],width:9,top:3.9,piles:true},
  {from:[-7455,-45576],to:[-7452,-45588],width:5,top:2.9},
  {from:[-7453,-45586],to:[-7436,-45600],width:5,top:2.9},
  {from:[-7436,-45598],to:[-7430,-45635],width:5,top:2.9},
  {from:[-10664,-44935],to:[-10664.5,-44846],width:15,top:3.8},
  {from:[-12532,-42617],to:[-12519,-42664],width:6,top:2.8},
  {from:[-13094,-41243],to:[-13090,-41261],width:5,top:3.2},
  {from:[-13091,-41260],to:[-13047,-41267],width:5,top:3.2},
  {from:[-13090,-40976],to:[-13060,-40969],width:4,top:2.4},
  {from:[-14188,-43804],to:[-14197,-43795],width:4,top:4.2}
]
/** Slipways, from the top down into the water. */
export const ramps:{from:P,to:P,width:number,top:number}[]=[
  {from:[-16978,-40603],to:[-16950,-40520],width:18,top:3.6},
  {from:[-16902,-40628],to:[-16885,-40565],width:29,top:3.6},
  {from:[-17128,-40536],to:[-17084,-40500],width:16,top:3.4},
  {from:[-17172,-40024],to:[-17114,-40036],width:16,top:3.3},
  {from:[-13176,-41232],to:[-13232,-41263],width:25,top:3.6},
  {from:[-13188,-41182],to:[-13214,-41196],width:20,top:3.4},
  {from:[-14384,-43548],to:[-14346,-43550],width:24,top:3.2},
  {from:[-7762,-45150],to:[-7757,-45222],width:22,top:3.7},
  {from:[-7728,-45150],to:[-7732,-45196],width:40,top:3.7},
  {from:[-7738,-44868],to:[-7794,-44868],width:13,top:3.6},
  {from:[-7736,-45044],to:[-7788,-45044],width:15,top:3.6}
]
/** Long sheds: ends of the ridge, span, eaves, walls, roof. */
export const sheds:{a:P,b:P,span:number,eaves:number,wall:number,roof:number}[]=[
  {a:[-16977,-40663],b:[-16952,-40671],span:21,eaves:6,wall:white,roof:0xdfe3e2},
  {a:[-16951,-40671],b:[-16917,-40681],span:21,eaves:7.2,wall:0xd9dfe2,roof:0xa9bccb},
  {a:[-16894,-40683],b:[-16870,-40681],span:16,eaves:5.5,wall:white,roof:0x9fa6a8},
  {a:[-16672,-40233],b:[-16665,-40193],span:12,eaves:5.5,wall:white,roof:0xeeeeea},
  {a:[-16664,-40184],b:[-16660,-40166],span:12,eaves:4.6,wall:white,roof:0x7fb0cf},
  {a:[-17077,-40265],b:[-17046,-40263],span:9,eaves:3.8,wall:white,roof:tile},
  {a:[-13274,-41037],b:[-13211,-41001],span:10,eaves:5,wall:white,roof:0xeeeeea},
  {a:[-13350,-41091],b:[-13337,-41084],span:9,eaves:3.6,wall:white,roof:0xe2ddd2},
  {a:[-13133,-41262],b:[-13155,-41230],span:21,eaves:5.5,wall:0xd9dfe2,roof:0xaab1b2},
  {a:[-7788,-45077],b:[-7727,-45077],span:28,eaves:8,wall:0xe6e6e0,roof:0x4f6f94},
  {a:[-7788,-45106],b:[-7727,-45106],span:28,eaves:8,wall:0xe6e6e0,roof:0x4f6f94},
  {a:[-7711,-45068],b:[-7667,-45068],span:28,eaves:7,wall:white,roof:0xeeeeea},
  {a:[-7713,-45100],b:[-7684,-45100],span:17,eaves:5,wall:white,roof:0x9fa6a8},
  {a:[-7713,-45128],b:[-7687,-45128],span:17,eaves:5,wall:white,roof:0x9fa6a8},
  {a:[-7698,-45036],b:[-7698,-44992],span:16,eaves:4,wall:white,roof:0x8f9698},
  {a:[-7698,-44986],b:[-7698,-44920],span:16,eaves:4,wall:white,roof:0x8f9698},
  {a:[-7665,-44986],b:[-7665,-44922],span:16,eaves:4,wall:white,roof:0x8f9698},
  {a:[-7665,-44915],b:[-7665,-44880],span:16,eaves:4,wall:white,roof:0x8f9698},
  {a:[-7756,-44847],b:[-7726,-44847],span:17,eaves:5.5,wall:white,roof:0xa5a7a2},
  {a:[-7756,-44824],b:[-7726,-44824],span:20,eaves:6,wall:white,roof:0xcdd0cc},
  {a:[-10781,-45027],b:[-10692,-44994],span:56,eaves:9,wall:0xe4e6e2,roof:0xf0f1ee},
  {a:[-10577,-45238],b:[-10600,-45102],span:29,eaves:8,wall:0xe4e6e2,roof:0xf0f1ee}
]
/** Discs where the houses read from the flight give way to those sheds. */
export const pads:{x:number,z:number,r:number}[]=sheds.flatMap(({a,b,span})=>{
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(length/span)
  return Array.from({length:n},(_,i)=>({x:a[0]+(b[0]-a[0])*(i+.5)/n,z:a[1]+(b[1]-a[1])*(i+.5)/n,r:Math.min(span*.75,30)}))
})
export type Craft='mussel'|'open'|'yacht'
/** Pontoons from the shore to the end: boats to the left and to the right
 *  (length, 0 for none), spacing and how many of the berths are taken. */
export const pontoons:{from:P,to:P,craft:Craft,pitch:number,left:number,right:number,fill:number,width?:number}[]=[
  // A Pobra, fishing.
  {from:[-17011,-40272],to:[-17002,-40415],craft:'mussel',pitch:5.2,left:14,right:15,fill:.86},
  {from:[-17090,-40277],to:[-17081,-40414],craft:'mussel',pitch:5.2,left:0,right:12,fill:.8},
  {from:[-17172,-40283],to:[-17160,-40378],craft:'open',pitch:3.1,left:6.2,right:6.2,fill:.92,width:2},
  {from:[-17143,-40281],to:[-17132,-40376],craft:'open',pitch:3.1,left:6.2,right:6.2,fill:.88,width:2},
  // A Pobra, marina.
  {from:[-17086,-40250],to:[-17076,-40216],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  {from:[-17076,-40216],to:[-17033,-40062],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  ...([[[-17074,-40210],[-17038,-40220],7],[[-17075,-40213],[-17121,-40200],7.5],[[-17068,-40188],[-16996,-40208],9],[[-17069,-40191],[-17115,-40178],8],
    [[-17058,-40152],[-16986,-40173],9.5],[[-17061,-40162],[-17108,-40150],8.5],[[-17047,-40112],[-16939,-40141],10.5],[[-17053,-40133],[-17101,-40121],9],
    [[-17044,-40100],[-17091,-40087],9.5]] as [P,P,number][]).map(([from,to,size])=>({from,to,craft:'yacht' as const,pitch:4.3,left:size,right:size,fill:.72})),
  {from:[-17033,-40062],to:[-16931,-40090],craft:'yacht',pitch:5.2,left:11,right:0,fill:.45},
  {from:[-17033,-40062],to:[-17069,-40052],craft:'yacht',pitch:5,left:0,right:10,fill:.5},
  // Cabo de Cruz: the mussel fleet, the small boats and the marina.
  {from:[-13372,-41162],to:[-13342,-41293],craft:'mussel',pitch:6,left:0,right:0,fill:0,width:3.2},
  {from:[-13342,-41293],to:[-13324,-41367],craft:'mussel',pitch:6,left:0,right:0,fill:0,width:3.2},
  {from:[-13324,-41367],to:[-13446,-41394],craft:'mussel',pitch:5.9,left:17,right:0,fill:.9,width:3.2},
  {from:[-13324,-41367],to:[-13258,-41352],craft:'mussel',pitch:5.9,left:0,right:15,fill:.8,width:3.2},
  {from:[-13345,-41277],to:[-13465,-41305],craft:'mussel',pitch:5.6,left:16,right:16,fill:.84,width:3.2},
  {from:[-13342,-41293],to:[-13274,-41278],craft:'mussel',pitch:5.6,left:15,right:16,fill:.86,width:3.2},
  {from:[-13399,-41204],to:[-13484,-41224],craft:'mussel',pitch:5.8,left:16,right:16,fill:.8,width:3.2},
  {from:[-13358,-41222],to:[-13293,-41207],craft:'mussel',pitch:5.6,left:15,right:13,fill:.62,width:3.2},
  {from:[-13372,-41162],to:[-13308,-41147],craft:'mussel',pitch:6.5,left:13,right:0,fill:.5,width:3.2},
  {from:[-13125,-41309],to:[-13107,-41334],craft:'open',pitch:4,left:0,right:0,fill:0},
  {from:[-13107,-41334],to:[-13088,-41412],craft:'open',pitch:4,left:0,right:0,fill:0},
  ...([[[-13090,-41406],[-13148,-41420]],[[-13096,-41381],[-13154,-41395]],[[-13101,-41358],[-13160,-41371]]] as [P,P][])
    .map(([from,to])=>({from,to,craft:'open' as const,pitch:3.4,left:6.8,right:6.8,fill:.9,width:2})),
  {from:[-13195,-41615],to:[-13216,-41616],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  {from:[-13216,-41616],to:[-13212,-41655],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  {from:[-13216,-41616],to:[-13222,-41548],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  {from:[-13212,-41655],to:[-13354,-41669],craft:'open',pitch:3.5,left:7,right:0,fill:.92},
  {from:[-13215,-41630],to:[-13341,-41641],craft:'yacht',pitch:4,left:7.5,right:8,fill:.86},
  {from:[-13218,-41592],to:[-13315,-41602],craft:'yacht',pitch:4.2,left:9,right:9,fill:.72},
  {from:[-13222,-41548],to:[-13338,-41559],craft:'yacht',pitch:4.6,left:0,right:10.5,fill:.72},
  // Escarabote.
  {from:[-14204,-43797],to:[-14189,-43779],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  {from:[-14189,-43779],to:[-14194,-43638],craft:'yacht',pitch:5,left:0,right:0,fill:0,width:3.2},
  {from:[-14191,-43746],to:[-14254,-43723],craft:'yacht',pitch:3.9,left:7,right:7,fill:.85},
  {from:[-14192,-43713],to:[-14280,-43681],craft:'yacht',pitch:4,left:8,right:8,fill:.88},
  {from:[-14193,-43675],to:[-14270,-43646],craft:'yacht',pitch:4.2,left:9.5,right:8.5,fill:.8},
  {from:[-14377,-43578],to:[-14273,-43607],craft:'open',pitch:3.5,left:6.5,right:6.5,fill:.85,width:2},
  // Rianxo: fishing boats, small boats and yachts.
  {from:[-7792,-45058],to:[-7835,-45058],craft:'mussel',pitch:5.4,left:0,right:12,fill:.7},
  {from:[-7835,-45058],to:[-7940,-45058],craft:'mussel',pitch:5.3,left:12,right:13,fill:.84},
  {from:[-7835,-45058],to:[-7835,-44917],craft:'mussel',pitch:5.4,left:13,right:0,fill:.78},
  {from:[-7836,-44983],to:[-7953,-44983],craft:'mussel',pitch:5.3,left:11,right:12.5,fill:.76},
  {from:[-7835,-44917],to:[-7965,-44917],craft:'mussel',pitch:5.4,left:14,right:10.5,fill:.82},
  {from:[-8019,-44718],to:[-8015,-44845],craft:'open',pitch:3.9,left:6.2,right:6.2,fill:.94,width:1.8},
  {from:[-7986,-44718],to:[-7981,-44833],craft:'open',pitch:3.9,left:6.2,right:6.2,fill:.9,width:1.8},
  {from:[-7772,-44749],to:[-7929,-44756],craft:'yacht',pitch:3.9,left:7.5,right:8,fill:.9},
  {from:[-7853,-44752],to:[-7850,-44814],craft:'open',pitch:5,left:0,right:0,fill:0},
  {from:[-7850,-44814],to:[-7918,-44826],craft:'yacht',pitch:4.3,left:8.5,right:8.5,fill:.85}
]
/** Floating breakwaters, without berths. */
export const barriers:[P,P,number][]=[[[-16937,-40199],[-16924,-40202],3],[[-16923,-40200],[-16891,-40083],4],[[-16890,-40080],[-16880,-40042],4],[[-16944,-40251],[-16936,-40228],3]]
/** Larger boats alongside: x, z, bow in degrees clockwise from north, length, paint. */
export const alongside:readonly (readonly [x:number,z:number,bow:number,size:number,paint:number])[]=[
  [-7757.5,-44960,0,19,0x3f9f9a],[-7753,-44934,0,10,0x2d5a7c],[-7845,-45165,82,18,0xb5463a],[-7642,-45163.5,92,18,white],
  [-16838,-40622,346,14,0xb5463a],[-13188,-41262,305,20,0x6b4a33],[-14246,-43572,70,15,0xa33a30],[-14275,-43556,76,11,white]
]
/** Open boats at their buoys. */
export const moored:readonly P[]=[
  [-17138,-40496],[-17127,-40493],[-17125,-40461],[-17079,-40468],[-17166,-40447],[-17171,-40434],[-17181,-40424],[-17190,-40410],[-17202,-40390],[-17205,-40378],[-17213,-40347],[-17219,-40318],[-17207,-40303],
  [-17146,-40240],[-17125,-40245],[-17172,-40231],[-17163,-40137],[-17156,-40129],[-17161,-40106],[-17128,-40084],[-17121,-40078],[-17150,-40062],
  [-13115,-41538],[-13159,-41514],[-13062,-41412],[-13072,-41364],[-13049,-41354],[-13047,-41329],[-13101,-41298],
  [-14331,-43668],[-14315,-43665],[-14309,-43662],[-14302,-43655],[-14326,-43649],[-14326,-43634],[-14312,-43637],[-14361,-43627],[-14361,-43618],[-14356,-43612],[-14309,-43628],[-14335,-43556],
  [-7783,-44833],[-7783,-44808],[-7784,-44791],[-7781,-44767],[-7807,-45133],[-7813,-44823],[-7920,-44726],[-7904,-44725],[-7888,-44726],[-7869,-44725],[-7848,-44726],[-7833,-44727],[-7820,-44727],[-7797,-44728]
]
/** Rows of parked cars: from, to, spacing, share of bays taken. */
export const parking:[P,P,number,number][]=[
  [[-17223,-40245],[-17223,-40165],2.9,.7],[[-17209,-40245],[-17209,-40165],2.9,.7],[[-17196,-40245],[-17196,-40165],2.9,.6],
  [[-17218,-40145],[-17205,-40060],2.9,.7],[[-17205,-40145],[-17191,-40060],2.9,.7],
  [[-17170,-40272],[-17090,-40267],2.9,.7],[[-17040,-40266],[-16980,-40261],2.9,.7],
  [[-14257,-43811],[-14226,-43843],2.9,.8],[[-14238,-43787],[-14204,-43808],2.9,.8],
  [[-7730,-45030],[-7730,-44910],3.2,.5],[[-7680,-45142],[-7630,-45142],3.1,.6],[[-7760,-44775],[-7725,-44775],3,.5]
]
/** Piles of gear at the edge of the working quays: from, to, top. */
export const gear:[P,P,number][]=[
  [[-16744,-40430],[-16686,-40130],3.7],[[-16990,-40606],[-16860,-40648],3.7],[[-13340,-41086],[-13212,-41020],3.5],[[-13366,-41215],[-13394,-41112],3.5],
  [[-13190,-41030],[-13190,-41088],3.5],[[-7737,-44885],[-7737,-45025],3.7],[[-14386,-43625],[-14388,-43580],3.4]
]
