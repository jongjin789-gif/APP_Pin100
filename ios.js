const bridge=window.webkit?.messageHandlers?.pin100
const Phone={
 korean(data){
 const txt=new TextDecoder().decode(Uint8Array.from(atob(data),x=>x.charCodeAt(0)))
 const dec=new TextDecoder('euc-kr'),map=new Map()
 for(let a=129;a<=254;a++)for(let b=65;b<=254;b++){
 const ch=dec.decode(Uint8Array.of(a,b))
 if(ch.length===1&&ch!=='�')map.set(ch,String.fromCharCode(a,b))
 }
 let result=''
 for(let ch of txt){if(ch.charCodeAt(0)<128)result+=ch;else if(map.has(ch))result+=map.get(ch);else throw Error()}
 return btoa(result)
 },
 write(ext,data){
 if(bridge)return bridge.postMessage({ext,data})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(data),x=>x.charCodeAt(0))],{type:ext==='csv'?'text/csv':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 a.download='Pin100.'+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 },
 async scan(images,replace=false){
 let worker
 const values=[],colors=[]
 const timed=(job,ms)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('OCR timeout')),ms)
  job.then(resolve,reject).finally(()=>clearTimeout(timer))
 })
 try{
 const url=file=>new URL(file,location.href).href
 await loadDigits().catch(()=>{})
 try{
 const loading=Tesseract.createWorker('eng',1,{workerPath:url('worker.min.js'),workerBlobURL:false,langPath:url('./'),corePath:url('tesseract-core-lstm.wasm.js'),gzip:false,cacheMethod:'none'})
 try{worker=await timed(loading,12000)}catch(e){
  loading.then(w=>w.terminate()).catch(()=>{});throw e
 }
 await timed(worker.setParameters({tessedit_char_whitelist:'0123456789/',tessedit_pageseg_mode:'7'}),4000)
 }catch{worker?.terminate();worker=null;if(!digitWeights)throw Error()}
 for(const image of images){
  if($('scanBtn'))$('scanBtn').textContent=(values.length+1)+' / '+images.length+' 인식 중'
  if(!replace&&num(S.scores[values.length].v)){values.push('');colors.push('');continue}
  const row=prepareScore(image)
  colors.push(row?.color)
  if(!row){values.push('');continue}
  let ocr
  if(worker)try{ocr=(await timed(worker.recognize(row.source),5000)).data}catch{worker.terminate();worker=null}
  if(worker&&row.slash&&(!ocr||ocr.text.trim().length!==row.count||ocr.text.includes('/'))){
   try{
    const full=(await timed(worker.recognize(image),5000)).data
    const prefix=full.text.trim().split('/')[0]
    if(full.text.includes('/')&&num(prefix)&&prefix.length===row.count)ocr=full
   }catch{}
  }
  values.push(chooseScore(row,ocr)||boardRetry(image,row,ocr)||(!row.slash&&markerScore(image,ocr)||""))
  await new Promise(done=>setTimeout(done,0))
 }
 // All-black sheets are common. Only cross-check black ink when red is also present.
 const mixed=colors.includes('red')
 values.forEach((v,i)=>{
  if(!v||Array.isArray(v))return
  if((colors[i]==='red'&&+v<200)||(mixed&&colors[i]==='black'&&+v>=200)){
   values[i]=''
  }
 })
 scanned(values,replace)
 }catch{alert('사진을 읽을 수 없습니다. 영역을 확인하거나 직접 입력하세요.')}
 finally{
 busy=false
 if($('scanBtn')){$('scanBtn').textContent='빈칸만 자동 인식';$('scanBtn').disabled=false;$('rows').disabled=false}
 if(worker)await worker.terminate()
 }
 }}
if(!bridge&&location.protocol!=='file:'&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>toast('오프라인 사용 준비 완료')).catch(()=>toast('온라인으로 실행 중'))
}
