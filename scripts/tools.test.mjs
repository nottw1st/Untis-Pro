import assert from 'node:assert/strict'
import {freeFor,progress} from '../src/toolMath.ts'
const directory={rooms:['A','B','C','D'],keyOf:s=>s.toLowerCase()}
const day=[['a','09:00','10:00'],['B','10:45','11:30'],['C','10:44','11:30'],['D','10:10','10:15']]
  .map(([room,start,end])=>({room,start,end}))
assert.deepEqual(freeFor(directory,day,'10:00','10:45'),['A','B'])
assert.deepEqual(progress('2028-02-28','2028-03-01','2028-02-29'),{total:3,done:1,left:2,percent:33.3})
assert.equal(progress('2026-03-29','2026-03-30','2026-03-30').percent,50)
assert.equal(progress('2026-03-29','2026-03-30','2026-03-28').percent,0)
assert.equal(progress('2026-03-29','2026-03-30','2026-03-31').percent,100)
assert.equal(progress('2026-03-30','2026-03-29','2026-03-31'),null)
