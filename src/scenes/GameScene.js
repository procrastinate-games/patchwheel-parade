import Phaser from 'phaser'
import { drawPatch, drawPin, fabrics } from '../art.js'
import { BOARD as B } from '../core/Constants.js'
import { gameState as run } from '../core/GameState.js'
import { corners } from '../core/patterns.js'
import { eventBus, Events } from '../core/EventBus.js'

const halfPi = Math.PI / 2
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene') }

  create() {
    this.hover = null
    this.motion = !reduced()
    const canvas = this.game.canvas
    Object.assign(canvas.style, {width:'100%', height:'100%', display:'block', touchAction:'none'})
    const textures = this.textures
    function texture(key, size, draw) {
      if (textures.exists(key)) return
      const tex = textures.createCanvas(key, size, size)
      draw(tex.getContext(), size)
      tex.refresh()
    }
    fabrics.forEach((_, i) => texture('patch'+i, B.texture, (ctx, d) => drawPatch(ctx,i,d)))
    texture('pin', B.pinTexture, drawPin)
    const listeners = new AbortController()
    const on = (name, handler) => canvas.addEventListener(name, handler, {signal:listeners.signal})
    on('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return
      const seam = this.seamAt(event)
      if (seam === null || !run.ready) return
      event.preventDefault()
      document.activeElement?.blur?.()
      this.hover = null
      eventBus.emit(Events.BOARD_TURN, seam)
    })
    on('pointermove', event => {
      if (event.pointerType === 'touch') return
      this.hover = this.seamAt(event)
      run.keyboard = false
      canvas.style.cursor = this.hover === null ? '' : 'pointer'
    })
    const clearHover = () => { this.hover = null }
    on('pointerleave', clearHover)
    eventBus.on(Events.GAME_START, clearHover)
    this.events.once('shutdown', () => {
      listeners.abort()
      eventBus.off(Events.GAME_START, clearHover)
    })
    this.layout()
  }

  // Read live CSS geometry on every hit so iframe resizes can't leave stale hitboxes.
  seamAt(event) {
    const size = run.level.size
    const box = this.game.canvas.getBoundingClientRect()
    const x = (event.clientX - box.left) * size / box.width
    const y = (event.clientY - box.top) * size / box.height
    const col = Math.round(x), row = Math.round(y)
    if (col < 1 || row < 1 || col >= size || row >= size) return null
    const radius = Math.max(B.touchRadius, B.minTarget * size / (2 * box.width))
    if (Math.hypot(x - col, y - row) > radius) return null
    return (row - 1) * (size - 1) + col - 1
  }

  layout() {
    this.children.removeAll(true)
    this.hover = null
    this.panel = run.panel
    this.n = run.level.size
    const d = this.d = B.side / this.n
    this.tiles = run.grid.map(() => this.add.image(0,0,'patch0'))
    this.halo = this.add.graphics().setDepth(2)
    this.pins = Array.from({length: (this.n-1)**2}, (_, i) => {
      const row = Math.floor(i / (this.n - 1)), col = i % (this.n - 1)
      const group = this.add.container((col+1)*d,(row+1)*d).setDepth(3)
      const pin = this.add.image(0,0,'pin').setDisplaySize(d*B.pinRatio,d*B.pinRatio)
      const offset = d * B.pinRatio * .39
      const badge = this.add.graphics().fillStyle(B.marker).fillCircle(offset,-offset,B.badgeSize/2)
      const label = this.add.text(offset,-offset,String(i+1), {
        fontFamily:'Nunito, sans-serif', fontSize:B.fontSize, fontStyle:'bold', color:B.ink,
      }).setOrigin(.5)
      group.add([pin,badge,label])
      return {group,pin,badge,label}
    })
    this.burst = this.add.graphics().setDepth(4)
  }

  update(time) {
    this.scene.setVisible(run.mode === 'play')
    if (run.mode !== 'play') return
    if (this.panel !== run.panel) this.layout()
    const {move, grid, hintPin, keyboard, cursor} = run
    const {d, n} = this
    const seam = move?.seam ?? hintPin ?? (keyboard ? cursor : this.hover)
    const pivot = this.pins[seam]?.group
    const group = pivot ? corners(n,seam) : []
    const t = move ? Math.min(1,move.age/B.spinMs) : 0
    const spinning = move && t < 1 && this.motion
    const wave = this.motion ? Math.sin(time / B.pulseMs) : 0
    const lift = spinning ? Math.sin(t*Math.PI) : 0
    const angle = (move?.reverse ? -1 : 1) * halfPi * Phaser.Math.Easing.Back.Out(t,1)
    this.tiles.forEach((tile, index) => {
      const value = spinning ? move.before[index] : grid[index]
      const rotating = spinning && group.includes(index)
      let x = (index % n + .5)*d, y = (Math.floor(index/n)+.5)*d
      if (rotating) {
        const dx = x-pivot.x, dy = y-pivot.y
        const reach = 1 - lift * B.lift
        x = pivot.x + reach * (dx*Math.cos(angle) - dy*Math.sin(angle))
        y = pivot.y + reach * (dx*Math.sin(angle) + dy*Math.cos(angle))
      }
      const side = rotating ? d*(1-lift*(B.lift+B.pop)) : d
      if (tile.texture.key !== 'patch'+value) tile.setTexture('patch'+value)
      tile.setDepth(rotating ? 1 : 0).setPosition(x,y).setDisplaySize(side,side)
      tile.setRotation(rotating ? lift * B.pop * (move.reverse ? -1 : 1) : 0)
    })
    this.halo.clear()
    if (pivot && !move) {
      const size = d - B.ringWidth*2
      this.halo.lineStyle(B.ringWidth, B.ring, .9)
      for (const index of group) {
        const tile = this.tiles[index]
        this.halo.strokeRoundedRect(tile.x-size/2,tile.y-size/2,size,size,d*B.radius)
      }
      const glow = d*B.pinRatio*(.65 + wave*B.pop)
      this.halo.fillStyle(B.marker,.85).fillCircle(pivot.x,pivot.y,glow)
      this.halo.lineStyle(B.ringWidth,B.ring).strokeCircle(pivot.x,pivot.y,glow)
    }
    this.pins.forEach(({group,pin,badge,label},index) => {
      const active = index === seam
      const focused = keyboard && index === cursor && !move
      badge.setVisible(focused)
      label.setVisible(focused)
      pin.setRotation(active && spinning ? angle : 0)
      group.setScale(!active ? 1 : move ? 1-lift*B.lift : B.selectedZoom+wave*B.pop)
      group.setAlpha(move?.solved ? 1-t : 1)
    })
    this.burst.clear()
    if (move?.solved && this.motion) this.celebrate(Math.max(0, (move.age-B.spinMs*.6)/B.burstMs))
  }

  celebrate(t) {
    if (t <= 0 || t >= 1) return
    // Fixed trajectories keep the same shower of scraps when a paused stitch resumes.
    const center = B.side/2
    for (let i=0; i<B.confetti; i++) {
      const a = i * Math.PI * 2 / B.confetti
      const distance = center * (1-(1-t)**3) * (.5+(i%5)*.25)
      const x = center+Math.cos(a)*distance
      const y = center+Math.sin(a)*distance+center*t*(t-.75)
      const size = B.ringWidth*(1+i%3)
      this.burst.fillStyle(B.confettiColors[i%B.confettiColors.length], 1-t*t)
      this.burst.fillRoundedRect(x,y,size,size*(.5+.5*Math.abs(Math.cos(i+t*10))),size*.25)
    }
  }
}
