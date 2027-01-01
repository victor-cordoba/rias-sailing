// Measured places between Port de la Selva and the cape, in metres of the map
// of Creus. Plans from the orthophoto of the IGN and heights from the LiDAR of
// the ICGC (scripts/mapas/creus_norte.py); no drawing, only figures.
export const tower={x:2540.6,z:-3776.2,roof:80.6}
/** Closed plans of the lighthouse: outline, top and whether it has a parapet. */
export const keepers:{plan:[number,number][],top:number,edge:number}[]=[
  {plan:[[2528.2,-3780.9],[2547.9,-3781.6],[2549.8,-3777],[2549.8,-3763.2],[2541.6,-3762.3],[2529.4,-3762.6]],top:80.6,edge:.35},
  {plan:[[2527,-3786.6],[2529.9,-3790.3],[2543.8,-3791.6],[2544.8,-3783.9],[2541,-3783.6],[2532.2,-3781.3],[2527.4,-3780.9]],top:81.1,edge:.5},
  {plan:[[2521.4,-3755.6],[2529,-3765.1],[2541.6,-3762.3],[2542,-3758],[2536.4,-3757],[2536,-3749.9],[2523.2,-3749.6]],top:80,edge:.3},
  {plan:[[2504.6,-3757.3],[2508.3,-3760.6],[2521.4,-3753.8],[2519.6,-3749.9]],top:79.3,edge:.9}
]
export const barracks={x:2451.1,z:-3770.7,w:10.9,d:20.6,top:85.6}
/** Rocks of animales.bin: bearing in radians from north, clockwise, towards
 *  which their drawn face looks. The camel is measured; the other two stand
 *  somewhere near their real spot. */
export const beasts=[
  {name:'Es Camell',x:908.8,z:-4500.5,face:0,scale:1,sink:-.2},
  {name:'Es Conill de Culip',x:1689,z:-4658,face:Math.PI*1.08,scale:1.25,sink:-.2},
  {name:'La Foca',x:1046,z:-4722,face:Math.PI*1.1,scale:1.15,sink:.9}
]
export const church={x:-6594.5,z:-5899.5,turn:-.21,length:23,width:19,eaves:24.6,ridge:29.7,
  tower:{x:-6599.5,z:-5911,side:6.6,top:41.4},apse:{x:-6573,z:-5898,r:10.5,top:25.2}}
/** Quays of the port by their edge, with the sea on the left hand. */
export const quays:{line:[number,number][],top:number,parapet?:number}[]=[
  {line:[[-6894,-6447],[-6909,-6414],[-6924,-6340],[-6997,-6203],[-6991,-6191],[-6979,-6188.5],[-6966.5,-6201],[-6911,-6325],[-6880,-6316]],top:1.65},
  {line:[[-6724,-6175],[-6731,-6200],[-6662,-6073],[-6660,-6060]],top:1.5},
  {line:[[-6713,-5951.5],[-6797.3,-5969.2],[-6815.9,-5884.5],[-6717,-5866],[-6716,-5807]],top:1.55},
  {line:[[-6716,-5807],[-6816,-5819],[-6819,-5812],[-6716,-5799]],top:1.6}
]
/** Seaward wall of the breakwater, over its road. */
export const seawall:[number,number][]=[[-6907,-6416],[-6921,-6341],[-6993,-6206]]
/** Fishermen's hall on the quay, under three red roofs. */
export const hall={plan:[[-6745,-5931.5],[-6684.5,-5920],[-6687,-5887],[-6746,-5900],[-6751,-5911]] as [number,number][],eaves:8.2,ridge:10.6}
