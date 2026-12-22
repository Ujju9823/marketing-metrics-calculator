import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {compareCSV} from './metrics.mjs'

const sample=readFileSync('example.csv','utf8')
const [header,first,second]=sample.trim().split('\n')
const report=compareCSV(sample)
const metric=(name,rows=report.combined)=>rows.find(row=>row[0]===name)[1]
test('aggregate rates use total counts',()=>{
  assert.equal(metric('Link CTR'),2.5)
  assert.equal(metric('Cost per qualified lead'),150)
  assert.equal(metric('Estimated profit'),3300)
  assert.equal(metric('ROAS'),11/3)
})
test('quoted names, BOM, CRLF and escaped quotes',()=>{
  const result=compareCSV('\uFEFF'+sample.replaceAll('\n','\r\n').replace('Meta','""Meta""'))
  assert.equal(result.campaigns[0].name,'"Meta", broad')
})
test('unknown qualification propagates but profit remains known',()=>{
  const rows=compareCSV(sample.replace(',5,2,',',,2,')).combined
  assert.equal(metric('Qualification rate',rows),null)
  assert.equal(metric('Cost per qualified lead',rows),null)
  assert.equal(metric('Estimated profit',rows),3300)
})
test('header order is flexible',()=>{
  const result=compareCSV([header,second].map(s=>s.split(',').reverse().join(',')).join('\n'))
  assert.deepEqual(result.combined,report.campaigns[1].metrics)
})
test('fractional amounts use paise for totals',()=>{
  const data=[header,'A,0.10,0,0,0,0,0,0,0','B,0.20,0,0,0,0,0,0,0'].join('\n')
  assert.equal(metric('Estimated profit',compareCSV(data).combined),-0.3)
})
for(const [label,input,pattern] of [
 ['empty data',header,/at least/],
 ['ambiguous header',sample.replace('cost','spend'),/Required columns/],
 ['duplicate campaign',sample+first,/Line 4/],
 ['broken quoting',sample.replace('"Meta','Meta'),/Line 2/],
 ['missing column',sample+',',/column count/],
 ['fractional count',sample.replace(',200,',',2.5,'),/clicks/],
 ['more qualified than total',sample.replace(',5,2,',',51,2,'),/Qualified/],
 ['currency precision',sample.replace('1000','0.001'),/spend/],
 ['missing spend',sample.replace('1000',''),/spend/]
])test('reject '+label,()=>assert.throws(()=>compareCSV(input),pattern))
test('CLI stdin returns matching JSON',()=>{
  const result=spawnSync(process.execPath,['cli.mjs','-'],{input:sample})
  assert.equal(result.status,0)
  assert.deepEqual(JSON.parse(result.stdout),report)
})
test('CLI rejects partial reports',()=>{
  const result=spawnSync(process.execPath,['cli.mjs','-'],{input:sample+'invalid'})
  assert.equal(result.status,1)
  assert.equal(result.stdout.length,0)
})
