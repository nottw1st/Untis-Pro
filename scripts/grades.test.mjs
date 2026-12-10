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
assert.ok(!estimate('1','3,00',['','','0','','','']).rows)
assert.deepEqual(estimate('2','3,00',['0','','0','','0','0']).rows.map(r=>r.count),[0,1,0,1,0,0])
assert.ok(!estimate('4','3',Array(6).fill('0')).rows)
assert.ok(estimate('4','3,00',['0','0','1','0','0','0']).unique)
assert.ok(!estimate('4','3,00',['0','0','1','0','0','0'],true).rows)
assert.ok(estimate('4','3,00',['0','0','4','0','0','0'],true).unique)
for(const [fields,exact] of [[blank,false],[['1','','1','2','',''],false],[['','0','1','0','','0'],false],[['','0','1','2','','0'],true]]){
  const known=fields.map(Number)
  const groups=new Map()
  function visit(row,left){
    if(row.length<5){
      const field=fields[row.length]
      const limit=field==='0'||(exact && field!=='')?0:left
      for(let i=0;i<=limit;i++) visit([...row,i],left-i)
      return
    }
    if(left && (fields[5]==='0'||(exact && fields[5]!=='')))return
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
    const r=estimate(...key.split(' '),fields,exact)
    assert.equal(r.unique,all.length===1)
    assert.ok(all.some(row=>row.every((v,i)=>v===r.rows[i].count)))
    r.rows.forEach(({bounds},i)=>{
      const values=all.map(row=>row[i])
      assert.deepEqual(bounds,[Math.min(...values),Math.max(...values)])
    })
  }
  console.log(groups.size,'cases passed')
}
