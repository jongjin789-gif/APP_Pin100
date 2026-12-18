const $=id=>document.getElementById(id),root=document.querySelector('main'),d=document.querySelector('dialog'),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),B=(txt,act,c='')=>'<button class="'+c+'" onclick="'+act+'">'+txt+'</button>',num=x=>/^\d{1,3}$/.test(x)&&+x<=300,empty=x=>'<div class=empty>'+x+'</div>',range=n=>Array.from({length:n},(_,i)=>i),blank=()=>range(10).map(()=>[]),copy=x=>JSON.parse(JSON.stringify(x))
let S=JSON.parse(localStorage.pin||'null')||{people:[],n:7,sort:1,groups:[],buy:[],reg:[],f:blank(),at:0,target:'',scores:[],rect:[0,0,1,1],rows:4},page=0,q='',chosen=new Set(),timer
function save(){try{localStorage.pin=JSON.stringify(S)}catch(e){alert('저장 공간을 확인하세요')}}
function toast(t){$('toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',2000)}
function pop(html){d.classList.remove('memberBox');d.innerHTML=html+'<section>'+B('닫기','d.close()')+'</section>';if(!d.open)d.showModal()}
// One history entry per feature or nested editor, plus one while a custom keypad is open.
// Chrome handles native dialogs and the system keyboard before browser navigation.
const inFeature=()=>history.state?.pinView
let returning=false
function remember(layer,replace=false){
 history[replace?'replaceState':'pushState']({pinView:layer,screen:page},'')
}
function overlay(){
 return !!($('pad')||$('rawPad')||(d.open&&!window.CloseWatcher))
}
function syncLayer(){
 if(!page||returning)return
 if(overlay()&&inFeature()==='feature')remember('overlay')
 else if(!overlay()&&inFeature()==='overlay'){
  returning=true
  history.back()
 }
}
new MutationObserver(syncLayer).observe(root,{childList:true,subtree:true})
new MutationObserver(syncLayer).observe(d,{attributes:true,attributeFilter:['open']})
function go(i,fromHistory=false){
 const from=page
 if(!fromHistory&&((from===7&&i===5)||(from===5&&i===1))){
  history.back()
  return
 }
 deleteSet.clear();closeRaw();swap=null;page=i;d.close();draw();scrollTo(0,0)
 if(!i||fromHistory)return
 if(!from||i===5||i===7)remember('feature')
 else if(inFeature()==='feature')remember('feature',true)
}
function back(){
 if(d.open)return d.close()
 if($('rawPad'))return closeRaw()
 if($('pad'))return closePad()
 if(!page||returning)return
 if(page===6)return go(1)
 history.back()
}
window.addEventListener('popstate',()=>{
 if(returning&&inFeature()==='feature'){
  returning=false
  remember('feature',true)
  syncLayer()
  return
 }
 returning=false
 if(inFeature()==='feature'){
  if(d.open||$('rawPad')||$('pad')){
   if(page!==history.state.screen)remember('feature')
   back()
  }else if(page!==history.state.screen)goFromHistory()
 }else if(inFeature()==='overlay'){
  // Forward navigation cannot restore a dismissed editor or an unsaved form.
  if(!page)goFromHistory()
  syncLayer()
 }else if(page){
  if(d.open||$('rawPad')||$('pad')){
   remember('feature')
   back()
  }else go(0)
 }
})
function goFromHistory(){
 let i=history.state.screen
 if(i===6&&!S.groups.length)i=1
 if(![1,2,3,4,5,6,7].includes(i))i=1
 go(i,true)
}
function draw(){root.classList.toggle('home',page===0);save();[home,team,photo,lotto,bowl,edit,result,files][page]()}
function head(name,more=''){return '<header>'+B('←','back()')+'<span class=grow>'+name+'</span>'+more+'</header>'}
function pick(type,fn,camera=false){let f=$('file');f.value='';f.accept=type;if(camera)f.setAttribute('capture','environment');else f.removeAttribute('capture');f.onchange=async()=>{if(f.files[0])try{await fn(f.files[0])}catch(e){alert('파일을 확인하세요. '+e.message)}};f.click()}
function db(key,v){return new Promise((ok,no)=>{let a=indexedDB.open('pin',1);a.onupgradeneeded=()=>a.result.createObjectStore('imgs');a.onerror=no;a.onsuccess=()=>{let tx=a.result.transaction('imgs','readwrite'),st=tx.objectStore('imgs'),r=v===undefined?st.get(key):v===null?st.delete(key):st.put(v,key);tx.oncomplete=()=>{ok(r.result);a.result.close()};tx.onabort=no}})}
async function home(){
let links=[['팀 매칭','참석자 선택과 팀별 핸디 배정','M9 15a5 5 0 1 0 0-10 5 5 0 1 0 0 10M1 27q0-10 8-10t8 10M19 6a5 5 0 0 1 0 10M21 18q7 0 7 9'],['정기전 합산','점수판 사진에서 원점수 합산','M2 9h7l3-5h6l3 5h7v17H2Z M15 12a5 5 0 1 0 .01 0'],['볼링 로또','구매한 점수와 등록한 점수 비교','M2 5H28V11a4 4 0 0 0 0 8V25H2V19a4 4 0 0 0 0-8ZM18 6v18'],['끝자리 맞추기','9·10프레임 투구 조합 찾기','M15 2a13 13 0 1 0 .01 0M15 8a7 7 0 1 0 .01 0M15 14v2']]
root.innerHTML='<div id=brand><img src="pin100.png" alt="TEAM PIN 100 BOWLING CLUB"></div><div class=clubtitle><b>핀백도파민</b><span>v1.3.8</span></div>'+links.map(([t,m,p],i)=>B('<svg viewBox="0 0 30 30"><path fill="none" stroke="#092858" stroke-width="2.4" stroke-linecap="round" d="'+p+'"/></svg><span class=grow>'+t+'<small>'+m+'</small></span><span class=arrow>›</span>','go('+(i===0&&S.groups.length?6:i+1)+')','menu')).join('')+'<footer class=credit><small>TEAM PIN 100 · SINCE 2023</small><b>개발자 PJJ</b></footer>'
}
const hdOf=p=>Number(p.h||0)
const effective=p=>Number(p.a)+hdOf(p)
const scoreText=p=>(p.a===''?'—':p.a)+'(+'+hdOf(p)+')'
const people=()=>S.people.filter(p=>p.on),sum=g=>g.reduce((t,p)=>t+effective(p),0),avg=g=>sum(g)/g.length
function team(){if(Math.abs(S.sort)===4){S.checkedLast=true;S.sort=1;save()}root.innerHTML='<div class=fixed>'+head('팀 매칭',B('편집','go(5)'))+'<input type=search placeholder="이름 검색" value="'+esc(q)+'" oninput="q=this.value;renderAttendees()"><section class=compact><b id=count></b>'+B('전체 선택','setAttendance(true)')+B('전체 해제','setAttendance(false)')+'</section><section>팀 수'+B('−','change(S.n-1)')+'<input id=n inputmode=numeric style="text-align:center" onchange="change(+this.value)" value="'+S.n+'">'+B('＋','change(S.n+1)')+B('배치','place()','navy')+'</section>'+(S.groups.length?B('저장된 배치 보기 ›','go(6)'):'')+'<table class=att><tr>'+['선택','이름','에버','핸디','구분'].map((x,k)=>{let i=[0,1,2,5,3][k];return '<th class="'+((i?Math.abs(S.sort)===i:S.checkedLast)?'on':'')+'" onclick="sortBy('+i+')">'+x+(i===0?(S.checkedLast?' 켬':' 끔'):Math.abs(S.sort)===i?(S.sort>0?' ▲':' ▼'):' ↕')+'</th>'}).join('')+'</tr></table></div><div id=list></div>';renderAttendees()}
function change(n){S.n=Number.isInteger(n)?Math.max(1,Math.min(n,Math.max(100,S.people.length))):1;$('n').value=S.n;save()}
function sortBy(i){
 if(i===0)S.checkedLast=!S.checkedLast
 else S.sort=Math.abs(S.sort)===i?-S.sort:(i===2?-2:i)
 S.people.forEach(p=>delete p.checkedOrder)
 save();team()
}
function toggleAttendance(i){
 const p=S.people[i],top=scrollY
 p.on=!p.on
 if(p.on&&S.checkedLast)p.checkedOrder=1+S.people.reduce((m,x)=>Math.max(m,x.checkedOrder||0),0)
 else delete p.checkedOrder
 save();renderAttendees();scrollTo(0,top)
}
function setAttendance(on){if(!on&&S.groups.length&&!confirm('체크와 저장된 팀 배치를 해제할까요?'))return;S.people.forEach(p=>{p.on=on;delete p.checkedOrder});if(!on){S.groups=[];prev=null};draw()}
function renderAttendees(){let a=S.people.map((p,i)=>({...p,i})).filter(p=>p.name.includes(q)),z=Math.abs(S.sort)
a.sort((x,y)=>{
 if(S.checkedLast){
  let group=Number(!!x.on)-Number(!!y.on)
  if(group)return group
  if(x.on&&x.checkedOrder!==y.checkedOrder)return (x.checkedOrder||0)-(y.checkedOrder||0)
 }
 const name=x.name.localeCompare(y.name,'ko')
 if(z===2&&(x.a==='')!==(y.a===''))return x.a===''?1:-1
 return Math.sign(S.sort)*(z===5?hdOf(x)-hdOf(y):z===2?x.a-y.a:z===3?x.kind.localeCompare(y.kind,'ko'):name)||name
})
$('count').innerText='선택 '+people().length+' / '+S.people.length+'명'
$('list').innerHTML=a.length?'<table class=att>'+a.map(p=>'<tr onclick="toggleAttendance('+p.i+')"><td><input type=checkbox '+(p.on?'checked':'')+'><td>'+esc(p.name)+'<td>'+(p.a===''?'—':p.a)+'<td class=hd>+'+hdOf(p)+'<td><small>'+p.kind+'</small></tr>').join('')+'</table>':empty(q?'검색 결과가 없습니다':'편집에서 회원을 추가하거나<br>엑셀·CSV 명단을 가져오세요.')}
const deleteSet=new Set()
function edit(){
 root.innerHTML='<div class=fixed>'+head('회원 편집',B('완료','back()'))+
 '<section>'+B('＋ 회원','member(-1,0)','navy')+B('＋ 게스트','member(-1,1)')+B('엑셀 · CSV','go(7)')+'</section>'+
 '<section class=compact>'+B('전체 선택','markMembers(true)')+B('전체 해제','markMembers(false)')+
 '<button class=red id=removeBatch onclick="removeMembers()"></button></section></div>'+
 (S.people.length?'<table id=roster><tr><th>선택<th>소속<th>이름<th>에버<th>핸디<th>관리</tr>'+
 S.people.map((p,i)=>'<tr onclick="toggleMember('+i+')"><td><input type=checkbox aria-label="'+esc(p.name)+' 삭제 선택"><td>'+p.kind+'<td>'+esc(p.name)+(p.sex?' · '+p.sex:'')+'<td>'+(p.a===''?'—':p.a)+'<td class=hd>+'+hdOf(p)+'<td>'+B('수정','event.stopPropagation();member('+i+')')+'</tr>').join('')+'</table>':empty('등록된 회원이 없습니다.'))
 refreshMarks()
}
function refreshMarks(){
 document.querySelectorAll('#roster input').forEach((box,i)=>{
 box.checked=deleteSet.has(i)
 box.closest('tr').style.background=box.checked?'#fff0b5':''
 })
 $('removeBatch').disabled=!deleteSet.size
 $('removeBatch').textContent='선택 삭제 ('+deleteSet.size+')'
}
function markMembers(on){
 deleteSet.clear()
 if(on)S.people.forEach((p,i)=>deleteSet.add(i))
 refreshMarks()
}
function toggleMember(i){
 if(deleteSet.has(i))deleteSet.delete(i);else deleteSet.add(i)
 refreshMarks()
}
function removeMembers(){
 const names=S.people.filter((p,i)=>deleteSet.has(i)).map(p=>p.name)
 if(!names.length)return
 if(!confirm('선택한 '+names.length+'명을 명단에서 삭제할까요?\n\n'+names.join(', ')+'\n\n삭제 후에는 되돌릴 수 없습니다. 기존 팀 배치 기록은 유지됩니다.'))return
 S.people=S.people.filter((p,i)=>!deleteSet.has(i))
 deleteSet.clear();draw();toast(names.length+'명 삭제 완료')
}
function member(i,k){let p=S.people[i]||{name:'',a:'',kind:k?'게스트':'회원'}
d.classList.add('memberBox')
d.innerHTML='<div class=memberFields><h3>참가자 '+(i<0?'등록':'수정')+'</h3>'+
 '<label class=full>이름<input id=nm autofocus placeholder="이름" maxlength=40></label>'+
 '<label>소속<select id=kind><option>회원<option>게스트</select></label>'+
 '<label>성별<select id=sex><option value="">미지정</option><option>남</option><option>여</option></select></label>'+
 '<label>에버리지<input id=av inputmode=decimal placeholder="선택"></label>'+
 '<label>개인 핸디<input id=hand inputmode=numeric placeholder="빈칸은 0점"></label></div>'+
 '<div class=memberActions>'+B('닫기','d.close()')+B('저장','put('+i+')','navy')+'</div>'
$('kind').value=p.kind;$('nm').value=p.name;$('av').value=p.a;$('sex').value=p.sex||'';$('hand').value=p.h??''
fitMember()
d.showModal()
$('nm').focus({preventScroll:true})
// Request the keyboard only during the opening tap, never on viewport changes.
navigator.virtualKeyboard?.show?.()

}
function fitMember(){
 if(!d.classList.contains('memberBox'))return
 const v=window.visualViewport
 d.style.setProperty('--visibleHeight',(v?.height??innerHeight)+'px')
 d.style.setProperty('--visibleTop',(v?.offsetTop??0)+'px')
 const el=document.activeElement
 if(!d.open||!el?.closest('.memberFields'))return
 const fields=d.querySelector('.memberFields')
 const box=fields.getBoundingClientRect(),r=el.getBoundingClientRect()
 if(r.bottom>box.bottom)fields.scrollTop+=r.bottom-box.bottom
 else if(r.top<box.top)fields.scrollTop-=box.top-r.top
}
window.visualViewport?.addEventListener('resize',fitMember)
window.visualViewport?.addEventListener('scroll',fitMember)
function valid(a){return a===''||/^\d{1,3}(\.\d+)?$/.test(a)&&+a<=300}
function put(i){let name=$('nm').value.trim(),a=$('av').value.trim()
if(!name||/^[=+@-]/.test(name)||S.people.some((p,j)=>i!=j&&p.name===name)||!valid(a))return alert('이름 중복·공란 또는 에버리지(0~300)를 확인하세요.')
const h=$('hand').value.trim()
if(h&&!num(h))return alert('개인 핸디는 0~300 사이 정수로 입력하세요.')
S.people[i<0?S.people.length:i]={...S.people[i],sex:$('sex').value,h:h===''?'':+h,name,a:a===''?'':+a,kind:$('kind').value,on:S.people[i]?.on||false};d.close();draw()}
function shuffle(a){for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
let compare=false,prev=null,swap=null
function place(retry=false){
let players=copy(retry?S.groups.flat():people()),n=retry?S.groups.length:S.n
if(n>players.length||!n)return alert('참석자를 팀 수 이상 선택하세요.')
for(let p of players)if(p.a===''){let v=prompt(p.name+' 님의 배치용 에버리지 (0~300)','150');if(v===null)return;if(!v||!valid(v))return alert('에버리지를 확인하세요');p.a=+v}
// Freeze each handicap so saved results and reshuffles retain the original values.
players.forEach(p=>p.h=hdOf(p))
players.sort((a,b)=>effective(b)-effective(a))
let best=Infinity,found
for(let t=0;t<Math.min(3500,Math.ceil(150000/players.length));t++){
 let g=range(n).map(()=>[])
 for(let i=0;i<players.length;i+=n){
 let order=shuffle(range(n))
 if(i&&t%3)order.sort((x,y)=>sum(g[x])-sum(g[y])+(Math.random()-.5)*10)
 let chunk=players.slice(i,i+n)
 if(i&&chunk.length<n&&t%3)order.reverse()
 chunk.forEach((p,k)=>g[order[k]].push(p))
 }
 let means=g.map(avg),loss=Math.max(...means)-Math.min(...means)
 if(loss<best){best=loss;found=g}
}
let mix=shuffle(found)
if(n>1&&S.groups[0]?.[0]?.name===mix[0][0].name)mix.push(mix.shift())
swap=null;prev=S.groups;S.groups=mix;compare=false;go(6)}
function teamBonus(a,max){
let teamH=Math.round(Number((max-sum(a)).toFixed(10))),personal=a.reduce((t,p)=>t+hdOf(p),0)
return teamH+'(+'+personal+' → 총 '+(teamH+personal)+')'
}
function result(){
let g=S.groups,max=Math.max(...g.map(sum)),fmt=x=>+x.toFixed(2)
root.innerHTML='<div class=fixed>'+head('팀 매칭',B('공유 이미지','teamPicture()','navy'))+'<div class=r><b>'+g.flat().length+'명 · '+g.length+'팀</b>'+(prev?.length?B('이전 배치','restore()'):'')+B('다시 배치','place(true)','navy')+'</div><section>'+B('팀별 명단','compare=false;result()',compare?'':'sel')+B('전체 비교','compare=true;result()',compare?'sel':'')+'</section></div>'+(compare?'<table><tr><th>팀<th>인원<th>보정합<th>평균<th>핸디</tr>':'<div class=grid>')+g.map((a,i)=>{
let hd=teamBonus(a,max),v=avg(a).toFixed(1),t=fmt(sum(a))
return compare?'<tr><td>'+(i+1)+'팀<td>'+a.length+'명<td>'+t+'<td>'+v+'<td class=red>'+hd+'</tr>':'<div class=card><div class="r sel">'+(i+1)+'팀<small>'+a.length+'명</small></div><div class=bonus>핸디 '+hd+'</div>'+a.map((p,j)=>'<div onclick="switchPlayer('+i+','+j+')" class="r '+(swap?.[0]===i&&swap?.[1]===j?'sel':'')+'">'+esc(p.name)+'<b>'+scoreText(p)+'</b></div>').join('')+'<div class=r style="background:#eff3fa"><small>보정합 '+t+'</small><small>평균 '+v+'</small></div></div>'
}).join('')+(compare?'</table><p>최고 합계 '+fmt(max)+'점에 맞춰 핸디를 더합니다.</p>':'</div>')+'<footer>팀 핸디는 보정합 차이를 반올림합니다.<br>총 핸디에는 팀 핸디와 개인 핸디 합계가 포함됩니다.<br>보정합과 평균에는 개인 핸디가 포함됩니다.<br>선수 두 명을 차례로 눌러 교체하세요.<br>← 참석자 변경 후 배치를 누르면 새 명단을 반영합니다.</footer>'}
function switchPlayer(i,j){
let g=S.groups
if(!swap){swap=[i,j];result();return toast('교체할 다른 팀 선수를 누르세요')}
let [x,y]=swap;swap=null
if(x!==i){
if((j===0)!==(y===0)){result();return alert('상위 선수는 각 팀 첫 번째 선수끼리만 교체할 수 있습니다.')}
if(confirm(g[i][j].name+' ↔ '+g[x][y].name+' 교체할까요?')){
prev=copy(g);[g[x][y],g[i][j]]=[g[i][j],g[x][y]];g.forEach(a=>a.sort((a,b)=>effective(b)-effective(a)));save()}}
result()}
function restore(){swap=null;S.groups=prev;prev=null;draw()}
const cols=['구분','이름','에버리지','개인핸디','성별']
function files(){root.innerHTML=head('명단 파일',B('?','help()'))+'<p>A 구분 · B 이름 · C 에버리지 · D 개인핸디 · E 성별(선택)<br>기존 3열 양식도 가능합니다. 동명이인은 이름 뒤에 A, B 등을 붙여 주세요.</p>'+B('XLSX · CSV 가져오기','pick(\x27\x27,readFile)','navy')+'<h3>현재 명단 내보내기</h3>'+formats(false)+'<h3>빈 양식 저장</h3>'+formats(true)+'<div id=preview></div>'}
function formats(t){return '<section>'+['XLSX','CSV','CP949 CSV'].map((x,i)=>B(x,'output('+i+','+t+')')).join('')+'</section>'}
function help(){pop('<h3>첫 시트 양식</h3><table><tr><th>구분<th>이름<th>에버리지<th>개인핸디<th>성별<tr><td>회원<td>김철수A<td>215<td><td>남<tr><td>게스트<td>이영희<td>170<td>10<td>여</table><p>기존 3열도 지원합니다. D열에 성별 또는 핸디만 넣어도 됩니다. 남·여 또는 남성·여성으로 입력하세요. 성별은 선택 사항으로 점수에 영향을 주지 않습니다.</p><p>추가 및 업데이트 시 빈 점수와 핸디는 유지됩니다. 핸디를 지우려면 0을 입력하세요.</p>')}
function output(i,t){
let ws=XLSX.utils.aoa_to_sheet([cols,...(t?[]:S.people.map(p=>[p.kind,p.name,p.a,p.h??'',p.sex||'']))]),wb=XLSX.utils.book_new();ws['!cols']=[{wch:14},{wch:26},{wch:16},{wch:10},{wch:16}];XLSX.utils.book_append_sheet(wb,ws,'핀백')
let data=XLSX.write(wb,{bookType:i?'csv':'xlsx',type:'base64'})
if(i===2){try{data=Phone.korean(data)}catch{return alert('CP949로 변환할 수 없습니다. UTF-8 CSV를 선택하세요.')}}
Phone.write(i?'csv':'xlsx',data)}
let incoming
async function readFile(f){
$('preview').innerHTML=''
if(f.size>8000000)throw Error('8MB 이하만 지원합니다.')
let bytes=new Uint8Array(await f.arrayBuffer()),wb
if(bytes[0]==80&&bytes[1]==75)wb=XLSX.read(bytes,{type:'array'})
else{
let s;try{s=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{s=new TextDecoder('euc-kr').decode(bytes)}
wb=XLSX.read(s,{type:'string',raw:true,FS:','})}
let rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''})
const hdr=(rows[0]||[]).map(v=>String(v).replace(/\s/g,''))
if(!['구분','소속'].includes(hdr[0])||hdr[1]!=='이름'||!['에버리지','에버','점수','평균'].includes(hdr[2]))throw Error('첫 행은 구분, 이름, 에버리지 순서입니다.')
const extras=hdr.slice(3).map(v=>v==='성별'?'sex':['개인핸디','핸디','핸디캡','개인핸디캡'].includes(v)?'h':['성별/핸디','핸디/성별','성별또는핸디'].includes(v)?'either':'')
if(extras.some((k,i)=>k&&extras.indexOf(k)!==i)||extras.includes('either')&&extras.filter(Boolean).length>1)throw Error('성별과 핸디 열 제목을 확인하세요.')
let m=new Map(),errors=[]
rows.slice(1).forEach((row,i)=>{
let [kind,name,a]=range(3).map(j=>String(row[j]??'').trim());if(!kind&&!name&&!a)return
let sex='',h=''
extras.forEach((k,j)=>{
 let v=String(row[j+3]??'').trim()
 if(!k||!v)return
 if(k==='sex'||k==='either'&&!/^\+?\d+$/.test(v))sex=v.replace(/^([남여])성$/,'$1')
 else h=v.replace(/^\+/,'')
})
if(!['회원','게스트'].includes(kind)||!name||m.has(name)||!valid(a)||/^[=+@-]/.test(name)||!['','남','여'].includes(sex)||h!==''&&!num(h))errors.push((i+2)+'행 '+name+' (구분·이름·중복·점수·성별·핸디 확인)')
else m.set(name,{name,kind,sex,h:h===''?'':+h,a:a===''?'':Number(a),on:false})})
if(errors.length||!m.size)throw Error(errors.join('\n')||'회원 없음')
incoming=m;let old=new Map(S.people.map(p=>[p.name,p])),added=[],changed=[],missing=S.people.filter(p=>!m.has(p.name)).map(p=>p.name)
for(let p of m.values()){
 let x=old.get(p.name)
 if(!x)added.push(p.name)
 else {let y=updated(x,p)
 if(x.kind!==y.kind||x.a!==y.a||(x.sex||'')!==y.sex||(x.h??'')!==y.h)changed.push(p.name+' '+x.kind+' '+(x.sex||'')+scoreText(x)+' → '+y.kind+' '+y.sex+scoreText(y))}
}
$('preview').innerHTML='<h3>가져올 명단 '+m.size+'명</h3>'+[added,changed,missing].map((v,i)=>'<details><summary>'+['신규','변경','파일에 없는 기존 회원'][i]+' '+v.length+'명</summary>'+esc(v.join(', '))+'</details>').join('')+'<p>전체 교체 시 파일에 없는 회원과 이전 배치가 삭제됩니다. 파일의 공란도 반영하며 핸디가 없으면 0점입니다.</p><section>'+['전체 교체','추가 및 업데이트','신규만 추가'].map((s,i)=>B(s,'merge('+i+')',i===0?'red':'')).join('')+'</section>'
$('preview').scrollIntoView()}
function updated(x,p){
 return {...x,...p,on:x.on,a:p.a===''?x.a:p.a,sex:p.sex||x.sex||'',h:p.h===''?(x.h??''):p.h}
}
function merge(mode){
if(!confirm(mode?'명단에 적용할까요?':'기존 명단과 배치 결과를 교체할까요?'))return
let old=new Map(S.people.map(p=>[p.name,p])),dest=mode?new Map(old):new Map()
for(let p of incoming.values()){let x=old.get(p.name);if(mode===2&&x)continue;dest.set(p.name,mode&&x?updated(x,p):{...p,on:x?.on||false})}
if(!mode){S.groups=[];prev=null}
S.people=[...dest.values()];q='';go(5);toast('적용 완료')}
let entry=''
function lotto(){root.innerHTML='<div class=fixed>'+head('볼링 로또')+'<section><input readonly inputmode=none placeholder="점수 입력" id=entry onclick="pad()" style="flex:1.6;text-align:center" value="'+entry+'">'+B('구매','addScore(0)','sel')+B('등록','addScore(1)','navy')+'</section><section>'+B('선택 삭제','delScores()')+B('구매 현황','purchaseView()','navy')+B('초기화','clearScores()')+'</section><table style="table-layout:fixed"><tr><th>구매한 점수　'+S.buy.length+'개<th onclick="checkReg()">등록한 점수　'+S.reg.length+'개</table></div><div id=scoreList></div>';scoreListDraw()}
const bands=['#8852ca','#008e80','#2165cc','#ed810f','#cc2538']
function bandColor(v){return bands[Math.floor((v-100)/50)]||'#8492a6'}
function centerPreview(){
 const row=$('previewScore')
 if(!row||page!==3||d.open)return
 const top=root.querySelector('.fixed').getBoundingClientRect().bottom
 const bottom=$('pad')?.getBoundingClientRect().top??innerHeight
 const rect=row.getBoundingClientRect()
 scrollBy(0,rect.top+rect.height/2-(top+bottom)/2)
}
function scoreListDraw(){
 const a=S.buy,b=S.reg,rows=[]
 const target=entry.length===3&&num(entry)?Number(entry):null
 const count=a.filter(x=>x===target).length
 const registered=b.filter(x=>x===target).length
 const status=[count&&'<span class="bought">구매함 '+count+'개</span>',registered&&'<span class="listed">등록됨 '+registered+'개</span>'].filter(Boolean).join(' ')
 const state=target===null?'':count?'bought':registered?'listed':'available'
 $('entry').dataset.state=state
 let i=0,j=0,shown=false
 function cell(col,k,dup){
  const key=col+'_'+k,v=S[col][k]
  const strip=col==='buy'?'<i style="background:'+bandColor(v)+'"></i>':''
  return '<td data-key="'+key+'" onclick="selectCell(this.dataset.key)" class="'+(chosen.has(key)?'sel ':'')+(dup?'red':'')+'">'+strip+(chosen.has(key)?'✓ ':'')+v+'</td>'
 }
 while(i<a.length||j<b.length||(!shown&&target!==null)){
  const x=a[i]??999,y=b[j]??999
  if(!shown&&target!==null&&target<=Math.min(x,y)){
   rows.push('<tr id=previewScore data-state="'+state+'"><td colspan=2>'+target+'점 '+(status||'<span class="available">미구매</span>')+'</td></tr>')
   shown=true
   continue
  }
  rows.push('<tr>'+(x<=y?cell('buy',i++,false):'<td></td>')+(y<=x?cell('reg',j++,a.includes(y)||b[j-2]===y||b[j]===y):'<td></td>')+'</tr>')
 }
 $('scoreList').innerHTML=rows.length?'<table style="table-layout:fixed;font-size:19px">'+rows.join('')+'</table><p><small>구매 시 등록한 점수와 입력 중인 점수가 모두 이동합니다.</small></p>':empty('점수를 입력한 뒤 구매 또는 등록을 누르세요.')
}
function purchaseView(){
 const registered=new Set(S.reg)
 const counts=new Map()
 for(const n of S.buy)if(n>=100&&n<=300)counts.set(n,(counts.get(n)||0)+1)
 const ranges=bands.map((color,i)=>{
  const start=100+50*i,end=Math.min(start+49,300),length=end-start+1
  const hits=range(length).filter(k=>counts.has(k+start)).length
  return '<button style="--tone:'+color+'"><b>'+start+(length>1?'~'+end:'')+'</b><span><i style="width:'+100*hits/length+'%"></i></span>'+hits+' / '+length+'　›</button>'
 })
 d.classList.remove('memberBox')
 d.innerHTML='<div id=buyView><div class=r><strong>구매 현황</strong>'+B('닫기','d.close()')+'</div><div class=r><b id=scope></b>'+B('전체 보기','void 0','sel')+'</div><div id=tally></div><canvas id=plot aria-label="구매 1, 미구매 0"></canvas><div id=inspect></div><small>두 손가락으로 확대·축소　·　좌우로 이동</small><div id=ranges>'+ranges.join('')+'</div><details id=missing><summary></summary><div></div></details><small>100~300점 기준 · 중복 구매는 한 번호로 집계</small></div>'
 d.showModal()
 d.scrollTop=0
 const c=$('plot'),ctx=c.getContext('2d'),details=$('missing')
 let left=100,span=201,selected=null,oldRange=''
 const bound=(x,l,h)=>Math.max(l,Math.min(h,x))
 function display(start,size){
  span=bound(size,6,201);left=bound(start,100,301-span)
  const lo=Math.floor(left),hi=Math.ceil(left+span)-1
  const width=c.clientWidth,height=c.clientHeight,ratio=Math.max(2,devicePixelRatio)
  const x0=22,unit=(width-36)/span,step=span>100?10:span>30?5:1
  c.width=Math.round(width*ratio);c.height=Math.round(height*ratio)
  ctx.scale(ratio,ratio)
  const x=n=>Math.round((x0+(n-left)*unit)*ratio)/ratio
  ctx.fillStyle='#edf1f6';ctx.fillRect(x0,12,width-36,height-46)
  ctx.save();ctx.beginPath();ctx.rect(x0,12,width-36,height-46);ctx.clip()
  const missing=[]
  for(let n=lo;n<=hi;n++){
   if(!counts.has(n))missing.push(n)
   if(!counts.has(n)&&selected!==n)continue
   ctx.fillStyle=counts.has(n)?bandColor(n):'#ffe183'
   ctx.fillRect(x(n),12,x(n+1)-x(n),height-46)
  }
  ctx.restore()
  ctx.fillStyle='#102b52';ctx.textAlign='center';ctx.font='bold 12px sans-serif'
  ctx.fillText('1',7,17);ctx.fillText('0',7,height-32)
  ctx.fillRect(x0,height-34,width-36,1)
  let last=-100
  for(let n=lo;n<=hi;n++){
   if(n%step)continue
   const pos=x(n+.5)
   if(pos<x0||pos>width-14)continue
   ctx.fillRect(pos,height-34,1,6)
   if(pos-last>=25&&!(hi===300&&n<300&&x(300.5)-pos<25)){
    ctx.fillText(n,pos,height-12);last=pos
   }
  }
  if(selected!==null&&(selected<lo||selected>hi))selected=null
  $('inspect').textContent=selected===null?'1 구매　·　0 미구매　·　눈금 '+step+'점':selected+'점 · '+(counts.has(selected)?'구매 '+counts.get(selected)+'개':registered.has(selected)?'미구매 · 등록됨':'미구매')
  const label=lo+'~'+hi+'점'
  if(oldRange===label)return
  oldRange=label
  $('scope').textContent=label
  $('tally').textContent='구매 '+(hi-lo+1-missing.length)+'개　·　미구매 '+missing.length+'개'
  const pending=missing.filter(n=>registered.has(n)).length
  details.querySelector('summary').innerHTML='미구매 번호 ('+missing.length+')'+(pending?' <b class="pendingNumber">● 등록됨 '+pending+'개</b>':'')
  details.querySelector('div').innerHTML=missing.map(n=>registered.has(n)?'<span class="pendingNumber" aria-label="'+n+'점 등록됨">● '+n+'</span>':'<span>'+n+'</span>').join('')||'모두 구매했습니다.'
  $('ranges').hidden=span<201
  details.open=span<=30
 }
 $('scope').nextElementSibling.onclick=()=>{selected=null;display(100,201)}
 Array.from($('ranges').children).forEach((b,i)=>b.onclick=()=>{
  selected=i===4?300:null
  display(100+i*50,i===4?10:50)
 })
 const points=new Map()
 let origin,tap
 function gesture(){
  const [a,b]=points.values()
  const center=b?(a.x+b.x)/2:a.x
  return {fraction:(center-22)/(c.clientWidth-36),distance:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):1}
 }
 function anchor(){
  if(!points.size)return
  const g=gesture()
  origin={score:left+span*g.fraction,span,distance:g.distance}
 }
 const point=e=>({x:e.clientX-c.getBoundingClientRect().left,y:e.clientY})
 c.onpointerdown=e=>{
  if(points.size>=2)return
  points.set(e.pointerId,point(e));c.setPointerCapture(e.pointerId)
  tap=points.size===1?point(e):null;anchor()
 }
 c.onpointermove=e=>{
  if(!points.has(e.pointerId))return
  const p=point(e)
  points.set(e.pointerId,p)
  if(tap&&Math.hypot(p.x-tap.x,p.y-tap.y)<5)return
  tap=null;selected=null
  const g=gesture(),size=bound(origin.span*origin.distance/g.distance,6,201)
  display(origin.score-size*g.fraction,size)
 }
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{
  if(!points.has(e.pointerId))return
  if(tap&&e.type==='pointerup'){
   selected=bound(Math.floor(left+gesture().fraction*span),100,300)
   display(left,span)
  }
  tap=null;points.delete(e.pointerId);anchor()
 }
 c.onwheel=e=>{
  e.preventDefault()
  const f=(point(e).x-22)/(c.clientWidth-36),size=bound(span*Math.exp(e.deltaY*.003),6,201)
  display(left+(span-size)*f,size)
 }
 const resize=new ResizeObserver(()=>display(left,span))
 resize.observe(c)
 d.addEventListener('close',()=>resize.disconnect(),{once:true})
 display(100,201)
}
function selectCell(k){chosen.has(k)?chosen.delete(k):chosen.add(k);scoreListDraw()}
function checkReg(){let a=S.reg.map((_,i)=>'reg_'+i),was=a.every(k=>chosen.has(k));chosen.clear();if(!was)a.forEach(k=>chosen.add(k));scoreListDraw()}
function delScores(){if(!chosen.size)return toast('삭제할 칸을 선택하세요');for(let k of ['buy','reg'])S[k]=S[k].filter((_,i)=>!chosen.has(k+'_'+i));chosen.clear();closePad();draw()}
function clearScores(){if(confirm('구매한 점수와 등록한 점수를 모두 초기화할까요?')){S.buy=[];S.reg=[];entry='';chosen.clear();closePad();draw()}}
function addScore(register){
 const has=entry!=='',open=!!$('pad')
 if(has&&!num(entry))return alert('0~300 사이 점수를 입력하세요')
 if(register){
  if(!has){if(!open)pad();return}
  S.reg.push(Number(entry));S.reg.sort((a,b)=>a-b)
 }else{
  if(!has&&!S.reg.length){if(open)closePad();return toast('구매할 점수가 없습니다')}
  const count=S.reg.length+Number(has)
  if(has)S.reg.push(Number(entry))
  S.buy=S.buy.concat(S.reg).sort((a,b)=>a-b)
  S.reg=[]
  closePad()
  toast(count+'개 구매 완료')
 }
 chosen.clear();entry='';draw();if(register&&open)pad()
}
function closePad(){$('entry')?.blur();$('pad')?.remove();root.style.paddingBottom=''}
function pad(){if($('pad'))return closePad();root.insertAdjacentHTML('beforeend','<div id=pad class=pad>'+[1,2,3,4,5,6,7,8,9,'⌫',0,'↵ 등록'].map((x,i)=>B(x,'digit('+i+')',i==11?'navy':'')).join('')+'</div>');root.style.paddingBottom=($('pad').offsetHeight+16)+'px';centerPreview()}
function digit(i){if(i==11)return addScore(1);entry=i===9?entry.slice(0,-1):(entry+(i===10?0:i+1)).slice(0,3);$('entry').value=entry;if(entry.length===3||$('previewScore')){scoreListDraw();centerPreview()}}
document.addEventListener('keydown',e=>{if(page!==3||d.open)return;if(e.key==='Enter'){e.preventDefault();addScore(1)}else if(/^\d$/.test(e.key))digit(+e.key?+e.key-1:10);else if(e.key==='Backspace')digit(9)})
function limit(f,i){
if(typeof f==='number')return -1
if(!f.length)return 10
if(f.length===1)return f[0]===10?(i==9?10:-1):10-f[0]
if(i<9||f.length===3||f[0]+f[1]<10)return -1
return f[0]===10&&f[1]<10?10-f[1]:10}
function symbols(f,i){return typeof f==='number'?'누적':f.map((x,j)=>x===limit(f.slice(0,j),i)&&j&&(j===1?f[0]!==10:f[0]===10&&f[1]!==10)?'/':x===10?'X':x||'–').join(' ')}
function totals(fs){
let t=0,res=[],ok=true
fs.forEach((f,i)=>{
if(typeof f==='number'){ok=true;t=f}
else{
if(limit(f,i)>=0)ok=false
let v=f.reduce((a,b)=>a+b,0),need=i<9&&v===10?3-f.length:0
for(let j=i+1;j<10&&need;j++){let a=fs[j];if(typeof a==='number')break;for(let x of a){v+=x;if(!--need)break}if(limit(a,j)>=0)break}
if(need)ok=false;t+=v}
res.push(ok?t:null)})
return res}
function options(f,i){let l=limit(f,i);return l<0?[f]:range(l+1).flatMap(k=>options([...f,k],i))}
function ready(){if(typeof S.f[8]==="number")return true;for(let i=7;i>=0;i--){if(typeof S.f[i]==='number')return true;if(limit(S.f[i],i)>=0)return false}return true}
let matches=[],desc=true,shown=0
function bowl(){
let i=S.at,fs=S.f,f=fs[i],l=limit(f,i),v=totals(fs),active=ready()
root.innerHTML=head('끝자리 맞추기',B('초기화','resetBowl()'))+'<div class=r><b>'+(i+1)+'프레임 · '+(l<0?'입력 완료':f.length+1+'구')+'</b><small>프레임을 눌러 선택</small></div><div class="frames card">'+fs.map((a,j)=>B(j+1+'<br>'+ (symbols(a,j)||'　')+'<br>'+(v[j]??'　'),'S.at='+j+';draw()',i===j?'on':'')).join('')+'</div><section>'+B('누적 점수 입력','baseScore()')+B('⌫ 삭제','undoRoll()')+'</section><div class=keys>'+[1,2,3,10,4,5,6,11,7,8,9,0].map(k=>{
let spare=f.length===1&&f[0]!==10||f.length===2&&f[0]===10&&f[1]!==10;let dis=k===11?!spare||l<0:k===10?l!==10||spare:k>l||k===l
return '<button '+(dis?'disabled':'')+' onclick="roll('+(k===11?l:k)+')">'+(k===10?'X 스트라이크':k===11?'/ 스페어':k||'– 미스')+'</button>'}).join('')+'</div><p><small>'+(active?'한 자리 1은 XX1, 두 자리 23은 X23으로 계산합니다.':'8프레임까지 입력하면 미션이 열립니다. 중간부터 시작할 때는 확정 누적 점수를 먼저 입력하세요.')+'</small></p><section><input id=target maxlength=3 placeholder="XX1 또는 211" value="'+esc(S.target)+'" '+(active?'':'disabled')+' oninput="S.target=this.value;S.run=false;save();$(\x27out\x27).innerHTML=\x27\x27" onkeydown="if(event.key===\x27Enter\x27)calc()"><button class=navy '+(active?'':'disabled')+' onclick="calc()">계산하기</button></section><div id=out></div>'
if(active){
 $('out').insertAdjacentHTML('beforebegin','<section id=firsts>'+[8,9].map(j=>{
 let f=S.f[j]
 if(typeof f==='number')return '<small>'+(j+1)+'F 누적 '+f+'점</small>'
 return '<label>'+(j+1)+'프레임 초구<select id=first'+j+' onchange="firstBall('+j+',this.value)"><option value="">전체</option>'+range(11).map(k=>'<option value="'+k+'" '+(f[0]===k?'selected':'')+'>'+(k===10?'X 스트라이크':k+'핀')+'</option>').join('')+'</select></label>'
 }).join('')+'</section>')
 if(S.run)calc()
}}
function firstBall(j,v){
 let f=S.f[j]
 if(f.length>1&&!confirm((j+1)+'프레임의 후속 투구를 지우고 초구를 바꿀까요?'))return bowl()
 S.f[j]=v===''?[]:[Number(v)]
 S.at=j===8&&v==='10'?9:j
 S.run=!!S.target.trim()
 draw()
}
function resetBowl(){if(confirm('투구 기록과 미션을 초기화할까요?')){Object.assign(S,{at:0,f:blank(),target:'',run:false});draw()}}
let baseFresh=false
function baseScore(){
 d.classList.remove("memberBox")
 const i=S.at,prior=typeof S.f[i]==='number'?S.f[i]:''
 baseFresh=true
 d.innerHTML='<h3>'+(i+1)+'프레임 누적 점수</h3><small>보너스까지 확정된 점수를 입력하세요.</small>'+
 '<input id=baseValue aria-label="누적 점수" readonly inputmode=none style="font-size:28px;text-align:center" placeholder="0~'+30*(i+1)+'" value="'+prior+'">'+
 '<div id=baseHint class=red role=status></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px">'+
 [1,2,3,4,5,6,7,8,9,'⌫',0,'확인'].map((x,k)=>B(x,'baseKey('+k+')',k===11?'navy':'')).join('')+'</div><section>'+B('취소','d.close()')+'</section>'
 d.showModal()
}
function baseKey(k){
 const f=$('baseValue'),i=S.at,max=30*(i+1)
 if(k===11){
 if(!num(f.value)||Number(f.value)>max){$('baseHint').innerText='0~'+max+'점을 입력하세요.';baseFresh=true;return}
 S.f[i]=Number(f.value);S.at=Math.min(9,i+1);d.close();draw();return
 }
 $('baseHint').innerText=''
 f.value=k===9?f.value.slice(0,-1):((baseFresh?'':f.value)+(k===10?0:k+1)).slice(0,3)
 baseFresh=false
}
d.addEventListener('keydown',e=>{
 if(!d.open||!$('baseValue'))return
 let k=e.key==='Enter'?11:e.key==='Backspace'?9:/^[0-9]$/.test(e.key)?(+e.key?+e.key-1:10):-1
 if(k>=0){e.preventDefault();baseKey(k)}
})
function roll(k){let i=S.at,f=S.f[i];if(limit(f,i)<k)return;if(i>=8&&S.target.trim())S.run=true;f.push(k);if(limit(f,i)<0)S.at=Math.min(9,i+1);draw()}
function undoRoll(){let i=S.at;if(i&&S.f[i].length===0)i--;if(typeof S.f[i]==='number')S.f[i]=[];else S.f[i].pop();S.at=i;draw()}
function calc(){
let goal=S.target.toUpperCase().trim()
if(!/^X{0,2}\d{1,3}$/.test(goal)||goal.length>3)return $('out').innerText='XX1, X23 또는 211처럼 입력하세요.'
goal=goal.padStart(3,'X');S.run=true;save();matches=[]
let fs=S.f.slice(),b=options(fs[9],9)
let ninth=typeof fs[8]==="number"?[fs[8]]:options(fs[8],8)
for(let a of ninth){fs[8]=a;for(let z of b){fs[9]=z;let v=totals(fs)[9];if(v!==null&&String(v).padStart(3,'0').endsWith(goal.replaceAll('X','')))matches.push([remaining(a,8),remaining(z,9),v])}}
if(!matches.length)return $('out').innerText='현재 기록으로는 불가능한 점수입니다.'
sortResults('')}
function remaining(f,j){
 if(typeof f==='number')return '완료'
 return symbols(f,j).split(' ').slice(S.f[j].length).join(' ')||'완료'
}
let filtered=[]
function sortResults(filter=''){
 const j=limit(S.f[8],8)>=0?8:9
 const next=m=>m[j-8].split(' ')[0]
 let counts=new Map()
 for(let m of matches)counts.set(next(m),(counts.get(next(m))||0)+1)
 filtered=matches.filter(m=>!filter||next(m)===filter).sort((a,b)=>desc?b[2]-a[2]:a[2]-b[2])
 let buttons=''
 if(limit(S.f[j],j)>=0){
 buttons='<small>다음 투구 · '+(j+1)+'프레임 '+(S.f[j].length+1)+'구</small><div style="display:flex;flex-wrap:wrap;gap:5px;margin:8px 0">'+['',...counts.keys()].map(k=>B((k==='–'?'0':k||'전체')+' · '+(counts.get(k)||matches.length)+'가지',"sortResults('"+k+"')",filter===k?'sel compact':'compact')).join('')+'</div>'
 }
 shown=0
 $('out').innerHTML=buttons+'<div class=r>가능한 조합 '+filtered.length+'가지'+B(desc?'높은 점수순 ↓':'낮은 점수순 ↑',"desc=!desc;sortResults('"+filter+"')")+'</div><table><thead><tr><th>9F 남은 투구<th>10F 남은 투구<th>최종 점수</thead><tbody id=hits></tbody></table><p id=more></p>'
 more()
}
function more(){$('hits').insertAdjacentHTML('beforeend',filtered.slice(shown,shown+30).map(a=>'<tr><td>'+a.join('<td>')+'</tr>').join(''));shown+=30;$('more').innerHTML=shown<filtered.length?B('더 보기','more()'):''}
let img=null,busy=false,drag,zoom=1,lastURL
async function loadImg(f){let im=new Image();im.src=URL.createObjectURL(f);await im.decode();URL.revokeObjectURL(im.src);return im}
async function setPhoto(f){if(busy)return alert("인식 완료 후 사진을 바꿔 주세요");let im=await loadImg(f);if(S.scores.some(p=>p.v!=='')&&!confirm('새 사진으로 바꾸고 기존 합산을 지울까요?'))return;await db('shot',f);delete S.previousScores;img=im;zoom=1;S.cuts=null;S.scores=range(S.rows||4).map(emptyScore);S.rect=[0,0,0,0];frameHistory=[];draw()}
async function photo(){
if(!S.scores.length)S.scores=range(S.rows||4).map(emptyScore);S.rows=S.scores.length;save();if(!img){let f=await db('shot');if(f)img=await loadImg(f);if(page!=2)return}
root.innerHTML=head('정기전 합산',B('초기화','clearShot()'))+'<section>'+B('사진 촬영',"pick('image/*',setPhoto,true)",'navy')+B('앨범에서 선택',"pick('image/*',setPhoto)")+'</section>'+(img?'<div class=r><small id=guide>점수 열을 드래그하세요</small>'+B('전체 보기','scale(0)')+''+B('−','scale(-.5)')+B('＋','scale(.5)')+'</div><div id=viewport style="overflow:auto;height:40vh;display:flex;background:#e7ebf1;margin:8px 0"><canvas id=shot style="margin:auto;flex:none"></canvas></div><section id=tools style="display:grid;grid-template-columns:1fr 1fr"><button onclick="photoTool(0)">테두리</button><button onclick="photoTool(3)">테두리 이동</button><button onclick="photoTool(1)">간격 조절</button><button onclick="photoTool(2)">사진 이동</button></section><section class=frameActions>'+B('실행 취소','undoFrame()')+B('균등 분배','resetCuts()')+B('테두리 삭제','deleteFrame()','red')+'</section><section>'+'<button id=scanBtn onclick="scan()">'+(busy?'인식 중…':'빈칸만 자동 인식')+'</button>'+B('전체 다시 인식','scan(true)','navy')+'</section><small>전체 다시 인식은 기존 점수를 교체하고 못 읽은 칸은 비웁니다.</small>':'')+'<section>인원수<input type=text inputmode=numeric enterkeyhint=done maxlength=2 id=rows placeholder="1~60" value="'+(S.scores.length||S.rows||'')+'" onfocus="closeRaw();this.select()" oninput="resizeRows(false)" onchange="resizeRows(true)" onkeydown="if(event.key===&quot;Enter&quot;){this.blur();focusRaw(0)}">명'+B('직접 입력','startRaw()','navy')+'</section><section>'+B('점수 붙여넣기','pasteScores()')+B('점수만 지우기','clearScores()','red')+'</section><small>세 자리는 자동 이동 · 한두 자리는 이동 또는 완료를 누르세요.</small><section id=scoreUndo></section><div id=readings></div><section>'+B('＋ 직접 추가',"addRaw()")+'</section><div class=navy id=total style="position:sticky;bottom:0;padding:16px;border-radius:14px;text-align:center;font-size:18px"></div>'
if(img){let c=$('shot');let ratio=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight))
c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio))
bindPhotoGestures($('viewport'),c)
photoTool(S.rect[2]?3:0);scale(0);let coord=e=>{let r=c.getBoundingClientRect();return [(e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height].map(x=>Math.max(0,Math.min(1,x)))}
c.onpointerdown=e=>{
 if(!e.isPrimary||tool===2||busy)return
 closeRaw()
 const [x,y]=coord(e)
 if(tool===1){
  const [l,t,w,h]=S.rect
  const edges=rowEdges()
  let j=1
  for(let i=2;i<S.rows;i++)if(Math.abs(t+h*edges[i]-y)<Math.abs(t+h*edges[j]-y))j=i
  if(S.rows<2||!h)return toast('두 명 이상 선택하세요')
  if(Math.abs(t+h*edges[j]-y)*c.clientHeight>26)return toast('옮길 파란 구분선을 잡아 주세요')
  drag={j,offset:(y-t)/h-edges[j]}
 }else{
  const [l,t,w,h]=S.rect
  let edgeX=0,edgeY=0
  if(w&&h&&tool!==3){
   const rx=Math.min(20/c.clientWidth,w*.32),ry=Math.min(20/c.clientHeight,h*.32)
   if(x<l-rx||x>l+w+rx||y<t-ry||y>t+h+ry)return toast('테두리 안을 끌어 이동하거나 테두리를 삭제하세요')
   edgeX=Math.abs(x-l)<rx?-1:Math.abs(x-l-w)<rx?1:0
   edgeY=Math.abs(y-t)<ry?-1:Math.abs(y-t-h)<ry?1:0
  }
  drag={x,y,edgeX,edgeY,rect:S.rect.slice()}
 }
 drag.before=frameState()
 c.setPointerCapture(e.pointerId)
}
c.onpointermove=e=>{
 if(!drag||!e.isPrimary||busy)return
 const [x,y]=coord(e)
 if(drag.j){
  const lines=rowEdges(),j=drag.j,gap=.18/S.rows
  lines[j]=Math.min(lines[j+1]-gap,Math.max(lines[j-1]+gap,(y-S.rect[1])/S.rect[3]-drag.offset))
  S.cuts=lines
 }else if(drag.rect[2]){
  let [l,t,w,h]=drag.rect,r=l+w,b=t+h
  const dx=x-drag.x,dy=y-drag.y,minW=Math.min(w,14/c.clientWidth),minH=Math.min(h,20/c.clientHeight)
  if(!drag.edgeX&&!drag.edgeY){
   S.rect=[Math.min(1-w,Math.max(0,l+dx)),Math.min(1-h,Math.max(0,t+dy)),w,h]
  }else{
   if(drag.edgeX<0)l=Math.max(0,Math.min(r-minW,l+dx))
   if(drag.edgeX>0)r=Math.min(1,Math.max(l+minW,r+dx))
   if(drag.edgeY<0)t=Math.max(0,Math.min(b-minH,t+dy))
   if(drag.edgeY>0)b=Math.min(1,Math.max(t+minH,b+dy))
   S.rect=[l,t,r-l,b-t]
  }
 }else{
  let w=Math.abs(x-drag.x),h=Math.abs(y-drag.y)
  if(w*c.clientWidth<3||h*c.clientHeight<3)return
  S.rect=[Math.min(drag.x,x),Math.min(drag.y,y),w,h]
 }
 paint()
}
c.onpointerup=c.onpointercancel=()=>{
 if(drag&&JSON.stringify(drag.before)!==JSON.stringify(frameState()))rememberFrame(drag.before)
 const created=tool===0&&drag?.rect&&!drag.rect[2]&&S.rect[2]
 drag=null
 if(created)photoTool(3)
 else paint()
 save();previewRows()
};paint()}
if(busy){$('rows').disabled=true;$('scanBtn').disabled=true}
readings()}
let tool=0,frameHistory=[]
function frameState(){return {rect:S.rect.slice(),cuts:S.cuts?.slice()||null}}
function rememberFrame(state=frameState()){
 frameHistory.push(state)
 if(frameHistory.length>30)frameHistory.shift()
}
function undoFrame(){
 if(busy)return
 if(!frameHistory.length)return toast('취소할 조정이 없습니다')
 Object.assign(S,frameHistory.pop());photoTool(0);save();previewRows()
}
function deleteFrame(){
 if(busy||!S.rect[2])return
 rememberFrame();S.rect=[0,0,0,0];S.cuts=null;photoTool(0);save();previewRows()
 toast('사진과 입력 점수는 유지됩니다')
}
function rowEdges(){
 return S.cuts?.length===S.rows+1?S.cuts.slice():range(S.rows+1).map(i=>i/S.rows)
}
function resetCuts(){if(busy)return;if(S.cuts)rememberFrame();S.cuts=null;save();paint();previewRows();toast('균등하게 나눴습니다')}
function bindPhotoGestures(box,c){
 const fingers=new Map()
 let start
 function measure(){
  const [a,b=a]=fingers.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,gap:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 function anchor(){
  if(!fingers.size){start=null;return}
  const p=measure(),r=c.getBoundingClientRect()
  start={gap:p.gap,z:zoom,u:(p.x-r.left)/r.width,v:(p.y-r.top)/r.height}
 }
 box.onpointerdown=e=>{
  if(tool!==2||fingers.size>=2||e.button!==0)return
  box.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  anchor()
 }
 box.onpointermove=e=>{
  if(tool!==2||!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  const p=measure()
  const next=Math.max(1,Math.min(12,start.z*p.gap/start.gap))
  if(zoom!==next){
   zoom=next
   const ratio=img.naturalWidth/img.naturalHeight
   const width=zoom*Math.min(box.clientWidth,box.clientHeight*ratio)
   c.style.width=width+'px';c.style.height=width/ratio+'px'
  }
  // Keep the same image pixel under the moving midpoint, including after a finger lifts.
  const r=c.getBoundingClientRect()
  box.scrollLeft+=r.left+start.u*r.width-p.x
  box.scrollTop+=r.top+start.v*r.height-p.y
 }
 box.onpointerup=box.onpointercancel=box.onlostpointercapture=e=>{
  if(!fingers.delete(e.pointerId))return
  anchor()
  if(!fingers.size&&tool===2)paint()
 }
 box.resetGesture=()=>{fingers.clear();start=null}
}
function photoTool(n){
 if((n===1||n===3)&&!S.rect[2])return toast('먼저 테두리를 그려 주세요')
 drag=null;tool=n
 const box=$('viewport')
 box.resetGesture()
 box.style.touchAction=n===2?'none':'auto'
 box.style.overflowAnchor='none'
 $('shot').style.touchAction='none'
 $('guide').innerHTML=['점수 열을 드래그하세요','선을 위아래로 옮기세요','두 손가락 확대·축소<br>한 손가락 이동','사진 어디서나 끌어<br>테두리를 옮기세요'][n]
 Array.from($('tools').children).forEach((b,i)=>b.classList.toggle('sel',[0,3,1,2][i]===n))
 paint()
}
function scale(k,keep=false){
 const box=$('viewport'),c=$('shot')
 if(!box||!c)return
 const w=box.clientWidth,h=box.clientHeight,r=img.naturalWidth/img.naturalHeight
 const x=(box.scrollLeft+w/2-c.offsetLeft+box.offsetLeft)/c.clientWidth
 const y=(box.scrollTop+h/2-c.offsetTop+box.offsetTop)/c.clientHeight
 zoom=keep?zoom:k?Math.max(1,Math.min(12,zoom+k)):1
 let width=Math.min(w,h*r)*zoom
 c.style.width=width+'px';c.style.height=width/r+'px'
 box.scrollLeft=zoom===1?0:x*width-w/2
 box.scrollTop=zoom===1?0:y*width/r-h/2

 paint()
}
window.addEventListener('resize',()=>{if(page===2&&$('shot'))scale(0,true)})
function paint(){let c=$('shot'),g=c.getContext('2d'),[x,y,w,h]=S.rect.map((v,i)=>v*(i%2?c.height:c.width));g.drawImage(img,0,0,c.width,c.height)
 if(tool===0)$('guide').textContent=w?'변·모서리 조절 / 안쪽 이동':'점수 열을 드래그하세요'
 if(!w||!h)return
 g.fillStyle='#096df421';g.fillRect(x,y,w,h);g.strokeStyle='#065eff';g.lineWidth=1.5*c.width/Math.max(1,c.clientWidth);g.strokeRect(x,y,w,h);const edges=rowEdges(),u=c.width/Math.max(1,c.clientWidth)
 if(tool===0){
  const r=Math.min(5*u,w*.12,h*.12)
  for(const ax of [0,.5,1])for(const ay of [0,.5,1]){
   if(ax===.5&&ay===.5)continue
   g.fillStyle='white';g.beginPath();g.arc(x+w*ax,y+h*ay,r,0,Math.PI*2);g.fill();g.stroke()
  }
 }
 g.lineWidth=tool===1?2*u:u
 for(let i=1;i<S.rows;i++){
  const line=y+h*edges[i]
  g.strokeStyle=drag?.j===i?'#e34612':'#065eff'
  g.beginPath();g.moveTo(x,line);g.lineTo(x+w,line);g.stroke()
  if(tool===1){
   const r=Math.min(10*u,h/S.rows*.4),cx=x+w-r
   g.fillStyle=g.strokeStyle;g.beginPath();g.arc(cx,line,r,0,Math.PI*2);g.fill()
   g.fillStyle='white';g.fillRect(cx-r*.58,line-u,r*1.16,2*u)
  }
 }
}
async function clearShot(){if(!busy&&confirm('사진과 합산 점수를 지울까요?')){await db('shot',null);delete S.previousScores;img=null;frameHistory=[];S.cuts=null;S.rect=[0,0,0,0];S.rows=4;S.scores=[];draw()}}
let activeRaw=-1,fresh=false
function emptyScore(){return {v:'',raw:''}}
function resizeRows(commit){
 let n=Number($('rows').value)
 if(busy)return false
 if(!Number.isInteger(n)||n<1||n>60){if(commit){$('rows').value=S.rows;toast('1~60명을 입력하세요')}return false}
 if(n===S.scores.length)return true
 if(S.scores.slice(n).some(p=>p.v!==''||p.crop)){
 if(!commit)return false
 if(!confirm('인원을 줄이면 뒤쪽 점수가 삭제됩니다. 계속할까요?')){$('rows').value=S.rows;return false}}
 S.scores=range(n).map(i=>S.scores[i]||emptyScore());syncRows();return true
}
function syncRows(cuts=null){delete S.previousScores;frameHistory=[];S.cuts=cuts;S.rows=S.scores.length;$('rows').value=S.rows;save();readings();if($('shot'))paint()}
function addRaw(){if(busy||S.rows>=60)return toast('최대 60명입니다');S.scores.push(emptyScore());syncRows();focusRaw(S.rows-1)}
function removeRaw(i){if(busy)return;if(S.scores[i].v!==''&&!confirm((i+1)+'번 점수를 삭제할까요?'))return;const lines=S.cuts?.slice()
if(lines&&S.rows>1)lines.splice(Math.min(i+1,S.rows-1),1)
S.scores.splice(i,1);if(!S.scores.length)S.scores.push(emptyScore());syncRows(lines)}
function previewRows(){
 if(!img||!$('readings'))return
 const [x,y,w,h]=S.rect.map((v,i)=>v*(i%2?img.naturalHeight:img.naturalWidth)),edges=rowEdges()
 document.querySelectorAll('#readings canvas').forEach((c,i)=>{
  const height=h*(edges[i+1]-edges[i])
  c.hidden=!w||!height
  if(c.hidden)return
  const scale=Math.min(360/w,180/height)
  c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(height*scale))
  c.getContext('2d').drawImage(img,x,y+h*edges[i],w,height,0,0,c.width,c.height)
 })
}
function clearScores(){
 if(busy||!S.scores.some(p=>p.v!==''))return
 S.previousScores=copy(S.scores)
 S.scores=range(S.rows).map(emptyScore)
 save();readings();toast('점수만 지웠습니다')
}
function restoreScores(){
 if(busy||!S.previousScores)return
 S.scores=S.previousScores
 delete S.previousScores
 save();readings()
}
function readings(){
 $('scoreUndo').innerHTML=S.previousScores?B('이전 점수 복원','restoreScores()'):''
 $('scoreUndo').style.display=S.previousScores?'flex':'none'
 closeRaw()
 $('readings').innerHTML='<table><tr><th>순번'+(img?'<th>사진':'')+'<th>원점수<th></tr>'+S.scores.map((p,i)=>
 '<tr><td>'+(i+1)+(img?'<td onclick="focusRaw('+i+')"><canvas hidden></canvas></td>':'')+
 '<td><input id="raw'+i+'" readonly inputmode=none placeholder="입력" value="'+esc(p.v)+'" onclick="focusRaw('+i+')"><small id="source'+i+'"></small><td>'+B('×','removeRaw('+i+')')+'</tr>').join('')+'</table>'
 previewRows();total()
}
function closeRaw(){
 if(activeRaw>=0&&$('raw'+activeRaw)){const field=$('raw'+activeRaw);field.className='';field.blur()}
 activeRaw=-1;$('rawPad')?.remove();root.style.paddingBottom=''
 if($('total'))$('total').style.bottom='0'
}
function confirmed(p){return num(p.v)&&!p.pending}
function pasteScores(){
 if(busy||!resizeRows(true))return
 closeRaw()
 pop('<h3>점수 붙여넣기</h3><p>순서대로 '+S.rows+'명 전체 점수를 공백이나 줄바꿈으로 구분해 주세요. 150/162는 150점으로 읽습니다. 기존 점수는 유지합니다.</p><textarea id="bulk" style="width:100%;font-size:18px;user-select:text;-webkit-user-select:text" rows="3"></textarea><p id="bulkInfo"></p><section><button id="applyBulk" class="navy" disabled>빈칸 채우기</button></section>')
 const field=$('bulk'),apply=$('applyBulk')
 field.oninput=()=>{
  const tokens=field.value.trim().replace(/\s*\/\s*/g,'/').split(/[\s,]+/)
  apply.disabled=true
  if(tokens.length!==S.rows||!tokens.every(t=>/^\d{1,3}(?:\/\d{1,3})?$/.test(t)&&num(t.split('/')[0]))){
   $('bulkInfo').textContent='0~300점으로 '+S.rows+'명 모두 입력해 주세요.'
   return
  }
  const next=S.scores.map((p,i)=>p.v!==''?p:{v:tokens[i].split('/')[0]})
  const count=next.filter((p,i)=>p!==S.scores[i]).length
  $('bulkInfo').textContent=next.map(p=>p.v).join(' · ')+' → 합계 '+next.reduce((s,p)=>s+Number(p.v),0)+'점'
  apply.disabled=!count
  apply.textContent=count?'빈칸 '+count+'개 채우기':'빈칸이 없습니다'
  apply.onclick=()=>{S.scores=next;save();d.close();readings();$('readings').scrollIntoView()}
 }
 field.focus()
}
function startRaw(){
 if(!resizeRows(true))return
 const next=S.scores.findIndex(p=>!confirmed(p))
 if(next<0)return toast('입력이 끝났습니다. 수정할 점수를 누르세요.')
 focusRaw(next)
}
function advanceRaw(i){
 const next=S.scores.findIndex((p,j)=>j>i&&!confirmed(p))
 const target=next<0?S.scores.findIndex(p=>!confirmed(p)):next
 if(target>=0)focusRaw(target)
 else{closeRaw();$('total').scrollIntoView({block:'nearest'})}
}
function focusRaw(i){
 if(!S.scores[i]||busy)return
 closeRaw();activeRaw=i;fresh=true
 let f=$('raw'+i);f.className='sel';f.focus({preventScroll:true})
 root.insertAdjacentHTML('beforeend','<div id=rawPad class=pad><div class=r style="grid-column:span 3"><span id=hint>'+ (i+1)+' / '+S.rows+'명</span>'+B('닫기','closeRaw()')+'</div>'+[1,2,3,4,5,6,7,8,9,'⌫',0,S.scores.some((p,j)=>j!==i&&!confirmed(p))?'이동':'완료'].map((x,k)=>B(x,'rawKey('+k+')',k===11?'navy':'')).join('')+'</div>')
 let h=$('rawPad').offsetHeight;$('total').style.bottom=h+'px';root.style.paddingBottom=(h+80)+'px'
 let space=innerHeight-h-$('total').offsetHeight
 scrollBy(0,f.getBoundingClientRect().top-Math.max(4,(space-44)/2))
}
function rawKey(k){
 let i=activeRaw,p=S.scores[i];if(!p)return
 if(k===11){if(!num(p.v)){$('hint').innerText='0~300점을 입력하세요';fresh=true;return}
 delete p.pending;save();total();advanceRaw(i);return}
 let value=k===9?p.v.slice(0,-1):(fresh?'':p.v)+(k===10?0:k+1)
 if(value.length>3||Number(value)>300){
  value='';$('hint').innerText='0~300점을 다시 입력하세요'
 }else $('hint').innerText=(i+1)+' / '+S.rows+'명'
 delete p.options;delete p.raw;delete p.auto
 fresh=false;p.v=value;p.pending=!!value&&value.length<3;$('raw'+i).value=value;save();total()
 if(value.length===3)advanceRaw(i)
}
document.addEventListener('keydown',e=>{if(activeRaw<0)return
 let k=e.key==='Enter'?11:e.key==='Backspace'?9:/^[0-9]$/.test(e.key)?(+e.key?+e.key-1:10):-1
 if(k>=0){e.preventDefault();rawKey(k)}})
function total(){
 let sum=0,missing=0,partial=0
 S.scores.forEach((p,i)=>{
  const valid=num(p.v)
  if(valid)sum+=Number(p.v);else missing++
  if(p.pending)partial++
  const field=$('raw'+i)
  field.closest('tr').classList.toggle('pending',!confirmed(p))
  $('source'+i).textContent=!valid?'미입력':p.pending?'입력 중':p.auto?'자동 인식':(p.raw&&num(p.raw.split('/')[0])?'확인 필요':'')
 })
 const bar=$('total')
 bar.classList.toggle('complete',!missing&&!partial)
 bar.textContent=missing||partial?'현재 '+sum+'점'+(missing?' · 미입력 '+missing+'칸':'')+(partial?' · 입력 중 '+partial+'칸':''):'✓ '+S.rows+'명 최종 합계 '+sum+'점'
}
function scan(replace=false){
 closeRaw();if(!resizeRows(true)||busy)return
 const [x,y,w,h]=S.rect.map((v,i)=>v*(i%2?img.naturalHeight:img.naturalWidth)),edges=rowEdges()
 if(!w)return toast('사진에서 점수 열을 드래그하세요')
 if(w<4||edges.slice(1).some((v,i)=>(v-edges[i])*h<4))return alert('선택 영역과 각 칸의 높이를 확인하세요')
 if(!replace&&S.scores.every(p=>num(p.v)))return toast('빈칸이 없습니다. 수정할 점수를 누르세요.')
 const chunks=range(S.rows).map(i=>{
  const height=h*(edges[i+1]-edges[i]),scale=Math.min(180/height,960/w,5)
  const c=document.createElement('canvas')
  c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(height*scale))
  const g=c.getContext('2d')
  g.drawImage(img,x,y+h*edges[i],w,height,0,0,c.width,c.height)
  return c
 })
 busy=true;$('rows').disabled=true;$('scanBtn').disabled=true;toast('점수 인식 중…');Phone.scan(chunks,replace)
}
function scanned(vals,replace=false){
 busy=false
 if(replace&&S.scores.some(p=>p.v!==''))S.previousScores=copy(S.scores)
 S.scores.forEach((p,i)=>{
  if(!replace&&num(p.v))return
  const value=vals[i]
  S.scores[i]=typeof value==='string'&&/^[1-3]\d{2}$/.test(value)&&num(value)?{v:value,auto:true}:emptyScore()
 })
 save();if(page===2){readings();$('readings').scrollIntoView()}const n=S.scores.filter(p=>!num(p.v)).length
 if(page===2)toast(n?'미인식 '+n+'칸 · 사진을 눌러 직접 입력하세요':'자동 인식된 점수를 확인하세요')
}
if(inFeature()) {goFromHistory();syncLayer()} else draw()

