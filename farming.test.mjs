import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'));
const {groups,otherSources}=read('farming.json');
const tiers=groups.flatMap(g=>g.tiers);

test('Global farming snapshot has six distinct tiers per stage and known costs',()=>{
  assert.equal(groups.length,26);
  assert.equal(new Set(tiers.map(t=>t.id)).size,156);
  for(const g of groups){
    assert.equal(g.vitality,g.mode==='Case Review'?60:30);
    assert.deepEqual(g.tiers.map(t=>t.tier),[1,2,3,4,5,6]);
    for(const t of g.tiers){
      assert.ok(t.recommendedLevel>0 && t.preview.length);
      for(const p of t.preview) assert.ok(p.name && (p.quantity===null || p.quantity>0));
    }
  }
  assert.equal(groups.find(g=>g.id===20103).tiers[0].preview.find(p=>p.name==='Ounce').quantity,33000);
});

test('Every upgrade material resolves by ID and display name',()=>{
  const items=tiers.flatMap(t=>t.preview);
  for(const [id,name] of Object.entries(read('costs.json').materials)){
    const other=otherSources[id];
    if(other){
      assert.equal(other.name,name);
      assert.ok(other.sources.length);
    }else{
      assert.ok(items.some(p=>p.id===Number(id) && p.name===name),name);
    }
  }
});
