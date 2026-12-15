import {key,inventory} from './planner.mjs';
import {scan,prepare} from './scanner.mjs?v=3';

const el = id => document.getElementById(id);
const file = el('file'), drop = el('drop'), rows = el('rows');
const status = el('status'), results = el('results');
let busy = false, model;

export function stockSnapshot() {
  return inventory(Array.from(rows.rows,row=>{
    const [name,qty]=row.querySelectorAll('input');
    return {name:name.value,count:qty.validity.valid ? qty.valueAsNumber : NaN};
  }));
}

function refreshSummary() {
  const stock=stockSnapshot();
  for(const row of rows.rows) {
    const [name,qty]=row.querySelectorAll('input');
    name.setAttribute('aria-label','Material name for row '+(row.sectionRowIndex+1));
    qty.setAttribute('aria-label','Count for row '+(row.sectionRowIndex+1));
    const duplicate=stock.duplicates.has(key(name.value));
    const missing=!name.value.trim() || !qty.validity.valid;
    row.classList.toggle('warn',missing||duplicate);
    row.querySelector('span').textContent=duplicate?'Duplicate':missing?'Needs review':row.dataset.edited?'Edited':'Matched';
  }
  const n=rows.querySelectorAll('.warn').length;
  el('summary').textContent=rows.rows.length+' items · '+n+' to review';
  document.dispatchEvent(new CustomEvent('stockchange',{detail:stock}));
}

export function setOwned(label,value) {
  const matches=Array.from(rows.rows).filter(row=>key(row.querySelector('input').value)===key(label));
  if(matches.length>1) return;
  if(matches.length) {
    const row=matches[0];
    if(value==='' && row.dataset.planner) {
      row.remove();
      results.hidden=!rows.rows.length;
    } else {
      row.querySelector('input[type=number]').value=value;
      row.dataset.edited='true';
    }
  } else if(value!=='') {
    addRow(null,{name:label,count:value},rows.rows.length).dataset.planner='true';
    results.hidden=false;
  }
  refreshSummary();
}

function reset() {
  file.value = '';
  results.hidden = true;
  rows.replaceChildren();
  refreshSummary();
  status.textContent = '';
}

