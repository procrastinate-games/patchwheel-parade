// The board occupies the square between the host's header and controls.
// Insets are applied by the host, so the quilt can use every canvas pixel.
export const SAFE_ZONE = { TOP: 0, BOTTOM: 0 }
export const BOARD = {
  pulseMs: 135, badgeSize: 44, fontSize: 30, marker: 0xffc64a, ink: '#143b47',
  side: 1080, texture: 384, pinTexture: 192, pinRatio: .39, touchRadius: .39,
  minTarget: 46, selectedZoom: 1.14, spinMs: 260, lift: .18, pop: .08,
  stitchMs: 650, confetti: 52, burstMs: 480,
  ringWidth: 9, radius: .12, ring: 0xffffe3,
  confettiColors: [0xffc040,0xff796f,0x68dbc4,0xfff9d1,0x92adff],
}
export const ROUND = {
  ms: 120000, refresh: 100, base: 100, bonus: 50, deduction: 10,
  maxSearch: 7, record: 'pg:patchwheel-parade:best',
}

// Each target uses a single digit per patch and row-major seams, indexed from zero.
// The last entry is a shortest solution, read backwards to construct the initial panel.
export const PANELS = [
  ['010 232 010', [0]],
  ['123 404 321', [3,0]],
  ['033 102 110', [1,3]],
  ['420 232 024', [2,0,1]],
  ['202 131 404', [3,0,3]],
  ['014 143 432', [1,2,3,0]],
  ['0110 1221 1331 0440', [4,6]],
  ['0022 0132 4132 4411', [8,2,0]],
  ['0123 4032 2304 3210', [1,4,5]],
  ['1221 2002 2442 1331', [6,4,0,2]],
  ['4014 0123 3210 4104', [0,5,7,4]],
  ['0340 3124 4213 0430', [2,4,6,3,1]],
]
