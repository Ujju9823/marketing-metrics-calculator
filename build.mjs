import {readFileSync, writeFileSync} from 'node:fs'
const html = readFileSync('index.html','utf8')
const source = readFileSync('metrics.mjs','utf8').replace(/^export /gm,'')
const example = readFileSync('example.csv','utf8').trim().replaceAll('&','&amp;').replaceAll('<','&lt;')
const output = html.replace(/<script id="core">[^]*?<\/script>/, () => '<script id="core">\n'+source+'</script>')
  .replace(/<textarea id="csv"[^>]*>[^]*?<\/textarea>/, () => '<textarea id="csv" rows="5" spellcheck="false">'+example+'</textarea>')
if (process.argv.includes('--check')) {
  if (output !== html) throw Error('Run node build.mjs to update index.html')
} else writeFileSync('index.html',output)
