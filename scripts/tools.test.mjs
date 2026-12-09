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
import {schoolDates,states,validCalendar} from '../src/calendar.ts'
assert.deepEqual(schoolDates('BY','2026-12-09'),{start:'2026-09-15',end:'2027-07-30'})
assert.deepEqual(schoolDates('NW','2026-12-09'),{start:'2026-09-02',end:'2027-07-16'})
assert.equal(schoolDates('BY','2027-09-13').start,'2026-09-15')
assert.equal(schoolDates('BY','2027-09-14').start,'2027-09-14')
assert.equal(schoolDates('BY','2031-01-01'),null)
assert.equal(Object.keys(states).length,16)
for(const state of Object.keys(states))for(let y=2025;y<2030;y++){
  const dates=schoolDates(state,y+'-12-01')
  assert.ok(dates.start<dates.end)
  for(const date of Object.values(dates))assert.ok(![0,6].includes(new Date(date).getUTCDay()))
}
assert.ok(validCalendar({mode:'auto',state:'BY'}))
assert.ok(!validCalendar({mode:'auto',state:'ZZ'}))
assert.ok(!validCalendar({mode:'custom',state:'',start:'2026-02-30',end:'2027-01-01'}))
assert.ok(validCalendar({mode:'custom',state:'',start:'2026-02-28',end:'2027-01-01'}))
