const panel=document.querySelector('#farming');
const select=document.querySelector('#stage');
const list=document.querySelector('#tiers');
const status=document.querySelector('#stage-info');
let data;

function showStage(target='') {
  const stage=data.groups.find(g=>g.id===Number(select.value));
  status.textContent=stage.mode+' · '+stage.vitality+' Vitality per run';
  list.replaceChildren();
  for(const tier of stage.tiers){
    const row=document.createElement('li');
    const title=document.createElement('strong');
    title.textContent=tier.name+' · Recommended Lv. '+tier.recommendedLevel;
    row.append(title);
    tier.preview.forEach(({name,quantity},i)=>{
      if(i) row.append(' · ');
      const match=name===target || (target==='Insight (INS)' && name.startsWith('The Science of All Things'));
      const item=document.createElement(match?'mark':'span');
      item.textContent=(quantity==null?'':quantity.toLocaleString('en-US')+' ')+name;
      row.append(item);
    });
    list.append(row);
  }
}

export function showSources(grid){
  if(!data) return;
  for(const row of grid.rows){
    const cell=row.cells[0];
    if(cell.querySelector('small')) continue;
    const name=cell.textContent;
    const hint=document.createElement('small');
    const focus={'Ounce':20103,'Insight (INS)':20101}[name];
    for(const stage of data.groups){
      if(focus ? stage.id!==focus : !stage.tiers.some(t=>t.preview.some(p=>p.name===name))) continue;
      const link=document.createElement('a');
      link.href='#farming';
      link.textContent=stage.name+' · '+stage.vitality+' Vitality';
      link.onclick=()=>{
        panel.open=true;
        select.value=stage.id;
        showStage(name);
      };
      hint.append(link);
    }
    const other=Object.values(data.otherSources).find(x=>x.name===name);
    if(other) hint.append(other.sources.join(' · '));
    if(hint.childNodes.length) cell.append(hint);
  }
}

async function load(){
  try {
    const response=await fetch('./farming.json');
    if(!response.ok) throw new Error();
    data=await response.json();
    const modes=new Map();
    for(const stage of data.groups){
      if(!modes.has(stage.mode)){
        const group=document.createElement('optgroup');
        group.label=stage.mode;
        modes.set(stage.mode,group);
        select.append(group);
      }
      modes.get(stage.mode).append(new Option(stage.name,stage.id));
    }
    select.onchange=()=>showStage();
    select.disabled=false;
    showStage();
    showSources(document.querySelector('#cost-grid'));
  } catch {
    status.textContent='Could not load farming stages. Reload the page to try again.';
  }
}
if(location.hash==='#farming') panel.open=true;
load();
