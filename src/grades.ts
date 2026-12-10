export const grades = [1, 2, 3, 4, 5, 6]

// Bit s means a sum of s is achievable without the grade being counted.
function range(grade: number, n: number, low: number, high: number, known: number, allowed:number[]) {
  if (!allowed.includes(grade)) return [known,known]
  let sums = 1n, min = n, max = 0
  const others = allowed.filter(g => g !== grade)
  const mask = (1n << BigInt(high - low + 1)) - 1n
  for (let rest = 0; rest <= n; rest++) {
    const count = n - rest
    const shifted = sums >> BigInt(low - count * grade)
    if (shifted & mask) {
      min = Math.min(min, count)
      max = Math.max(max, count)
    }
    sums = others.reduce((bits, g) => bits | (sums << BigInt(g)), 0n)
  }
  return [known + min, known + max]
}

// Illustrative bell curve, shifted until its mean matches the remaining marks.
// Allocate whole marks while keeping the remaining sum achievable.
function example(n: number, sum: number, allowed:number[], reachable:bigint[]) {
  const counts = grades.map(() => 0)
  if (!n) return counts
  let left = -40, right = 40, target = counts
  for (let step = 0; step < 48; step++) {
    const center = (left + right) / 2
    const weights = grades.map(g => allowed.includes(g) ? Math.exp(g * center - g * g / 2) : 0)
    const total = weights.reduce((a,b) => a+b, 0)
    target = weights.map(w => n * w / total)
    if (target.reduce((s,v,i) => s + v * (i+1), 0) < sum) left = center
    else right = center
  }
  for (let rest = n-1; rest >= 0; rest--) {
    const possible = allowed.filter(g => sum>=g && (reachable[rest] & (1n << BigInt(sum-g))))
    const deficit = (g: number) => target[g-1] - counts[g-1]
    const g = possible.reduce((a,b) => deficit(b) > deficit(a) ? b : a)
    counts[g-1]++
    sum -= g
  }
  return counts
}

export function estimate(size: string, average: string, fields: string[], exact=false) {
  if (!size.trim() || !average.trim()) return { message: 'Gib die Anzahl der Arbeiten und den Schnitt ein.' }
  const total = Number(size)
  if (!/^\d+$/.test(size) || total < 1 || total > 500) return { message: 'Gib 1 bis 500 benotete Arbeiten an.' }
  const raw = average.trim().replace(',', '.')
  if (!/^[1-6](\.\d{1,6})?$/.test(raw) || Number(raw)>6) return { message: 'Der Schnitt muss zwischen 1 und 6 liegen (bis zu sechs Nachkommastellen).' }
  if (fields.length !== 6 || fields.some(v => !/^\d*$/.test(v))) return { message: 'Trage ganze Anzahlen ab 0 ein.' }
  const known = fields.map(Number)
  const n = total - known.reduce((a,b) => a+b, 0)
  if (n < 0) return { message: 'Du hast mehr Noten eingetragen, als Arbeiten geschrieben wurden.' }
  const fixed = known.reduce((s,v,i) => s + v*(i+1), 0)
  // Integer arithmetic preserves half-up rounding, including trailing zeros.
  const scale = 10 ** (raw.split('.')[1]?.length ?? 0)
  const value = Number(raw.replace('.', ''))
  const bound = (offset: number) => Math.ceil((total*(2*value+offset)-2*scale*fixed)/(2*scale))
  const low = Math.max(n, bound(-1)), high = Math.min(6*n, bound(1)-1)
  if (low > high) return { message: 'Keine Verteilung passt. Prüfe die Anzahl, die bekannten Noten und die Nachkommastellen des Schnitts.' }
  // Unknown grades may occur. Zero excludes a grade even in minimum-count mode.
  const allowed = grades.filter(g => fields[g-1]==='' || (!exact && known[g-1]>0))
  const reachable = [1n]
  for(let i=0;i<n;i++){
    reachable.push(allowed.reduce((bits,g)=>bits | (reachable[i] << BigInt(g)),0n))
  }
  // Excluding grades can leave gaps even between two achievable sums.
  const target = total*value/scale-fixed
  let sum = -1
  for(let s=low;s<=high;s++){
    if((reachable[n] & (1n << BigInt(s))) && (sum<0 || Math.abs(s-target)<Math.abs(sum-target))) sum=s
  }
  if(sum<0)return {message:'Keine Verteilung passt. Prüfe die Anzahl, die bekannten Noten und die Nachkommastellen des Schnitts.'}
  const extra = example(n,sum,allowed,reachable)
  const rows = grades.map((g,i) => ({
    grade:g, known:known[i], count:known[i]+extra[i], bounds:range(g,n,low,high,known[i],allowed)
  }))
  return { rows, total, remaining:n, mean:(fixed+sum)/total, unique:rows.every(r => r.bounds[0]===r.bounds[1]) }
}
