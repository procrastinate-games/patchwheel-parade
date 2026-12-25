import Phaser from 'phaser'
import { BOARD, SAFE_ZONE } from './Constants.js'
import { GameScene } from '../scenes/GameScene.js'

export const GameConfig = {
  type: Phaser.CANVAS,
  width: BOARD.side, height: BOARD.side - SAFE_ZONE.TOP - SAFE_ZONE.BOTTOM,
  parent: 'board', transparent: true, antialias: true,
  scale: { mode: Phaser.Scale.NONE, autoRound: false },
  input: { keyboard: false, mouse: false, touch: false },
  audio: { noAudio: true },
  scene: [GameScene],
  banner: false,
}
