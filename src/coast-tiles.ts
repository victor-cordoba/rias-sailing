// Tiles of the ría with a shore, west to east, as column and row of 4096 m.
export const homeTiles:readonly string[]=(
  '1-0 1-7 2-1 2-2 2-3 2-6 2-7 3-1 3-2 3-3 3-4 3-5 3-6 3-7 4-0 4-1 4-2 4-3 4-4 4-5 4-6 4-7 5-0 5-1 5-2 5-3 5-4 6-0 6-1 6-2 6-3 7-0 7-1 7-2 8-0 8-1'
).split(' ')
// San Martiño spans four tiles. It has trees but no houses.
export const isleTiles:readonly string[]=['1-4','2-4','1-5','2-5']
// Those with rocks on the shore. Vigo keeps the quays built by hand.
export const rockTiles:readonly string[]=(
  '1-0 1-7 2-1 2-2 2-3 2-6 2-7 3-1 3-2 3-3 3-4 3-5 3-6 3-7 4-0 4-1 4-2 4-3 4-4 5-0 5-2 5-4 6-1 6-2 6-3 7-0 7-1 7-2 8-0'
).split(' ')
export const detail:readonly string[]=[...homeTiles,'1-3','1-4','2-4']
