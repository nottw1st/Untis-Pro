import { useState } from 'react'
import { both, t } from './language'
import { gradeWeights, weightedAverage, type GradeSubject, type WeightedGrade } from './subjectGrades'

export function SubjectAverage({subjects,onChange}: {subjects: GradeSubject[]; onChange: (subjects:GradeSubject[])=>void}) {
  const [name,setName] = useState('')
  const [selected,setSelected] = useState('')
  const [grade,setGrade] = useState('')
  const [weight,setWeight] = useState(1)
  const current = subjects.find(subject=>subject.id===selected) ?? subjects[0]
  const average = current ? weightedAverage(current.grades) : null
  const format = (n:number) => n.toLocaleString(t('de-DE'), {maximumFractionDigits:2})
  const duplicate = subjects.some(subject=>subject.name.toLowerCase()===name.trim().toLowerCase())
  function saveGrades(grades:WeightedGrade[]) {
    onChange(subjects.map(subject=>subject.id===current.id ? {...subject,grades} : subject))
  }
  function choose(id:string) {
    setSelected(id)
    setGrade('')
    setWeight(1)
  }
  return <section>
    <h2>{both('Notendurchschnitt','Grade average')}</h2>
    <div className="grade-layout">
      <div className="meta-card">
        <form onSubmit={event=>{
          event.preventDefault()
          if (!name.trim() || duplicate) return
          const subject = {id:crypto.randomUUID(),name:name.trim(),grades:[]}
          onChange([...subjects,subject])
          choose(subject.id)
          setName('')
        }}>
          <label className="field">{both('Neues Fach','New subject')}<input value={name} onChange={event=>setName(event.target.value)} placeholder={both('z. B. Mathematik','e.g. Mathematics')}/></label>
          <div className="manage-actions"><button disabled={!name.trim() || duplicate}>{both('Fach anlegen','Add subject')}</button></div>
          {duplicate && <p role="status">{both('Dieses Fach gibt es bereits.','This subject already exists.')}</p>}
        </form>
        {current && <>
          <label className="field">{t('Fach')}<select value={current.id} onChange={event=>choose(event.target.value)}>
            {subjects.map(subject=><option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </select></label>
          <div className="grade-inputs marks">
            <label className="field">{t('Note')}<select value={grade} onChange={event=>setGrade(event.target.value)}>
              <option value="">–</option>{[1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}
            </select></label>
            <label className="field">{both('Gewichtung','Weight')}<select value={weight} onChange={event=>setWeight(Number(event.target.value))}>
              {gradeWeights.map(w=><option key={w} value={w}>{format(w)}</option>)}
            </select></label>
          </div>
          <div className="manage-actions"><button className="primary" disabled={!grade} onClick={()=>{
            saveGrades([...current.grades,{grade:Number(grade),weight}])
            setGrade('')
          }}>{both('Note hinzufügen','Add grade')}</button></div>
        </>}
      </div>
      <div className="meta-card">
        {current ? <>
          <h3>{current.name}</h3>
          <p aria-live="polite">{both('Gewichteter Durchschnitt','Weighted average')} <strong>{average===null?'–':format(average)}</strong></p>
          {!!current.grades.length && <table><thead><tr><th>{t('Note')}</th><th>{both('Gewicht','Weight')}</th><th></th></tr></thead>
            <tbody>{current.grades.map((mark,index)=><tr key={index}><td>{mark.grade}</td><td>{format(mark.weight)}</td>
              <td><button className="text-button" aria-label={both('Note entfernen','Remove grade')+' '+(index+1)} onClick={()=>saveGrades(current.grades.filter((_,i)=>i!==index))}>{t('Entfernen')}</button></td></tr>)}</tbody></table>}
          <button className="text-button danger" onClick={()=>{
            if(confirm(both('Fach mit allen Noten löschen?','Delete subject and all its grades?')+' '+current.name)){
              onChange(subjects.filter(subject=>subject.id!==current.id))
              choose('')
            }
          }}>{both('Fach löschen','Delete subject')}</button>
        </> : <p>{both('Lege dein erstes Fach an, um Noten zu sammeln.','Add your first subject to start recording grades.')}</p>}
      </div>
    </div>
  </section>
}
