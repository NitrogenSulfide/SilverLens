import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('./costs.json',import.meta.url)));
const sum=(rows,key='ounce')=>rows.reduce((n,r)=>n+r[key],0);
test('Global level curve and currency',()=>{
  assert.equal(data.currency,'Ounce');
  assert.deepEqual(data.levels.map(r=>r.level),Array.from({length:79},(_,i)=>i+1));
  assert.equal(data.levels[5].ins,3000);
  assert.equal(sum(data.levels,'ins'),4771400);
  assert.equal(sum(data.levels),1145140);
});
test('All 21 complete templates have costs and translated materials',()=>{
  assert.equal(new Set(data.characters.map(h=>h.id)).size,21);
  for(const h of data.characters){
    assert.deepEqual(h.breaks.map(r=>r.atLevel),[20,30,40,50,60,70]);
    assert.equal(sum(h.breaks),354000);
    assert.equal(sum(h.skills.filter(r=>r.node<5)),1201000);
    assert.equal(sum(h.skills.filter(r=>r.node===5)),3750);
    assert.equal(sum(h.attributes),335750);
    assert.equal(h.attributes.length,12);
    for(let n=1;n<=4;n++) assert.deepEqual(h.skills.filter(s=>s.node===n).map(s=>s.rank),[1,2,3,4,5,6,7,8,9]);
    for(const r of [...h.skills,...h.attributes,...h.breaks]){
      for(const [id,q] of Object.entries(r.items)){
        assert.ok(data.materials[id] && q>0 && Number.isInteger(q));
      }
    }
  }
});
