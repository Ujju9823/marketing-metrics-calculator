import {readFileSync, writeFileSync} from 'node:fs'
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const samples = {csv: read('example.csv'), ads: read('examples/ads.csv'), crm: read('examples/leads.csv')}
const parts = {
  STYLE: read('web/style.css'),
  CORE: read('metrics.mjs').replace(/^export /gm, ''),
  SAMPLES: JSON.stringify(samples).replaceAll('<', '\\u003c'),
  APP: read('web/app.js')
}
const output = read('web/page.html').replace(/\/\*([A-Z]+)\*\//g, (_, key) => {
  if (!(key in parts)) throw Error('Unknown template block ' + key)
  return parts[key]
})
if (process.argv.includes('--check')) {
  if (output !== read('index.html')) throw Error('Run node build.mjs to update index.html')
} else {
  writeFileSync(new URL('index.html', import.meta.url), output)
}
