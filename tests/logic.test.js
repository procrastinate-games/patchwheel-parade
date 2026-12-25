import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, rotate, solve } from '../src/core/patterns.js'

test('clockwise seam order and undo on every seam', () => {
  assert.deepEqual(rotate([0,1,2,3,4,5,6,7,8], 0), [3,0,2,4,1,5,6,7,8])
  for (const n of [3,4]) {
    const cells = Array.from({length:n*n}, (_,i) => i)
    for (let pin = 0; pin < (n-1)**2; pin++) {
      const after = rotate(cells, pin)
      assert.equal(after.filter((value,i) => value !== i).length, 4)
      assert.deepEqual(rotate(after,pin,true), cells)
      assert.deepEqual([pin,pin,pin].reduce((v,p) => rotate(v,p), after),cells)
    }
  }
})

test('twelve distinct panels with rising difficulty', () => {
  assert.ok(levels.length >= 12)
  assert.equal(new Set(levels.map(v => v.target.join(''))).size, levels.length)
  assert.equal(new Set(levels.map(v => v.start.join(''))).size, levels.length)
  assert.equal(levels[0].par,1)
  assert.equal(levels.at(-1).par,5)
  for(const entry of levels){
    assert.ok(new Set(entry.target).size >= 4)
    assert.ok(entry.target.every(v => v >= 0 && v <= 4))
  }
})

for(const [i,level] of levels.entries()) {
  test('panel '+(i+1)+' minimum '+level.par+' moves', () => {
    const path = solve(level.start, level.target, level.par)
    assert.equal(path?.length,level.par)
    assert.deepEqual(path.reduce((v,p) => rotate(v,p),level.start),level.target)
    assert.equal(solve(level.start,level.target,level.par-1),null)
    assert.deepEqual(level.solution.reduce((v,p) => rotate(v,p),level.start),level.target)
  })
}

import { GameState } from '../src/core/GameState.js'
import { BOARD, ROUND } from '../src/core/Constants.js'

test('undo, pause, countdown, restart and optional hint penalty', () => {
  const g = new GameState()
  assert.equal(g.state().mode,'title')
  g.start()
  const original = g.state()
  g.turn(2)
  g.advance(BOARD.spinMs)
  assert.ok(g.state().canUndo)
  g.undo()
  g.advance(BOARD.spinMs)
  assert.deepEqual(g.state().grid, original.grid)
  assert.equal(g.state().turns,0)
  g.pause()
  const paused = g.state()
  g.turn(0)
  g.advance(ROUND.ms)
  assert.deepEqual(g.state(),paused)
  g.pause()
  g.hint()
  g.navigate(1,0)
  assert.equal(g.state().cursor,1)
  assert.equal(g.state().hint,'')
  g.hint()
  assert.equal(g.state().cursor,0)
  g.hint()
  g.turn(0)
  assert.equal(g.state().score,140)
  assert.equal(g.state().completed.length,1)
  g.advance(ROUND.ms)
  assert.equal(g.state().mode,'timeout')
  g.start()
  assert.deepEqual(g.state(),{...original,best:g.best})
})

test('all boards can be played to victory and repeated', () => {
  const g = new GameState()
  for(let run=0;run<2;run++) {
    g.start()
    for(const level of levels) {
      for(const pin of level.solution) {
        assert.ok(g.ready)
        g.turn(pin)
        assert.ok(g.state().busy)
        g.advance(BOARD.stitchMs)
      }
    }
    assert.equal(g.state().mode,'win')
    assert.equal(g.score,1800)
    assert.equal(g.completed.length,12)
  }
})
