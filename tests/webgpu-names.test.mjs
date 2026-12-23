import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'

// Attribute names go into the shader untouched. WebGL accepts these words, but
// WebGPU rejects the shader and discards the whole frame: the picture freezes.
const reserved=new Set(`alias break case const const_assert continue continuing default diagnostic discard else enable false fn for if let loop
override requires return struct switch true var while NULL Self abstract active alignas alignof as asm asm_fragment async attribute auto await become
cast catch class co_await co_return co_yield coherent column_major common compile compile_fragment concept const_cast consteval constexpr constinit
crate debugger decltype delete demote demote_to_helper do dynamic_cast enum explicit export extends extern external fallthrough filter final finally
friend from fxgroup get goto groupshared highp impl implements import inline instanceof interface layout lowp macro macro_rules match mediump meta mod
module move mut mutable namespace new nil noexcept noinline nointerpolation non_coherent noncoherent noperspective null nullptr of operator package
packoffset pass patch pixelfragment precise precision premerge priv protected pub public readonly ref regardless register reinterpret_cast require
resource restrict self set shared sizeof smooth snorm static static_assert static_cast std subroutine super target template this thread_local throw
trait try type typedef typeid typename typeof union unless unorm unsafe unsized use using varying virtual volatile wgsl where with writeonly yield`.split(/\s+/))

test('Ningún atributo de los modelos usa una palabra reservada de WebGPU',()=>{
  const dir=new URL('../src/',import.meta.url),names=new Set()
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.ts'))){
    const code=readFileSync(new URL(file,dir),'utf8')
    for(const [,name] of code.matchAll(/\b(?:setAttribute|attribute)\(\s*'([^']+)'/g))names.add(name)
  }
  assert.ok(names.has('position'))
  assert.deepEqual([...names].filter(n=>reserved.has(n)),[])
})
