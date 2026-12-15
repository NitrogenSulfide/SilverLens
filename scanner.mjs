// Fixed signed projection of 12×12 colour samples into a compact similarity fingerprint.
const dims = 256;
const projection = new Int8Array(dims * 432);
let seed = 123456789;
for (let i=0; i<projection.length; i++) {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
  projection[i] = seed < 0 ? -1 : 1;
}

export function project(blocks) {
  const f = Float64Array.from(blocks);
  // Remove the average and vertical tint gradient from each channel.
  for (let ch=0; ch<3; ch++) {
    let sum=0, slope=0;
    for (let i=ch; i<f.length; i+=3) {
      sum+=f[i];
      slope+=f[i]*(Math.floor(i/36)-5.5);
    }
    for (let i=ch; i<f.length; i+=3) {
      f[i]-=sum/144 + slope*(Math.floor(i/36)-5.5)/1716;
    }
  }
  const result=new Float64Array(dims);
  for (let j=0; j<dims; j++) {
    let score=0;
    for (let i=0; i<f.length; i++) score+=f[i]*projection[j*432+i];
    result[j]=score;
  }
  const scale=500/(Math.hypot(...result)||1);
  return Int8Array.from(result,v=>Math.max(-127,Math.min(127,Math.round(v*scale))));
}

export function fingerprint(data,x,y) {
  const blocks=[];
  for(let by=y-96; by<y+96; by+=16) for(let bx=x-96; bx<x+96; bx+=16) {
    let r=0,g=0,b=0;
    for(let j=by; j<by+16; j++) for(let i=bx; i<bx+16; i++) {
      const p=(j*3840+i)*4;
      r+=data[p]; g+=data[p+1]; b+=data[p+2];
    }
    blocks.push((r+g+b)/768,(r-g)/256,(b-g)/256);
  }
  return project(blocks);
}

export function prepare(model) {
  for(const item of model.items) {
    item.vector=Int8Array.from(atob(item.hash), c=>c.charCodeAt(0));
    item.norm=Math.hypot(...item.vector)||1;
  }
  return model;
}

export function identify(f,items) {
  const norm=Math.hypot(...f)||1;
  let first=-1, second=-1, winner, runner;
  for(const item of items) {
    let dot=0;
    for(let i=0;i<dims;i++) dot+=f[i]*item.vector[i];
    const score=dot/(norm*item.norm);
    if(score>first) {
      second=first; runner=winner; first=score; winner=item;
    } else if(score>second) {second=score; runner=item;}
  }
  const known=first>=.63 && (first>=.81 || first-second>.13);
  const close=first-second<=.014;
  const names=known ? [...new Set([...winner.names,...(close ? runner.names : [])])] : [];
  const name=names.length===1 && !close ? names[0] : '';
  return {name,known,names,score:first,gap:first-second,id:known?winner.id:''};
}

// Segment the white number strip into glyphs, normalized to a 14 × 20 binary mask.
export function glyphs(data, x, y) {
  const lit = (i,j) => {
    const p = ((y+j)*3840 + x+i)*4;
    return Math.min(data[p],data[p+1],data[p+2]) > 145;
  };
  let start, top, bottom;
  const digits = [];
  for (let i = -106; i <= 107; i++) {
    let any = false;
    for (let j = -19; j <= 19; j++) {
      if (i===107 || !lit(i,j)) continue;
      if (start == null) { start=i; top=bottom=j; }
      any = true;
      top = Math.min(j,top);
      bottom = Math.max(j,bottom);
    }
    if (any || start == null) continue;
    const w=i-start, h=bottom-top+1;
    if (w >= 6 && h >= 23) {
      let mask = '';
      for (let v=0; v<20; v++) for (let u=0; u<14; u++) {
        mask += +lit(start+Math.floor((u+.5)*w/14),top+Math.floor((v+.5)*h/20));
      }
      digits.push({mask,w,h,mid:(i+start-1)/2});
    }
    start = null;
  }
  return digits;
}

function readCount(digits, alphabet) {
  let text = '';
  if (!digits.length || Math.abs(digits[0].mid + digits.at(-1).mid)>12) return '';
  for (const {mask,w,h} of digits) {
    if (w>32 || h<27) return '';
    const scores = alphabet.map(({char,shape})=>{
      let d=0;
      for (let i=0; i<mask.length; i++) if (mask[i]!==shape[i]) d++;
      return {char,d};
    }).sort((a,b)=>a.d-b.d);
    if (scores[0].d > 64 || scores[1].d - scores[0].d < 8) return '';
    text += scores[0].char;
  }
  return /^[1-9]\d*$/.test(text) ? text : '';
}

export function scan(data, {items,alphabet}) {
  const rows=[];
  for (let row=0; row<5; row++) for (let col=0; col<9; col++) {
    const x=229+288*col, y=383+330*row;
    const match=identify(fingerprint(data,x,y),items);
    const digits=glyphs(data,x,y+148);
    if (!match.known && (!digits.length || Math.abs(digits[0].mid+digits.at(-1).mid)>12)) continue;
    rows.push({x,y,...match,count:readCount(digits,alphabet)});
  }
  return rows;
}
