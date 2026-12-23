import type {Texture} from 'three/webgpu'

type Loader={loadAsync:(url:string)=>Promise<Texture>}

// Photographs of the coast, one per tile of 4096 m, 1536 px on a side
// (scripts/costa/relieve/teselas.py). The Cíes keep their earlier crops.
export const tileName=(id:string)=>id+'.webp'
export const loadOrtho=(loader:Loader,id:string)=>loader.loadAsync('./geodata/'+tileName(id))
