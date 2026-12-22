// All monetary inputs are INR. Sum integer paise and round only for display.
const moneyFields = new Set(['spend', 'revenue', 'cost'])
const counts = ['impressions', 'clicks', 'leads', 'qualified', 'conversions']
export const fields = Object.freeze([
  'campaign', 'spend', 'impressions', 'clicks', 'leads', 'qualified', 'conversions', 'revenue', 'cost'
])
const adFields = ['campaign_id', 'campaign', 'spend', 'impressions', 'clicks', 'cost']
const crmFields = ['campaign_id', 'lead_id', 'status', 'revenue']

function paise(value, key) {
  // Leave room for exact paise even after converting the total back to a Number.
  if (typeof value !== 'number' || !/^\d+(?:\.\d{1,2})?$/.test(String(value)) || value > 1e12)
    throw Error('Invalid value for ' + key + '. Use 0 to 1 trillion INR with up to two decimals.')
  return Math.round(value * 100)
}

export function metrics(record) {
  const { spend, impressions, clicks, leads, qualified, conversions, revenue, cost } = record
  for (const key of counts) {
    if (key === 'qualified' && qualified == null) continue
    if (!Number.isSafeInteger(record[key]) || record[key] < 0)
      throw Error('Invalid value for ' + key + '. Enter a whole number of zero or more.')
  }
  if (qualified != null && qualified > leads) throw Error('Qualified leads cannot exceed total leads.')
  const profit = (paise(revenue, 'revenue') - paise(cost, 'cost') - paise(spend, 'spend')) / 100
  const ratio = (amount, base, scale = 1) => base ? amount / base * scale : null
  return [
    ['Estimated profit', profit, '₹', 'Revenue − non-ad costs − spend'],
    ['ROAS', ratio(revenue, spend), '×', 'Revenue / spend'],
    ['Cost per qualified lead', ratio(spend, qualified), '₹', 'Spend / qualified leads'],
    ['CPA', ratio(spend, conversions), '₹', 'Spend / sales'],
    ['CPM', ratio(spend, impressions, 1000), '₹', 'Spend / impressions × 1,000'],
    ['Link CTR', ratio(clicks, impressions, 100), '%', 'Link clicks / impressions × 100'],
    ['CPC', ratio(spend, clicks), '₹', 'Spend / link clicks'],
    ['CPL', ratio(spend, leads), '₹', 'Spend / leads'],
    ['Lead rate', ratio(leads, clicks, 100), '%', 'Leads / link clicks × 100'],
    ['Qualification rate', qualified == null ? null : ratio(qualified, leads, 100), '%', 'Qualified / total leads × 100'],
    ['Conversion rate', ratio(conversions, clicks, 100), '%', 'Sales / link clicks × 100'],
    ['Profit margin', ratio(profit, revenue, 100), '%', 'Profit / revenue × 100']
  ]
}

// A record occupies one physical line, so diagnostics match the source file.
function cells(line) {
  const row = []
  const token = /(?:"((?:[^"]|"")*)"|([^",]*))(,|$)/y
  while (true) {
    const match = token.exec(line)
    if (!match) throw Error('Malformed CSV quotation')
    row.push((match[1]?.replaceAll('""', '"') ?? match[2]).trim())
    if (!match[3]) return row
  }
}

function readTable(csv, keys, source, visit) {
  if (typeof csv !== 'string' || csv.length > 5_000_000)
    throw Error(source + 'Use a CSV of at most 5 million characters.')
  const lines = csv.replace(/^\uFEFF/, '').split(/\r\n?|\n/)
  let header
  try {
    header = cells(lines.shift()).map(x => x.toLowerCase())
  } catch (error) {
    throw Error(source + 'Line 1: ' + error.message)
  }
  if (header.length !== keys.length || !keys.every(key => header.includes(key)))
    throw Error(source + 'Required columns: ' + keys.join(', ') + '. Remove any extra columns.')
  for (const [i, line] of lines.entries()) {
    if (!line.trim()) continue
    try {
      const row = cells(line)
      if (row.length !== header.length) throw Error('Wrong column count')
      const data = {}
      for (const [pos, key] of header.entries()) {
        const value = row[pos]
        if (key === 'qualified' && !value) {
          data[key] = null
        } else if (moneyFields.has(key)) {
          if (!/^\d+(?:\.\d{1,2})?$/.test(value)) throw Error('Invalid value for ' + key)
          data[key] = paise(Number(value), key) / 100
        } else if (counts.includes(key)) {
          if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))
            throw Error('Invalid value for ' + key)
          data[key] = Number(value)
        } else {
          if (!value) throw Error('Missing ' + key)
          if (key.endsWith('_id') && !/^[a-zA-Z0-9_-]{1,80}$/.test(value))
            throw Error('Use letters, digits, underscores or hyphens in ' + key)
          data[key] = value
        }
      }
      visit(data, i + 2)
    } catch (error) {
      throw Error(source + 'Line ' + (i + 2) + ': ' + error.message)
    }
  }
}

