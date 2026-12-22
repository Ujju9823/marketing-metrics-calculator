const byId = id => document.getElementById(id)
const get = (list, key) => list.find(([label]) => label === key)[1]
const format = (value, unit = '', digits = 2) => {
  if (value == null) return '—'
  const n = value.toLocaleString('en-IN', {maximumFractionDigits: digits})
  return unit === '₹' ? '₹' + n : n + unit
}
const inr = n => format(n, '₹')
function element(tag, text, className) {
  const el = document.createElement(tag)
  if (text != null) el.textContent = text
  if (className) el.className = className
  return el
}
function download(name, contents) {
  const link = element('a')
  link.href = URL.createObjectURL(new Blob(['\uFEFF', contents], {type:'text/csv;charset=utf-8'}))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
function switcher(key, update) {
  const buttons = document.querySelectorAll('[data-' + key + ']')
  for (const b of buttons) b.onclick = () => {
    for (const other of buttons) other.setAttribute('aria-pressed', String(b === other))
    update(b.dataset[key])
  }
}
switcher('page', page => {
  byId('overview').hidden = page !== 'overview'
  byId('single').hidden = page !== 'single'
})
for (const b of document.querySelectorAll('.close')) b.onclick = () => b.closest('dialog').close()

function cards(rows, target) {
  target.replaceChildren()
  for (const [label, value, unit, hint] of rows) {
    const card = element('div', null, 'card')
    card.append(element('span', label), element('strong', format(value, unit), 'value'), element('small', hint))
    target.append(card)
  }
}

const calculator = byId('calculator')
function calculate() {
  byId('results').replaceChildren()
  byId('export').disabled = true
  byId('error').textContent = ''
  try {
    if (!calculator.checkValidity()) throw Error('Check the amounts and counts. Only qualified leads may be blank.')
    const data = Object.fromEntries([...calculator.querySelectorAll('input')].map(el =>
      [el.id, el.value === '' ? null : el.valueAsNumber]))
    const rows = metrics(data)
    cards(rows, byId('results'))
    byId('export').disabled = false
    byId('export').onclick = () => download('campaign.csv',
      ['Metric,Value,Unit', ...rows.map(([key, n, unit]) => [key, n == null ? '' : rounded.format(n), unit].join(','))].join('\r\n'))
  } catch (error) {
    byId('error').textContent = error.message
  }
}
calculator.oninput = calculate
calculator.onsubmit = event => {event.preventDefault(); calculate()}
calculator.onreset = () => setTimeout(calculate, 0)
calculate()

let currentReport
let chartMode = 'lead'
function drawChart() {
  const lead = chartMode === 'lead'
  const labels = lead ? ['Cost per lead', 'Cost per qualified lead'] : ['Ad spend', 'Revenue']
  byId('chartTitle').textContent = lead ? 'Lead costs' : 'Spend & revenue'
  byId('key').replaceChildren(element('span', labels[0], 'legend lime'), element('span', labels[1], 'legend'))
  const campaigns = currentReport.campaigns
  const data = campaigns.slice(0, 4).map(({name, inputs, metrics: rows}) => ({
    name, amounts: lead ? [get(rows, 'CPL'), get(rows, 'Cost per qualified lead')] : [inputs.spend, inputs.revenue]
  }))
  const bars = byId('bars')
  bars.replaceChildren()
  bars.style.gridTemplateColumns = 'repeat(' + data.length + ',minmax(0,1fr))'
  bars.setAttribute('aria-label', data.map(({name,amounts}) => name + ', ' +
    amounts.map((value,index) => labels[index] + ' ' + inr(value)).join(', ')).join('. '))
  const max = Math.max(0.04, ...data.flatMap(d => d.amounts))
  const base = 10 ** Math.floor(Math.log10(max / 4))
  const step = Math.ceil(max / (4 * base)) * base
  const compact = new Intl.NumberFormat('en-IN', {notation:'compact', maximumFractionDigits:2})
  for (let i = 0; i <= 4; i++) {
    const tick = element('div', null, 'tick')
    tick.style.top = (4 - i) * 42 + 'px'
    tick.append(element('span', '₹' + compact.format(step * i)))
    bars.append(tick)
  }
  for (const {name, amounts} of data) {
    const group = element('div')
    const set = element('div', null, 'barSet')
    for (const value of amounts) {
      const column = element('div', null, 'column')
      const bar = element('div', null, 'barFill')
      const label = element('span', value == null ? '—' : compact.format(value), 'barAmount')
      const height = (value ?? 0) / (4 * step) * 100
      bar.style.height = height + '%'
      label.style.bottom = 'calc(' + height + '% + 3px)'
      column.title = inr(value)
      column.append(label, bar)
      set.append(column)
    }
    group.append(set, element('span', name, 'xLabel'))
    bars.append(group)
  }
  const notes = []
  if (campaigns.length > data.length) notes.push('First four campaigns shown. See all rows below.')
  if (data.some(item => item.amounts.includes(null))) notes.push('Missing or undefined costs have no bar.')
  byId('limit').textContent = notes.join(' ')
}
switcher('chart', mode => {chartMode = mode; drawChart()})

function resultRow(name, inputs, rows) {
  const row = element('tr')
  const heading = element('th')
  heading.scope = 'row'
  const button = element('button', name, 'text')
  button.onclick = () => {
    byId('detailsTitle').textContent = name
    cards(rows, byId('details'))
    byId('detail').showModal()
  }
  heading.append(button)
  if (inputs.campaign_id) heading.append(element('small', inputs.campaign_id))
  row.append(heading)
  for (const value of [inr(inputs.spend), format(inputs.leads), format(inputs.qualified),
      inr(get(rows,'CPL')), inr(get(rows,'Cost per qualified lead')), format(inputs.conversions),
      format(get(rows,'ROAS'),'×'), inr(get(rows,'Estimated profit'))])
    row.append(element('td', value))
  return row
}

function display(report, sample) {
  currentReport = report
  const {campaigns, totals, combined, audit} = report
  const {leads, qualified, spend, revenue, conversions} = totals
  byId('mode').textContent = sample ? 'Sample data' : 'Imported data'
  byId('restore').hidden = sample
  byId('summary').textContent = campaigns.length + (campaigns.length === 1 ? ' campaign' : ' campaigns') +
    (audit ? ' · Ads + CRM · ' + format(audit.duplicates) + (audit.duplicates === 1 ? ' duplicate removed' : ' duplicates removed') : ' · Campaign summaries') + ' · INR'
  const profit = get(combined,'Estimated profit')
  byId('totals').replaceChildren()
  for(const [title,value,caption] of [
    ['Ad spend', inr(spend), inr(get(combined,'CPL')) + ' per lead'],
    ['Qualified leads', format(qualified), format(leads) + ' total leads'],
    ['Cost per qualified lead', inr(get(combined,'Cost per qualified lead')), format(conversions) + ' sales'],
    ['Estimated profit', inr(profit), inr(revenue) + ' revenue']
  ]) {
    const cell = element('div', null, 'total')
    cell.append(element('span', title), element('strong', value, profit < 0 ? 'loss' : ''), element('small', caption))
    byId('totals').append(cell)
  }
  const rate = get(combined,'Qualification rate')
  byId('arc').setAttribute('stroke-dasharray', (rate ?? 0) + ' 100')
  byId('share').textContent = format(rate, '%', 1)
  byId('good').textContent = format(qualified)
  byId('other').textContent = qualified == null ? '—' : format(leads - qualified)
  drawChart()
  const body = byId('report').tBodies[0]
  body.replaceChildren()
  for (const item of campaigns) body.append(resultRow(item.name, item.inputs, item.metrics))
  body.append(resultRow('All campaigns', totals, combined))
  const notes = []
  if (audit) notes.push(format(audit.uniqueLeads) + ' unique leads. ' + format(audit.pending) + ' pending review.')
  if (qualified == null) notes.push('Qualification totals are hidden until all leads have been reviewed.')
  notes.push('Totals use combined counts. A dash marks missing data or a zero denominator.')
  byId('audit').textContent = notes.join(' ')
}
byId('exportAll').onclick = () => download('campaign-report.csv',reportCSV(currentReport))
function restore() {
  display(reconcileCSV(examples.ads, examples.crm), true)
  for (const key of Object.keys(examples)) byId(key).value = ''
}
byId('restore').onclick = restore

const importer = byId('importer')
importer.addEventListener('close', () => {
  byId('warning').textContent = ''
  for (const key of Object.keys(examples)) byId(key).value = ''
})
let mode = 'pair'
let reading = 0
switcher('format', format => {
  mode = format
  byId('pairInputs').hidden = mode !== 'pair'
  byId('summaryInputs').hidden = mode === 'pair'
  byId('warning').textContent = ''
})
byId('openImport').onclick = () => importer.showModal()
for (const [id, description] of [['ads','Ads CSV'],['crm','CRM leads CSV'],['csv','Campaign summaries']]) {
  const head = element('div', null, 'row inputHead')
  const label = element('label', description)
  label.htmlFor = id
  const actions = element('div', null, 'actions')
  const template = element('button', 'Download example', 'text')
  template.onclick = () => download(id + '-example.csv', examples[id])
  const file = element('input')
  file.type = 'file'
  file.accept = '.csv,text/csv'
  file.setAttribute('aria-label','Choose ' + description)
  const choose = element('label','Choose file','file')
  choose.append(file)
  actions.append(template,choose)
  head.append(label,actions)
  const box = element('textarea')
  box.id = id
  box.autocomplete = 'off'
  box.spellcheck = false
  box.rows = 3
  box.placeholder = examples[id].split('\n')[0] + '\nPaste CSV or choose a file'
  byId(id+'Box').append(head,box)
  box.oninput = () => { byId('warning').textContent = '' }
  file.onchange = async () => {
    const selected = file.files[0]
    if (!selected) return
    reading++
    file.disabled = box.disabled = byId('sample').disabled = byId('apply').disabled = true
    box.value = ''
    try {
      if (selected.size > 5_000_000) throw Error('Choose a file under 5 MB.')
      const contents = new TextDecoder('utf-8',{fatal:true}).decode(await selected.arrayBuffer())
      if (importer.open) box.value = contents
      byId('warning').textContent = ''
    } catch {
      byId('warning').textContent = 'Use a UTF-8 CSV file no larger than 5 MB.'
    } finally {
      file.value = ''
      file.disabled = box.disabled = false
      reading--
      byId('sample').disabled = byId('apply').disabled = reading > 0
    }
  }
}
function activeFields() {return mode === 'pair' ? ['ads','crm'] : ['csv']}
byId('sample').onclick = () => {
  for (const key of activeFields()) byId(key).value = examples[key]
  byId('warning').textContent = ''
}
byId('apply').onclick = () => {
  try {
    const input = key => byId(key).value
    const report = mode === 'pair' ? reconcileCSV(input('ads'), input('crm')) : compareCSV(input('csv'))
    display(report, activeFields().every(key => input(key).trim() === examples[key].trim()))
    importer.close()
    byId('warning').textContent = ''
  } catch (error) {
    byId('warning').textContent = error.message
  }
}
restore()
