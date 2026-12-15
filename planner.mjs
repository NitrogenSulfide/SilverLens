export function key(name) {
  return name.trim().normalize('NFKC').replace(/[‘’]/g,"'").replace(/\s+/g,' ').toLowerCase();
}

// Use a reviewed label as the join key. Several icons refer to more than one game ID.
export function inventory(entries) {
  const amounts=new Map(), duplicates=new Set(), seen=new Set();
  let incomplete=0;
  for(const {name,count} of entries) {
    const id=key(name);
    if(id && seen.has(id)) duplicates.add(id);
    seen.add(id);
    if(!id || !Number.isSafeInteger(count) || count<0) { incomplete++; continue; }

    amounts.set(id,count);
  }
  for(const id of duplicates) amounts.delete(id);
  return {amounts,duplicates,incomplete};
}

export function requirements(data,steps,stock) {
  const totals=new Map();
  let ins=0,ounce=0;
  for(const s of steps) {
    ins+=s.ins||0;
    ounce+=s.ounce;
    for(const [id,n] of Object.entries(s.items||{})) totals.set(id,(totals.get(id)||0)+n);
  }
  const lines=[];
  function add(name,required,owned=stock.amounts.get(key(name))) {
    lines.push({name,required,owned,missing:Math.max(0,required-(owned??0))});
  }
  add(data.currency,ounce);
  if(ins) {
    let available;
    for(const b of data.books) {
      const count=stock.amounts.get(key(b.name));
      if(count!==undefined) available=(available??0)+count*b.ins;
    }
    add('Insight (INS)',ins,available??null);
  }
  for(const [id,q] of totals) add(data.materials[id],q);
  return lines;
}
