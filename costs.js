const panel=document.querySelector('#costs');
const hero=document.querySelector('#hero');
const group=document.querySelector('#group');
const step=document.querySelector('#step');
const number=n=>n.toLocaleString('en-US');
const note=document.querySelector('#cost-note');
const grid=document.querySelector('#cost-grid');
let data;

function render(reset=false){
  const h=data.characters[hero.selectedIndex];
  const main=h.skills.filter(x=>x.node<=4);
  const special=h.skills.filter(x=>x.node===5);
  const groups={
    levels:data.levels, breaks:h.breaks, skills:main, extra:special, attributes:h.attributes,
    all:[...data.levels,...h.breaks,...main,...h.attributes]
  };
  const kind=group.value;
  const list=groups[kind];
  if(reset){
    step.replaceChildren(new Option('All steps',''));
    list.forEach((s,i)=>{
      let label;
      if(kind==='levels') label='Lv. '+s.level+' → '+(s.level+1);
      if(kind==='breaks') label='Break '+s.stage+' · Lv. '+s.atLevel+' → '+s.nextCap;
      if(kind==='skills') label='Node '+s.node+' · Upgrade '+s.rank;
      if(kind==='attributes') label='Node '+s.node+' · Lv. '+s.unlockLevel;
      if(label)step.add(new Option(label,i));
    });
    step.parentElement.hidden=step.options.length===1;
  }
  const selected=step.value===''?list:[list[Number(step.value)]];
  const total=new Map();
  let ins=0,ounce=0;
  for(const row of selected){
    ins+=row.ins||0;
    ounce+=row.ounce;
    for(const [id,n] of Object.entries(row.items||{}))total.set(id,(total.get(id)||0)+n);
  }
  const lines=[[data.currency,ounce]];
  if(ins) lines.push(['Insight (INS)',ins]);
  for(const [id,n] of total)lines.push([data.materials[id],n]);
  grid.replaceChildren();
  for (const [name,q] of lines) {
    const row=grid.insertRow();
    row.insertCell().textContent=name;
    row.insertCell().textContent=number(q);
  }
  const notes={
    levels:'Leveling alone, starting with zero progress in the selected level. Books grant 2,000, 5,000, 10,000 or 20,000 INS.',
    breaks:'Each break raises the level cap. Leveling between caps costs extra.',
    skills:'Four skill nodes, nine paid upgrades each. The separate fifth node is excluded.',
    extra:'One additional skill entry appears in the client. Its role in play is unverified, so it is excluded from the combined estimate.',
    attributes:'Twelve attribute nodes. Individual costs exclude prerequisites.',
    all:'Lv. 1–80, six breaks, 36 skill upgrades and 12 attribute nodes. Excludes the unverified fifth skill node.'
  };
  note.textContent=notes[kind];
  if(kind==='skills' && selected.length===1) note.textContent='Requires Potential Break '+selected[0].breakRequired+'. Cost for this upgrade only.';
}

panel.addEventListener('toggle',async()=>{
  if(!panel.open || data) return;
  try{
    const response=await fetch('./costs.json');
    if(!response.ok)throw new Error();
    data=await response.json();
    for(const h of data.characters)hero.add(new Option(h.name,h.id));
    hero.value='1501';
    hero.onchange=()=>render();
    group.onchange=()=>render(true);
    step.onchange=()=>render();
    render(true);
    document.querySelector('#cost-options').hidden=false;
  }catch{
    note.textContent='Could not load the tables. Reload the page to try again.';
  }
});
