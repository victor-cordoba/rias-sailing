import test from 'node:test'
import assert from 'node:assert/strict'
import {manualTide} from '../src/tide.ts'
import {waterGrid} from '../src/water-grid.ts'

// La malla del mar y la flotación tienen que ver la misma ola.
test('la malla del mar repite la ola punto por punto',()=>{
  const tide=manualTide((x,z)=>x>-3900&&z>3000?4:0)
  const grid=waterGrid(),fill=tide.grid(grid.lines),out=Float32Array.from(grid.pos.array)
  for(const [cx,cz,from,chop,time,level] of [[0,0,15,1,0,0],[-16200,3840,255,1.7,812.4,.6],
    [-15760,1720,192,2.1,40000,1.2],[-4100,3700,359,.4,33.3,0],[-9000,2000,101,0,7,.3]]){
    tide.set(level);tide.setWind(from)
    fill(out,time,chop,cx,cz)
    let worst=0
    for(let i=0;i<grid.pos.count;i++){
      const x=cx+grid.pos.getX(i),z=cz+grid.pos.getZ(i)
      worst=Math.max(worst,Math.abs(out[3*i+1]-tide.surface(x,z,time,chop,grid.footprint[i])))
    }
    assert.ok(worst<2e-5,`${cx},${cz}: ${worst} m`)
  }
})
