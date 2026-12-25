<h1 align="center">The making of<br>O Capitán do Carallo</h1>

<p align="center">
  <a href="COMO-SE-HIZO.md"><img src="proceso/ui/es-off.svg" height="40" alt="Español"></a>
  <a href="MAKING-OF.md"><img src="proceso/ui/en-on.svg" height="40" alt="English"></a>
</p>

<p align="center">A 3D sailing game set in the real Ría de Vigo, built by two AIs,<br>one person giving orders and a fair number of do-overs.</p>

<p align="center">
  <a href="../README.en.md"><img src="proceso/ui/portada-en.svg" height="54" alt="Front page"></a>
  <a href="https://sailing.victorcordoba.com/"><img src="proceso/ui/jugar-en.svg" height="54" alt="Play in your browser"></a>
</p>

<p align="center">
  <img src="proceso/ui/t-astra.svg" height="34" alt="GPT Astra 6.3 · Codex">
  <img src="proceso/ui/t-claude.svg" height="34" alt="Claude Opus 5.6">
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
  <a href="#cifras"><img src="proceso/ui/ir-numbers.svg" height="36" alt="In numbers"></a>
  <a href="#mapa"><img src="proceso/ui/ir-ria.svg" height="36" alt="The ría"></a>
  <a href="#flota"><img src="proceso/ui/ir-fleet.svg" height="36" alt="The boats"></a>
  <a href="#gente"><img src="proceso/ui/ir-crew.svg" height="36" alt="The crew"></a>
  <a href="#antes"><img src="proceso/ui/ir-before.svg" height="36" alt="Before and after"></a>
  <a href="#errores"><img src="proceso/ui/ir-wrong.svg" height="36" alt="What went wrong"></a>
  <a href="#creditos"><img src="proceso/ui/ir-credits.svg" height="36" alt="Credits"></a>
</p>

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

![The same boat in versions 0.1.0, 0.4.0, 0.10.0 and 0.15.0](proceso/evolucion-barco.jpg)

<p align="center">From the first prototype to 0.15.0 in under two days. See <a href="#antes">Before and after</a> for what came next.</p>

<a name="cifras"></a>

## In numbers

<p align="center"><img src="proceso/ui/cifras-en.svg" width="600" alt="799 commits, 33 pull requests, 46 versions, 692 automated tests, 46,900 lines of TypeScript and about 40 hours of activity"></p>

These figures were taken while preparing 0.31.0, on 25 December 2026. The hours are the estimate made for 0.21.0 and have not been worked out again.

> **Where the 40 hours come from.** They are an estimate. Nobody kept a timesheet. We took the time of 345 commits across all branches, leaving out merges, and added up the gaps of 60 minutes or less between one and the next. That gives 39.3 hours. A 45-minute limit gives 35.0 and a 90-minute limit gives 40.6.
>
> They show when the repository was active, not hours of a person typing. The AIs also worked at night, sometimes on several tasks at once. Anything before the first commit, such as the research, is not included.

## Who did what

| | Role |
| --- | --- |
| **León** | Had the idea, ran the project from an iPad, tested, chose and sent things back. His friends kept adding requests in a group chat. |
| **Codex, with GPT Astra 6.3** | Built the foundations: the engine, the ría, the four boats, the race, the sailing school and the first Fariña Express, from 0.1.0 to 0.13.0. Later it came back to model the boats in Blender. |
| **Claude Opus 5.6** | Took over at 0.14.0: tacking, an upwind race course, light and sea, modelled people, a coast with real buildings, Gaspar, the new Fariña Express, seamanship, the night and this documentation. |

The commits do not say which GPT model Codex used. That detail comes from León.

## How we worked

