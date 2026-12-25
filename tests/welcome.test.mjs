import test from 'node:test'
import assert from 'node:assert/strict'
import {createWelcome,welcomeSeconds} from '../src/welcome.ts'

test('the welcome notice leaves by itself after a few seconds',()=>{
  const w=createWelcome()
  assert.equal(w.shown(0,false),false)
  w.greet()
  assert.ok(welcomeSeconds>=4&&welcomeSeconds<=8)
  assert.equal(w.shown(1000,false),true)
  assert.equal(w.shown(1000+welcomeSeconds*1000-1,false),true)
  assert.equal(w.shown(1000+welcomeSeconds*1000,false),false)
  // Once gone it stays gone, whatever the clocks do afterwards.
  assert.equal(w.shown(1500,false),false)
  assert.equal(w.shown(9e9,true),false)
})

test('the time counts from when the player can read it, paused or not',()=>{
  const w=createWelcome()
  w.greet()
  for(let t=0;t<60000;t+=1000)assert.equal(w.shown(t,false,true),false)
  assert.equal(w.shown(60000,true),true)
  assert.equal(w.shown(60000+welcomeSeconds*1000-1,true),true)
  assert.equal(w.shown(60000+welcomeSeconds*1000,true),false)
})

test('a voyage restored on hold keeps it only until the clock runs',()=>{
  const w=createWelcome()
  w.greet(true)
  assert.equal(w.shown(0,true),true)
  assert.equal(w.shown(120000,true),true)
  assert.equal(w.shown(120016,false),false)
  assert.equal(w.shown(120032,true),false)
})

test('a fresh start drops a pending welcome',()=>{
  const w=createWelcome()
  w.greet()
  assert.equal(w.shown(0,false),true)
  w.clear()
  assert.equal(w.shown(16,false),false)
})
