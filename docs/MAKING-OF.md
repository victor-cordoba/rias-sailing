<h1 align="center">The making of<br>O Capitán do Carallo</h1>

<p align="center">
  <a href="COMO-SE-HIZO.md"><img src="proceso/ui/es-off.svg" height="40" alt="Español"></a>
  <a href="MAKING-OF.md"><img src="proceso/ui/en-on.svg" height="40" alt="English"></a>
</p>

<p align="center">A 3D sailing game set in the real Rías Baixas, built in eight working days with AI,<br>one person giving orders and a fair number of do-overs.</p>

<p align="center">
  <a href="../README.en.md"><img src="proceso/ui/portada-en.svg" height="54" alt="Front page"></a>
  <a href="https://sailing.victorcordoba.com/"><img src="proceso/ui/jugar-en.svg" height="54" alt="Play in your browser"></a>
</p>

<p align="center">
  <img src="proceso/ui/t-astra.svg" height="34" alt="GPT Astra 6.3 · Codex">
  <img src="proceso/ui/t-claude.svg" height="34" alt="Claude Opus 5.6">
  <img src="proceso/ui/t-fable.svg" height="34" alt="Claude Fable 5.2">
  <img src="proceso/ui/t-blender.svg" height="34" alt="Blender">
  <img src="proceso/ui/t-higgsfield.svg" height="34" alt="Higgsfield · Tripo H3.1">
  <img src="proceso/ui/t-makehuman.svg" height="34" alt="MakeHuman CC0">
  <img src="proceso/ui/t-ign.svg" height="34" alt="IGN · PNOA · Xunta">
  <img src="proceso/ui/t-three.svg" height="34" alt="Three.js">
  <img src="proceso/ui/t-webgpu.svg" height="34" alt="WebGPU">
  <img src="proceso/ui/t-ts.svg" height="34" alt="TypeScript">
  <img src="proceso/ui/t-vite.svg" height="34" alt="Vite">
  <img src="proceso/ui/t-node.svg" height="34" alt="Node.js">
  <img src="proceso/ui/t-python.svg" height="34" alt="Python">
  <img src="proceso/ui/t-github.svg" height="34" alt="GitHub">
  <img src="proceso/ui/t-hostinger.svg" height="34" alt="Hostinger">
</p>

<p align="center">
  <a href="#dias"><img src="proceso/ui/ir-days.svg" height="36" alt="Day by day"></a>
  <a href="#mapa"><img src="proceso/ui/ir-ria.svg" height="36" alt="The ría"></a>
  <a href="#flota"><img src="proceso/ui/ir-fleet.svg" height="36" alt="The boats"></a>
  <a href="#gente"><img src="proceso/ui/ir-crew.svg" height="36" alt="The crew"></a>
  <a href="#cielo"><img src="proceso/ui/ir-sky.svg" height="36" alt="The sky"></a>
  <a href="#antes"><img src="proceso/ui/ir-before.svg" height="36" alt="Before and after"></a>
  <a href="#errores"><img src="proceso/ui/ir-wrong.svg" height="36" alt="What went wrong"></a>
  <a href="#creditos"><img src="proceso/ui/ir-credits.svg" height="36" alt="Credits"></a>
</p>

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

![The same boat in versions 0.1.0, 0.4.0, 0.10.0 and 0.15.0](proceso/evolucion-barco.jpg)

<p align="center">From the first prototype to 0.15.0 in under two days. See <a href="#antes">Before and after</a> for what came next.</p>

<a name="dias"></a>

## Day by day

The first commit dates from the afternoon of 21 December 2026. That makes eight working days, with a pause here and there. Here is what each one added, with dates in UTC.

### Day 1 · 21 December · From nothing to a ría

Versions 0.1.0 to 0.7.3.

- A sailing boat, a sea and some made-up islands. An hour later the islands were the real ones.
- **Real terrain** arrives: Vigo, Cangas, Rande, San Simón and the Cíes.
- Nautical chart, binoculars, tide and trips on autopilot.

