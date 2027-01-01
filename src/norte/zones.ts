import type {Zone} from './zone.ts'
import {pontevedra} from './pontevedra.ts'
import {sanxenxo} from './sanxenxo.ts'
import {ons} from './ons.ts'
import {ogrove} from './ogrove.ts'
import {salnes} from './salnes.ts'
import {vilagarcia} from './vilagarcia.ts'
import {barbanza} from './barbanza.ts'
import {ribeira} from './ribeira.ts'
import {muros} from './muros.ts'
import {morrazo} from './morrazo.ts'
import {bateas} from './bateas.ts'

/** One line for each file. New zones go at the end of the list. */
export const zones:readonly Zone[]=[sanxenxo,pontevedra,ons,ogrove,salnes,vilagarcia,barbanza,ribeira,...bateas,...muros,...morrazo]