```mermaid
flowchart LR
    A["💬 León asks for something<br>from the iPad"] --> B["🧵 One thread per topic:<br>physics, people, night…"]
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

<a name="fases"></a>

## The stages

| When (UTC) | Versions | What happened |
| --- | --- | --- |
| 21 Dec, 16:09 | 0.1.0 | First commit. A sailing boat, a sea and some made-up islands. |
| 21 Dec, 17:11 | 0.2.0 → 0.7.3 | Real terrain arrives. Vigo, Cangas, Rande, San Simón and the Cíes, with chart, binoculars, tide and piloted trips. |
| 22 Dec, 06:49 | 0.8.0 → 0.12.0 | J/80, Oceanis and ILCA. Sound, dolphins, Fariña Express, racing, crew, logo and Baiona. |
| 22 Dec, 17:23 | 0.13.0 | Cat 16 with trapeze and the coast from Bouzas to Coruxo. |
| 22 Dec, 23:38 | 0.14.0 | Claude joins. All four boats can tack and the race gets an upwind leg. |
| 23 Dec, 01:07 | 0.15.0 | Modelled people, forests, new light and a rebuilt Fariña Express. |
| 23 Dec, 09:06 | 0.16.0 → 0.17.0 | Boats with wood, cloth and metal. New cover, 3D crew selector and Sito Miñanco. |
| 23 Dec, 14:43 | 0.18.0 | The new sea, with a real seabed and light worked out per pixel. |
| 23 Dec, 20:41 | 0.19.0 | Infiesta comes aboard, Gaspar sits down and Fariña Express gets a story. |
| 24 Dec | 0.20.0 → 0.21.0 | Real buildings and terrain, spinnaker, engine, reefs and nights with a moon and lighthouses. |
| 24 Dec | 0.22.0 → 0.24.0 | Cameras on one button, the «Regata» title screen, new settings, groundings, more coast down to Panxón and a rig that hits things. |
| 24 Dec | 0.25.0 → 0.26.0 | Pirata Fracasado, coloured sails, boats checked against real photos, blocks that turn and a second crew member to pick. |
| 24 Dec | 0.27.0 | Sailing school with three lessons, dawn, fog and a storm with lightning and thunder. |
| 25 Dec | 0.28.0 | Docking alongside and stern-to at the Náutico in Vigo and the Monte Real in Baiona, and more room for the J/80 crew when racing. |
| 25 Dec | 0.29.0 | A family of orcas that swims alongside or goes for the rudder, three friends adrift in a tiny inflatable, and the same three as racing crew. |
| 25 Dec | 0.30.0 | Softer foam along the hull, a stronger three-line wake and natural arms for the three friends. |
| 25 Dec | 0.31.0 | Spinnaker in the race, rivals included; hull leak, electrical failure and sudden fog; skipper-licence (PER) training on the parts of the boat; binoculars from 2× to 12×. |

📒 **[All 799 commits, one by one](proceso/commits.md)** · [Changelog (Spanish)](../CHANGELOG.md)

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

The full process is in [Geodata (Spanish)](../GEODATA.md).

<a name="flota"></a>

## The boats

**The boats in the game are our own.** None was bought. We did download one free model, the [ILCA 7 by olli tuunanen](../assets/ilca7/), under the MIT licence. It is there to compare proportions and does not appear in the game. All four hulls are built by our own TypeScript code, from public measurements and photos that were only used for looking.

| Boat | Reference |
| --- | --- |
| J/80 | [Manufacturer's specs](https://jboats.com/j80-tech-specs) |
| Oceanis 34.1 | [Beneteau's figures](https://www.beneteau.com/oceanis/oceanis-341) |
| ILCA 7 | Class photos, consulted and not included |
| Cat 16 | Inspired by the [Hobie 16](https://www.hobie.com/sail/hobie-16/), without its brand or measured speed data |

The code draws the hull, the deck, the ropes and the blocks. It also draws the sails, which change shape with the wind. The physics runs at 60 steps per second and each boat has its own speed curve. This is a game: those curves were not measured on real boats.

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

Some crew members are inspired by friends of León, who agreed to appear. Their original photos are not in this repository or on the website. The new heads were made by a generator from those photos, so their colour and shape derive from them.

This is the hardest part. A face that is "almost" right stands out far more than an invented one. After several attempts with measurements and Blender, we tried **Higgsfield**, which generates a 3D model from an image:

| | Higgsfield head (Tripo H3.1) | All of Nemo in the game |
| --- | --- | --- |
| Triangles | 1.48 million | 49,686 |
| Size | 62.6 MB | about 2 MB |
| Cost | 12 credits | — |

The likeness improved a lot. On the other hand, the back of the head is invented, because the generator only saw the face, and the file is far too heavy for a phone. It was then cleaned up and slimmed down in Blender. The heads arrived in 0.17.0.

## Fariña Express

![Three versions of the night game](proceso/evolucion-farina.jpg)

It started as a hidden joke and ended up with its own menu entry. In 0.10.0 it was all neon. In 0.12.0 it gained shores and foam. In 0.15.0 the sea reflects the moon and the street lamps, there is a countdown and you can choose your machine. The resolution adapts to your phone.

Version 0.17.0 brought Sito Miñanco, with a made-up face, and Gaspar's own song. Version 0.19.0 added a story told in speech balloons that come from whoever is talking.

## The trailer

[![Gaspar leaps beside a Laser flying a Spanish-flag sail, at sunset](trailer/portada.jpg)](trailer/trailer.mp4)

The brief was to bring the film language of a big open-world game trailer to our own game without copying anything from it. The full text is in [trailer/PROMPT.md](trailer/PROMPT.md), in Spanish. No shot was made with AI video: a recorder moves the camera inside the game scene, stops the clock and saves one image per frame. Each take is a small sheet with the start point, the boat, the crew, the wind, the light and the camera path.

The edit follows Gaspar's song: one cut per bar, half bars for the details and double bars for the aerial views. The background sound is the game's own, worked out take by take. The ría plays alone at the start, with seagulls, and drops almost to nothing when the song comes in.

It took four versions. In the first the faces were too far away and there was not enough drone. In the third, a boat seemed to be heading straight into a pier in Vigo. The fourth added the night at Rande, a ten-boat race, three new crewmates and an inflatable dinghy adrift. With the camera to leeward the sail hid the crew, so nearly everything was shot from windward.

It cheats a little, and we say where: the race in the game has three rivals and here there are ten, and the seagulls are louder than when you play. The shot list and what falls short of the brief are in [trailer/README.md](trailer/README.md), in Spanish.

## The night

![A J/80 in front of the full moon, with Vigo lit up behind](proceso/noche-luna.jpg)

The moon and stars are worked out for a specific date. Lighthouses flash at their real rhythm and boats carry their lights. Windows light up in buildings all around the ría.

During testing, a pale striped band showed up along the shore. The city lights were merging in the reflection when the water was calm. They were separated before release.

## The logo

![Twelve numbered sketches](proceso/logos.jpg)

Twelve sketches made with AI help. The winner was **02, "A toda vela"** ("Full sail"), later redrawn as vector art with the real outline of the Cíes. The game's colours come from it too. [See the brand notebook (Spanish)](opciones-logos/).

<p align="center"><img src="proceso/ui/ola.svg" width="100%" alt=""></p>

<a name="antes"></a>

## Before and after

Almost everything was done more than once. These are game screenshots, nearly always taken from the same spot. The labels are in Spanish: *antes* means before and *ahora* means now.

### The coast

![San Martiño before and after: the beach, the stone hut and the old pier](proceso/antes-san-martino.jpg)

**San Martiño.** The sand was a flat patch. It now has a wet shoreline, scanned rocks under a CC0 licence, a pine wood, a hut and a pier. León's photos were used as reference and are not in the game.

![Monteferro and Cabo Home before and after](proceso/antes-cabos.jpg)

**The headlands.** Monteferro and Cabo Home swap plain white and loose stones for granite, scrub and soil.

![Baiona before and after: the Monterreal walls and the harbour](proceso/antes-baiona.jpg)

![Central Vigo, Cangas and Baiona from the air, before and after](proceso/antes-ria.jpg)

**The whole ría.** Buildings stand where they really are, with their own footprint, height and roof colour. The 2-metre terrain, the heights and the 2023 aerial photo come from the Xunta, the Galician government. Windows and façades are made up. *Cartografía cedida por © Instituto de Estudos do Territorio. Xunta de Galicia.*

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

## How we tested it

- **692 automated tests** for physics, coast, collisions, racing and models.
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
| [EMODnet](../ASSETS.md) | Seabed | CC BY 4.0 |
| [MakeHuman / MPFB2](https://github.com/makehumancommunity/mpfb2) | Crew bodies | CC0 |
| [Three.js](https://threejs.org/) | 3D engine | MIT |
| [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/) | Boat textures | CC0 |
| [Blender](https://www.blender.org/) | Modelling, cloth simulation and painting | GPL, only as a tool |
| [Simple Icons](https://simpleicons.org/) | Icons on this page | CC0. Trademarks belong to their owners |

The full list is in [Assets and rights (Spanish)](../ASSETS.md).

<p align="center">
  <a href="../README.en.md"><img src="proceso/ui/portada-en.svg" height="54" alt="Front page"></a>
  <a href="https://sailing.victorcordoba.com/"><img src="proceso/ui/jugar-en.svg" height="54" alt="Play in your browser"></a>
</p>

This is a game. Do not use it for real navigation.
