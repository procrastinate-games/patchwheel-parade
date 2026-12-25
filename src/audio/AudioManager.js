import musicUrl from './parade.mp3?inline'

const MUSIC_LEVEL = 0.32
const QUIET = 0.0001

// Pitch bends and quick impact envelopes give each wooden button a different weight.
// Rows are [start frequency, end frequency, seconds, gain, delay in seconds].
const sounds = {
  turn: [[820, 370, .08, .14, 0], [1470, 900, .04, .055, 0], [570, 360, .09, .1, .17]],
  undo: [[440, 780, .11, .13, 0], [730, 1240, .07, .06, .12]],
  hint: [[1230, 1320, .32, .075, 0], [2740, 2650, .17, .024, 0]],
  stitch: [[920, 420, .06, .11, 0], [900, 400, .06, .1, .065], [1270, 1330, .4, .09, .14]],
  win: [[760, 1500, .52, .11, 0], [1500, 3070, .58, .034, 0]],
  timeout: [[560, 220, .48, .13, 0], [285, 140, .3, .11, .26]],
  start: [[345, 570, .14, .11, 0], [1130, 860, .13, .065, .075]],
  pause: [[500, 300, .11, .12, 0]],
  resume: [[300, 500, .11, .12, 0]],
}

class AudioManager {
  offset = 0
  active = false
  muted = false

  unlock() {
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context || this.muted) return
    if (!this.ctx) {
      this.ctx = new Context()
      this.master = this.ctx.createGain()
      this.master.connect(this.ctx.destination)
      this.musicGain = this.ctx.createGain()
      this.musicGain.gain.value = MUSIC_LEVEL
      this.musicGain.connect(this.master)
      // Decode the bundled Sound recording only once, on a user gesture.
      fetch(musicUrl)
        .then(response => response.arrayBuffer())
        .then(bytes => this.ctx.decodeAudioData(bytes))
        .then(buffer => {
          this.track = buffer
          this.sync()
        })
        .catch(() => console.warn('Soundtrack decoding unavailable'))
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
  }

  sync() {
    if (!this.track) return
    const shouldPlay = this.active && !this.muted && !document.hidden
    if (!shouldPlay && this.source) {
      this.offset = (this.ctx.currentTime - this.started) % this.track.duration
      this.source.stop()
      this.source = null
    } else if (shouldPlay && !this.source) {
      this.source = this.ctx.createBufferSource()
      this.source.loop = true
      this.source.buffer = this.track
      this.source.connect(this.musicGain)
      this.started = this.ctx.currentTime - this.offset
      this.source.start(0, this.offset)
    }
  }

  sound(action) {
    if (action === 'start' || action === 'resume') this.active = true
    if (['timeout', 'win', 'pause'].includes(action)) this.active = false
    this.sync()
    if (!this.ctx || this.muted || document.hidden) return
    const now = this.ctx.currentTime
    for (const [from, to, length, volume, delay] of sounds[action] || []) {
      const t = now + delay
      const tap = this.ctx.createOscillator()
      const envelope = this.ctx.createGain()
      tap.frequency.setValueAtTime(from, t)
      tap.frequency.exponentialRampToValueAtTime(to, t + length)
      envelope.gain.setValueAtTime(QUIET, t)
      envelope.gain.linearRampToValueAtTime(volume, t + .003)
      envelope.gain.exponentialRampToValueAtTime(QUIET, t + length)
      tap.connect(envelope).connect(this.master)
      tap.start(t)
      tap.stop(t + length)
    }
  }

  setMuted(muted) {
    this.muted = muted
    if (this.master) this.master.gain.value = muted ? 0 : 1
    this.sync()
  }
}

export const audioManager = new AudioManager()