function checkCapacity(campaigns) {
  if (campaigns.size >= 2000)
    throw Error('Use up to 2,000 campaigns per comparison.')
}

function summarize(records) {
  if (!records.length) throw Error('Add at least one campaign')
  const totals = {}
  for (const key of fields.slice(1)) {
    let sum = 0
    for (const record of records) {
      // An incomplete review makes the overall qualification rate unknown.
      if (record[key] == null) { sum = null; break }
      sum += moneyFields.has(key) ? paise(record[key], key) : record[key]
      if (!Number.isSafeInteger(sum)) throw Error('Total too large for ' + key)
    }
    totals[key] = sum == null ? null : sum / (moneyFields.has(key) ? 100 : 1)
  }
  return {
    campaigns: records.map(({campaign, ...inputs}) => ({name: campaign, inputs, metrics: metrics(inputs)})),
    totals,
    combined: metrics(totals)
  }
}

export function compareCSV(csv) {
  const campaigns = new Map()
  readTable(csv, fields, '', record => {
    if (campaigns.has(record.campaign)) throw Error('Provide a unique campaign name per row')
    metrics(record)
    checkCapacity(campaigns)
    campaigns.set(record.campaign, record)
  })
  return summarize([...campaigns.values()])
}

// Inputs are snapshots, not an event stream. Never guess which conflicting record is newer.
export function reconcileCSV(ads, crm) {
  const campaigns = new Map()
  const seen = new Map()
  let duplicates = 0
  let pending = 0
  readTable(ads, adFields, 'Ads · ', row => {
    const {campaign_id: id, ...values} = row
    if (campaigns.has(id)) throw Error('Duplicate campaign_id. Combine the ad rows first.')
    checkCapacity(campaigns)
    campaigns.set(id, {...values, campaign_id: id, leads: 0, qualified: 0, conversions: 0, revenue: 0})
  })
  readTable(crm, crmFields, 'CRM · ', (row, line) => {
    const {lead_id, campaign_id, revenue} = row
    const status = row.status.toLowerCase()
    const target = campaigns.get(campaign_id)
    if (!target) throw Error('No matching campaign_id in Ads')
    if (!['pending', 'qualified', 'unqualified', 'won'].includes(status))
      throw Error('Status must be pending, unqualified, qualified or won')
    if (status !== 'won' && revenue !== 0) throw Error('Only won leads can have revenue')
    const prior = seen.get(lead_id)
    if (prior) {
      if (prior.id !== campaign_id || prior.status !== status || prior.revenue !== revenue)
        throw Error('Conflicting lead_id also on line ' + prior.line + '. Keep one final snapshot per lead.')
      duplicates++
      return
    }
    seen.set(lead_id, {id: campaign_id, status, revenue, line})
    target.leads++
    if (status === 'pending') {
      pending++
      target.qualified = null
    }
    if (target.qualified != null && (status === 'qualified' || status === 'won')) target.qualified++
    if (status === 'won') {
      target.conversions++
      target.revenue = (paise(target.revenue, 'revenue') + paise(revenue, 'revenue')) / 100
    }
  })
  const result = summarize([...campaigns.values()])
  return {...result, audit: {uniqueLeads: seen.size, duplicates, pending}}
}

// Do not export lead IDs. Treat user-provided text as text in spreadsheet clients.
function quoteCell(text) {
  const safe = /^[\s\u0000-\u001f]*[=+@\-＝＋－＠]/u.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

const rounded = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false
})

export function reportCSV(report) {
  const header = ['Campaign ID', 'Campaign', 'Spend (INR)', 'Leads', 'Qualified', 'Sales', 'Revenue (INR)',
    ...report.combined.map(([label,,unit]) => label + ' (' + unit + ')')]
  function row(name, input, values) {
    return [quoteCell(input.campaign_id ?? ''), quoteCell(name), input.spend, input.leads,
      input.qualified ?? '', input.conversions, input.revenue,
      ...values.map(([,v]) => v == null ? '' : rounded.format(v))].join(',')
  }
  return [header.map(quoteCell).join(','),
    ...report.campaigns.map(item => row(item.name, item.inputs, item.metrics)),
    row('All campaigns', report.totals, report.combined)].join('\r\n')
}
