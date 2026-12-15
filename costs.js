import {stockSnapshot,setOwned} from './app.js?v=4';
import {requirements,key} from './planner.mjs';

import {showSources} from './farming.mjs';

let selectedSteps=[], lines=[];
const books=document.querySelector('#books');
const summary=document.querySelector('#balance');

function ownedInput(label) {
  const input=document.createElement('input');
  input.type='number';
  input.min=0;
  input.max=999999999;
  input.step=1;
  input.placeholder='—';
  input.dataset.resource=label;
  input.setAttribute('aria-label','Owned '+label);
  input.oninput=()=>{
    if(input.validity.valid) setOwned(label,input.value);
    else input.reportValidity();
  };
  input.onblur=()=>{
    if(!input.validity.valid) input.value=stockSnapshot().amounts.get(key(label))??'';
  };
  return input;
}

function updateStock(stock) {
  if(!selectedSteps.length) return;
  lines=requirements(data,selectedSteps,stock);
  for(const field of panel.querySelectorAll('[data-resource]')) {
    const id=key(field.dataset.resource);
    field.disabled=stock.duplicates.has(id);
    if(document.activeElement!==field) field.value=stock.amounts.get(id)??'';
  }
  let covered=0;
  lines.forEach((line,i)=>{
    const row=grid.rows[i];
    const enough=line.missing===0;
    if(enough) covered++;
    row.classList.toggle('covered',enough);
    row.cells[3].textContent=number(line.missing);
    if(line.name==='Insight (INS)') row.cells[2].textContent=line.owned==null?'—':number(line.owned);
  });
  const warnings=[];
  if(stock.incomplete) warnings.push(stock.incomplete+(stock.incomplete===1?' incomplete row excluded.':' incomplete rows excluded.'));
  if(stock.duplicates.size) warnings.push('Duplicate items excluded. Remove extra rows in the inventory.');
  summary.textContent=covered+' of '+lines.length+' requirements covered. '+warnings.join(' ');
}

document.addEventListener('stockchange',e=>updateStock(e.detail));
document.querySelector('#compare').onclick=()=>{
  panel.open=true;
  panel.scrollIntoView({block:'start'});
};
document.querySelector('#plan-csv').onclick=()=>{
  const text=['Material,Required,Owned,Missing',...lines.map(r=>
    ['"'+r.name.replaceAll('"','""')+'"',r.required,r.owned??'',r.missing].join(',')
  )].join('\r\n');
  const a=document.createElement('a');
  a.download='SilverLens-'+hero.selectedOptions[0].text+'-'+group.value+
    (step.value===''?'':'-'+(Number(step.value)+1))+'.csv';
  a.href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};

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
  selectedSteps=selected;
  const stock=stockSnapshot();
  const needed=requirements(data,selected,stock);
  grid.replaceChildren();
  for(const {name,required} of needed) {
    const row=grid.insertRow();
    row.insertCell().textContent=name;
    row.insertCell().textContent=number(required);
    const owned=row.insertCell();
    if(name!=='Insight (INS)') owned.append(ownedInput(name));
    row.insertCell();
  }
  showSources(grid);
  books.hidden=!needed.some(line=>line.name==='Insight (INS)');
  updateStock(stock);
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
    for(const book of data.books){
      const label=document.createElement('label');
      label.textContent=book.name.split(': ').at(-1)+' · '+number(book.ins)+' INS';
      label.append(ownedInput(book.name));
      document.querySelector('#book-inputs').append(label);
    }
    document.querySelector('#comparison').hidden=false;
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
