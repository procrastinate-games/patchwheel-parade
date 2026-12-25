import Phaser from 'phaser'
import { gameState as run } from './GameState.js'
import { GameConfig } from './GameConfig.js'
import { eventBus, Events } from './EventBus.js'

export function boot() {
  const game = new Phaser.Game(GameConfig)
  window.__GAME__ = game
  let last = performance.now()
  function tick() {
    const now = performance.now()
    const elapsed = now - last
    last = now
    run.advance(elapsed)
  }
  game.events.on(Phaser.Core.Events.PRE_STEP, tick)
  eventBus.on(Events.BOARD_TURN, tap)
  function tap(seam) {
    tick()
    run.keyboard = false
    run.turn(seam)
  }
  function changeVisibility() {
    if (document.hidden && run.mode === 'play') {
      tick()
      run.pause()
    }
  }
  function keydown(event) {
    if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return
    // Keep the advertised shortcuts in the same place with a Cyrillic layout.
    const raw = event.key.toLowerCase()
    const key = event.code === 'KeyZ' || raw === 'я' ? 'z'
      : event.code === 'KeyH' || raw === 'р' ? 'h' : raw
    if (key === 'escape' && ['play','paused'].includes(run.mode)) {
      event.preventDefault()
      if (!event.repeat) { tick(); run.pause() }
      return
    }
    if (run.mode !== 'play') return
    if ((key === 'enter' || key === ' ') && event.target.closest?.('button')) return
    const directions = { arrowleft:[-1,0], arrowright:[1,0], arrowup:[0,-1], arrowdown:[0,1] }
    if (!Object.hasOwn(directions,key) && !['enter',' ','z','h','backspace'].includes(key)) return
    event.preventDefault()
    tick()
    if (event.repeat || !run.ready) return
    if (key === 'h') return run.hint()
    if (key === 'z' || key === 'backspace') return run.undo()
    run.keyboard = true
    if (key === ' ' || key === 'enter') return run.turn(run.cursor)
    event.target.closest?.('button')?.blur()
    run.navigate(...directions[key])
  }
  window.addEventListener('keydown', keydown)
  document.addEventListener('visibilitychange', changeVisibility)
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    window.removeEventListener('keydown', keydown)
    document.removeEventListener('visibilitychange', changeVisibility)
    eventBus.off(Events.BOARD_TURN, tap)
  })
  return {
    start() { last = performance.now(); run.start() },
    state: () => run.state(),
    hint() { tick(); run.hint() },
    pause() { tick(); run.pause() },
    undo() { tick(); run.undo() },
    advance(ms) { tick(); run.advance(ms) },
  }
}
