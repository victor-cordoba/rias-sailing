// What a sailor gets out of each star and figure. Own texts, no DOM. The
// numbers that change with the hour are worked out by the screen.
import {constellationOf,star,type Star} from './firmament.ts'

const almanac='Es una de las 57 estrellas que se eligieron para situarse en alta mar: con el sextante se mide su altura y el almanaque dice sobre qué punto de la Tierra está.'
const stars:Record<string,string>={
  polar:'Marca el norte. Está a menos de un grado del polo celeste, así que casi no se mueve en toda la noche. Su altura sobre el horizonte es, casi exacta, tu latitud: en la ría, unos 42°.',
  dubhe:'Es uno de los dos punteros del Carro. Traza la línea de Merak a Dubhe, alárgala cinco veces y llegas a la Polar: ahí está el norte.',
  merak:'Es el otro puntero del Carro. Desde aquí, la línea que pasa por Dubhe lleva a la Polar.',
  alioth:'La primera de la lanza del Carro y la que más brilla de las siete. En la ría no se pone nunca, aunque en su punto más bajo queda a 8° y un monte puede taparla.',
  mizar:'La del medio de la lanza. Con vista normal y cielo oscuro se le ve al lado una compañera más débil, Alcor. Es una prueba de vista muy antigua.',
  alcor:'La compañera de Mizar. Está a un quinto de grado, menos de la mitad del ancho de la Luna, y con vista normal y cielo oscuro se distinguen las dos.',
  alkaid:'La punta de la lanza del Carro. Sigue la curva de la lanza hacia fuera y llegas a Arturo; si continúas, a Espiga.',
  kochab:'La más brillante de la Osa Menor después de la Polar. Da la vuelta al polo en un día, al revés que las agujas del reloj, y con ella se calculaba la hora de noche.',
  pherkad:'Con Kochab forma las guardas de la Osa Menor, que giran alrededor de la Polar y servían de reloj.',
  caph:'Un extremo de la W de Casiopea. Cuando el Carro está bajo, Casiopea está alta y te ayuda a encontrar el norte.',
  schedar:'Naranja, y una de las dos más brillantes de la W. La otra es Navi, que cambia de brillo sin avisar: unas veces gana una y otras veces la otra. No se pone nunca en la ría.',
  navi:'El pico del centro de la W. Apunta más o menos hacia la Polar: útil cuando el Carro queda tapado por la costa.',
  sirio:'La estrella más brillante de la noche. Para encontrarla, sigue hacia abajo la línea de las tres Marías, el cinturón de Orión.',
  arturo:'Naranja y muy brillante. Se encuentra alargando la curva de la lanza del Carro. En verano es de las primeras que se ven al anochecer.',
  vega:'La más brillante del Triángulo de Verano. En la ría pasa casi por encima de tu cabeza, y entonces no sirve para tomar un rumbo: busca otra más baja.',
  deneb:'La cola del Cisne y una esquina del Triángulo de Verano. En la ría apenas llega a ponerse: pasa unas tres horas al día bajo el horizonte.',
  altair:'La esquina sur del Triángulo de Verano. Entre dos compañeras más débiles, es fácil de reconocer.',
  capella:'Amarilla y muy brillante. En la ría casi no llega a ponerse: la ves alta en invierno y rozando el norte en verano.',
  rigel:'El pie de Orión, blanca azulada. Con Betelgeuse, en la esquina contraria, enmarca las tres Marías.',
  betelgeuse:'El hombro rojizo de Orión. Con Sirio y Proción forma el Triángulo de Invierno.',
  mintaka:'La primera de las tres Marías en salir. Está casi sobre el ecuador celeste: sale justo por el este y se pone justo por el oeste, estés donde estés.',
  alnilam:'La del centro de las tres Marías. El cinturón sale casi por el este y se pone casi por el oeste: una brújula para las noches de invierno.',
  alnitak:'La última de las tres Marías. Alarga el cinturón hacia abajo y llegas a Sirio; hacia arriba, a Aldebarán.',
  procion:'Su nombre quiere decir «antes del perro»: en la ría sale un rato antes que Sirio y la anuncia.',
  aldebaran:'El ojo rojizo del Toro. Se encuentra alargando hacia arriba el cinturón de Orión. La Luna pasa cerca, y por eso se usó para calcular la longitud antes de tener buenos relojes.',
  castor:'Uno de los gemelos. En la Antigüedad, Cástor y Pólux eran los protectores de los marinos.',
  polux:'El gemelo más brillante. En la Antigüedad, Cástor y Pólux eran los protectores de los marinos.',
  regulo:'El corazón del León. Está casi en el camino que siguen el Sol, la Luna y los planetas, así que a veces verás un planeta muy cerca.',
  denebola:'La cola del León. Con Arturo y Espiga dibuja un gran triángulo en las noches de primavera.',
  espiga:'Sigue la curva de la lanza del Carro hasta Arturo y continúa: la siguiente brillante es Espiga. Está cerca del camino de la Luna.',
  antares:'El corazón rojo del Escorpión. Su nombre la compara con Marte, por el color. En la ría se ve baja, hacia el sur, en las noches de verano.',
  shaula:'El aguijón del Escorpión. En la ría se levanta muy poco sobre el horizonte sur: si la ves, el horizonte está limpio.',
  fomalhaut:'La única brillante de su zona. En otoño la verás sola y baja hacia el sur.',
  alphard:'Su nombre quiere decir «la solitaria», porque no tiene otra brillante cerca. Por eso es difícil confundirla.',
  algol:'Cada casi tres días pierde buena parte de su brillo durante unas horas, porque otra estrella la tapa.',
  alpheratz:'Una esquina del gran cuadrado de Pegaso, aunque pertenece a Andrómeda. El lado con Algenib corre casi de norte a sur.',
  algenib:'Una esquina del gran cuadrado de Pegaso. El lado que la une con Alpheratz corre casi de norte a sur.',
  markab:'Una esquina del gran cuadrado de Pegaso. El lado que la une con Scheat, alargado hacia arriba, lleva hacia la Polar.',
  scheat:'Una esquina del gran cuadrado de Pegaso. Alarga la línea de Markab a Scheat y llegarás cerca de la Polar.',
  alcione:'La más brillante de las Pléyades, las Siete Cabritas: un puñado de estrellas muy juntas que se reconoce de un vistazo.',
  mira:'Cambia de brillo a lo largo de unos once meses. Casi siempre es demasiado débil para verla sin prismáticos.'
}
const figures:Record<string,string>={
  uma:'Sus siete estrellas más brillantes son el Carro. Las dos del borde, Merak y Dubhe, señalan la Polar: es la forma más rápida de encontrar el norte. En la ría el Carro no se pone nunca, pero en las noches de otoño roza el horizonte y los montes pueden taparlo.',
  umi:'La Polar es la punta de su cola. El resto gira a su alrededor durante la noche, al revés que las agujas del reloj.',
  cas:'Una W o una M, según la hora. Está al otro lado de la Polar que el Carro: cuando uno está bajo, la otra está alta. Entre las dos siempre tienes el norte.',
  cep:'Parece una casa con el tejado hacia la Polar. No se pone nunca en la ría.',
  dra:'Serpentea entre las dos Osas. Hace unos 4.800 años la estrella del norte era una de las suyas, porque el eje de la Tierra se balancea muy despacio.',
  ori:'La reina del invierno. Las tres Marías salen casi por el este y se ponen casi por el oeste. Alargadas hacia abajo llevan a Sirio; hacia arriba, a Aldebarán.',
  cma:'Lleva a Sirio, la más brillante de la noche. En las noches de invierno sale entre el este y el sureste.',
  cmi:'Poco más que Proción y una compañera. Con Sirio y Betelgeuse forma el Triángulo de Invierno.',
  tau:'Aldebarán es su ojo. Cerca están las Pléyades, un puñado de estrellas muy juntas que se ve de un vistazo.',
  gem:'Cástor y Pólux, dos brillantes casi iguales, una al lado de la otra. Los marinos antiguos los tenían por protectores.',
  aur:'Un pentágono con Capella, muy brillante. En invierno pasa casi por encima de la ría.',
  leo:'Un signo de interrogación al revés, con Régulo en el punto. Es la figura de las noches de primavera.',
  boo:'Parece una cometa, con Arturo en la punta de abajo. Se llega siguiendo la curva de la lanza del Carro.',
  vir:'Grande y poco brillante, salvo Espiga. Se llega desde el Carro: curva hasta Arturo y sigue hasta Espiga.',
  crb:'Un semicírculo pequeño y muy claro al lado del Boyero. Alphecca es la que más brilla.',
  lyr:'Pequeña y fácil gracias a Vega, una de las tres del Triángulo de Verano.',
  cyg:'También se llama la Cruz del Norte. Vuela a lo largo de la Vía Láctea, con Deneb en la cola.',
  aql:'Altair y dos compañeras en línea. Es la esquina sur del Triángulo de Verano.',
  sco:'De las pocas que se parecen a su nombre. En verano se ve baja hacia el sur, con Antares, roja, en el centro.',
  sgr:'Sus estrellas más brillantes dibujan una tetera, baja hacia el sur en verano. Detrás está el centro de la Vía Láctea.',
  peg:'Un gran cuadrado casi vacío, muy claro en otoño. Su lado derecho, alargado hacia arriba, lleva hacia la Polar.',
  and:'Una hilera de estrellas que sale de una esquina del cuadrado de Pegaso. En una noche muy oscura se ve cerca su galaxia, una mancha débil.',
  per:'Entre Casiopea y las Pléyades. Mirfak es la más brillante, y Algol cambia de brillo cada casi tres días.',
  aqr:'Débil y extensa. Sirve de guía Fomalhaut, la brillante que queda por debajo.',
  cap:'Un triángulo ancho y débil. La Luna y los planetas pasan por aquí.',
  psa:'Casi todo es Fomalhaut, sola y baja hacia el sur en otoño.',
  hya:'La más larga del cielo. Solo destaca Alphard, «la solitaria».',
  crv:'Cuatro estrellas en un cuadrilátero pequeño y claro, cerca de Espiga.',
  del:'Pequeño y muy reconocible: un rombo con cola, al lado de Altair.',
  oph:'Muy grande, entre el Escorpión y Hércules. La brillante de arriba es Rasalhague.',
  her:'Busca un cuadrilátero entre Vega y la Corona Boreal: es su cuerpo.',
  ari:'Pequeña. Los marinos cuentan los ángulos del cielo desde el «punto de Aries», aunque ese punto está hoy en Piscis.',
  psc:'Muy débil. Aquí está hoy el «punto de Aries», desde el que se cuentan los ángulos del cielo en el almanaque.',
  lep:'Está justo a los pies de Orión.',
  cet:'Extensa y débil, hacia el sur en otoño. Diphda es la que más brilla.'
}
const planets:Record<string,string>={
  venus:'El más brillante después de la Luna. Solo se ve cerca del Sol: por el oeste al anochecer o por el este antes de amanecer.',
  jupiter:'Muy brillante y de luz fija. Con unos prismáticos bien apoyados se ven hasta cuatro lunas a su lado.',
  marte:'Rojizo y de luz fija. Su brillo cambia mucho de un año a otro, según lo cerca que esté.',
  saturno:'Amarillento y de luz fija. Los anillos solo se ven con telescopio.',
  mercurio:'Difícil de ver: siempre está muy cerca del Sol, bajo y con poco cielo oscuro.'
}
export const planetNote=' Los planetas cambian de sitio entre las estrellas, así que para situarse hay que buscarlos en el almanaque del día.'
export const moonLore='El lado iluminado mira siempre hacia el Sol. Un día o dos después de la luna llena y de la nueva llegan las mareas vivas; después de los cuartos, las muertas.'
export function starLore(s:Star){
  const own=stars[s.id],home=constellationOf(s.id)
  return [own??(s.almanac?'':home?'No es de las habituales para orientarse, pero ayuda a reconocer su figura.':'No es de las habituales para orientarse.'),s.almanac?almanac:''].filter(Boolean)
}
export function figureLore(id:string,lines:string[][]){
  if(figures[id])return figures[id]
  const named=[...new Set(lines.flat())].map(star).filter(s=>s.named).sort((a,b)=>a.magnitude-b.magnitude).slice(0,2)
  return named.length?'Para encontrarla, busca '+named.map(s=>s.name).join(' y ')+'.':
    'Es débil: no tiene estrellas brillantes y solo se ve bien lejos de las luces de la costa.'
}
export const planetLore=(id:string)=>planets[id]
export const told={stars:Object.keys(stars),figures:Object.keys(figures)}
