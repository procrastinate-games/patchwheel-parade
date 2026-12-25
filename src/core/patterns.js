import { PANELS, ROUND } from './Constants.js'

export function corners(size, seam) {
  const first = seam + Math.floor(seam / (size - 1))
  return [first, first + 1, first + size + 1, first + size]
}

export function rotate(cells, seam, reverse = false) {
  const next = cells.slice()
  const [a,b,c,d] = corners(Math.sqrt(cells.length), seam)
  if (reverse) {
    next[a] = cells[b]
    next[b] = cells[c]
    next[c] = cells[d]
    next[d] = cells[a]
  } else {
    next[a] = cells[d]
    next[b] = cells[a]
    next[c] = cells[b]
    next[d] = cells[c]
  }
  return next
}

export const levels = PANELS.map(([pattern, solution]) => {
  const target = Array.from(pattern.replaceAll(' ', ''), Number)
  const start = solution.slice().reverse().reduce((cells, seam) => rotate(cells, seam, true), target)
  return { target, start, solution, size: Math.sqrt(target.length), par: solution.length }
})

// Bounded bidirectional BFS. The goal side walks counterclockwise, so both
// halves of the joined path can be played with the same clockwise tap.
export function solve(grid, target, maxDepth = ROUND.maxSearch) {
  if (grid.join('') === target.join('')) return []
  const count = (Math.sqrt(grid.length) - 1) ** 2
  const queues = [[grid], [target]]
  const paths = [new Map([[grid.join(''), []]]), new Map([[target.join(''), []]])]
  for (let depth = 0; depth < maxDepth; depth++) {
    const side = depth % 2
    const seen = paths[side], other = paths[1 - side]
    const layer = []
    for (const cells of queues[side]) {
      const prefix = seen.get(cells.join(''))
      for (let seam = 0; seam < count; seam++) {
        const next = rotate(cells, seam, side === 1)
        const key = next.join('')
        if (seen.has(key)) continue
        const path = side ? [seam, ...prefix] : [...prefix, seam]
        if (other.has(key)) return side ? [...other.get(key), ...path] : [...path, ...other.get(key)]
        seen.set(key, path)
        layer.push(next)
      }
    }
    queues[side] = layer
  }
  return null
}
