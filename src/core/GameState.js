import { eventBus, Events } from './EventBus.js'
import { levels, rotate, solve } from './patterns.js'
import { BOARD, ROUND } from './Constants.js'

function readBest() {
  try {
    const saved = Number(localStorage.getItem(ROUND.record))
    return Number.isSafeInteger(saved) && saved > 0 ? saved : 0
  } catch {
    return 0
  }
}

export class GameState {
  constructor() {
    this.best = readBest()
    this.reset()
  }

  reset(mode = 'title') {
    this.mode = mode
    this.score = 0
    this.ms = ROUND.ms
    this.completed = []
    this.loadPanel()
  }

  loadPanel() {
    this.level = levels[this.completed.length]
    this.panel = this.completed.length + 1
    this.grid = this.level.start
    this.history = []
    this.hints = 0
    this.hintPin = null
    this.hintCharged = false
    this.move = null
    this.cursor = 0
    this.keyboard = false
  }

  get ready() {
    return this.mode === 'play' && !this.move
  }

  state() {
    const {size, target, par} = this.level
    return {
      mode: this.mode, ms: Math.ceil(this.ms), score: this.score, best: this.best,
      panel: this.panel, total: levels.length, size, grid: this.grid.slice(), target: target.slice(),
      turns: this.history.length, par, canUndo: this.ready && this.history.length > 0,
      completed: this.completed.slice(), busy: !!this.move, cursor: this.cursor,
      hint: this.hintPin === null ? '' : this.hintPin < 0 ? 'Undo a turn' : 'Tap the glowing pin',
    }
  }

  notify(sound) {
    if (sound) eventBus.emit(Events.SFX_PLAY, sound)
    eventBus.emit(Events.UI_CHANGE, this.state())
  }

  start() {
    this.reset('play')
    eventBus.emit(Events.GAME_START)
    eventBus.emit(Events.SPECTACLE_ENTRANCE)
    this.notify('start')
  }

  pause() {
    if (this.mode !== 'play' && this.mode !== 'paused') return
    this.mode = this.mode === 'play' ? 'paused' : 'play'
    this.notify(this.mode === 'paused' ? 'pause' : 'resume')
  }

  hint() {
    if (!this.ready || this.hintPin !== null) return
    if (!this.hintCharged) this.hints++
    this.hintCharged = true
    this.hintPin = solve(this.grid, this.level.target)?.[0] ?? -1
    if (this.hintPin >= 0) this.cursor = this.hintPin
    this.notify('hint')
  }

  navigate(dx, dy) {
    if (!this.ready) return
    const steps = this.level.size - 1
    const x = (this.cursor % steps + dx + steps) % steps
    const y = (Math.floor(this.cursor / steps) + dy + steps) % steps
    this.cursor = y * steps + x
    // Moving away dismisses the hint. Showing it again on the same board is free.
    this.hintPin = null
    this.notify()
  }

  undo() {
    if (this.history.length) this.turn(this.history.at(-1), true)
  }

  turn(seam, reverse = false) {
    if (!this.ready || !Number.isInteger(seam) || seam < 0 || seam >= (this.level.size-1)**2) return
    this.cursor = seam
    this.hintPin = null
    this.hintCharged = false
    const before = this.grid
    if (reverse) this.history.pop()
    else this.history.push(seam)
    this.grid = rotate(before, seam, reverse)
    const solved = this.grid.every((tile, i) => tile === this.level.target[i])
    this.move = { before, seam, reverse, solved, age: 0 }
    eventBus.emit(Events.SPECTACLE_ACTION, { seam, reverse })
    if (solved) {
      const { size, target, par } = this.level
      this.completed.push({ size, target })
      const deductions = this.history.length - par + this.hints
      const points = ROUND.base + Math.max(0, ROUND.bonus - ROUND.deduction * deductions)
      this.score += points
      if (this.score > this.best) {
        this.best = Math.max(readBest(), this.score)
        try { localStorage.setItem(ROUND.record, this.best) } catch { /* private browsing */ }
      }
      eventBus.emit(Events.SCORE_CHANGED, {score: this.score, points})
      eventBus.emit(Events.SPECTACLE_HIT, {points})
      eventBus.emit(Events.SPECTACLE_COMBO, {combo: this.completed.length})
    }
    this.notify(solved ? 'stitch' : reverse ? 'undo' : 'turn')
  }

  finish(mode) {
    this.mode = mode
    this.move = null
    this.hintPin = null
    eventBus.emit(Events.GAME_OVER, {score: this.score, mode})
    this.notify(mode)
  }

  // Account for actual elapsed time, including slow frames. A stitch accepted
  // before time runs out always counts, even if its flourish is still playing.
  advance(elapsed) {
    if (this.mode !== 'play' || !Number.isFinite(elapsed) || elapsed <= 0) return
    const last = Math.ceil(this.ms / ROUND.refresh)
    this.ms = Math.max(0, this.ms - elapsed)
    if (this.move) {
      const {solved} = this.move
      this.move.age += elapsed
      if (this.move.age >= (solved ? BOARD.stitchMs : BOARD.spinMs) || !this.ms) {
        this.move = null
        if (this.completed.length === levels.length) return this.finish('win')
        if (!this.ms) return this.finish('timeout')
        if (solved) {
          this.loadPanel()
          eventBus.emit(Events.SPECTACLE_ENTRANCE)
        }
        this.notify()
        return
      }
    }
    if (!this.ms) return this.finish('timeout')
    if (Math.ceil(this.ms / ROUND.refresh) !== last) this.notify()
  }
}

export const gameState = new GameState()
