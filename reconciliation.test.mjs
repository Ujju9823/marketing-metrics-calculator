import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {runInNewContext} from 'node:vm'
import {compareCSV, reconcileCSV, reportCSV, metrics} from './metrics.mjs'

const ads = readFileSync('examples/ads.csv', 'utf8')
const leads = readFileSync('examples/leads.csv', 'utf8')
const result = reconcileCSV(ads, leads)
const metric = (report, key) => report.combined.find(([name]) => name === key)[1]
const crm = body => 'campaign_id,lead_id,status,revenue\n' + body

test('sample includes a repeated sale and preserves combined totals', () => {
  assert.deepEqual(result.audit, {uniqueLeads:27, duplicates:1, pending:0})
  assert.deepEqual(result.totals, {spend:2330, impressions:21500, clicks:427, leads:27,
    qualified:12, conversions:5, revenue:8550, cost:2050})
  assert.equal(metric(result, 'Estimated profit'), 4170)
  assert.equal(metric(result, 'Cost per qualified lead'), 2330/12)
  assert.equal(result.campaigns[1].inputs.revenue, 4500)
})

test('normalised repeats count once and order does not affect totals', () => {
  const [header, ...body] = leads.trim().split('\n')
  assert.deepEqual(reconcileCSV(ads, [header, ...body.reverse(), 'A02,L014,WON,1900.00'].join('\r\n')),
    {...result, audit:{...result.audit,duplicates:2}})
})

test('IDs are strings and campaigns with identical labels are independent', () => {
  const data = ads.replace('A01,Meta prospecting','01,Search').replace('A02,Search','1,Search')
  const report = reconcileCSV(data, crm('01,01,won,10\n1,1,won,25'))
  assert.equal(report.campaigns[0].inputs.revenue, 10)
  assert.equal(report.campaigns[1].inputs.revenue, 25)
})

test('pending leads block only affected qualification metrics', () => {
  const report = reconcileCSV(ads, crm('A01,X,pending,0\nA01,Y,won,100\nA02,Z,qualified,0'))
  assert.equal(report.audit.pending, 1)
  assert.equal(report.totals.qualified, null)
  assert.equal(metric(report, 'Cost per qualified lead'), null)
  assert.equal(report.campaigns[1].inputs.qualified, 1)
  assert.equal(report.totals.revenue, 100)
  assert.equal(report.totals.leads, 3)
})

test('ads without CRM rows retain their spend and undefined CPL', () => {
  const report = reconcileCSV(ads, crm(''))
  assert.equal(metric(report, 'CPL'), null)
  assert.equal(report.totals.spend, 2330)
  assert.equal(report.totals.leads, 0)
})

test('integer paise avoid a negative margin at exact break-even', () => {
  const rows = metrics({spend:0.20, cost:0.10, revenue:0.30, impressions:1, clicks:1, leads:1, conversions:1})
  assert.equal(rows.at(-1)[1], 0)
})

for (const [label,row] of [
  ['status', 'A01,X,qualified,0'],
  ['revenue', 'A01,X,won,12'],
  ['attribution', 'A02,X,won,10']
]) test('refuse conflicting ' + label + ' without returning a partial report', () => {
  assert.throws(() => reconcileCSV(ads, crm('A01,X,won,10\n'+row)), /Line 3: Conflicting lead_id also on line 2/)
})

for (const [why,row,expected] of [
  ['unmatched campaign', 'Z,X,won,10', /No matching/],
  ['missing ID', 'A01,,qualified,0', /Missing lead_id/],
  ['unknown status', 'A01,X,open,0', /Status must/],
  ['revenue without a sale', 'A01,X,unqualified,50', /Only won/],
  ['unnecessary column', 'A01,X,won,10,extra', /column count/]
]) test('reject ' + why, () => assert.throws(() => reconcileCSV(ads, crm(row)), expected))

test('a duplicate campaign ID cannot silently overwrite costs', () => {
  assert.throws(() => reconcileCSV(ads + 'A01,Other,10,10,2,0', leads), /Duplicate campaign_id/)
})

test('output is aggregated and text cells cannot begin with a formula', () => {
  const report = reconcileCSV(ads.replace('Meta prospecting', '"=SUM(1,2)"'), leads)
  assert.ok(reportCSV(report).includes(`"'=SUM(1,2)"`))
  for (const text of [reportCSV(report), JSON.stringify(report)]) assert.doesNotMatch(text, /lead_id|L014/)
  assert.equal(reportCSV(report).split('\r\n').length, 6)
})

test('extra CRM columns are rejected without echoing contents', () => {
  const input = 'campaign_id,lead_id,status,revenue,email\nA01,X,won,12,private@example.org'
  assert.throws(() => reconcileCSV(ads, input), e => /Required columns/.test(e.message) && !e.message.includes('@'))
})

test('summary imports still support qualification unknown and reordered headers', () => {
  const report = compareCSV('campaign,cost,spend,leads,qualified,clicks,impressions,conversions,revenue\nTest,2,10,8,,14,30,1,25')
  assert.equal(report.totals.qualified, null)
  assert.equal(metric(report, 'Estimated profit'), 13)
})

test('offline bundle and public module return the same report', () => {
  const html = readFileSync('index.html','utf8')
  const core = html.split('<script id="core">')[1].split('</script>')[0]
  const csv = runInNewContext(core + '\nreportCSV(reconcileCSV(ads, leads))', {ads,leads})
  assert.equal(csv, reportCSV(result))
})

test('CLI writes CSV to stdout and audit information to stderr', () => {
  const cli = spawnSync(process.execPath, ['cli.mjs','--join','examples/ads.csv','-','--csv'], {input:leads,encoding:'utf8'})
  assert.equal(cli.status, 0)
  assert.equal(cli.stdout.trim(), reportCSV(result))
  assert.match(cli.stderr, /duplicates removed: 1/)
})

test('CLI aborts a conflicting input without printing data', () => {
  const cli = spawnSync(process.execPath, ['cli.mjs','--join','examples/ads.csv','-'], {input:leads+'A02,L014,won,1',encoding:'utf8'})
  assert.equal(cli.status, 1)
  assert.equal(cli.stdout, '')
  assert.match(cli.stderr, /Conflicting/)
  assert.doesNotMatch(cli.stderr, /L014/)
})

test('half-paise ties in the CSV match the dashboard', () => {
  const imported = compareCSV('campaign,spend,impressions,clicks,leads,qualified,conversions,revenue,cost\nA,2.01,20,2,2,2,0,0,0')
  assert.match(reportCSV(imported), /,1\.01,/)
})
test('malformed header identifies its file and row', () => {
  assert.throws(() => reconcileCSV(ads, '"broken'), /CRM · Line 1: Malformed/)
})

test('downloadable example matches the documented output', () => {
  assert.equal(reportCSV(result).replaceAll('\r\n','\n') + '\n',
    readFileSync('examples/expected-report.csv','utf8').replaceAll('\r\n','\n'))
})