function addRow(ctx, item, index) {
  const row = rows.insertRow();
  const thumb = document.createElement('canvas');
  thumb.width = thumb.height = 112;
  if (ctx) thumb.getContext('2d').drawImage(ctx.canvas,item.x-112,item.y-112,224,224,0,0,112,112);
  const preview=row.insertCell();
  if(ctx) preview.append(thumb);
  else preview.textContent="Manual";
  function field(type, label, value) {
    const input = document.createElement('input');
    input.type = type;
    input.required = true;
    input.placeholder = label;
    input.setAttribute('aria-label', label+' for row '+(index+1));
    input.value = value;
    row.insertCell().append(input);
    return input;
  }
  const name = field('text','Material name',item.name);
  name.setAttribute('list','catalog');
  if (!item.name && item.names?.length) {
    const choices = document.createElement('select');
    choices.setAttribute('aria-label','Suggested matches for row '+(index+1));
    choices.append(new Option('Choose a possible match…',''));
    for(const label of item.names) choices.append(new Option(label,label));
    choices.onchange=()=>{
      if (choices.value) {
        name.value=choices.value;
        update(true);
        choices.value='';
        choices.style.display='none';
        name.focus();
      }
    };
    name.parentElement.append(choices);
    name.addEventListener('input',()=>{choices.style.display=name.value.trim()?'none':'';});
  } else if (!item.name && item.id) {
    const note = document.createElement('small');
    note.textContent='Unlabeled icon · '+item.id;
    name.parentElement.append(note);
  }
  const qty = field('number','Count',item.count);
  qty.min = 0;
  qty.max = 999999999;
  qty.step = 1;
  const actions = row.insertCell();
  const state = document.createElement('span');
  const remove = document.createElement('button');
  remove.textContent='Remove';
  remove.className='remove';
  remove.onclick=()=>{
    row.remove();
    if (!rows.rows.length) reset();
    else refreshSummary();
  };
  actions.append(state,remove);
  function update() {
    row.dataset.edited='true';
    refreshSummary();
  }
  row.oninput=update;
  if (!ctx) row.dataset.edited='true';
  return row;
}
async function processFiles(files) {
  if (busy || !files.length) return;
  const image = files[0];
  if (files.length!==1 || !['image/jpeg','image/png'].includes(image.type)) {
    status.textContent='Choose one JPG or PNG at a time.';
    file.value='';
    return;
  }
  busy = true;
  file.value='';
  el('choose').disabled = true;
  status.textContent='Reading the inventory grid…';
  let bitmap;
  try {
    if (!model) {
      const response = await fetch('./model.json?v=3');
      if (!response.ok) throw new Error('Could not load model');
      model = prepare(await response.json());
      const list=el('catalog');
      for(const label of [...new Set(model.items.flatMap(i=>i.names))].sort()) {
        list.append(new Option(label,label));
      }
    }
    bitmap = await createImageBitmap(image);
    if (Math.abs(bitmap.width/bitmap.height-16/9)>.012 || bitmap.width<1280) {
      status.textContent='Use a full 16:9 screenshot, at least 1280 × 720. A 4K capture works best.';
      return;
    }
    const c = document.createElement('canvas');
    c.width=3840; c.height=2160;
    const ctx = c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(bitmap,0,0,c.width,c.height);
    const found = scan(ctx.getImageData(0,0,c.width,c.height).data,model);
    if (!found.some(r=>r.known && r.count)) {
      status.textContent='No supported materials found. Open Inventory → Enhancement Materials and capture the full screen at the default UI scale.';
      return;
    }
    rows.replaceChildren();
    found.forEach((item,i)=>addRow(ctx,item,i));
    status.textContent='Scan complete. Review the results below.';
    results.hidden=false;
    refreshSummary();
    results.scrollIntoView({block:'start'});
  } catch {
    status.textContent='Could not read the screenshot or recognition data. Reload and try a JPG or PNG.';
  } finally {
    if(rows.rows.length && !status.textContent.startsWith('Scan complete')) status.textContent+=' Previous inventory kept.';
    bitmap?.close();
    busy=false;
    el('choose').disabled=false;
  }
}

drop.onclick = e => { if (e.target!==file && !busy) file.click(); };
drop.onkeydown = e => {
  if (!busy && e.target===drop && ['Enter',' '].includes(e.key)) { e.preventDefault(); file.click(); }
};
file.onchange = () => processFiles(file.files);
window.ondragover = e => { e.preventDefault(); drop.classList.add('dragover'); };
window.ondragleave = e => { if (!e.relatedTarget) drop.classList.remove('dragover'); };
window.ondrop = e => {
  e.preventDefault();
  drop.classList.remove('dragover');
  processFiles(e.dataTransfer.files);
};
window.onpaste = e => {
  if (e.clipboardData.files.length) { e.preventDefault(); processFiles(e.clipboardData.files); }
};
el('reset').onclick = () => { reset(); el('choose').focus(); };
el('add').onclick = () => {
  addRow(null,{name:'',count:''},rows.rows.length);
  refreshSummary();
  rows.lastElementChild.querySelector('input').focus();
};
el('csv').onclick = () => {
  if(stockSnapshot().duplicates.size) {
    status.textContent='Remove duplicate entries before export.';
    rows.querySelector('.warn input').focus();
    return;
  }
  const lines = ['Material,Quantity'];
  for (const row of rows.rows) {
    const [name,qty] = row.querySelectorAll('input');
    if (!name.value.trim() || !qty.checkValidity()) {
      status.textContent = 'Complete highlighted entries before exporting.';
      (!name.value.trim()?name:qty).focus();
      return;
    }
    const value = name.value.trim().replace(/^[=+@-]/, m=>"'"+m).replaceAll('"','""');
    lines.push('"'+value+'",'+qty.valueAsNumber);
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
  a.download='silverlens-materials.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
