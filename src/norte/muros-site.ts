import type {Plan} from './barbanza.ts'
import type {P} from './barbanza-site.ts'

// Plans of the harbours of the ría of Muros and Noia, in metres of the game.
// Edges of quays, moles and sheds and the berths of the boats are read on the
// 2023 orthophoto and the 2 m relief of the Xunta (© Instituto de Estudos do
// Territorio. Xunta de Galicia); most of the pontoons and the lights, from
// OpenStreetMap (ODbL). Heights, colours and superstructures are scenery.
const white=0xf1efe6,clay=0xa9694e

/** Seaward edge of each quay, with the sea on the left, its depth and its top. */
const quays:Plan['quays']=[
  // Muros: the old basin under the arcades, and its arm.
  {line:[[-27209,-59196],[-27126,-59049]],depth:9,top:3.5},
  {line:[[-27122,-59047],[-27030,-59093]],depth:12,top:3.5},
  {line:[[-27085,-59179],[-27134,-59236],[-27209,-59196]],depth:9,top:3.4},
  {line:[[-27168,-59232],[-27130,-59256],[-27072,-59187],[-27085,-59176]],depth:9,top:3.4},
  // The platform between the two basins, and the fishing quay.
  {line:[[-27030,-59098],[-27037,-59172],[-27012,-59181],[-26971,-59085]],depth:24,top:3.5},
  {line:[[-26971,-59085],[-26866,-59130]],depth:16,top:3.6},
  {line:[[-26866,-59130],[-26922,-59321],[-26924,-59345]],depth:22,top:3.8},
  {line:[[-26924,-59345],[-26892,-59354]],depth:14,top:3.8},
  {line:[[-26892,-59354],[-26833,-59154]],depth:20,top:3.8},
  // Porto do Son: the fishing quay along its breakwater, and the old basin.
  {line:[[-22564,-53918],[-22631,-53826]],depth:25,top:3.7},
  {line:[[-22631,-53826],[-22647,-53807],[-22631,-53736],[-22647,-53709]],depth:12,top:3.6},
  {line:[[-22647,-53709],[-22748,-53680]],depth:12,top:3.6},
  {line:[[-22748,-53675],[-22699,-53620],[-22654,-53593],[-22608,-53579]],depth:8,top:3.4},
  {line:[[-22608,-53579],[-22609,-53702],[-22586,-53702]],depth:9,top:3.5},
  // Portosín: the platform of the fish market and the one of the yacht club.
  {line:[[-18204,-57742],[-18157,-57739]],depth:12,top:4},
  {line:[[-18154,-57752],[-18157.5,-57640],[-18160,-57554]],depth:50,top:4},
  {line:[[-18160,-57554],[-18195,-57515]],depth:26,top:4},
  {line:[[-18195,-57515],[-18201,-57440],[-18203,-57388]],depth:20,top:4},
  {line:[[-18203,-57388],[-18173,-57388],[-18174,-57285]],depth:30,top:3.9},
  {line:[[-18077,-57429],[-18074,-57523],[-17982,-57520]],depth:24,top:4},
  {line:[[-17982,-57520],[-17982,-57504],[-17948,-57500]],depth:12,top:3.8},
  {line:[[-17942,-57428],[-17961,-57428],[-17961,-57441],[-18006,-57441],[-18076,-57433]],depth:13,top:3.9},
  {line:[[-17907,-57505],[-17907,-57567],[-17848,-57565]],depth:12,top:3.9},
  {line:[[-17803,-57651],[-17845,-57689],[-17845,-57715],[-17814,-57716]],depth:10,top:3.7},
  {line:[[-17836,-57738],[-17835,-57833]],depth:12,top:3.7},
  // Testal, the harbour of Noia.
  {line:[[-14978,-60859],[-14888,-60821],[-14879,-60808]],depth:15,top:3.5},
  // O Freixo: the promenade, its stone piers and the long quay.
  {line:[[-17925,-61469],[-17932,-61404],[-17936,-61330],[-17946,-61292]],depth:8,top:3.3},
  {line:[[-17938,-61275],[-17929,-61232],[-17913,-61190],[-17895,-61138]],depth:10,top:3.3},
  {line:[[-17895,-61138],[-17892,-61112]],depth:10,top:3.3},
  // Portocubelo.
  {line:[[-33643,-62451],[-33698,-62425]],depth:18,top:3.9},
  {line:[[-33698,-62425],[-33728,-62378]],depth:10,top:3.6}
]
const dikes:Plan['dikes']=[
  {line:[[-22590,-53915],[-22567,-53944],[-22555,-53948],[-22478,-53928],[-22467,-53903]],width:8,top:4.5,left:5,right:3,wall:-1},
  {line:[[-22531,-53697],[-22456,-53791]],width:6,top:3.9,left:3,right:3,wall:0},
  {line:[[-18207,-57752],[-18205,-57830],[-18148,-57998]],width:8,top:4.5,left:6,right:3,wall:-1},
  {line:[[-17790,-57840],[-17981,-57846]],width:8,top:4,left:3,right:5,wall:1},
  {line:[[-33653,-62497],[-33588,-62522],[-33511,-62643]],width:10,top:4.6,left:5,right:3,wall:-1}
]
const armour:Plan['armour']=[
  {line:[[-22780,-53761],[-22699,-53784],[-22675,-53812],[-22594,-53919]],top:4.4,rows:5,wall:1.2},
  {line:[[-18222,-57378],[-18219,-57480],[-18218,-57560],[-18213,-57660],[-18212,-57752]],top:4.3,rows:5,wall:1.3},
  {line:[[-33755,-62395],[-33732,-62458],[-33709,-62483],[-33656,-62499]],top:4.5,rows:5,wall:1},
  {line:[[-22504,-59752],[-22473,-59703]],top:1.9,rows:2,wall:0}
]
/** Piers built in the water, on their axis: from the shore outwards. */
const moles:Plan['moles']=[
  {from:[-14990,-60903],to:[-14953,-60984],width:4,top:3.1},
  {from:[-14879,-60806],to:[-14862,-60801],width:5,top:3.1},
  {from:[-17944,-61279],to:[-17896,-61290],width:15,top:3.2},
  {from:[-17927,-61228],to:[-17880,-61240],width:14,top:3.2},
  {from:[-17911,-61179],to:[-17857,-61192],width:15,top:3.2},
  {from:[-17884,-61096],to:[-17758,-61135],width:10,top:3.6},
  {from:[-33645,-62451],to:[-33621,-62457],width:4,top:3.7},
  // Cabanas, the bent jetty of a salting house.
  {from:[-22560,-59694],to:[-22498,-59684],width:5,top:2.7},
  {from:[-22500,-59684],to:[-22460,-59690],width:5,top:2.7},
  // Broña, A Barquiña and the landing of Esteiro.
  {from:[-16864,-62040],to:[-16895,-61998],width:4,top:2.6},
  {from:[-20566,-60548],to:[-20536,-60530],width:5,top:2.7},
  {from:[-20342,-55639],to:[-20295,-55617],width:5,top:3}
]
/** Slipways, from the top down into the water. */
const ramps:Plan['ramps']=[
  {from:[-27204,-59224],to:[-27152,-59252],width:28,top:3.3},
  {from:[-22550,-53712],to:[-22517,-53762],width:32,top:3.3},
  {from:[-17927,-57503],to:[-17926,-57548],width:36,top:3.7},
  {from:[-17812,-57722],to:[-17846,-57723],width:12,top:3.5},
  {from:[-14987,-60866],to:[-14973,-60908],width:24,top:3.3},
  {from:[-33732,-62362],to:[-33752,-62314],width:16,top:3.4}
]
/** Long sheds: ends of the ridge, span, eaves, walls, roof. */
const sheds:Plan['sheds']=[
  // Muros, the fish market.
  {a:[-26941,-59070],b:[-26893,-59093],span:14,eaves:5,wall:white,roof:0xa3b1bd},
  {a:[-22760,-53743],b:[-22749,-53705],span:17,eaves:5.5,wall:white,roof:0xe6e8e4},
  {a:[-22741,-53748],b:[-22731,-53724],span:17,eaves:5,wall:white,roof:clay},
  {a:[-22714,-53760],b:[-22700,-53716],span:12,eaves:5,wall:white,roof:clay},
  {a:[-22670,-53765],b:[-22660,-53730],span:24,eaves:6.5,wall:white,roof:clay},
  {a:[-18174,-57625],b:[-18174,-57564],span:27,eaves:7.5,wall:white,roof:0xb0584e},
  {a:[-18196,-57618],b:[-18196,-57564],span:15,eaves:5,wall:white,roof:clay},
  {a:[-18071,-57486],b:[-18016,-57484],span:24,eaves:6.5,wall:white,roof:0xa9564a},
  {a:[-17884,-57537],b:[-17852,-57537],span:32,eaves:5,wall:0xe9e1d0,roof:clay},
  {a:[-17818,-57812],b:[-17818,-57782],span:15,eaves:6,wall:white,roof:0xd6dad8},
  {a:[-14999,-60816],b:[-14970,-60779],span:20,eaves:5.5,wall:white,roof:clay},
  {a:[-33686,-62445],b:[-33650,-62461],span:16,eaves:6,wall:white,roof:0xeeeeea}
]
const pontoons:Plan['pontoons']=[
  // Muros, small boats of the old basin.
  {from:[-27199,-59178],to:[-27129,-59213],craft:'open',pitch:3.3,left:6.2,right:6.2,fill:.92,width:2},
  {from:[-27183,-59146],to:[-27112,-59184],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.9,width:2},
  {from:[-27168,-59119],to:[-27083,-59161],craft:'open',pitch:3.3,left:7,right:7,fill:.9,width:2},
  {from:[-27148,-59087],to:[-27069,-59132],craft:'mussel',pitch:5.2,left:9,right:10,fill:.62,width:2},
  // Muros, the marina and the pontoon of the fishing fleet.
  {from:[-26991,-59146],to:[-27030,-59231],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  {from:[-27021,-59215],to:[-26933,-59256],craft:'yacht',pitch:4.6,left:10,right:8,fill:.68},
  {from:[-27021,-59215],to:[-27044,-59203],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  {from:[-27010,-59189],to:[-26927,-59226],craft:'yacht',pitch:4.6,left:8.5,right:11,fill:.7},
  {from:[-26991,-59145],to:[-26912,-59180],craft:'yacht',pitch:4.8,left:10,right:9,fill:.3},
  {from:[-26980,-59111],to:[-26901,-59144],craft:'yacht',pitch:4.2,left:9,right:7.5,fill:.75},
  {from:[-26932,-59319],to:[-27079,-59281],craft:'mussel',pitch:7,left:14,right:0,fill:.66},
  // Porto do Son.
  {from:[-22563,-53918],to:[-22497,-53900],craft:'mussel',pitch:5.4,left:7.5,right:11.5,fill:.85},
  {from:[-22631,-53825],to:[-22597,-53798],craft:'mussel',pitch:4.8,left:10,right:8,fill:.9},
  {from:[-22720,-53638],to:[-22692,-53675],craft:'open',pitch:3.3,left:6.2,right:6.2,fill:.9,width:2},
  {from:[-22697,-53621],to:[-22656,-53671],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.92,width:2},
  {from:[-22654,-53596],to:[-22632,-53657],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.92,width:2},
  // Portosín, the yacht club.
  {from:[-17835,-57741],to:[-17965,-57745],craft:'yacht',pitch:4.3,left:10,right:10.5,fill:.84},
  {from:[-17965,-57731],to:[-17965,-57759],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  {from:[-17844,-57745],to:[-17844,-57815],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  {from:[-17847,-57777],to:[-17925,-57778],craft:'yacht',pitch:4.2,left:8.5,right:8.5,fill:.76},
  {from:[-17847,-57814],to:[-17951,-57816],craft:'yacht',pitch:4,left:9.5,right:8,fill:.78},
  {from:[-17953,-57818],to:[-17953,-57778],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  {from:[-17955,-57799],to:[-17992,-57799],craft:'yacht',pitch:5.6,left:13,right:12,fill:.72},
  {from:[-17993,-57816],to:[-17993,-57775],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  {from:[-17845,-57687],to:[-17951,-57688],craft:'yacht',pitch:4.5,left:12,right:11,fill:.82},
  {from:[-17952,-57701],to:[-17952,-57666],craft:'yacht',pitch:5,left:0,right:0,fill:0},
  // Portosín, the boats of the village.
  {from:[-18068,-57434],to:[-18072,-57316],craft:'open',pitch:3.3,left:7,right:7,fill:.92,width:2},
  {from:[-18037,-57435],to:[-18042,-57324],craft:'open',pitch:3.3,left:7,right:7,fill:.92,width:2},
  // Testal: shellfishing boats, red and white, by the hundred.
  {from:[-14882,-60819],to:[-14856,-60878],craft:'open',pitch:3.5,left:0,right:6.5,fill:.7,width:2},
  {from:[-14880,-60835],to:[-14944,-60864],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.9,width:2},
  {from:[-14869,-60856],to:[-14934,-60885],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.9,width:2},
  {from:[-14859,-60877],to:[-14925,-60906],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.92,width:2},
  {from:[-14856,-60878],to:[-14846,-60873],craft:'open',pitch:5,left:0,right:0,fill:0,width:2},
  {from:[-14847,-60867],to:[-14823,-60922],craft:'open',pitch:3.5,left:0,right:6.5,fill:.6,width:2},
  {from:[-14836,-60896],to:[-14917,-60931],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.92,width:2},
  {from:[-14823,-60922],to:[-14913,-60960],craft:'open',pitch:3.4,left:7,right:0,fill:.7,width:3},
  // O Freixo.
  {from:[-17934,-61323],to:[-17801,-61366],craft:'open',pitch:5,left:0,right:0,fill:0},
  {from:[-17815,-61363],to:[-17843,-61455],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.93,width:2},
  {from:[-17841,-61354],to:[-17859,-61412],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.93,width:2},
  {from:[-17880,-61341],to:[-17854,-61258],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.85,width:2},
  {from:[-17856,-61349],to:[-17828,-61256],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.92,width:2},
  {from:[-17833,-61357],to:[-17801,-61253],craft:'open',pitch:3.3,left:6.5,right:6.5,fill:.9,width:2},
  {from:[-17802,-61367],to:[-17777,-61284],craft:'yacht',pitch:3.7,left:8,right:8,fill:.9,width:2},
  {from:[-17929,-61442],to:[-17900,-61438],craft:'open',pitch:5,left:0,right:0,fill:0,width:2},
  {from:[-17895,-61136],to:[-17840,-61154],craft:'mussel',pitch:5.6,left:0,right:8,fill:.6}
]
/** Floating breakwaters, without berths. */
const barriers:[P,P,number][]=[[[-26944,-59336],[-27083,-59319],5],[[-17799,-61453],[-17712,-61190],4],[[-17835,-61474],[-17802,-61458],5],[[-17781,-61225],[-17737,-61242],4]]
/** Larger boats alongside: x, z, bow in degrees clockwise from north, length, paint. */
const alongside:Plan['alongside']=[
  [-26848,-59217,344,17,0xa33a30],[-26841.5,-59219,344,19,0xdfe3e2],
  [-22574,-53894,36,24,0x2d5a7c],[-22595,-53867,36,27,0xdfe3e2],[-22614,-53842,36,13,0x2f7a63],[-22591,-53792,32,16,0xe0672c],[-22634,-53721,32,11,0xd9d4c4],
  [-18150,-57712,4,26,0x2d5a7c],[-18142.5,-57710,4,24,0xdfe3e2],[-18151.5,-57681,4,25,0x2f7a63],[-18144,-57679,4,25,0xdfe3e2],[-18153.5,-57651,4,22,0xdfe3e2],
  [-18153.5,-57605,0,20,0xb5463a],[-18146.5,-57605,0,21,0xdfe3e2],[-18155,-57569,2,25,0xdfe3e2],[-18147.5,-57569,2,23,0x2d5a7c],
  [-18166,-57539,42,22,0xb5463a],[-18159.5,-57533,42,23,0x3b86a8],[-18152.5,-57527,42,21,0x2f7a63],[-18184,-57519,42,16,0xdfe3e2],
  [-18192,-57493,5,23,0x3b86a8],[-18185,-57492,5,20,0xdfe3e2],[-18194,-57465,5,25,0xdfe3e2],[-18187.5,-57463,5,15,0xd9d4c4],[-18197.5,-57444,4,15,0xdfe3e2],[-18192.5,-57445,4,14,0x2d5a7c],
  [-18198,-57425,4,19,0xd9d4c4],[-18191.5,-57425,4,17,0x3b86a8],[-18200,-57406,2,16,0xb5463a],[-18195,-57406,2,13,0xdfe3e2],[-18170,-57371,4,15,0xdfe3e2],[-18165,-57371,4,14,0xd9d4c4],
  [-18057,-57527,92,12,0xdfe3e2],[-18039,-57526.5,92,14,0xb5463a],[-17992,-57525,92,13,0x2f7a63],[-18080,-57464,2,12,0x3b86a8],
  [-17773,-61140,73,24,0x3b86a8],[-17797,-61133,73,15,0xd9d4c4],[-17853.5,-61193,347,18,0x2d5a7c],
  [-14962,-60857,67,12,0xdfe3e2],[-33672,-62432,65,13,white]
]
/** Open boats at their buoys. */
const moored:P[]=[
  [-27208,-59366],[-22734,-53677],[-22727,-53666],[-22680,-53615],[-22627,-53593],[-22618,-53590],[-22610,-53601],
  [-17958,-57581],[-17956,-57561],[-17899,-57576],[-17888,-57575],[-17958,-57513],[-17972,-57516],[-17950,-57382],[-18000,-57417],[-18005,-57412],[-18016,-57411],[-18012,-57420],
  [-18069,-57274],[-18061,-57274],[-18030,-57273],[-18092,-57269],[-14881,-61018],[-14847,-60979],
  [-17912,-61383],[-17918,-61371],[-17893,-61378],[-17873,-61368],[-17798,-61522],[-17751,-61431],
  [-33658,-62422],[-33644,-62420],[-33611,-62437],[-33579,-62422],[-33601,-62402],[-33617,-62395],[-33603,-62382],[-33570,-62376],[-33677,-62393],[-33682,-62379],[-33664,-62373],[-33647,-62374],
  [-33697,-62380],[-33683,-62359],[-33695,-62347],[-33638,-62355],[-33619,-62359],[-33581,-62358],[-33600,-62345],[-33655,-62338],[-33627,-62338],[-33695,-62333],[-33708,-62328],[-33638,-62324],
  [-33604,-62330],[-33684,-62316],[-33697,-62313],[-33649,-62312],[-33632,-62301],[-33673,-62298],[-33686,-62300],[-33560,-62473],[-33528,-62450],
  [-22512,-59697],[-22509,-59693],[-22488,-59694],[-22490,-59676],[-24330,-60560],[-24290,-60610],[-24370,-60500]
]
/** Rows of parked cars: from, to, spacing, share of bays taken. */
const parking:Plan['parking']=[
  [[-27214,-59183],[-27148,-59066],2.8,.9],[[-27098,-59061],[-27034,-59090],2.6,.85],[[-27198,-59210],[-27142,-59240],2.6,.85],
  [[-26899,-59320],[-26885,-59290],3.4,.6],[[-22605,-53690],[-22603,-53590],3.1,.6],[[-22740,-53690],[-22655,-53715],3.1,.7],
  [[-18206,-57345],[-18206,-57295],2.7,.85],[[-18196,-57345],[-18196,-57295],2.7,.75],[[-17826,-57772],[-17826,-57744],2.8,.8],[[-17816,-57772],[-17816,-57744],2.8,.8],[[-14966,-60846],[-14900,-60818],3.1,.6],[[-14956,-60830],[-14906,-60808],3.1,.5]
]
/** Piles of gear at the edge of the working quays: from, to, top. */
const gear:Plan['gear']=[
  [[-26873,-59140],[-26915,-59290],3.8],[[-26850,-59190],[-26882,-59300],3.8],[[-22580,-53908],[-22640,-53824],3.7],[[-18164,-57728],[-18166,-57662],4],[[-18207,-57492],[-18209,-57408],4],[[-18068,-57515],[-17992,-57512],4],[[-17870,-61101],[-17775,-61130],3.6],[[-33690,-62436],[-33650,-62454],3.9]
]
export const plan:Plan={quays,dikes,armour,moles,ramps,sheds,alongside,pontoons,barriers,moored,parking,gear}
