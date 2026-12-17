// MNIST digit classifier. The input is a centered 16px-high glyph in a 20px square.
let digitWeights,strokeWeights
// Independent gradient orientation classifier, 6x6 cells with 8 bins each.
function strokeCheck(values,digit){
 if(!strokeWeights)return 0
 const f=new Float32Array(288)
 for(let y=1;y<19;y++)for(let x=1;x<19;x++){
  const i=y*20+x,a=values[i+1]-values[i-1],b=values[i+20]-values[i-20]
  const bin=(Math.round(Math.atan2(b,a)*8/Math.PI)+8)%8
  f[(Math.floor((y-1)/3)*6+Math.floor((x-1)/3))*8+bin]+=Math.hypot(a,b)
 }
 const logits=strokeWeights.slice(2880)
 f.forEach((v,i)=>{if(v)for(let j=0;j<10;j++)logits[j]+=Math.sqrt(v)*strokeWeights[i*10+j]})
 return 1/logits.reduce((sum,x)=>sum+Math.exp(x-logits[digit]),0)
}
async function loadDigits(){
 if(!strokeWeights){
  try{
   const r=await fetch('strokes.bin')
   if(r.ok){const w=new Float32Array(await r.arrayBuffer());if(w.length===2890)strokeWeights=w}
  }catch{}
 }
 if(!digitWeights){
  const r=await fetch('digits.bin')
  if(!r.ok)throw Error()
  const weights=new Float32Array(await r.arrayBuffer())
  if(weights.length!==401*128+129*64+65*10)throw Error()
  digitWeights=weights
 }
}
function classifyDigit(values){
 let offset=0
 for(const n of [128,64,10]){
  let next=new Float32Array(n)
  for(let v of values){
   if(v)for(let j=0;j<n;j++)next[j]+=v*digitWeights[offset+j]
   offset+=n
  }
  for(let j=0;j<n;j++){
   next[j]+=digitWeights[offset++]
   if(n!==10)next[j]=Math.max(0,next[j])
  }
  values=next
 }
 const peak=Math.max(...values),probs=values.map(v=>Math.exp((v-peak)/1.6))
 const total=probs.reduce((a,b)=>a+b)
 return probs.map(p=>p/total)
}
function paper(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const g=c.getContext('2d')
 g.fillStyle='white';g.fillRect(0,0,w,h)
 return g
}
// Local background subtraction compensates for shadows without discarding faint pencil lines.
function locateInk(source,level=.24){
 const {width:w,height:h}=source,stride=w+1
 const data=source.getContext('2d').getImageData(0,0,w,h).data
 const integral=new Float64Array(stride*(h+1)),grey=new Float32Array(w*h)
 for(let y=0;y<h;y++){
  let row=0
  for(let x=0;x<w;x++){
   let i=y*w+x
   row+=grey[i]=Math.min(data[4*i+1],.299*data[4*i]+.587*data[4*i+1]+.114*data[4*i+2])
   integral[(y+1)*stride+x+1]=integral[y*stride+x+1]+row
  }
 }
 const diff=new Float32Array(w*h),hist=new Uint32Array(256)
 const r=Math.max(5,Math.round(Math.min(h,w)*.14))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let l=Math.max(0,x-r),t=Math.max(0,y-r)*stride,b=Math.min(h,y+r+1)*stride,right=Math.min(w,x+r+1)
  let mean=(integral[b+right]-integral[b+l]-integral[t+right]+integral[t+l])*stride/((b-t)*(right-l))
  hist[Math.round(diff[y*w+x]=Math.max(0,mean-grey[y*w+x]))]++
 }
 let peak=255,tail=0
 while(peak>0&&(tail+=hist[peak])<w*h*.006)peak--
 const ink=new Uint8Array(w*h),threshold=Math.max(5,peak*level)
 for(let i=0;i<ink.length;i++)ink[i]=+(diff[i]>=threshold)
 // Remove long rulings, then reject isolated specks by component size.
 // Detect slanted grid lines in a narrow band. Clear the margin only
 // when ink spans most of the edge, preserving short strokes of a leading 1.
 function trimEdge(vertical,reverse){
  const len=vertical?h:w,depth=vertical?w:h
  const idx=(i,j)=>{const k=reverse?depth-1-j:j;return vertical?i*w+k:k*w+i}
  const limit=Math.floor(depth*.105),radius=Math.max(1,Math.round(depth*.012))
  let end=-1
  for(let j=0;j<limit;j++){
   let hits=0
   for(let i=0;i<len;i++){
    for(let k=Math.max(0,j-radius);k<=j+radius;k++)if(ink[idx(i,k)]){hits++;break}
   }
   if(hits>len*(vertical ? .76 : .63))end=j
  }
  if(end>=0)for(let i=0;i<len;i++)for(let j=0;j<=end+radius;j++)ink[idx(i,j)]=0
 }
 for(const reverse of [false,true]){trimEdge(false,reverse);trimEdge(true,reverse)}
 const clean=new Uint8Array(w*h),stack=new Int32Array(w*h)
 for(let i=0;i<ink.length;i++){
  if(!ink[i])continue
  let end=1,top=h,bottom=0
  stack[0]=i;ink[i]=0
  for(let k=0;k<end;k++){
   const j=stack[k],x=j%w,y=Math.floor(j/w)
   top=Math.min(top,y);bottom=Math.max(bottom,y)
   for(let a=Math.max(0,x-1);a<=Math.min(w-1,x+1);a++)for(let b=y-1;b<=y+1;b++){
    let idx=b*w+a
    if(ink[idx]){stack[end++]=idx;ink[idx]=0}
   }
  }
  if(end>=Math.max(4,h*.16)&&bottom-top>=h*.065)for(let k=0;k<end;k++)clean[stack[k]]=1
 }
 const boxes=[]
 for(let x=0;x<w;x++){
  let t=h,b=-1
  for(let y=0;y<h;y++)if(clean[y*w+x]){t=Math.min(t,y);b=y}
  if(b<0)continue
  const prev=boxes.at(-1)
  if(prev&&x===prev.r){prev.r++;prev.t=Math.min(prev.t,t);prev.b=Math.max(prev.b,b+1)}
  else boxes.push({l:x,r:x+1,t,b:b+1})
 }
 const high=Math.max(...boxes.map(a=>a.b-a.t))
 return {data,boxes:boxes.filter(a=>a.b-a.t>=high*.32),clean,w,h}
}
function isSlash(a,{clean,w}){
 const width=a.r-a.l,height=a.b-a.t
 if(width<height*.18||width>height*1.1)return false
 let sx=0,sy=0,sxy=0,sxx=0,syy=0,n=0
 for(let y=a.t;y<a.b;y++)for(let x=a.l;x<a.r;x++)if(clean[y*w+x]){
  sx+=x;sy+=y;sxy+=x*y;sxx+=x*x;syy+=y*y;n++
 }
 const slope=(n*sxy-sx*sy)/(n*syy-sy*sy)
 const corr=(n*sxy-sx*sy)/Math.sqrt((n*sxx-sx*sx)*(n*syy-sy*sy))
 return slope<-.2&&corr<-.82
}
function readDigit(a,{clean,w}){
 const height=a.b-a.t,width=a.r-a.l
 const narrow=width/height<.19
 const dw=Math.min(16,Math.max(3,Math.round(width*16/height)))
 const values=new Float32Array(400),left=Math.floor((20-dw)/2)
 // Area sample, then evaluate two stroke widths for ballpoint and marker writing.
 for(let y=0;y<16;y++)for(let x=0;x<dw;x++){
  let count=0
  for(let v=0;v<5;v++)for(let u=0;u<5;u++){
   const j=a.t+Math.floor((y+(v+.5)/5)*height/16)
   const i=a.l+Math.floor((x+(u+.5)/5)*width/dw)
   count+=clean[j*w+i]
  }
  values[(y+2)*20+left+x]=count/25
 }
 const thick=values.map((v,i)=>Math.min(1,v+.63*((values[i-1]||0)+(values[i+1]||0)+(values[i-20]||0)+(values[i+20]||0))))
 const p=classifyDigit(values),q=classifyDigit(thick),scores=p.map((v,i)=>.4*v+.6*q[i])
 const confidence=Math.max(...scores)
 const digit=narrow?'1':String(scores.indexOf(confidence))
 return [digit,narrow ? .98 : confidence,strokeCheck(values,digit)]
}
function prepareScore(source,level){
 const ink=locateInk(source,level),{boxes,clean,w,h}=ink
 if(!boxes.length)return null
 const slash=[3,2,1].find(i=>boxes.length>=4&&i<boxes.length-1&&isSlash(boxes[i],ink))
 const digits=slash>0?boxes.slice(0,slash):boxes
 const l=digits[0].l,t=Math.min(...digits.map(a=>a.t))
 const width=digits.at(-1).r-l,height=Math.max(...digits.map(a=>a.b))-t
 const scale=Math.min(88/height,640/width)
 const bw=paper(w,h),pixels=bw.getImageData(0,0,w,h)
 for(let i=0;i<clean.length;i++)if(clean[i])pixels.data.fill(0,4*i,4*i+3)
 bw.putImageData(pixels,0,0)
 const g=paper(Math.ceil(width*scale)+32,Math.ceil(height*scale)+32)
 g.drawImage(bw.canvas,l,t,width,height,16,16,width*scale,height*scale)
 let guess='',confidence=1,stroke=1
 if(digitWeights&&digits.length<=3){
  for(const a of digits){
   const [digit,prob,check]=readDigit(a,ink)
   stroke=Math.min(stroke,check);guess+=digit;confidence=Math.min(confidence,prob)
  }
 }
 // Judge color on the raw score only. Ignore the handicap after the slash.
 let red=0,black=0
 for(let y=t;y<t+height;y++)for(let x=l;x<l+width;x++){
  if(!clean[y*w+x])continue
  const i=4*(y*w+x),r=ink.data[i],green=ink.data[i+1],b=ink.data[i+2]
  if(r-green>26&&r-b>12)red++
  else if(Math.max(r,green,b)-Math.min(r,green,b)<34&&green<150)black++
 }
 const color=red>15&&red>black*.55?'red':black>15?'black':''
 return {guess,confidence,stroke,source:g.canvas,count:digits.length,slash:slash>0,color}
}
// Use only complete three-digit scores confirmed by both recognizers.
function chooseScore(row,ocr){
 const text=(ocr?.text||'').trim().split('/')[0]
 // Do not fill a missing digit from OCR. Require two complete matching readings.
 if(row.count===3&&/^(?:[12]\d{2}|300)$/.test(row.guess)&&row.confidence>=.96&&row.stroke>=.94&&
    (!text||text===row.guess||(text.length<3&&row.guess.includes(text)&&ocr.confidence<50)))return row.guess
 if(row.count!==3||!num(text)||!/^([12]\d{2}|300)$/.test(text))return ''
 if(row.guess!==text||row.confidence<.85||ocr.confidence<70)return ''
 return text
}

