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
 async scan(data){
 const images=data.split(',')
 if(bridge)return bridge.postMessage({images})
 let worker
 try{
 const url=file=>new URL(file,location.href).href
 worker=await Tesseract.createWorker('eng',1,{workerPath:url('worker.min.js'),workerBlobURL:false,langPath:url('./'),corePath:url('tesseract-core-lstm.wasm.js'),gzip:false,cacheMethod:'none',errorHandler:()=>{if(busy){busy=false;alert('인식 실패. 직접 입력해 주세요.')}}})
 await worker.setParameters({tessedit_char_whitelist:'0123456789/',tessedit_pageseg_mode:'7'})
 const values=[]
 for(let image of images){if(!busy)return
 const r=await worker.recognize('data:image/png;base64,'+image);values.push(r.data.text)}
 scanned(values)
 }catch(e){if(busy){busy=false;alert('사진을 읽지 못했습니다. 직접 입력해 주세요.')}}
 finally{if(worker)await worker.terminate()}
 }}
if(!bridge&&location.protocol!=='file:'&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>toast('오프라인 사용 준비 완료')).catch(()=>toast('온라인으로 실행 중'))
}
