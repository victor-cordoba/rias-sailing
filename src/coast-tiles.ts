import {vigo} from './sheets.ts'

// Tiles of the ría de Vigo with a shore, west to east, as column and row of 4096 m.
export const homeTiles=vigo.homes
// San Martiño spans four tiles. It has trees but no houses.
export const isleTiles:readonly string[]=['1-4','2-4','1-5','2-5']
export const rockTiles=vigo.rocks
export const detail=vigo.photos
