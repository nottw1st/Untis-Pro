import { useMemo, useState } from 'react'
import { estimate, grades } from './grades'
import './grades.css'

const empty = () => grades.map(() => '')

export function GradeTool() {
  const [size, setSize] = useState('')
  const [average, setAverage] = useState('')
  const [known, setKnown] = useState(empty)
  const result = useMemo(() => estimate(size, average, known), [size, average, known])
  return <>
    <p className="eyebrow">Tools</p>
    <h2>Notenspiegel</h2>
    <p className="muted">Wie oft könnte jede Note in deiner Klasse vorkommen?</p>
    <div className="grade-layout">
      <section className="meta-card">
        <h3>Klassenarbeit</h3>
        <div className="grade-inputs">
          <label className="field">Benotete Arbeiten<input inputMode="numeric" placeholder="28" value={size} onChange={e=>setSize(e.target.value)}/></label>
          <label className="field">Notenschnitt<input inputMode="decimal" placeholder="3,14" value={average} onChange={e=>setAverage(e.target.value)}/></label>
        </div>
        <p className="muted">Übernimm alle Nachkommastellen. Bei 3,00 ist der mögliche Bereich kleiner als bei 3,0.</p>
        <h3>Schon bekannte Noten</h3>
        <p className="muted">Trage ein, wie oft du jede Note schon kennst. Unbekannte Felder kannst du leer lassen.</p>
        <div className="grade-inputs marks">{grades.map((g,i)=>
          <label key={g} className="field">Note {g}<input inputMode="numeric" placeholder="0" value={known[i]} onChange={e=>setKnown(known.map((v,j)=>i===j?e.target.value:v))}/></label>
        )}</div>
        <div className="manage-actions">
          <button onClick={()=>{setSize('28');setAverage('3,14');setKnown(['1','','1','2','',''])}}>Beispiel laden</button>
          <button onClick={()=>{setSize('');setAverage('');setKnown(empty())}}>Zurücksetzen</button>
        </div>
      </section>
      <section className="meta-card" aria-live="polite">
        <h3>{result.unique ? 'Eindeutige Verteilung' : 'Mögliche Verteilung'}</h3>
        {result.rows ? <>
          <p className="muted">{result.total-result.remaining} von {result.total} bekannt · Schnitt im Beispiel {result.mean.toLocaleString('de-DE',{maximumFractionDigits:6})}</p>
          <table><thead><tr><th>Note</th><th>Bekannt</th><th>Gesamt</th><th>Möglich</th></tr></thead>
          <tbody>{result.rows.map(r=><tr key={r.grade}>
            <th scope="row">{r.grade}</th><td>{r.known}</td>
            <td><div className="grade-total"><span aria-hidden="true" style={{width:(100*r.count/Math.max(...result.rows.map(v=>v.count)))+'%'}}/>{r.count}</div></td>
            <td>{r.bounds[0]===r.bounds[1]?r.bounds[0]:r.bounds.join('–')}</td>
          </tr>)}</tbody></table>
          <p className="muted">{result.unique?'Nur dieser Notenspiegel passt zu deinen Angaben.':'Gesamt zeigt ein Beispiel einschließlich der bekannten Noten. Möglich zeigt die genaue Spanne je Note. Die Grenzen lassen sich nicht beliebig kombinieren.'}</p>
        </> : <p className="muted">{result.message}</p>}
        <details><summary>Wie wird gerechnet?</summary><p>Alle Arbeiten zählen gleich. Der Rechner rundet den Schnitt kaufmännisch auf die eingegebenen Stellen. Für das Beispiel verteilt er unbekannte Noten ungefähr glockenförmig um ihren nötigen Durchschnitt. Die tatsächliche Verteilung kann anders aussehen. Die Spannen berücksichtigen auch ungewöhnliche Verteilungen.</p></details>
      </section>
    </div>
  </>
}
