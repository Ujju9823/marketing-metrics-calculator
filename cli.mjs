import {readFileSync} from 'node:fs'
import {compareCSV} from './metrics.mjs'

try {
  const path = process.argv[2]
  if (!path) throw Error('Usage: node cli.mjs example.csv (or - for stdin)')
  console.log(JSON.stringify(compareCSV(readFileSync(path === '-' ? 0 : path, 'utf8')), null, 2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