// Retry blurred marker strokes at two narrower thresholds. Never use
// a partial score or decide a disagreement by picking a higher confidence.
function boardRetry(image,row,ocr){
 const text=(ocr?.text||'').trim().split('/')[0]
 const votes=new Set()
 if(row.count===3&&row.confidence>.85)votes.add(row.guess)
 let accepted=''
 for(const level of [.39,.54]){
  const alt=prepareScore(image,level)
  if(!alt||alt.count!==3||alt.slash!==row.slash)continue
  if(alt.confidence>.85)votes.add(alt.guess)
  if(alt.guess!==text&&text.length>=3)continue
  const result=chooseScore(alt,ocr)
  if(result)accepted=result
 }
 return votes.size===1&&votes.has(accepted)?accepted:''
}

// Projecting ink on the x axis joins slanted, overlapping marker digits.
// Keep a separate mask per connected stroke group instead.
function markerGroups(source,level){
 const {clean,w,h}=locateInk(source,level),groups=[]
 for(let i=0;i<clean.length;i++)if(clean[i]){
  const pixels=[i],a={l:w,r:0,t:h,b:0}
  clean[i]=0
  for(const j of pixels){
   const x=j%w,y=Math.floor(j/w)
   a.l=Math.min(a.l,x);a.r=Math.max(a.r,x+1)
   a.t=Math.min(a.t,y);a.b=Math.max(a.b,y+1)
   for(const k of [j-w,j+w,x?j-1:-1,x<w-1?j+1:-1]){
    if(clean[k]){clean[k]=0;pixels.push(k)}
   }
  }
  if(a.b-a.t<h*.15)continue
  if((a.l<w*.08||a.r>w*.92)&&a.r-a.l<w*.04)continue
  groups.push({a,pixels})
 }
 groups.sort((p,q)=>p.a.l-q.a.l)
 return {groups,w,h}
}
function markerDigits(source,level){
 const {groups,w,h}=markerGroups(source,level)
 if(groups.length===2){
  const wide=groups[1],{a,pixels}=wide,width=a.r-a.l
  if(width<1.12*(a.b-a.t)||width>2.1*(a.b-a.t))return
  const projection=new Int32Array(w)
  for(const j of pixels)projection[j%w]++
  let split=0,min=Infinity
  for(let x=Math.ceil(a.l+width*.37);x<a.l+width*.63;x++){
   const cost=projection[x]+Math.abs(x-a.l-width*.5)*.3
   if(cost<min){split=x;min=cost}
  }
  if(projection[split]>(a.b-a.t)*.23)return
  groups.pop()
  for(const side of [true,false]){
   const part=pixels.filter(j=>(j%w<split)===side)
   const box={l:w,r:0,t:h,b:0}
   for(const j of part){
    const x=j%w,y=Math.floor(j/w)
    box.l=Math.min(box.l,x);box.r=Math.max(box.r,x+1)
    box.t=Math.min(box.t,y);box.b=Math.max(box.b,y+1)
   }
   groups.push({a:box,pixels:part})
  }
 }
 if(groups.length!==3)return
 // A cropped outer digit can look like a different number.
 if(groups.some(({a})=>a.l<2||a.r>w-2||a.t<2||a.b>h-2))return
 const heights=groups.map(({a})=>a.b-a.t)
 if(Math.min(...heights)<Math.max(...heights)*.55)return
 return groups.map(({a,pixels})=>{
  const clean=new Uint8Array(w*h)
  for(const j of pixels)clean[j]=1
  return readDigit(a,{clean,w})
 })
}
function markerScore(image,ocr){
 if(!digitWeights||!strokeWeights)return ''
 let candidate='',votes=0,consistent=0
 for(const level of [.24,.31,.38,.44]){
  const digits=markerDigits(image,level)
  if(!digits||digits.some(([,p,q])=>p<.7||q<.8))continue
  const score=digits.map(d=>d[0]).join('')
  if(candidate&&candidate!==score)return ''
  candidate=score
  if(digits.every(([,p,q])=>p>=.95&&q>=.8))consistent++
  if(digits.every(([,p,q])=>q>=.9))votes++
 }
 const text=ocr?.text.trim()||''
 if(text.includes('/')||(/^\d{3}$/.test(text)&&text!==candidate&&ocr.confidence>=60&&(consistent<4||ocr.confidence>=90)))return ''
 return votes>=2&&/^([12]\d\d|300)$/.test(candidate)?candidate:''
}