See [The ría is real](#mapa).

### Day 2 · 22 December · A fleet and things to do

Versions 0.8.0 to 0.14.0.

- Four boats: **J/80, Oceanis, ILCA and Cat 16** with trapeze.
- Sound, dolphins, racing, crew and a logo.
- Fariña Express, the hidden night game.
- The coast grows: Baiona, and from Bouzas to Coruxo.
- Late in the day the AI writing the code changes. All four boats can finally tack and the race gets an upwind leg.

See [The boats](#flota) and [Fariña Express](#farina).

### Day 3 · 23 December · No more toy look

Versions 0.15.0 to 0.19.0.

- **Modelled people** instead of dolls, and a 3D crew selector.
- Forests, new light and boats with wood, cloth and metal.
- **The new sea**, with a real seabed and light worked out per pixel.
- New cover, Sito Miñanco, Infiesta aboard and Gaspar sitting at the helm.
- Fariña Express is rebuilt and gets a story.

See [The crew](#gente) and [Before and after](#antes).

### Day 4 · 24 December · Seamanship

Versions 0.20.0 to 0.27.0.

- Buildings in their real place and fine terrain, down to Panxón, Aldán and the head of the ría.
- **Spinnaker, engine, reefs, anchoring and groundings.** The mast and boom now hit piers and bridges.
- **The night**, with moon, stars and lighthouses. Then dawn, fog and a storm with thunder.
- The boats are checked one by one against photos of the real ones. The blocks turn.
- Pirata Fracasado, coloured sails and a second crew member to pick.
- Sailing school with three lessons.

See [The night](#noche) and [The boats](#flota).

### Day 5 · 25 December · Harbours, orcas and a trailer

Versions 0.28.0 to 0.33.0.

- **Docking** alongside and stern-to at the Náutico in Vigo and the Monte Real in Baiona.
- A family of **orcas** that swims alongside or goes for the rudder.
- Three new friends, as racing crew and adrift in a tiny inflatable.
- Spinnaker in the race, breakdowns with sudden fog and training for the Spanish skipper licence (PER): parts of the boat and who gives way between sailing boats.
- **Anchoring** on rope, a second anchor and a night at anchor; winches that turn with the sheet and a capsize you can watch happen.
- New foam and wake, and [the trailer](#trailer).

### Day 6 · 29 December · The real weather

Versions 0.34.0 and 0.35.0.

- The deeper light of the sunset reaches **dawn** and the **afternoon**, which is the hour the game opens with.
- **Live weather in the ría**: the wind, sky, tide and wave height from the MeteoGalicia (MeteoSIX) forecast for the hour you are playing, as an option in Settings. The host stores a summary once a day and the game only reads that file.

### Day 7 · 31 December · Looking up

Versions 0.36.0 and 0.37.0.

- **Night sky** (*Firmamento*): the real sky over the ría, with stars, planets and a Moon that explain what they are for at sea.
- **Steering by the stars**: five lessons, from finding the Pole Star to sailing without a compass.
- **Chart work** in the PER licence training: six lessons, the last one on board with binoculars. Version 0.37.0 makes it seven, with the step from compass to true.
- **Astrolabe**: latitude from the noon Sun and the Pole Star, in calm and in a swell.
- **Night sailing**: lighthouses, buoys and boats by their lights, and a night passage.
- **Rounder stars**, with a soft glow and the brightness and colour each one should have.

See [The sky and the chart](#cielo).

### Day 8 · 1 January · More sea

Version 0.38.0.

![A J/80 sails towards Es Vedrà at sunset](localizaciones/img/eivissa/portada.jpg)

- **The coast as far as the Ría de Arousa**: Sanxenxo, Combarro, Marín, Ons, O Grove, Cambados, Vilagarcía, Ribeira and Corrubedo, with 17 new starting points.
- **Around 2,700 mussel rafts**, placed where the aerial photo shows them. All of them stop the boat.
- **Cap de Creus**, a new map with Cadaqués built house by house, Portlligat and the rocks of Tudela.
- **Ibiza and Formentera**, another map, with Dalt Vila, Es Vedrà, Es Freus and Illetes.
- **Finer stars and astrolabe**: a clean glow, more resolution at night and bronze with no visible triangles.
- **[Locations (in Spanish)](localizaciones/README.md)**: one page per area, with the real photo, the before and after, and what is made up.

Then, 0.39.0:

![The J/80 passes the pontoons of Portosín](localizaciones/img/muros/portosin-pantalan.jpg)

- **The Ría de Muros e Noia**, as far as Monte Louro, with five starting points. That completes the Rías Baixas.
- **[Boats, pontoons and rocks](localizaciones/barcos-pantalanes-rocas.md)** on all three maps: 21 boat models instead of boxes, pontoons with planks and floats, and photographed stone on the cliffs.
- **Creus and Ibiza, with LiDAR along the whole coast**: every tree and house at the height measured from the air.
- Once merged, 58 boats overlapped another pontoon or another boat. A program found them, and those berths were left empty.

Then 0.40.0:

![Es Cap Bernat, in the cove of Benirràs](localizaciones/img/eivissa/cap-bernat.jpg)

- **More places with rock measured every 2 metres**: Cala Montjoi and Cala Jóncols in Creus; Benirràs, Tagomago, sa Conillera, ses Salines and the cliffs of southern Formentera.
- **Ground and façades up close**: sand where the shore used to look green, grain on the terrain, and windows and terraces with depth.
- Four threads worked at once and each one added weight. Once merged, Barbaria had almost doubled. Distant things are now drawn with fewer pieces, and Sant Antoni is 19% lighter than before we started.

And 0.41.0:

![A cargo ship in the port of Marín](localizaciones/img/barcos/marin-ahora.jpg)

- **[Cargo ships, ferries and beached boats](localizaciones/barcos-pantalanes-rocas.md#mercantes-ferris-y-barcas-varadas)** with real models in Vigo, Marín, Ibiza, la Savina and Portlligat.
- **The green of the northern hills**. The aerial photo gives them a blue cast, and the program saw no forest there. Another one now finds it by its dark, rough look and plants it.
- **Photos compressed on the phone itself**. Every version added memory. The textures in Marín now take 280 MB instead of 482, even with the new ships.

Then 0.42.0:

- **Breezes that follow the hour**. In light air, a sea breeze comes in by day and a land breeze goes out at night. We found no measurements of the breeze in the Ría de Vigo, so its strength is an estimate.
- **Shelter from the coast, now in guided trips and races too**. We ran all eight trips from start to finish with the pilot before accepting it: it gets there every time, though some trips take longer.
- **Eleven areas of live weather** from Vigo to Muros. They fit in the same call to MeteoGalicia, so we still ask for the forecast only once a day.
- **Dead reckoning, leading lines and tides**, three more lessons of PER chart work. A simulated student went through all of them, mistakes included.
- **The spinnaker is saved with the game** and shows in the replay. Testing it turned up another bug: the replay bar ignored your finger.
- **[Passenger catamarans in la Savina](localizaciones/barcos-pantalanes-rocas.md#catamaranes-de-la-savina)**, with a model Víctor brought in. We also tried it on the Vigo–Cangas line, but the earlier ferry looks more like the real one, so it stays.

![The catamarans in the port of la Savina](localizaciones/img/barcos/savina-ahora.jpg)

After that, 0.43.0:

- **[A Voadora](#voadora)**, the speedboat hidden under a tarpaulin.
- **The engine lever**. Víctor asked for a real one, the kind you push up and pull down. It is a Blender model photographed in 51 positions, and the game shows the one that matches your finger.
- **Mooring in mid-trip**. Until now you could only do it in the drill. It works in the visitors' berths of Vigo and Baiona, because the other pontoons have no space set aside.
- **Anchoring from the stern and from both ends**, with a tidal stream that only the anchored boat feels. We have no measurements of that stream, so it is illustrative.
- **The whole of PER unit 1**, with drawings for what you cannot see from outside, such as the stern tube or the bilge. The 42 test questions are our own.
- **Day shapes, whistles and channels**. The quotes come from the regulations published in Spain's official gazette. The cargo ships and fishing boats in the questions are the ones from the harbours, with a signal mast added.

![The engine lever in four positions](galeria/motor-palanca.jpg)

<a name="voadora"></a>

### A Voadora: from joke to boat

![The card under the tarpaulin and the speedboat at 39, 394 and 398 knots](galeria/lancha-voadora.jpg)

Víctor wanted a half-hidden, funny mode: a speedboat to see the whole coast quickly, almost flying and smacking the water now and then.

1. **We already had the hull.** It is the speedboat from Fariña Express, a model with a free licence. We gave it new paint and a name, and added the radar arch in code.
2. **It has its own physics.** It ignores the wind: it runs up to the speed the lever asks for and leans into the turns. When it goes really fast, a wave throws it into the air for a moment and down it comes.
3. **"Infinite" has a catch.** It creeps up to 400 knots, about 740 km/h, and stays there. Any faster and it could skip right over a thin breakwater between one calculation and the next.
4. **It does not break.** No damage, no failures. It stops against the shore and you back out.
5. **The tarpaulin is 3D too.** The program drops a cloth over the boat, lashes it down and takes the photo for the card.

**At the helm, in 0.48.0.** The skipper steers with the same wheel we see from outside. The handholds rotate with the rim. We keep the centre of each touch fixed until the finger lifts, so a wave cannot turn the wheel for you. A two-pixel slide across the centre used to register as half a turn. Now [the wheel holds its angle across the hub](revisiones/voadora-patron/#cuando-el-dedo-cruza-el-centro) until you steer on the rim again. The speed limit pops up above the throttle, leaving the water ahead in view. A hard impact put the throttle in neutral while the finger still held its old position. [Moving one pixel called for nearly 40 knots again](revisiones/voadora-patron/#si-chocas-con-el-dedo-en-la-palanca). The impact now releases the grip and the next touch starts in neutral. [How we checked the wheel position and two-finger steering](revisiones/voadora-patron/README.md#el-pulgar-y-el-limitador-con-las-siete-cartas-integradas).

| [Interboot, 2023](https://commons.wikimedia.org/?curid=139942975) | [In the game, on the ría](revisiones/voadora-patron/acabado/) |
| --- | --- |
| [![Rubber rim, stitching and wet steel](revisiones/voadora-patron/acabado/pespunte-interboot.webp)](https://commons.wikimedia.org/?curid=139942975) | [![The stitching and moving highlights on the spokes](revisiones/voadora-patron/acabado/acero-mesa.webp)](revisiones/voadora-patron/acabado/acero-mesa.webp) |

*Detail from [MB-one’s photo](https://commons.wikimedia.org/?curid=139942975), cropped for the comparison. [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).*

An early take caught a surprise. The stitching looked fine, yet every spoke was black on one WebGL 2 renderer. Switching the grip texture to trilinear filtering without anisotropy brought the steel back. [Compare the two shots](revisiones/voadora-patron/acabado/#por-qué-desaparecía-el-acero). We now check both dry and wet spokes. [The nine-second turn](revisiones/voadora-patron/#del-límite-de-70-nudos-al-giro-a-estribor) uses two touch points. We rebuilt the sound from the speed saved with each frame.

We still have to drive it on a real phone.

And 0.44.0, with both Mediterranean maps much larger:

- **[All of Ibiza](localizaciones/ibiza-formentera.md)**, with one terrain point every 2 metres along the whole shore. A phone cannot hold it all at once, so the coast comes in strips that load as you approach and are released as you leave.
- **[From Cerbère to the Medes](localizaciones/cap-de-creus.md)**. Víctor asked for the whole of Catalonia, starting in the north. The map grew 8 km towards France and 20 km to the south.
- **People on the beaches**. Ten poses made from a free-to-use body, repeated with different clothes and skin. Everyone in the same pose is drawn in one go.
- **Tracks and wagons at the border**. The wagons in Cerbère weighed more than the whole town, so their wheels are only drawn up close.
- **Memory**. Hopping from cove to cove, the game kept everything it left behind in memory. After 17 starting points in a row around Ibiza it went past 700 MB; now it lets go of what is far away and stays around 450.
- **An odd bug**: no pines grew in four patches of Ibiza, because the new shoreline ran right through the middle. They are planted now.

| ![Portbou and its beach](localizaciones/img/creus/portbou-juego.jpg) | ![Es Jondal with people on the beach](localizaciones/img/eivissa/es-jondal.jpg) |
| :---: | :---: |
| Portbou | Es Jondal |

<a name="under-rande"></a>

### 0.45.0 · At the helm under Rande

[**Sail under the bridge at sunset**](https://sailing.victorcordoba.com/?experiencia=rande). You have 77 metres to go before you cross the line between the towers. Hold your course and the camera will tilt up to follow the girders. The angle depends on how far you are from the bridge. Even if the hills shelter your sails and you slow down, you’ll still be looking straight up as the girders pass overhead. Drag across the sky or turn the wheel to take over the view. You stay at the helm throughout.

| From the water in 2014 | In the simulator |
| --- | --- |
| [![Original deck and a pair of protective structures flanking the pier](pruebas/bajo-rande/fotos/rande-2014.jpg)](https://commons.wikimedia.org/?curid=41954226) | [![Looking towards Chapela under the three decks](revisiones/rande-espejo/eje.jpg)](revisiones/rande-espejo/) |

*Photograph by [juantiagues](https://commons.wikimedia.org/?curid=41954226), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). The picture predates the [widening of the bridge](revisiones/rande-estructura/). The game includes the outer lanes. It still lacks the two protective structures on either side of the pier.*

**A shadow and a reflection.** Look over the side. The shadow stays where the road blocks the sun. The reflection changes as soon as you turn your head. We used to calculate it at the vertices of the sea mesh, losing most of the light in horizontal bands. Now the slope of each wave determines where the reflected ray hits the pier. Same camera, same wind, even the same wave in these two shots.

| Before | After |
| --- | --- |
| [![Bands of light below the pier](revisiones/rande-espejo/pierna-antes.jpg)](revisiones/rande-espejo/pierna-antes.jpg) | [![Two streaks of light break up at the crests](revisiones/rande-espejo/pierna.jpg)](revisiones/rande-espejo/) |

**Put on headphones.** [Listen to twenty seconds of the crossing](revisiones/rande-audio/travesia.mp3). Two lorries approach from port and leave to starboard. You hear them a little after you see them. The game tracks each vehicle, measures the distance to your ears and works out how far the reflected sound travels from the road deck. In the [impulse test](revisiones/rande-audio/) the first echo arrived after 265 ms.

**The waterfront seen head on.** In the photograph of Cangas, follow the diagonal down to the water to the left of the blue gate. Aerial imagery gave us the outline of the quay. A view from across the harbour showed us where the slipway ended, how high the wall stood and where the drain emptied into the sea.

| Salgueirón from the breakwater | Approximate view in the game |
| --- | --- |
| [![Granite slipway, blue gate and drain in Cangas](revisiones/cangas-salgueiron/rampa/rampa-real.webp)](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg) | [![Slipway running into the water and drain to the right](revisiones/cangas-salgueiron/rampa/cantil.webp)](revisiones/cangas-salgueiron/rampa/) |

*Luis Miguel Bugallo Sánchez (Lmbuga), [Cangas. Galiza-55](https://commons.wikimedia.org/wiki/File:Cangas._Galiza-55.jpg), 12 June 2013. Cropped and converted to WebP, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The [breakwater comparison](revisiones/cangas-salgueiron/rampa/) measures the remaining offset at the gate. In Baiona we used the same method for [the sentry boxes at Monterreal](revisiones/baiona-muralla/).*

**What fifteen pixels revealed.** When we took the same picture of Rodas twice, a handful of highlights shifted by the breakwater. At 64 metres the sea switched between two scales of detail. A single wave could borrow the wrong one. We now calculate the texture footprint at each scale before choosing between them. [Sixteen pairs of frames](revisiones/rande-integracion/cies/) matched exactly across the two sets of tests, eight pairs per renderer.

| A real J/80 on a reach | Changing sails in the simulator |
| --- | --- |
| [![Merenhuiske with the mainsail and jib drawing](pruebas/bajo-rande/fotos/j80-traves.jpg)](https://commons.wikimedia.org/?curid=59608636) | [![Twelve consecutive changes of boat and sail](revisiones/rande-integracion/panol/doce.jpg)](revisiones/rande-integracion/panol/) |

*Photo by [Jukka from HELSINKI, Finland](https://commons.wikimedia.org/?curid=59608636), 2016, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). The [sail locker test](revisiones/rande-integracion/panol/) came out of a gallery shoot. The sixth sail change could leave the previous image on screen. Each material now keeps its two textures and updates the artwork on the sunlit and backlit sides.*

### 0.46.0 · From the Costa Brava to Barcelona, and people on the beaches

Víctor asked to carry on south along Catalonia, and for every place to show what you see in its photos.

- **[The Costa Brava](localizaciones/costa-brava.md), on two maps of its own.** Stretching the Cap de Creus map would have asked more of the phone. One runs from the Medes to Palamós, the other on to Blanes. Between them there are over 10,000 houses on their real footprints and coves with one terrain point every 2 metres.
- **[The Maresme and Barcelona](localizaciones/maresme-barcelona.md), on two more maps.** The buildings you recognise from the sea, such as the Hotel Vela or the three chimneys, have their own shape. The rest of the city comes from its real footprints. In the Maresme, the train runs right beside the sand.
- **People on 538 beaches in the Rías.** A program looks for dry sand in the aerial photo and spreads people there. The game fills one stretch per frame as you approach, to avoid stutters.
- **Harbours that were land.** In [Moaña](localizaciones/ria-de-vigo.md#moaña-o-con-y-punta-lagoa) and [Bueu](localizaciones/pontevedra.md#bueu-y-beluso) the terrain, with one point every 32 metres, covered the water inside the harbours. We had to dig them out before adding the pontoons.
- **A height bug.** Almost three in four houses between L'Estartit and Palamós came out 6 metres tall, because the program was measuring with the coordinates of the map next door. We spotted it while building Blanes and measured them all again.
- **Boats where the plane caught them.** The twelve off San Martiño sit where they were in the 2023 photo.

| ![Real photo of Calella de Palafrugell](localizaciones/img/brava/calella-foto.jpg) | ![Calella in the game](localizaciones/img/brava/calella-juego.jpg) |
| :---: | :---: |
| Calella. Photo: [DagafeSQV](https://commons.wikimedia.org/wiki/File:Port_Bo_de_Calella_de_Palafrugell.JPG), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), cropped | In the game |
| ![Rodas with people](localizaciones/img/cies/rodas-agua-juego.jpg) | ![Silgar with people](localizaciones/img/pontevedra/silgar-gente.jpg) |
| Rodas | Silgar |
| ![The Hotel Vela](localizaciones/img/litoral/vela-juego.jpg) | ![The Maresme train](localizaciones/img/litoral/tren.jpg) |
| The Hotel Vela, Barcelona | The Maresme train |

<a name="rande-047"></a>

### 0.47.0 · Water between the tower and its protective blocks

The 2014 photograph shows open water on both sides of the tower footing. In the game, the J/80 ran aground on the Domaio side. Three points in the terrain mesh formed a ledge under the bridge. Using the 2023 aerial survey, we separated the water, the footing and the four concrete dolphins. The hull can still catch a corner of each one.

| Rande in 2014 | The Redondela tower in the game |
| --- | --- |
| [![Two protective blocks standing apart from the tower](revisiones/rande-cimentacion/reflejo/rande-contraluz.jpg)](https://commons.wikimedia.org/?curid=41954141) | [![Two new outer decks and light between the supports](revisiones/rande-cimentacion/reflejo/redondela-ahora.jpg)](revisiones/rande-cimentacion/reflejo/) |
| **First pass** · The crossbeam was as bright as the legs | **Second pass** · The shadow deepens in the corners |
| [![Concrete legs and crossbeam before shading](revisiones/rande-cimentacion/reflejo/bajo-antes.jpg)](revisiones/rande-cimentacion/reflejo/bajo-antes.jpg) | [![More light reaches the exposed edges of the concrete](revisiones/rande-cimentacion/reflejo/bajo-ahora.jpg)](revisiones/rande-cimentacion/reflejo/bajo-ahora.jpg) |

*Photograph by [juantiagues](https://commons.wikimedia.org/?curid=41954141), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/), before the bridge was widened. [How we positioned the camera and where the first reflection went wrong](revisiones/rande-cimentacion/reflejo/).*

We measured how much sky was visible from 402 points on the concrete. The game evaluates a light curve for each face. Each wave reflects dry stone or algae depending on which part of the wall it catches. On deck, [a passing lorry](revisiones/rande-audio/ab/) crosses the stereo centre a tenth of a second earlier when we account for head tilt.

At [Salgueirón](revisiones/cangas-salgueiron/talud/) the tide wets the stone below the two drains. On the [Laser](revisiones/laser-camaras/) we moved the camera clear of Gaspar’s leap and the boom. We sailed [all seven maps in the same tab](revisiones/rande-integracion/mapas/siete/) to check that each voyage still had its own save.

**The skipper behind the sail.** In portrait mode the camera was looking for the skipper from the wrong side of the boat. With the boom at 24° and the Laser heeling 14°, the sail filled the centre of the picture. The new angle follows the skipper’s seat and the curve of the mainsail. [Compare the same manoeuvre in WebGL 2 and WebGPU](pruebas/0.47.0/#por-qué-había-desaparecido-el-patrón).

**A camera buried in sand.** When beachgoers arrived at Samil, two towels appeared to float above the Lagares. Our lens sat ten centimetres below the sand, looking through the bank at the water underneath. [An aerial photograph from 2023 and the two shots](pruebas/0.47.0/lagares.md) show why we moved Gabi into the channel. The camera now checks the ground before taking a picture.

### 0.49.0 · Down to the Ebro Delta, and sailing sooner

Víctor asked to carry on south along Catalonia. We also offered to cut the wait on phones, and he said yes to everything.

- **[The Garraf and the Costa Daurada](localizaciones/garraf-tarragona.md), on two maps.** Around 15,000 houses come from their real footprints. What you recognise from the sea was drawn separately: the church in Sitges, the 33 huts in Garraf, Tamarit and the amphitheatre.
- **[The Costa Daurada Sur and the Ebro Delta](localizaciones/costa-delta.md), on two more.** That adds 13,659 houses and 113 mussel rafts, picked one by one from the aerial photo. You can now sail the whole coast of Catalonia, from Portbou to Alcanar.
- **Harbour water.** In the aerial photo, taken at noon, concrete looks as white as a beach, and the water inside the harbours turquoise. Now the quays have slabs and stains, and sheltered water turns murky.
- **Less to download before playing.** The code for the maps outside Galicia is now a separate file, and anyone sailing in Galicia no longer downloads it. The terrain keeps the same heights in fewer bytes.
- **Asking for everything at once was slower.** Terrain and program shared the connection, and the program arrived last. Now the terrain is requested as soon as the program is in.

| Time to the title screen | Before | Now |
| --- | :---: | :---: |
| Vigo | 11.4 s | 8.2 s |
| Cap de Creus | 11.5 s | 10.5 s |
| Ibiza | 33.9 s | 22.8 s |

*On a simulated 10 Mbps connection with software rendering, not on a real phone.*

| ![The Garraf huts in the game](localizaciones/img/garraf-tarragona/agua-casetes.jpg) | ![Tamarit castle in the game](localizaciones/img/garraf-tarragona/agua-tamarit.jpg) |
| :---: | :---: |
| The Garraf huts | Tamarit castle |
| ![Salou lighthouse](localizaciones/img/costa-delta/far-salou-juego.jpg) | ![Mussel rafts in the Fangar bay](localizaciones/img/costa-delta/muscleres-juego.jpg) |
| Salou lighthouse | The Fangar mussel rafts |

### 0.50.0 · Cinema mode and the wheel of the Oceanis

Codex had a large branch almost ready when its quota ran out: the view from the wheel, a cinema camera and water hitting the Rande blocks. Víctor told us to finish it and publish it.

- **A camera that crosses the surface.** When a wave cuts the lens, half the picture is air and half is water. The wave height is worked out at the four corners of the lens, and the ear goes down with the eye. [The tests](revisiones/rande-inmersion/).
- **Fingers that stay out of the rim.** The spokes leave room, and the hands let go and take hold again as the wheel turns. [Six skippers compared](revisiones/rande-manos/).
- **Water bounces off the stone.** At the Rande blocks the wave climbs, comes back and leaves foam, and the hull moves on that same wave.
- **When we merged it**, the skipper camera on A Voadora and the cinema one clashed, since both wanted control of the lens. The cinema camera now wins while it is detached from the boat.

| ![The Oceanis under the bridge, with the cinema mode controls](pruebas/0.50.0/cine.jpg) | ![Hands on the starboard wheel, with compass and boat speed](pruebas/0.50.0/rueda.jpg) |
| :---: | :---: |
| Cinema mode | The Rueda camera |

<a name="walking"></a>

### 0.51.0 · Walking from one wheel to the other

Víctor came across [Ajian Motion](https://github.com/Ajian-Motion/ajian-motion), an open collection of full-body motions with a program that makes variations, and asked us to use it if it improved the crew. Walking is where it shows most.

- **From an Ajian walk to our cockpit.** The program gives a walk for a 51-bone skeleton. A script fits it to our crew’s legs and to the distance between the two wheels. It ends up as a small table, and the whole change adds 3 KB to the download.
- **Feet start and finish where they were.** The first and last footholds match the steering stance. Without that, the foot jumped three centimetres.
- **Hands let go on a timer.** At first they followed the hip and left the rim at 6 metres per second. Now they stay under 3.
- **The rest is still calculated.** Steering, trimming, hiking and waving depend on the boat, which a recording cannot follow.

| ![O Capitán do Carallo between the two wheels of the Oceanis: before, sidestepping with one arm stretched out; now, walking](pruebas/0.51.0/andar.jpg) |
| :---: |
| The same moment, before and now |

[![1,619 commits, 33 pull requests, 66 releases, 1,491 automated tests, 84,760 lines of TypeScript and 206 starting points](proceso/ui/cifras-en.svg)](../CHANGELOG.md)

*Figures for 0.50.0 through [647bab78](https://github.com/victor-cordoba/rias-sailing/commit/647bab78). We counted releases in the changelog, lines in TypeScript files under `src/` and Node tests that passed on this revision.*

📒 **[All the commits, one by one](proceso/commits.md)** · [Changelog (Spanish)](../CHANGELOG.md)

## Who and how

**Víctor** had the idea and ran the project from an iPad: he asked, tested, chose and sent things back. His friends kept adding requests in a group chat. The code was written by three AI models, taking turns:

- **Codex, with GPT Astra 6.3**, built the foundations over the first two days and later came back to model the boats in Blender.
- **Claude Opus 5.6** took over on the night of day 2: tacking, light, sea, people, coast, Gaspar and Fariña Express.
- **Claude Fable 5.2** arrived on the morning of day 4. Since then it is the model new tasks start with, with realistic boats and people first in line. It also rearranged this page.

```mermaid
flowchart LR
    A["💬 Víctor asks for something<br>from the iPad"] --> B["🧵 One thread per topic:<br>physics, people, night…"]
    B --> C["🌿 Each thread<br>has its own branch"]
    C --> D["🧪 Tests and screenshots"]
    D --> E["🧩 A single thread<br>merges everything"]
    E --> F["🚀 main goes live<br>on Hostinger"]
    F --> A
```

1. **One request, one thread.** With Claude, each topic had its own conversation and branch. Physics, people and the night game could move forward at the same time.
2. **One place to merge.** A single thread collected the branches, fixed conflicts, ran the tests and published.
3. **Everything in writing.** One AI does not remember another one's conversation. That is why the repository has [instructions for agents](../AGENTS.md), a [progress log](../PROGRESS.md) and a [handover note](RELEVO.md) used to pass the work from one conversation to the next. They are in Spanish.
4. **Look, don't assume.** Every visual change is captured and compared with the previous one. That is where the pictures on this page and the whole [test archive](pruebas/) come from.

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

<a name="mapa"></a>

## The ría is real

![In-game chart with the aerial photo of the Ría de Vigo](proceso/carta-ortofoto.jpg)

The terrain comes from the **MDT05 and MDT25** elevation models and the colour from **PNOA** aerial photos. This is public data from Spain's mapping agency (IGN) and the Galician government (Xunta de Galicia), under CC BY 4.0.

```mermaid
flowchart LR
    A["🛰️ MDT05 · MDT25<br>elevation"] --> C["🐍 Python + GDAL<br>one shared grid"]
    B["📷 PNOA<br>aerial photo"] --> C
    C --> D["⛰️ 32 m mesh<br>with 8 m patches"]
    C --> E["🖼️ WebP tiles"]
    D --> F["⛵ Game, chart<br>and collisions"]
    E --> F
```

- The map covers **38.9 × 30.7 km**. The base mesh has 1217 × 961 points, one every 32 metres, and goes down to 8 metres in nearby areas.
- Chart, camera and collisions share the same terrain. If you can see a rock, you can hit it.
- Buildings, bridges, cranes and docks are our own models, placed over the aerial photo. Heights and façades are approximate.
- Pines, eucalyptus, oaks, scrub and granite were generated later with Blender and NumPy, with no third-party photos.

![Rodas, the west side of the Cíes and Vigo, before (antes) and after (ahora) the trees and light of 0.15.0](proceso/costa-antes-despues.jpg)

<p align="center"><sub>Antes = before · Ahora = now</sub></p>

### Under the skin

![The centre of Vigo from the air in three layers: the triangle mesh, the unpainted shapes and the game](proceso/malla-vigo.jpg)

The same view in three layers. On the left, the triangles: the sea is a grid that gets finer near the boat, and the city is a tangle of boxes with roofs. In the middle, the unpainted shapes. On the right, what you see when you play, with the aerial photo, the water and the light.

The full process is in [Geodata (Spanish)](../GEODATA.md).

### From one ría to eleven maps

![Cadaqués at dawn, with a J/80 in front](localizaciones/img/creus/portada.jpg)

The coast grew north to Corrubedo and then jumped to the Mediterranean. Several areas were built at once, with one task for each stretch and another to put them together. The method stayed the same: measured terrain, aerial photo, build on top and compare with real photos.

- In Galicia, houses come from heights measured by plane. In Creus and Ibiza, from OpenStreetMap footprints with IGN heights.
- The rock of Cap de Creus has one point every 2 metres, thanks to LiDAR data from the Institut Cartogràfic i Geològic de Catalunya.
- A program finds the mussel rafts in the aerial photo. The doubtful ones were checked by eye.

**[See all the locations (in Spanish)](localizaciones/README.md)** · [How a coast is made (in Spanish)](localizaciones/como-se-trabaja.md)

<a name="flota"></a>

<a name="oceanis-wheel"></a>

## At the wheel, through the skipper’s eyes

The first time we put the camera at the wheel we saw the captain’s back. His hand was already holding the rim. To see it from his position, we had to follow him across the cockpit when he changed sides and keep the inside of his cap out of view.

| Before, behind the skipper | Now, at the starboard helm |
| --- | --- |
| ![Both wheels and the skipper seen from behind](pruebas/bajo-rande/rueda-antes.webp) | ![Both hands, the compass and the starboard wheel](pruebas/bajo-rande/rueda-ahora.webp) |

Moving the clipping plane took a chunk out of the sleeves. We ended up using two sets of triangle indices for the same person. The skipper sees his own arms and body. The sun still sees his entire silhouette, so the cap casts a shadow. The palms follow the rim as each hand releases it for a fresh grip.

![The Oceanis sailing towards the girders and stays at sunset](pruebas/bajo-rande/ocaso-ahora.webp)

From the water you notice something an aerial photograph hides. Light shines between the decks. We built [a grey model of the structure](revisiones/rande-estructura/) and compared the piers with photographs taken from the estuary. We also spotted [eighty roofs in mid-air](revisiones/rande-tejados/) on the hillside. They belonged to placeholder houses left behind when the mapped buildings arrived.

Three things happen at different times as you sail under the bridge. You hear traffic approaching first. At midspan the girders obscure part of the sky. With the sun low astern, the shadow of the road reaches the sail much later. Each vehicle shares a clock with [the sound that travels down from it](revisiones/rande-audio/).

[Compare three stages of the shadow](pruebas/bajo-rande/) · [Reference photographs and method](VISUAL_REFERENCES.md) · [Six scenes to sail through](CINEMATIC_DIRECTION.md)

## The boats

**The boats in the game are our own.** None was bought. We did download one free model, the [ILCA 7 by olli tuunanen](../assets/ilca7/), under the MIT licence. It is there to compare proportions and does not appear in the game. All four hulls are built by our own TypeScript code, from public measurements and photos that were only used for looking.

| Boat | Reference |
| --- | --- |
| J/80 | [Manufacturer's specs](https://jboats.com/j80-tech-specs) |
| Oceanis 34.1 | [Beneteau's figures](https://www.beneteau.com/oceanis/oceanis-341) |
| ILCA 7 | Class photos, consulted and not included |
| Cat 16 | Inspired by the [Hobie 16](https://www.hobie.com/sail/hobie-16/), without its brand or measured speed data |

The code draws the hull, the deck, the ropes and the blocks. It also draws the sails, which change shape with the wind. The physics runs at 60 steps per second and each boat has its own speed curve. This is a game: those curves were not measured on real boats.

![A J/80 in three layers: triangle mesh, unpainted shapes and the boat in the game](proceso/malla-barco.jpg)

The J/80 from the inside. Hull, keel, rigging, sails and skipper are triangle meshes. Materials, the sail number and the sea go on top.

### Then, into Blender

![The four boats in the Blender studio](proceso/blender-flota.jpg)

The next step goes the opposite way to most projects. The boats were born in code and then **exported to Blender**, where Codex modelled coamings, wear and contact shadows. Wood, cloth and metal start from CC0 textures by Poly Haven and ambientCG. Three of them already have names:

- ***Percebe Salvaje*** means "Wild Barnacle". Goose barnacles are a Galician delicacy, and people risk their necks on the rocks to get them.
- ***Fariña*** is "flour". Yes, that kind of flour. See [the joke](../README.en.md#farina).
- ***El Kraken*** needs no translation.

The Cat 16 is still waiting for a name.

![Close-up of the four decks](proceso/blender-cubiertas.jpg)

They have been on the website since 0.16.0.

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

<a name="gente"></a>

## The crew

### Captain Nemo, third time lucky

![Three versions of Nemo: a rounded puppet, a more detailed figure and a modelled person](proceso/evolucion-nemo.jpg)

The first two Nemos were figures made with code. They had charm, but next to a coast made from real photos they looked like they belonged in another game. The third was made with Blender.

![Nemo as wireframe, clay and final finish](proceso/malla-nemo.jpg)

1. **Body.** It starts from [MakeHuman](https://github.com/makehumancommunity/mpfb2), which offers bodies, skin and a skeleton under CC0.
2. **Face.** Adjusted with numbers in a file, not by hand.
3. **Clothes.** Blender simulates how the fabric falls on a body that is already sitting.
4. **Paint.** Colour, relief and shadows are saved as images.
5. **Slimming down.** Nemo ends up with 49,686 triangles and about 2 MB. He is only downloaded if you pick him.

You can repeat the steps with the [crew scripts (Spanish)](../scripts/tripulacion/README.md).

### Gaspar

![Gaspar before and after](proceso/evolucion-gaspar.jpg)

![Gaspar as wireframe, clay and final finish](proceso/malla-gaspar.jpg)

Gaspar is a dolphin with a cap, sunglasses and a speaker. The first one was a puppet. The second was sculpted with formulas: each part of the body is a mathematical distance, and the result is turned into a mesh and finished in Blender. He has 50,560 triangles and takes up 1.6 MB. [How he is generated (Spanish)](../scripts/gaspar/README.md).

### Characters with a friend's face

Some crew members are inspired by friends of Víctor, who agreed to appear. Their original photos are not in this repository or on the website. The new heads were made by a generator from those photos, so their colour and shape derive from them.

This is the hardest part. A face that is "almost" right stands out far more than an invented one. After several attempts with measurements and Blender, we tried **Higgsfield**, which generates a 3D model from an image:

| | Higgsfield head (Tripo H3.1) | All of Nemo in the game |
| --- | --- | --- |
| Triangles | 1.48 million | 49,686 |
| Size | 62.6 MB | about 2 MB |
| Cost | 12 credits | — |

The likeness improved a lot. On the other hand, the back of the head is invented, because the generator only saw the face, and the file is far too heavy for a phone. It was then cleaned up and slimmed down in Blender. The heads arrived in 0.17.0.

<a name="farina"></a>

## Fariña Express

![Three versions of the night game](proceso/evolucion-farina.jpg)

It started as a hidden joke and ended up with its own menu entry. In 0.10.0 it was all neon. In 0.12.0 it gained shores and foam. In 0.15.0 the sea reflects the moon and the street lamps, there is a countdown and you can choose your machine. The resolution adapts to your phone.

Version 0.17.0 brought Sito Miñanco, with a made-up face, and Gaspar's own song. Version 0.19.0 added a story told in speech balloons that come from whoever is talking.

<a name="trailer"></a>

## The trailer

[![Gaspar leaps beside a Laser flying a Spanish-flag sail, at sunset](trailer/portada.jpg)](https://drive.google.com/file/d/10GzYz-QpMnCOq5ZF0jwNYEtCV-ZmwTqZ/view)

The brief was to bring the film language of a big open-world game trailer to our own game without copying anything from it. The full text is in [trailer/PROMPT.md](trailer/PROMPT.md), in Spanish. No shot was made with AI video: a recorder moves the camera inside the game scene, stops the clock and saves one image per frame. Each take is a small sheet with the start point, the boat, the crew, the wind, the light and the camera path.

The edit follows Gaspar's song: one cut per bar, half bars for the details and double bars for the aerial views. The background sound is the game's own, worked out take by take. The ría plays alone at the start, with seagulls, and drops almost to nothing when the song comes in.

It took four versions. In the first the faces were too far away and there was not enough drone. In the third, a boat seemed to be heading straight into a pier in Vigo. The fourth added the night at Rande, a ten-boat race, three new crewmates and an inflatable dinghy adrift. With the camera to leeward the sail hid the crew, so nearly everything was shot from windward.

It cheats a little, and we say where: the race in the game has three rivals and here there are ten, and the seagulls are louder than when you play. The shot list and what falls short of the brief are in [trailer/README.md](trailer/README.md), in Spanish.

<a name="noche"></a>

## The night

![A J/80 in front of the full moon, with Vigo lit up behind](proceso/noche-luna.jpg)

The moon and stars are worked out for a specific date. Lighthouses flash at their real rhythm and boats carry their lights. Windows light up in buildings all around the ría.

During testing, a pale striped band showed up along the shore. The city lights were merging in the reflection when the water was calm. They were separated before release.

<a name="cielo"></a>

## The sky and the chart

![Orion in three layers: just the stars, the figures with their names and the card in the game](proceso/capas-cielo.jpg)

The same night in three layers. On the left, the stars, each with its own brightness and colour. In the middle, the figures and names. On the right, what you get when you tap Orion: what it is and where each line leads.

```mermaid
flowchart LR
    A["⭐ Open catalogue<br>1,394 stars"] --> C["🧮 Earth's rotation,<br>date and time"]
    B["🌙 Sun, Moon<br>and planets"] --> C
    C --> D["🔭 Sky over the ría"]
    D --> E["Night sky<br>screen"]
    D --> F["Steering by<br>the stars"]
    D --> G["Night in<br>the game"]
```

- The stars come from [d3-celestial](https://github.com/ofrohn/d3-celestial). The best-known catalogue, Yale's, was left out because its licence is unclear.
- Positions are compared with **JPL Horizons**, NASA's service, and with Astropy. The difference is a few arcminutes: far less than the width of the Moon.
- What each lesson says is checked against that same sky. If a text asks you to find the Plough, a test confirms it is in view at that hour.

![On the left, a bearing on the Cíes lighthouse through the binoculars; on the right, two bearings crossing on the chart](proceso/demora-y-carta.jpg)

**Stars that do not look like pixels.** The faint ones were a couple of pixels wide and looked square. Now none is drawn smaller than the size at which a dot comes out round, and what it gains in width it loses in light. Bright stars have a soft glow, and the lines of the figures stop short of them.

![The astrolabe on board, with the noon Sun and with the Pole Star](proceso/astrolabio-sol-y-polar.jpg)

**The astrolabe** follows the proportions of a piece in the Greenwich museum. Its eleven sights were compared with the US Naval Observatory: they differ by less than half a minute.

**The night.** Lighthouse rhythms come from the list of the Port Authority of Vigo, and boat lights from the collision regulations. Checking them changed the rhythm of three lighthouses. In the first test video the hills looked lit by daylight: the recording was wrong, not the game.

**The game draws the chart itself.** It uses its own terrain and the EMODnet seabed, without copying any official chart. In the last lesson the boat really sails: you aim at two places on the coast, draw the two lines and the game shows you where you were.

**A pupil who knows nothing.** Every lesson is first taken by a program that only obeys what is on screen. If it gets stuck, the text is corrected.

## The logo

![Twelve numbered sketches](proceso/logos.jpg)

Twelve sketches made with AI help. The winner was **02, "A toda vela"** ("Full sail"), later redrawn as vector art with the real outline of the Cíes. The game's colours come from it too. [See the brand notebook (Spanish)](opciones-logos/).

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

<a name="antes"></a>

## Before and after

Almost everything was done more than once. These are game screenshots, nearly always taken from the same spot. The labels are in Spanish: *antes* means before and *ahora* means now.

### The coast

![San Martiño before and after: the beach, the stone hut and the old pier](proceso/antes-san-martino.jpg)

**San Martiño.** The sand was a flat patch. It now has a wet shoreline, scanned rocks under a CC0 licence, a pine wood, a hut and a pier. Víctor's photos were used as reference and are not in the game.

![Monteferro and Cabo Home before and after](proceso/antes-cabos.jpg)

**The headlands.** Monteferro and Cabo Home swap plain white and loose stones for granite, scrub and soil.

![Baiona before and after: the Monterreal walls and the harbour](proceso/antes-baiona.jpg)

![Central Vigo, Cangas and Baiona from the air, before and after](proceso/antes-ria.jpg)

**The whole ría.** Buildings stand where they really are, with their own footprint, height and roof colour. The 2-metre terrain, the heights and the 2023 aerial photo come from the Xunta, the Galician government. Windows and façades are made up. *Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia.*

There are many more comparisons, area by area, in [Locations (in Spanish)](localizaciones/README.md).

#### Two openings between the pines

The Alemán ore loader was missing on the way to San Simón, just beyond Rande bridge. [Aerial photographs from 2014 to 2024](revisiones/rande-aleman/medidas.md) gave us the direction of the beams. The view from the water showed how the legs splay out and how daylight passes through both spans.

| Redondela in 2014 | In the game, from the water |
| --- | --- |
| [![The ore loader and the motorway behind it](revisiones/rande-aleman/cargadero-6.jpg)](https://commons.wikimedia.org/?curid=30588901) | [![The same side of the structure with the wider bridge behind it](revisiones/rande-aleman/costado.jpg)](revisiones/rande-aleman/) |

*Photo by [HombreDHojalata](https://commons.wikimedia.org/?curid=30588901), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).*

Looking down on the structure revealed a pine going through the concrete. [The aerial views](revisiones/rande-aleman/#una-rama-sobre-el-hormigón) show how we cleared the beams while keeping the rest of the hillside intact.

### The sea

![San Martiño and Rodas before and after: the seabed shows through the water](proceso/antes-mar.jpg)

**A real seabed.** The colour of the water comes from its depth, using EMODnet data, and is worked out for every pixel. The light follows the same wave that moves the boat.

![San Martiño before and after, with rocks under the water](proceso/antes-fondo.jpg)

**Rocks underwater.** The second round added rocks and seaweed to the coves of the Cíes.

### The boats

![Winches, mast and guardrails before and after](proceso/antes-metal.jpg)

**Metal that looks like metal.** Masts, winches and guardrails lose their bluish tint.

![Bow foam on the Cat 16 before and after](proceso/antes-espuma.jpg)

**Bow foam.** It used to be a rectangle. Now it opens in a V.

### The crew

![Gaspar at the helm of all four boats, before and after](proceso/antes-gaspar-timon.jpg)

**A dolphin sitting down.** His tail bends over the bench and no longer goes through the cockpit.

| ![Hands on the tiller, before and after](proceso/antes-manos.jpg) | ![The back of Gabi's and Grumete Patoso's heads, before and after](proceso/antes-nucas.jpg) |
| :---: | :---: |
| The fist wraps around the tiller and the other hand rests | Gabi's cap peak is back and Patoso's hair ends cleanly |

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

<a name="errores"></a>

## What went wrong

![The Cíes cliff in three versions: polka-dot bushes, cracks and granite](proceso/evolucion-cies.jpg)

| What happened | What we did | What we learned |
| --- | --- | --- |
| **A polka-dot cliff.** The bushes were spread like cake decorations. | Bare rock, bushes only on the ledges and cracks that follow a direction. | Repetition gives the computer away faster than ugliness. |
| **The boats would not tack.** They got stuck facing the wind. | Separate speed curves and enough momentum for all four. | Test the whole manoeuvre, not just that the rudder turns. |
| **Toy people.** | Three generations of figures. | If the background is realistic, the people have to be too. |
| **Faces that did not convince.** They were pulled on the day they were due out. | 0.15.0 was released without them. | You can ship what is good and hold back what is not. |
| **Almost out of GitHub Actions minutes.** We had used 1,809 of 2,000. | Local tests, with Actions started only by hand. | An AI that saves often burns through continuous integration. |
| **The cloud environment would not start.** | For a while the work went through GitHub without a terminal, with a written list of what was untested. | Saying "I have not checked this" prevents nasty surprises. |
| **The server recompressed the map photos.** | Those tiles are now stored with a `.bin` extension. | Check what reaches the browser, not just what you upload. |
| **The old crew member showed up when paused.** The new one finished downloading and nothing redrew the scene. | The scene redraws as each model arrives. | Pause needs testing too. |
| **The game froze on phones.** A piece of Gaspar's data used a word that WebGPU reserves, and the whole frame was lost. | Another name, plus a guard that skips only the object that fails. | The tests ran on WebGL and the phone on WebGPU. Now both are tested. |
| **Houses that were trees.** The height survey gave 139 houses too many on Ons, and on Sálvora every single one was false. | Checked one by one on the aerial photo and removed. | Official data needs checking too. |
| **A cape with no rocks.** The national terrain data stops short of the tip of Cap de Creus. | We switched to the Catalan LiDAR, which does reach it. | If something looks too smooth, first check there is data. |

## How we tested it

- **More than 1,000 automated tests** for physics, coast, collisions, racing, models, sky and chart.
- **A real browser** that opens the game, uses the controls and takes screenshots on phone, tablet and desktop sizes.
- **An autopilot.** In 0.2.1 it sailed 13.22 simulated nautical miles, from San Simón to the Cíes, without touching anything.
- **Still missing.** Measuring smoothness on a real iPhone and iPad. The screenshots are made without a graphics card, so they cannot tell us that.

## Try it yourself

```sh
npm ci
npm run dev
```

You need Node 24. Blender and Python are only required to regenerate models or terrain. More in [Development (Spanish)](DESARROLLO.md).

**If you want to build something like this with AI**, here is what helped us most:

1. Ask for one thing per conversation.
2. Make every visual change come with a screenshot.
3. Keep decisions in the repository, not in the chat.
4. Let a single task merge and publish.
5. Check the licence before using a model, not after.

<a name="creditos"></a>

## Credits

| Resource | Use | Licence |
| --- | --- | --- |
| [IGN, PNOA and Xunta de Galicia](../GEODATA.md) | Terrain and aerial photos | CC BY 4.0 |
| [Instituto de Estudos do Territorio, Xunta de Galicia](../GEODATA.md) | 2 m terrain, building heights and 2023 aerial photo | Used with attribution |
| [Institut Cartogràfic i Geològic de Catalunya](https://www.icgc.cat/) | 1 m terrain of Cap de Creus | CC BY 4.0 |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Buildings, piers, walls and lighthouses | ODbL, © OpenStreetMap contributors |
| [Wikimedia Commons](localizaciones/fotos-y-licencias.md) | Real photos in Locations, for comparison only | Author and licence on each photo |
| [EMODnet](../ASSETS.md) | Seabed | CC BY 4.0 |
| [MakeHuman / MPFB2](https://github.com/makehumancommunity/mpfb2) | Crew bodies | CC0 |
| [Three.js](https://threejs.org/) | 3D engine | MIT |
| [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/) | Boat textures | CC0 |
| [d3-celestial](https://github.com/ofrohn/d3-celestial) | Stars and constellations | BSD 3-Clause |
| [Blender](https://www.blender.org/) | Modelling, cloth simulation and painting | GPL, only as a tool |
| [Simple Icons](https://simpleicons.org/) | Icons on this page | CC0. Trademarks belong to their owners |

The full list is in [Assets and rights (Spanish)](../ASSETS.md).

<p align="center">
  <a href="../README.en.md"><img src="proceso/ui/portada-en.svg" height="54" alt="Front page"></a>
  <a href="https://sailing.victorcordoba.com/"><img src="proceso/ui/jugar-en.svg" height="54" alt="Play in your browser"></a>
</p>

This is a game. Do not use it for real navigation.
