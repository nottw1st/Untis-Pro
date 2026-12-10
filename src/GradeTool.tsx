import { both, t } from './language'
import { useMemo, useState } from 'react'
import { estimate, grades } from './grades'
import './grades.css'

const empty = () => grades.map(() => '')

export function GradeTool() {
  const [size, setSize] = useState('')
  const [average, setAverage] = useState('')
  const [known, setKnown] = useState(empty)
  const [exact,setExact]=useState(false)
  const limit = Number.isInteger(+size) && +size>0 && +size<=500 ? +size : 30
  const result = useMemo(() => estimate(size, average, known, exact), [size, average, known, exact])
  return <>
    <p className="eyebrow">Tools</p>
    <h2>{t("Notenspiegel")}</h2>
    <p className="muted">{t("Wie oft könnte jede Note in deiner Klasse vorkommen?")}</p>
    <div className="grade-layout">
      <section className="meta-card">
        <h3>{t("Klassenarbeit")}</h3>
        <div className="grade-inputs">
          <label className="field">{t("Benotete Arbeiten")}<input inputMode="numeric" placeholder="28" value={size} onChange={e=>setSize(e.target.value)}/></label>
          <label className="field">{t("Notenschnitt")}<input inputMode="decimal" placeholder="3,14" value={average} onChange={e=>setAverage(e.target.value)}/></label>
        </div>
        <p className="muted">{t("Übernimm alle Nachkommastellen. Bei 3,00 ist der mögliche Bereich kleiner als bei 3,0.")}</p>
        <h3>{t("Schon bekannte Noten")}</h3>
        <p className="muted">{both('Wähle für jede Note die Anzahl. „–“ heißt unbekannt. „0“ heißt, dass niemand diese Note hatte.', 'Select a count for each grade. “–” means unknown. “0” means nobody received that grade.')}</p>
        <label className="field">{both('Zahlen ab 1 bedeuten','Counts of 1 or more mean')}
          <select value={exact?'exact':'minimum'} onChange={e=>setExact(e.target.value==='exact')}>
            <option value="minimum">{both('Mindestens so viele','At least this many')}</option>
            <option value="exact">{both('Genau so viele','Exactly this many')}</option>
          </select>
        </label>
        <div className="grade-inputs marks">{grades.map((g,i)=>
          <label key={g} className="field">{t("Note")} {g}
            <select value={known[i]} onChange={e=>setKnown(known.map((v,j)=>i===j?e.target.value:v))}>
              <option value="">–</option>
              {Array.from({length:Math.max(limit,Number(known[i]))+1},(_,count)=>
                <option key={count} value={count}>{count}</option>)}
            </select>
          </label>
        )}</div>
        <div className="manage-actions">
          <button onClick={()=>{setSize('');setAverage('');setKnown(empty());setExact(false)}}>{t("Zurücksetzen")}</button>
        </div>
      </section>
      <section className="meta-card" aria-live="polite">
        <h3>{result.unique ? t("Eindeutige Verteilung") : t("Mögliche Verteilung")}</h3>
        {result.rows ? <>
          <p className="muted">{result.total-result.remaining} {t("von")} {result.total} {t("bekannt · Schnitt im Beispiel")} {result.mean.toLocaleString(t("de-DE"),{maximumFractionDigits:6})}</p>
          <table><thead><tr><th>{t("Note")}</th><th>{t("Bekannt")}</th><th>{t("Gesamt")}</th><th>{t("Möglich")}</th></tr></thead>
          <tbody>{result.rows.map(r=><tr key={r.grade}>
            <th scope="row">{r.grade}</th><td>{known[r.grade-1] || '–'}</td>
            <td><div className="grade-total"><span aria-hidden="true" style={{width:(100*r.count/Math.max(...result.rows.map(v=>v.count)))+'%'}}/>{r.count}</div></td>
            <td>{r.bounds[0]===r.bounds[1]?r.bounds[0]:r.bounds.join('–')}</td>
          </tr>)}</tbody></table>
          <p className="muted">{result.unique?t("Nur dieser Notenspiegel passt zu deinen Angaben."):t("Gesamt zeigt ein Beispiel einschließlich der bekannten Noten. Möglich zeigt die genaue Spanne je Note. Die Grenzen lassen sich nicht beliebig kombinieren.")}</p>
        </> : <p className="muted">{t(result.message ?? "")}</p>}
        <details><summary>{t("Wie wird gerechnet?")}</summary><p>{t("Alle Arbeiten zählen gleich. Der Rechner rundet den Schnitt kaufmännisch auf die eingegebenen Stellen. Für das Beispiel verteilt er unbekannte Noten ungefähr glockenförmig um ihren nötigen Durchschnitt. Die tatsächliche Verteilung kann anders aussehen. Die Spannen berücksichtigen auch ungewöhnliche Verteilungen.")}</p></details>
      </section>
    </div>
  </>
}
