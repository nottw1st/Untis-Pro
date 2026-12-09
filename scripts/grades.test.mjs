import assert from 'node:assert/strict'
import {estimate,grades} from '../src/grades.ts'
const blank = grades.map(()=>'')
assert.ok(estimate('3','3,33',blank).rows)
assert.ok(!estimate('3','3,330',blank).rows)
assert.ok(!estimate('2','3',['3',...blank.slice(1)]).rows)
assert.ok(estimate('8','1,13',blank).unique)
assert.deepEqual(estimate('500','6,00',blank).rows[5].bounds,[498,500])
assert.ok(estimate('500','6,000',blank).unique)
assert.ok(estimate('28','3,14',['1','','1','2','','']).rows)
// Compare exact ranges and the example against all small distributions.
for(const known of [[0,0,0,0,0,0],[1,0,1,2,0,0]]){
  const groups=new Map()
  function visit(row,left){
    if(row.length<5){
      for(let i=0;i<=left;i++) visit([...row,i],left-i)
      return
    }
    const counts=[...row,left].map((v,i)=>v+known[i])
    const n=counts.reduce((a,b)=>a+b,0)
    const sum=counts.reduce((a,v,i)=>a+v*(i+1),0)
    for(const scale of [1,10,100]){
      const key=n+' '+(Math.round(sum*scale/n)/scale).toFixed(Math.log10(scale))
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(counts)
    }
  }
  for(let n=1;n<=8;n++)visit([],n)
  for(const [key,all] of groups){
    const r=estimate(...key.split(' '),known.map(String))
    assert.equal(r.unique,all.length===1)
    assert.ok(all.some(row=>row.every((v,i)=>v===r.rows[i].count)))
    r.rows.forEach(({bounds},i)=>{
      const values=all.map(row=>row[i])
      assert.deepEqual(bounds,[Math.min(...values),Math.max(...values)])
    })
  }
  console.log(groups.size,'cases passed')
}
