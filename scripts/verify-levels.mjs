import { levels } from '../src/core/patterns.js'
import assert from 'node:assert/strict'
// Independent forward BFS. No calls to the engine solver or rotation helper.
for (const [i, level] of levels.entries()) {
  const size=level.size, start=level.start.join(''), end=level.target.join('')
  const seen=new Set([start])
  let bucket=[start], cost=0
  while(!seen.has(end) && bucket.length && cost<=5) {
    cost++
    const next=[]
    for(const state of bucket) {
      for(let y=0;y<size-1;y++) for(let x=0;x<size-1;x++) {
        const a=y*size+x,b=a+1,c=a+size,d=c+1
        const s=[...state]
        s[a]=state[c]; s[b]=state[a]; s[c]=state[d]; s[d]=state[b]
        const key=s.join('')
        if(!seen.has(key)){ seen.add(key); next.push(key) }
      }
    }
    bucket=next
  }
  assert.ok(seen.has(end))
  assert.equal(cost,level.par)
  console.log('Panel',i+1, 'shortest',cost,'states checked',seen.size)
}
