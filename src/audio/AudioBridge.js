import { eventBus, Events } from '../core/EventBus.js'
import { audioManager } from './AudioManager.js'

const preference = 'pg:patchwheel-parade:muted'
let initialized = false

export function initAudio() {
  if (initialized) return
  initialized = true
  try { audioManager.setMuted(localStorage.getItem(preference) === 'true') } catch {}
  const unlock = () => audioManager.unlock()
  for (const gesture of ['keydown', 'pointerdown', 'touchend', 'click']) {
    window.addEventListener(gesture, unlock, { capture: true, passive: true })
  }
  document.addEventListener('visibilitychange', () => audioManager.sync())
  eventBus.on(Events.SFX_PLAY, action => audioManager.sound(action))
}

export const isMuted = () => audioManager.muted

export function toggleSound() {
  audioManager.setMuted(!isMuted())
  if (!isMuted()) {
    audioManager.unlock()
    audioManager.sound('hint')
  }
  try { localStorage.setItem(preference, String(isMuted())) } catch {}
  return isMuted()
}
