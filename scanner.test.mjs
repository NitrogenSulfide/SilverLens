import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepare, identify, scan} from './scanner.mjs';

const model=prepare(JSON.parse(readFileSync(new URL('./model.json', import.meta.url))));
test('catalog integrity and conservative matching',()=>{
  const {items}=model;
  assert.equal(new Set(items.map(i=>i.id)).size,588);
  for(const item of items) {
    assert.equal(item.vector.length,256);
    assert.match(item.id,/^[a-zA-Z0-9_]+$/);
    const match=identify(item.vector,items);
    if(match.name) assert.deepEqual(item.names,[match.name]);
  }
});
test('shared icons require a choice',()=>{
  const gem=model.items.find(i=>i.id==='icon_gem_003');
  const match=identify(gem.vector,model.items);
  assert.equal(match.name,'');
  assert.deepEqual(match.names,['Immortal Fable','Sprouting Fable']);
});
test('blank image produces no inventory',()=>{
  assert.deepEqual(scan(new Uint8Array(3840*2160*4),model),[]);
});
test('English label coverage and one-to-one item IDs',()=>{
  const items=model.items;
  assert.deepEqual([0,1,2].map(n=>items.filter(i=>Math.min(2,i.names.length)===n).length),[59,473,56]);
  const exact=items.filter(i=>i.itemId!==undefined);
  assert.equal(exact.length,411);
  assert.equal(new Set(exact.map(i=>i.itemId)).size,exact.length);
  for(const i of exact) assert.ok(Number.isSafeInteger(i.itemId) && i.names.length===1);
  assert.equal(items.find(i=>i.id==='icon_item_31000002').itemId,31000005);
  assert.deepEqual(items.find(i=>i.id==='T_ItemLarge_General_Kekeling').names,['Cedar Valley']);
  const shared=items.find(i=>i.id==='T_Item_General_11401001');
  assert.deepEqual(shared.names,['Bizarre Artwork',"Hero's Instinct"]);
  assert.equal(identify(shared.vector,items).name,'');
});
