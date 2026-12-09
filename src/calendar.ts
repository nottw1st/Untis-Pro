// KMK summer holidays, inclusive MMDD pairs for 2025 through 2030.
// https://www.kmk.org/fileadmin/Dateien/pdf/Ferienkalender/Sommerferienregelung_2025-2030_2022-09-21.pdf
const west='0707-0815 0629-0807 0628-0806 0703-0811 0716-0824 0722-0830'
const east='0628-0808 0704-0814 0710-0820 0722-0901 0721-0831 0713-0823'
const north='0703-0813 0702-0812 0708-0818 0720-0830 0719-0829 0711-0821'
export const states={
  BW:['Baden-Württemberg','0731-0913 0730-0912 0729-0911 0727-0909 0726-0908 0725-0907'],
  BY:['Bayern','0804-0915 0803-0914 0802-0913 0731-0911 0730-0910 0729-0909'],
  BE:['Berlin','0724-0906 0709-0822 0701-0814 0701-0812 0701-0811 0704-0817'],
  BB:['Brandenburg','0724-0906 0709-0822 0701-0814 0629-0812 0628-0811 0704-0817'],
  HB:['Bremen',north], HH:['Hamburg','0724-0903 0709-0819 0701-0811 0701-0811 0701-0810 0704-0814'],
  HE:['Hessen',west], MV:['Mecklenburg-Vorpommern','0728-0906 0713-0822 0705-0814 0626-0805 0618-0728 0701-0810'],
  NI:['Niedersachsen',north], NW:['Nordrhein-Westfalen','0714-0826 0720-0901 0719-0831 0710-0822 0702-0814 0624-0806'],
  RP:['Rheinland-Pfalz',west], SL:['Saarland',west], SN:['Sachsen',east], ST:['Sachsen-Anhalt',east],
  SH:['Schleswig-Holstein','0728-0906 0704-0815 0703-0814 0624-0805 0623-0808 0708-0817'],
  TH:['Thüringen',east]
}
export type Calendar={state:keyof typeof states|''; mode:'auto'|'custom'; start?:string; end?:string}
function adjacent(year:number,md:string,direction:number){
  const d=new Date(Date.UTC(year,Number(md.slice(0,2))-1,Number(md.slice(2))))
  do { d.setUTCDate(d.getUTCDate()+direction) } while([0,6].includes(d.getUTCDay()))
  return d.toISOString().slice(0,10)
}
export function schoolDates(state:Calendar['state'],today:string){
  if(!state || !Object.hasOwn(states,state))return null
  const summers=states[state][1].split(' ').map(pair=>pair.split('-'))
  // Keep the completed year visible during summer until the next first day.
  for(let i=summers.length-1;i>=0;i--){
    const start=adjacent(2025+i,summers[i][1],1)
    if(today>=start)return summers[i+1]?{start,end:adjacent(2026+i,summers[i+1][0],-1)}:null
  }
  return null
}
export function validCalendar(value:unknown):value is Calendar{
  if(!value || typeof value!=='object')return false
  const c=value as Calendar
  const date=(v:unknown)=>typeof v==='string' && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v
  return typeof c.state==='string' && (c.state===''||Object.hasOwn(states,c.state)) &&
    (c.mode==='auto'||c.mode==='custom') && (c.start===undefined||date(c.start)) && (c.end===undefined||date(c.end)) &&
    (c.mode==='auto'||!!(c.start&&c.end&&c.start<=c.end))
}
