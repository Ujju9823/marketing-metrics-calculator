export function metrics({spend:s,impressions:i,clicks:c,leads:l,qualified:q,conversions:a,revenue:r,cost:k}) {
  if (![s,r,k].every(n=>Number.isFinite(n)&&n>=0) ||
      ![i,c,l,a,q??0].every(n=>Number.isSafeInteger(n)&&n>=0))
    throw Error('Use non-negative amounts and whole counts.')
  if(q!=null && q>l) throw Error('Qualified leads cannot exceed total leads.')
  const ratio=(x,y,m=1)=>y?x/y*m:null
  return [
    ['Estimated profit',Math.round((r-k-s)*100)/100,'₹','Revenue − non-ad costs − spend'],
    ['ROAS',ratio(r,s),'×','Revenue / spend'],
    ['Cost per qualified lead',ratio(s,q),'₹','Spend / qualified leads'],
    ['CPA',ratio(s,a),'₹','Spend / sales'],
    ['CPM',ratio(s,i,1000),'₹','Spend / impressions × 1,000'],
    ['Link CTR',ratio(c,i,100),'%','Link clicks / impressions × 100'],
    ['CPC',ratio(s,c),'₹','Spend / link clicks'],
    ['CPL',ratio(s,l),'₹','Spend / leads'],
    ['Lead rate',ratio(l,c,100),'%','Leads / link clicks × 100'],
    ['Qualification rate',q==null?null:ratio(q,l,100),'%','Qualified / total leads × 100'],
    ['Conversion rate',ratio(a,c,100),'%','Sales / link clicks × 100'],
    ['Profit margin',ratio(r-k-s,r,100),'%','Profit / revenue × 100']
  ]
}

export const fields = ['campaign','spend','impressions','clicks','leads','qualified','conversions','revenue','cost']

// One logical record per line. Reject malformed quotes instead of shifting columns.
function cells(line) {
  const row = []
  let rest = line
  while (true) {
    const match = /^(?:"((?:[^"]|"")*)"|([^",]*))(,|$)/.exec(rest)
    if (!match) throw Error('Malformed CSV quotation')
    row.push((match[1]?.replaceAll('""','"') ?? match[2]).trim())
    if (!match[3]) return row
    rest = rest.slice(match[0].length)
  }
}

export function compareCSV(csv) {
  const lines = csv.replace(/^\uFEFF/,'').split(/\r\n?|\n/)
  const header = cells(lines.shift()).map(x => x.toLowerCase())
  if (header.length !== fields.length || !fields.every(k => header.includes(k)))
    throw Error('Required columns: ' + fields.join(', '))
  const campaigns = new Map()
  for (const [index,line] of lines.entries()) {
    if (!line.trim()) continue
    try {
      const values = cells(line)
      if (values.length !== header.length) throw Error('Wrong column count')
      const name = values[header.indexOf('campaign')]
      if (!name || campaigns.has(name)) throw Error('Provide a unique campaign name per row')
      const record = {}
      for (const key of fields.slice(1)) {
        const raw = values[header.indexOf(key)]
        if (key === 'qualified' && !raw) { record[key] = null; continue }
        const money = ['spend','revenue','cost'].includes(key)
        if (!(money ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/).test(raw))
          throw Error('Invalid value for ' + key)
        record[key] = Number(raw)
        if (!Number.isSafeInteger(money ? Math.round(record[key]*100) : record[key]))
          throw Error('Value too large for ' + key)
      }
      metrics(record)
      campaigns.set(name,record)
    } catch (error) { throw Error('Line ' + (index + 2) + ': ' + error.message) }
  }
  if (!campaigns.size) throw Error('Add at least one campaign')
  // Sum inputs first. A missing qualification count makes the combined rate unknown.
  const totals = {}
  for (const key of fields.slice(1)) {
    const scale = ['spend','revenue','cost'].includes(key) ? 100 : 1
    let sum = 0
    for (const record of campaigns.values()) {
      if (record[key] == null) { sum = null; break }
      sum += Math.round(record[key]*scale)
      if (!Number.isSafeInteger(sum)) throw Error('Total too large for ' + key)
    }
    totals[key] = sum == null ? null : sum/scale
  }
  return {
    campaigns: Array.from(campaigns, ([name,data]) => ({name,metrics:metrics(data)})),
    combined: metrics(totals)
  }
}
