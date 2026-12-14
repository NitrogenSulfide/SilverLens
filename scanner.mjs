/* Coordinates refer to the fixed 16:9 inventory layout, scaled to 3840 × 2160. */
export function fingerprint(data, x, y) {
  const f = [];
  // Average colour differences and brightness in small blocks, avoiding selection borders.
  for (let by = y - 96; by < y + 96; by += 24) {
    for (let bx = x - 96; bx < x + 96; bx += 24) {
      let r = 0, g = 0, b = 0;
      for (let j = by; j < by + 24; j += 2) {
        for (let i = bx; i < bx + 24; i += 2) {
          const p = (3840 * j + i) * 4;
          r += data[p]; g += data[p + 1]; b += data[p + 2];
        }
      }
      f.push(Math.round((r-g)/144), Math.round((b-g)/144), Math.round((r+g+b)/1728));
    }
  }
  return f;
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
    const f=fingerprint(data,x,y);
    const hits=items.map(item=>({
      name:item.name,
      error:item.vector.reduce((s,v,i)=>s+Math.abs(v-f[i]),0)/f.length
    })).sort((a,b)=>a.error-b.error);
    const digits=glyphs(data,x,y+148);
    const known=hits[0].error < 6.8 && hits[1].error-hits[0].error > 1.4;
    if (!known && (!digits.length || Math.abs(digits[0].mid+digits.at(-1).mid)>12)) continue;
    const name=known ? hits[0].name : '';
    rows.push({x,y,name,count:readCount(digits,alphabet),known});
  }
  return rows;
}