for(const event of ['selectstart','contextmenu']){
 document.addEventListener(event,e=>{
  if(e.target instanceof Element&&!e.target.closest('input:read-write,textarea:read-write,select,[contenteditable=true],a[href]'))e.preventDefault()
 })
}
window.addEventListener('resize',()=>{
 const pad=$('pad')||$('rawPad')
 if(!pad)return
 const raw=pad.id==='rawPad'
 root.style.paddingBottom=(pad.offsetHeight+(raw?80:16))+'px'
 if(raw)$('total').style.bottom=pad.offsetHeight+'px'
})

function drawTeams(groups,logo){
 const canvas=document.createElement('canvas')
 canvas.width=2560;canvas.height=1440
 const c=canvas.getContext('2d'),navy='#102b52',gold='#ffde59',white='#fff'
 function box(x,y,w,h,color,r=0){
  c.fillStyle=color
  if(!r||!c.roundRect)return c.fillRect(x,y,w,h)
  c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 function label(text,x,y,size,width,color=navy,right=false,weight=700){
  c.font=weight+' '+size+'px "Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif'
  c.textBaseline='middle';c.textAlign=right?'right':'left';c.fillStyle=color
  c.fillText(text,x,y,width)
 }
 const n=groups.length,count=groups.flat().length,largest=Math.max(...groups.map(g=>g.length))
 const max=Math.max(...groups.map(sum))
 let layout={size:0}
 for(let cols=1;cols<=n;cols++){
  const rows=Math.ceil(n/cols),w=(2480-20*(cols-1))/cols,h=(1210-20*(rows-1))/rows
  const size=Math.min(w/13.5,h/(largest+3.65)/1.34)
  if(size>layout.size)layout={cols,rows,w,h,size}
 }
 const {cols,rows,w,h,size}=layout
 box(0,0,2560,1440,'#e8eef6');box(0,0,2560,148,gold)
 if(logo) c.drawImage(logo,28,2,144,144)
 label('핀백  ·  팀 배정표',logo?184:40,74,66,1550)
 label(n+'팀   /   총 '+count+'명',2516,74,49,700,navy,true)
 groups.forEach((g,i)=>{
  const row=Math.floor(i/cols),empty=Math.max(0,cols*(row+1)-n)
  const x=40+(i%cols+empty/2)*(w+20),y=174+row*(h+20)
  const u=h/(largest+3.65),pad=w*.045
  c.save();c.beginPath()
  if(c.roundRect)c.roundRect(x,y,w,h,Math.min(20,u*.36))
  else c.rect(x,y,w,h)
  c.clip()
  box(x,y,w,h,white)
  box(x,y,w,1.35*u,navy)
  label((i+1)+'팀',x+pad,y+.67*u,size*1.18,w*.5,gold)
  label(g.length+'명',x+w-pad,y+.67*u,size*.88,w*.36,white,true)
  box(x,y+1.35*u,w,1.15*u,'#fff1bb')
  label('핸디 '+teamBonus(g,max),x+pad,y+1.925*u,size*.85,w-2*pad,'#942b15')
  g.forEach((p,j)=>{
   const top=y+(2.5+j)*u
   if(j%2)box(x,top,w,u,'#f4f7fb')
   label(p.name,x+pad,top+u/2,size,w*.44)
   label(scoreText(p),x+w-pad,top+u/2,size*.94,w*.445,navy,true,500)
  })
  box(x,y+h-1.15*u,w,1.15*u,'#d7e4f4')
  label('보정합 '+Number(sum(g).toFixed(2)),x+pad,y+h-.575*u,size*.79,w*.46)
  label('평균 '+avg(g).toFixed(1),x+w-pad,y+h-.575*u,size*.79,w*.425,navy,true)
  c.restore()
 })
 label('에버(+개인 핸디)     ·     팀 핸디(+개인 핸디 합 → 총 핸디)',42,1411,28,1950,navy,false,500)
 label('TEAM PIN 100',2516,1411,27,470,navy,true)
 return canvas
}

async function teamPicture(){
 const groups=copy(S.groups)
 pop('<div id=teamPreview>전체 팀 이미지를 만드는 중…</div>')
 const host=$('teamPreview')
 try{
  const logo=new Image()
  logo.src='adaptive.png'
  const canvas=drawTeams(groups,await logo.decode().then(()=>logo,()=>null))
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw Error()
  if(!d.open||!host.isConnected)return
  const file=new File([blob],'핀백-팀배정-'+Date.now()+'.png',{type:'image/png'})
  const url=URL.createObjectURL(file)
  d.addEventListener('close',()=>{setTimeout(()=>URL.revokeObjectURL(url),60000);host.replaceChildren()},{once:true})
  host.innerHTML='<b>팀 배정표 · '+groups.length+'팀 '+groups.flat().length+'명</b><img alt="전체 팀 배정 미리보기" style="width:100%;display:block;margin:12px 0"><section><button class=navy>공유</button><button class=sel>저장</button><button>복사</button></section><small role=status>가로 16:9 PNG · 이름과 점수가 포함됩니다.</small>'
  host.querySelector('img').src=url
  const [share,saveImage,duplicate]=host.querySelectorAll('button')
  const note=msg=>host.querySelector('small').textContent=msg
  share.hidden=!(navigator.share&&navigator.canShare?.({files:[file]}))
  share.onclick=async()=>{
   try{await navigator.share({files:[file]})}
   catch(e){if(e.name!=='AbortError')note('이미지를 저장한 뒤 채팅방에 첨부해 주세요.')}
  }
  saveImage.onclick=()=>{
   const a=document.createElement('a')
   a.href=url;a.download=file.name;host.append(a);a.click();a.remove()
   note('다운로드 폴더 또는 파일 앱을 확인하세요.')
  }
  duplicate.hidden=!(navigator.clipboard?.write&&window.ClipboardItem)
  duplicate.onclick=async()=>{
   try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);note('이미지를 복사했습니다. 채팅창에 붙여넣으세요.')}
   catch{note('복사를 지원하지 않거나 권한이 없습니다. 저장을 이용하세요.')}
  }
 }catch{host.textContent='이미지를 만들지 못했습니다. 창을 닫고 다시 시도하세요.'}
}
