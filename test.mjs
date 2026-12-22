import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'
const html=readFileSync(new URL('index.html',import.meta.url),'utf8')
const metrics=runInNewContext(html.split('<script id="core">')[1].split('</script>')[0]+'\nmetrics')
const example={spend:10000,impressions:50000,clicks:1000,leads:100,qualified:40,conversions:20,revenue:40000,cost:22000}
const values=patch=>Array.from(metrics({...example,...patch}),row=>row[1])
test('example',()=>assert.deepEqual(values({}),[8000,4,250,500,200,2,10,100,10,40,2,20]))
test('empty campaign',()=>assert.deepEqual(values(Object.fromEntries(Object.keys(example).map(k=>[k,0]))),[0,...Array(11).fill(null)]))
test('unknown qualification',()=>assert.equal(values({qualified:null})[9],null))
test('zero known qualification',()=>assert.equal(values({qualified:0})[9],0))
test('loss',()=>assert.equal(values({revenue:0})[0],-32000))
for(const patch of [{clicks:1.5},{qualified:101},{spend:-1},{cost:NaN}])test('reject '+Object.keys(patch)[0],()=>assert.throws(()=>values(patch)))
