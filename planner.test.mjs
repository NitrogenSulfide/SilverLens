import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {key,inventory,requirements} from './planner.mjs';
const data=JSON.parse(readFileSync(new URL('./costs.json',import.meta.url)));
const hero=data.characters.find(h=>h.name==='Cinderella');
const compare=(steps,counts)=>requirements(data,steps,inventory(counts));
const item=(name,count)=>({name,count});

test('Every cost joins by a unique reviewed name, including shared icons',()=>{
  const labels=[...Object.values(data.materials),data.currency,...data.books.map(b=>b.name)];
  assert.equal(new Set(labels.map(key)).size,labels.length);
  const model=JSON.parse(readFileSync(new URL('./model.json',import.meta.url)));
  const catalog=new Set(model.items.flatMap(i=>i.names).map(key));
  for(const label of labels) assert.ok(catalog.has(key(label)),label);
  assert.equal(key("Hero's Instinct"),key('  HERO’S   instinct '));
});
test('Books convert to Insight and duplicate, invalid or unresolved rows never inflate totals',()=>{
  const stock=[40,8,35].map((q,i)=>item(data.books[i].name,q));
  stock.push(item('',200),item('Ounce',NaN),item(data.books[3].name,-1));
  const [currency,ins]=compare(data.levels,stock);
  assert.equal(currency.owned,undefined);
  assert.deepEqual(ins,{name:'Insight (INS)',required:4771400,owned:470000,missing:4301400});
  assert.equal(compare(data.levels.slice(0,1),stock)[1].missing,0);
  assert.equal(compare(data.levels,[])[1].owned,null);
});
test('Costs are aggregated before subtraction, and owned zero differs from unknown',()=>{
  const stock=[item('Golden Bough Mistletoe',5),item('Ounce',0)];
  const [currency,...rest]=compare(hero.breaks,stock);
  assert.equal(currency.owned,0);
  assert.equal(rest.find(r=>r.name==='Golden Bough Mistletoe').missing,88);
  assert.equal(rest.find(r=>r.name==='Crude Metal-Blooded Claw').owned,undefined);
  for(const q of [NaN,10]){
    const repeated=inventory([...stock,item('golden bough mistletoe',q)]);
    assert.ok(repeated.duplicates.has(key(stock[0].name)));
    assert.equal(repeated.amounts.has(key(stock[0].name)),false);
  }
});
