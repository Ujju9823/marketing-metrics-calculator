import {readFileSync} from 'node:fs'
import {compareCSV, reconcileCSV, reportCSV} from './metrics.mjs'

const usage = `Usage:
  node cli.mjs campaigns.csv [--csv]
  node cli.mjs --join ads.csv leads.csv [--csv]

Use - once for standard input. Output is JSON by default.`

function run(args) {
  if (args.length === 1 && args[0] === '--help') return usage
  const exportCSV = args.at(-1) === '--csv'
  if (exportCSV) args.pop()
  const join = args[0] === '--join'
  if (join) args.shift()
  if (args.length !== (join ? 2 : 1) || args.filter(x => x === '-').length > 1 ||
      args.some(x => x.startsWith('--'))) throw Error(usage)
  const read = path => readFileSync(path === '-' ? 0 : path, 'utf8')
  const report = join ? reconcileCSV(read(args[0]), read(args[1])) : compareCSV(read(args[0]))
  if (exportCSV && report.audit) {
    const {uniqueLeads, duplicates, pending} = report.audit
    console.error(`Unique leads: ${uniqueLeads}, duplicates removed: ${duplicates}, pending: ${pending}`)
  }
  return exportCSV ? reportCSV(report) : JSON.stringify(report, null, 2)
}

try {
  console.log(run(process.argv.slice(2)))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
