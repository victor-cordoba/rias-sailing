import type {Beach,People} from './beach-people.ts'

// Who is on the sand between Grifeu and Cerbère on a summer morning: plans
// read on the orthophotos of the ICGC (CC BY 4.0) and of the IGN of France
// (Licence Ouverte 2.0). Metres of the map of Creus.
export const borderBeaches:readonly (Beach&{name:string})[]=[
  {name:'Platja de Grifeu',people:96,bathers:22,parasols:20,seed:5,
    sand:[[-10666,-10632],[-10654,-10662],[-10642,-10682],[-10622,-10702],[-10602,-10719],[-10580,-10724.5],[-10563,-10723],[-10564,-10731],[-10584,-10740],[-10620,-10742],[-10636,-10734],[-10656,-10720],[-10670,-10704],[-10679,-10688],[-10675,-10656],[-10671,-10632]],
    clear:[{x:-10638,z:-10720,r:6},{x:-10605,z:-10743,r:5}]},
  {name:'Colera, junto al puerto',people:70,bathers:16,parasols:18,seed:11,
    sand:[[-10592,-13348],[-10577,-13331],[-10564,-13314],[-10545,-13301],[-10521,-13288],[-10495,-13283],[-10498,-13243],[-10531,-13247],[-10559,-13262],[-10582,-13272],[-10592,-13293]]},
  {name:'Colera, playa del norte',people:44,bathers:10,parasols:10,seed:23,
    sand:[[-10647,-13495],[-10642,-13485],[-10646,-13459],[-10645,-13430],[-10640,-13396],[-10627,-13367],[-10636,-13361],[-10649,-13371],[-10666,-13392],[-10674,-13419],[-10697,-13430],[-10693,-13451],[-10678,-13476]],
    clear:[{x:-10681,z:-13413,r:9}]},
  {name:'Platja Gran de Portbou',people:84,bathers:20,parasols:20,seed:31,
    sand:[[-10260,-15868],[-10247,-15831],[-10235,-15808],[-10215,-15780],[-10191,-15758.5],[-10159,-15748],[-10121,-15738],[-10120,-15745],[-10139,-15751.5],[-10166,-15762.5],[-10186,-15775.5],[-10204,-15796],[-10224,-15821],[-10237,-15839],[-10249,-15863],[-10253,-15876]]},
  {name:'Plage de Cerbère',people:34,bathers:10,parasols:7,seed:43,
    sand:[[-9813,-17400],[-9811,-17430],[-9806,-17453],[-9798,-17472],[-9790,-17462],[-9796,-17443],[-9801,-17425],[-9807,-17400]]}
]
export function borderLife(people:People){for(const b of borderBeaches)people.beach(b)}
