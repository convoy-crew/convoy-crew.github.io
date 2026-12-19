const $=id=>document.getElementById(id)
const videoEl=$('video'),preview=$('preview'),primary=$('primary'),item=$('item'),original=$('original'),dialog=document.querySelector('dialog')
const sample=preview.src
// Rough illustrative ranges in thousands of KRW, followed by ImageNet class IDs.
const catalog=[
['무선 헤드폰',50,120],['스마트폰',100,500,487],['노트북',180,650,620,681],['태블릿',100,400,590],['무선 이어폰',25,100],['스마트워치',50,180,531],['카메라',150,650,759],['즉석 카메라',40,110,732],['모니터',50,200,664,782],['TV',80,400,851],['키보드',10,70,508],['마우스',5,45,673],['스피커',20,150,632],['데스크톱',150,650,527],['프린터',25,130,742],['프로젝터',50,350,745],['마이크',15,100,650],['게임기',80,350],['삼각대',10,60,872],['청소기',25,180,882],['전자레인지',20,70,651],['커피 머신',40,250,550],['세탁기',70,350,897],['냉장고',60,400,760],['선풍기',10,50,545],['토스터',8,40,859],['다리미',5,30,606],['식기세척기',100,400,534],['스탠드 조명',10,60,619,846],['책장',10,70,453],['테이블',20,120,532],['의자',10,90,559,765],['소파',50,300,831],['시계',5,40,409,530,892],['머그컵',2,12,504],['꽃병',5,30,883],['화분',3,30,738],['운동화',20,90,770],['백팩',15,80,414],['핸드백',20,150,748],['지갑',10,70,893],['선글라스',10,80,836,837],['청바지',8,40,608],['자전거',60,350,444,671],['헬멧',15,90,518],['통기타',40,200,402],['일렉 기타',80,350,546],['바이올린',50,250,889],['피아노',100,600,881],['우산',3,15],['여행 가방',20,100],['테니스 라켓',25,130],['스케이트보드',15,80],['공',3,25],['물병',2,15],['와인잔',2,20],['그릇',2,18],['침대',50,300],['리모컨',3,20],['오븐',25,160],['책',2,12],['인형',3,25],['헤어드라이어',10,60],['기타 물건',0,0]]
item.add(new Option('품목을 선택해 주세요',''))
catalog.forEach(([name],i)=>item.add(new Option(name,i)))
let network,mode='home',condition=1,session=0,isExample=false
const fmt=n=>n.toLocaleString('ko-KR')
const show=(id,on)=>$(id).hidden=!on
function button(label,icon='camera'){
 primary.innerHTML='<svg><use href="#'+icon+'"/></svg><span>'+label+'</span>'
}
function stop(){
 endTracking()
 videoEl.srcObject?.getTracks().forEach(t=>t.stop())
 videoEl.srcObject=null
 show('video',false)
}
function home(message){
 session++
 stop()
 mode='home'
 document.body.classList.remove('done')
 preview.src=sample
 preview.alt='무선 헤드폰 예시'
 $('title').textContent='오늘 내 몸값은 얼마?'
 $('sub').textContent=message||'친구는 랜덤 몸값, 물건은 예상 중고가!'
 $('badge').textContent='예시'
 for(const id of ['example','actions','badge','upload'])show(id,true)
 show('result',false)
 show('busy',false)
 button('실시간 가격표 켜기')
 window.scrollTo(0,0)
}
let facing='environment'
async function openCamera(){
 if(!navigator.mediaDevices?.getUserMedia||mode==='native')return $('capture').click()
 const id=++session
 mode='starting'
 button('카메라 연결 중…')
 try{
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:1280}},audio:false})
 if(session!==id)return stream.getTracks().forEach(t=>t.stop())
 videoEl.srcObject=stream
 videoEl.classList.toggle('mirror',(stream.getVideoTracks()[0]?.getSettings?.().facingMode||facing)==='user')
 show('video',true)
 await videoEl.play()
 if(session!==id)return
 mode='live'
 show('example',false)
 $('badge').textContent='촬영 중'
 $('title').textContent='물건을 가운데 맞춰 주세요'
 $('sub').textContent='밝은 곳에서 한 번에 한 개씩 찍어 주세요.'
 button('촬영하고 가격 보기')
 if(!window.offline)startTracking(id)
 }catch{
 if(session!==id)return
 home('카메라 미리보기를 열 수 없어요. 직접 촬영하거나 사진을 선택해 주세요.')
 mode='native'
 button('기본 카메라로 촬영')
 }
}
async function init(){
 if(!window.tf)await new Promise((ok,fail)=>{
 const s=document.createElement('script')
 s.onload=ok;s.onerror=fail;s.src='tf.min.js';document.head.append(s)
 })
 if(!window.offline&&!tf.wasm){
 try{
 await new Promise((ok,fail)=>{
 const s=document.createElement('script')
 s.onload=ok;s.onerror=fail;s.src='tf-backend-wasm.min.js';document.head.append(s)
 })
 if(!await tf.setBackend('wasm'))throw Error()
 }catch{await tf.setBackend('cpu')}
 }else if(window.offline)await tf.setBackend('cpu')
 const [meta,weightData]=window.offline?window.offline():await Promise.all([fetch('network.json').then(r=>r.json()),fetch('weights.bin').then(r=>r.arrayBuffer())])
 const base=await tf.loadLayersModel(tf.io.fromMemory({...meta,weightData}))
 const model=tf.model({inputs:base.inputs,outputs:[base.outputs[0],base.getLayer('global_average_pooling2d_1').output]})
 const ref=new Image()
 ref.src=sample
 await ref.decode()
 const vector=tf.tidy(()=>model.predict(inputTensor(crop(ref,ref.width,ref.height,false)))[1])
 const reference=await vector.data()
 vector.dispose()
 return {model,reference}
}
function load(){return network??=init().catch(err=>{network=null;throw err})}
function inputTensor(canvas){
 return tf.browser.fromPixels(canvas).resizeBilinear([224,224],true).toFloat().div(127.5).sub(1).expandDims()
}
function similarity(a,b){
 let dot=0,aa=0,bb=0
 for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i]}
 return dot/Math.sqrt(aa*bb)
}
async function classify(canvas){
 const {model,reference}=await load()
 const [prediction,features]=tf.tidy(()=>model.predict(inputTensor(canvas)))
 try{
 const scores=await prediction.data()
 const match=similarity(reference,await features.data())
 if(match>.78)return [{i:0,p:match}]
 const ranked=catalog.map(([name,l,h,...ids],i)=>({i,p:ids.reduce((a,k)=>a+scores[k],0)})).sort((a,b)=>b.p-a.p)
 return ranked.filter(x=>x.p>=.025).slice(0,3)
 }finally{prediction.dispose();features.dispose()}
}
function crop(source,w,h,live){
 const canvas=document.createElement('canvas')
 const ratio=live?videoEl.clientWidth/videoEl.clientHeight:1
 const side=Math.min(w,h,w/ratio,h*ratio)
 canvas.width=canvas.height=Math.min(900,Math.round(side))
 canvas.getContext('2d').drawImage(source,(w-side)/2,(h-side)/2,side,side,0,0,canvas.width,canvas.height)
 return canvas
}
async function analyze(canvas){
 const id=++session
 stop()
 mode='busy'
 preview.alt='분석할 사진'
 preview.src=canvas.toDataURL('image/jpeg',.86)
 for(const key of ['example','actions','badge'])show(key,false)
 show('busy',true)
 $('title').textContent='물건을 살펴보고 있어요'
 $('sub').textContent='첫 분석은 모델을 불러오느라 조금 더 걸릴 수 있어요.'
 let ranked=[],failed=false
 try{ranked=await classify(canvas)}catch(e){failed=true;console.error(e)}
 if(session===id)result(ranked,failed,false)
}
function result(ranked,failed,demo){
 isExample=demo
 mode='done'
 document.body.classList.add('done')
 for(const key of ['example','busy','upload'])show(key,false)
 for(const key of ['actions','result'])show(key,true)
 show('badge',demo)
 const best=ranked[0]
 const confident=best&&best.p>=.18
 $('title').textContent=demo?'예시 가격을 조정해 보세요':confident?catalog[best.i][0]+' 맞나요?':'어떤 물건인가요?'
 $('sub').textContent=demo?'상태와 구매가에 따라 예상 가격이 달라져요.':failed?'자동 분석을 불러오지 못했어요. 품목을 직접 선택해 주세요.':confident?'아래 추천 품목을 누르거나 직접 선택해 주세요.':'품목을 확신하기 어려워요. 직접 골라 주세요.'
 item.value=demo?'0':''
 original.value=''
 show('options',true)
 $('options').replaceChildren()
 ranked.slice(demo?1:0).forEach(({i})=>{
 const btn=document.createElement('button')
 btn.textContent=catalog[i][0]+' 선택'
 btn.onclick=()=>{item.value=i;item.onchange()}
 $('options').append(btn)
 })
 setCondition(1)
 button('다시 스캔하기')
 window.scrollTo(0,0)
}
function setCondition(i){
 condition=i
 Array.from($('conditions').children).forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j))
 estimate()
}
function estimate(){
 const paid=Number(original.value.replace(/\D/g,''))
 const product=catalog[item.value]
 let range=''
 if(product&&(paid||product[1])){
 const bounds=paid?[[.12,.28],[.3,.55],[.6,.8]][condition].map(x=>paid*x):product.slice(1,3).map(x=>x*[550,1000,1350][condition])
 const unit=bounds[0]>=10000?1000:bounds[0]>=1000?100:1
 range=bounds.map(x=>fmt(Math.round(x/unit)*unit)).join(' ~ ')+'원'
 }
 $('price').textContent=range||(!product?'품목을 선택해 주세요':'구매가를 입력해 주세요')
 $('basis').textContent=(paid?'구매가와 상태별 비율':'품목별 예시 가격과 상태')+' 기준 · 실거래가 미반영'
 return range
}
function historyList(){try{return JSON.parse(localStorage.getItem('lens-v1')||'[]')}catch{return []}}
function save(){
 const range=estimate()
 if(isExample||!range)return
 const entry=catalog[item.value][0]+' · '+$('conditions').children[condition].textContent+' / '+range
 try{localStorage.setItem('lens-v1',JSON.stringify([entry,...historyList()].slice(0,10)))}catch{}
}
function info(title,lines){
 const article=dialog.querySelector('article')
 article.replaceChildren()
 ;[title,...lines].forEach((line,i)=>{const node=document.createElement(i?'p':'h2');node.textContent=line;article.append(node)})
 dialog.showModal()
}
$('helpBtn').onclick=()=>info('얼마렌즈 사용법',['카메라로 컵, 휴대폰, 노트북, 의자 등을 비추면 최대 세 개까지 예상 가격표가 따라다녀요. 사람의 몸값과 한 줄 평은 외모와 무관하게 무작위로 나와요. 사람 가격표를 누르면 다시 뽑을 수 있어요. 리모컨과 스마트폰은 두 모델로 확인해요. 품목 확인이나 가격표를 누르면 직접 수정할 수 있어요.','모델명과 흠집은 자동으로 판별하지 않아요. 품목별 임의 기준가에 상태를 반영한 참고용 추정치이며 실거래가와 다를 수 있어요.','구매가 입력 시 사용감 많음은 12~28%, 보통은 30~55%, 거의 새것은 60~80%를 적용해요.','다시 스캔할 때 품목과 가격 기록만 이 브라우저에 최대 10건 남아요.','예시 사진 © C D-X / Unsplash · MobileNet · MediaPipe EfficientDet Lite0'])
$('historyBtn').onclick=()=>{const rows=historyList();info('최근 기록',rows.length?rows:['아직 기록이 없어요. 가격 확인 후 다시 스캔을 누르면 여기에 남아요.'])}
primary.onclick=()=>{
 if(mode==='done'){save();home();return}
 if(mode==='live'){
 if(videoEl.videoWidth)analyze(crop(videoEl,videoEl.videoWidth,videoEl.videoHeight,true))
 }else if(mode!=='starting')openCamera()
}
$('example').onclick=()=>{session++;stop();result([{i:0,p:1}],false,true)}
$('upload').onclick=()=>$('album').click()
for(const id of ['capture','album'])$(id).onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 const url=URL.createObjectURL(file),img=new Image()
 img.src=url
 try{await img.decode();await analyze(crop(img,img.naturalWidth,img.naturalHeight,false))}
 catch{home('사진을 읽을 수 없어요. JPG 또는 PNG 사진을 선택해 주세요.')}
 finally{URL.revokeObjectURL(url)}
}
original.oninput=()=>{const n=Number(original.value.replace(/\D/g,'').slice(0,9));original.value=n?fmt(n):'';estimate()}
item.onchange=()=>{
 if(!isExample&&item.value!==''){
 $('title').textContent=catalog[item.value][0]+' 예상 가격'
 $('sub').textContent='사용 상태와 구매가를 반영할 수 있어요.'
 show('options',false)
 }
 estimate()
}
Array.from($('conditions').children).forEach((btn,i)=>btn.onclick=()=>setCondition(i))
function pause(){if(['live','starting'].includes(mode))home()}
window.addEventListener('pagehide',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})

// Live detection uses the same "보통" ranges as the photo estimator.
const liveNames={
 person:'사람',
 bicycle:'자전거',backpack:'백팩',umbrella:'우산',handbag:'핸드백',suitcase:'여행 가방',
 'sports ball':'공',skateboard:'스케이트보드','tennis racket':'테니스 라켓',
 bottle:'물병','wine glass':'와인잔',cup:'머그컵',bowl:'그릇',chair:'의자',couch:'소파',
 'potted plant':'화분',bed:'침대','dining table':'테이블',tv:'TV',laptop:'노트북',
 mouse:'마우스',remote:'리모컨',keyboard:'키보드','cell phone':'스마트폰',
 microwave:'전자레인지',oven:'오븐',toaster:'토스터',refrigerator:'냉장고',
 book:'책',clock:'시계',vase:'꽃병','teddy bear':'인형','hair drier':'헤어드라이어'
}
let detectorPromise,liveTimer,tracks=[]
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
async function detector(){
 const {FilesetResolver,ObjectDetector}=await import('./vision/vision_bundle.mjs')
 const wasm=await FilesetResolver.forVisionTasks(new URL('vision/wasm',document.baseURI).href)
 return ObjectDetector.createFromOptions(wasm,{
  baseOptions:{modelAssetPath:new URL('vision/detector.tflite',document.baseURI).href},
  runningMode:'VIDEO',scoreThreshold:.32,maxResults:10,categoryAllowlist:Object.keys(liveNames)
 })
}
// Alternate wide and central views. Compare detections after mapping back to preview coordinates.
let evidence=[]
function overlap(a,b){
 const dx=Math.max(0,Math.min(a.x+a.w/2,b.x+b.w/2)-Math.max(a.x-a.w/2,b.x-b.w/2))
 const dy=Math.max(0,Math.min(a.y+a.h/2,b.y+b.h/2)-Math.max(a.y-a.h/2,b.y-b.h/2))
 return dx*dy/(a.w*a.h+b.w*b.h-dx*dy||1)
}
function confirmObjects(found,w,h,zoom,now){
 const frame=[]
 for(const {categories,boundingBox:b} of found){
  if(!b)continue
  const {categoryName:key,score}=categories[0]
  if(!liveNames[key]||score<.33||b.width*b.height<w*h*.002)continue
  const d={key,score,zoom,now,x:(b.originX+b.width/2)/w,y:(b.originY+b.height/2)/h,w:b.width/w,h:b.height/h}
  if(frame.some(f=>overlap(d,f)>.56))continue
  frame.push(d)
 }
 evidence=evidence.filter(f=>now-f.now<1050).slice(-5)
 evidence.push({now,frame})
 const accepted=[]
 for(const d of frame){
  const matches=evidence.map(f=>f.frame.find(o=>o.key===d.key&&(overlap(o,d)>.3||
    (Math.hypot(o.x-d.x,o.y-d.y)<.105&&Math.min(o.w,d.w)>.55*Math.max(o.w,d.w))))).filter(Boolean)
  const peak=Math.max(...matches.map(o=>o.score))
  if(d.key==='person'){
   if(matches.length<2||peak<.56)continue
  }else if(d.key==='remote'){
   // A single confident remote prediction must not eclipse a phone, mouse or keyboard.
   if(matches.length<3||peak<.62||!matches.some(o=>o.zoom!==zoom&&o.score>=.42))continue
   if(evidence.slice(-3).some(f=>f.frame.some(o=>['cell phone','mouse','keyboard'].includes(o.key)&&overlap(o,d)>.32&&o.score>.37)))continue
  }else if(peak<.38||matches.length<(peak>=.5?2:3))continue
  accepted.push({categories:[{categoryName:d.key,score:d.score}],boundingBox:{originX:(d.x-d.w/2)*w,originY:(d.y-d.h/2)*h,width:d.w*w,height:d.h*h}})
 }
 return accepted.sort((a,b)=>Number(b.categories[0].categoryName==="person")-Number(a.categories[0].categoryName==="person"))
}
function endTracking(){
 evidence=[]
 clearTimeout(liveTimer)
 tracks=[]
 $('tracks').replaceChildren()
 document.body.classList.remove('scanning')
 show('closeLive',false)
 show('snap',false)
 show('flip',false)
}
$('closeLive').onclick=()=>home()
// Do not price lookalike handheld objects using a detector label alone.
const sensitive=new Map([['리모컨',761],['스마트폰',487]])
let checking=false
function paintTag(t){
 const label=t.manual||(!sensitive.has(t.name)||t.verified?t.name:null)
 if(t.label===label)return
 t.label=label
 t.node.classList.toggle('uncertain',!label)
 t.node.replaceChildren()
 if(!label){
  t.node.textContent='품목 확인 ›'
  return
 }
 if(label==='사람'){
  const amount=document.createElement('strong')
  t.joke??=pickJoke()
  t.node.classList.add('joke')
  amount.textContent=t.joke[0]
  t.node.append(t.joke[1],amount)
  t.node.setAttribute('aria-label',t.joke.join(' ')+' · 다시 뽑기')
  return
 }
 const [,low,high]=catalog.find(row=>row[0]===label)
 const value=document.createElement('strong')
 value.textContent=fmt(low*1000)+' ~ '+fmt(high*1000)+'원'
 t.node.append(label,value)
}
function correctTag(t){
 if(dialog.open||!tracks.includes(t))return
 const article=dialog.querySelector('article')
 const heading=document.createElement('h2')
 heading.textContent='어떤 물건인가요?'
 const text=document.createElement('p')
 text.textContent='지금 추적 중인 물건에만 적용돼요.'
 const select=document.createElement('select')
 select.setAttribute('aria-label','물건 종류')
 select.add(new Option('품목 선택',''))
 for(const [name,low] of catalog)if(low)select.add(new Option(name,name))
 select.value=t.manual||''
 select.onchange=()=>{
  if(!select.value)return
  if(tracks.includes(t)){
   t.manual=select.value
   paintTag(t)
  }
  dialog.close()
 }
 article.replaceChildren(heading,text,select)
 dialog.showModal()
}
function newTag(name){
 const node=document.createElement('button')
 node.className='priceTag'
 const dot=document.createElement('span')
 dot.className='anchor'
 $('tracks').append(dot,node)
 const t={node,dot,name,hits:0,votes:0,checked:-Infinity}
 node.onclick=()=>{
  if(name!=='사람')return correctTag(t)
  t.joke=pickJoke(t.joke)
  t.label=null
  paintTag(t)
 }
 paintTag(t)
 return t
}
async function verifyHandheld(frame,now){
 if(checking)return
 const t=tracks.filter(t=>t.last===now&&!t.manual&&sensitive.has(t.name)&&
  now-t.checked>(t.verified?800:t.votes?170:450)).sort((a,b)=>a.checked-b.checked)[0]
 if(!t)return
 t.checked=now
 const {box:b}=t
 if(Math.min(b.width,b.height)<26||Math.max(b.width,b.height)<58){
  t.votes=0;t.verified=false;paintTag(t);return
 }
 const c=document.createElement('canvas')
 c.width=c.height=224
 const ctx=c.getContext('2d',{alpha:false})
 const side=Math.max(b.width,b.height)*1.12
 ctx.fillStyle='#888'
 ctx.fillRect(0,0,224,224)
 ctx.drawImage(frame,b.originX+(b.width-side)/2,b.originY+(b.height-side)/2,side,side,0,0,224,224)
 checking=true
 const id=session,x=t.x,y=t.y
 let agrees=false
 try{
  const {model}=await load()
  if(id!==session||!tracks.includes(t))return
  agrees=tf.tidy(()=>{
   const scores=model.predict(inputTensor(c))[0].dataSync()
   const i=sensitive.get(t.name)
   // ImageNet splits hand-held devices between cellphone, handheld computer and iPod.
   const best=Math.max(...scores)
   if(i===487&&scores[487]>=.08&&scores[487]+scores[590]+scores[605]>=.55&&
      Math.max(scores[487],scores[590],scores[605])===best)return true
   return scores[i]>=.25&&scores[i]===best
  })
 }catch{
  // A missing secondary model must never count as confirmation.
  t.checked=performance.now()+5000
 }finally{checking=false}
 if(id!==session||!tracks.includes(t)||t.manual||Math.hypot(t.x-x,t.y-y)>.14||performance.now()-now>850)return
 t.votes=agrees?t.votes+1:0
 t.verified=t.votes>=2
 paintTag(t)
}
function positionTags(found,w,h,now){
 const remaining=new Set(tracks),next=[]
 for(const {categories,boundingBox:b} of found){
  const name=liveNames[categories[0].categoryName]
  if(!name||!b)continue
  const x=clamp((b.originX+b.width/2)/w,0,1),y=clamp((b.originY+b.height/2)/h,0,1)
  const distance=t=>Math.hypot(t.x-x,t.y-y)
  if(next.some(t=>t.name===name&&distance(t)<.08))continue
  const old=[...remaining].filter(t=>t.name===name&&distance(t)<(sensitive.has(name)||t.manual ? .14 : .38)).sort((a,b)=>distance(a)-distance(b))[0]
  if(name!=='사람'&&next.some(t=>Math.hypot(t.x-x,t.y-y)<.055&&t.name!==name))continue
  const t=old||newTag(name)
  remaining.delete(t)
  t.x=old?x*.78+t.x*.22:x
  t.y=old?y*.78+t.y*.22:y
  t.box=b
  t.last=now
  t.hits++
  next.push(t)
  if(next.length===3)break
 }
 for(const t of remaining){
  if(now-t.last<470&&next.length<3&&!next.some(n=>Math.hypot(n.x-t.x,n.y-t.y)<.07&&n.name!==t.name)&&!next.some(n=>n.name===t.name&&n.hits===1))next.push(t)
  else{t.node.remove();t.dot.remove()}
 }
 tracks=next
 const width=videoEl.clientWidth,height=videoEl.clientHeight,placed=[]
 for(const t of tracks){
  const x=(videoEl.classList.contains('mirror')?1-t.x:t.x)*width,y=t.name==='사람'?Math.max(85,(t.box.originY+t.box.height*.14)/h*height):t.y*height
  const tw=t.node.offsetWidth,th=t.node.offsetHeight
  const left=clamp(x-tw/2,6,width-tw-6)
  const candidates=[y-th-16,y+16,y-th*2-26,y+th+26].map(v=>clamp(v,54,height-th-8))
  const top=candidates.find(v=>placed.every(p=>Math.abs(p.top-v)>th+4||Math.abs(p.left-left)>tw+4))
  t.node.style.visibility=t.dot.style.visibility=top==null?'hidden':'visible'
  if(top==null)continue
  if(t.fixed&&Math.abs(t.fixed.left-left)<9&&Math.abs(t.fixed.top-top)<12&&tw===t.fixed.tw){
   placed.push(t.fixed)
   continue
  }
  t.fixed={left,top,tw}
  placed.push(t.fixed)
  t.dot.style.transform='translate('+x+'px,'+y+'px)'
  t.node.style.transform='translate('+left+'px,'+top+'px)'
 }
 $('badge').textContent=tracks.length?'실시간 · '+tracks.length+'개':'사람이나 물건을 비춰 주세요'
}
async function startTracking(id){
 const active=()=>session===id&&mode==='live'
 document.body.classList.add('scanning')
 show('flip',true)
 show('snap',true)
 show('closeLive',true)
 $('badge').textContent='가격표 준비 중…'
 $('sub').textContent='몸값은 장난용 랜덤 · 물건 가격은 추정치'
 button('물건 분석')
 const frame=document.createElement('canvas'),ctx=frame.getContext('2d',{alpha:false})
 function fallback(err){
  if(!active())return
  console.warn(err)
  endTracking()
  show('closeLive',true)
  $('badge').textContent='사진 모드'
  $('sub').textContent='실시간 분석을 열 수 없어요. 사진으로 확인해 주세요.'
 }
 try{
  const model=await (detectorPromise??=detector().catch(e=>{detectorPromise=null;throw e}))
  let last=-1,zoom=false
  const square=document.createElement("canvas"),detail=square.getContext("2d",{alpha:false})
  function tick(){
   if(!active())return
   try{
    const v=videoEl,sw=v.videoWidth,sh=v.videoHeight
    if(v.readyState>=2&&sw&&sh&&v.clientWidth&&v.clientHeight&&last!==v.currentTime){
     last=v.currentTime
     // Match the exact center crop displayed by object-fit: cover.
     const ratio=v.clientWidth/v.clientHeight
     const cw=Math.min(sw,sh*ratio),ch=Math.min(sh,sw/ratio)
     const w=Math.round(448*Math.min(1,ratio)),h=Math.round(448*Math.min(1,1/ratio))
     if(frame.width!==w||frame.height!==h){frame.width=w;frame.height=h}
     ctx.drawImage(v,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,w,h)
     const now=performance.now()
     const side=Math.min(w,h),dx=(w-side)/2,dy=(h-side)/2
     if(zoom){
      if(square.width!==side)square.width=square.height=side
      detail.drawImage(frame,-dx,-dy)
     }
     const detections=model.detectForVideo(zoom?square:frame,now).detections
     if(zoom)for(const {boundingBox:b} of detections){
      b.originX+=dx;b.originY+=dy
     }
     const ready=confirmObjects(detections,w,h,zoom,now)
     // A central crop can cut a person in half. Prefer recent full-frame coordinates.
     if(zoom)for(const d of ready){
      if(d.categories[0].categoryName!=='person')continue
      const b=d.boundingBox
      const recent=evidence.at(-2)?.frame.find(o=>o.key==='person'&&
       Math.abs(o.x-(b.originX+b.width/2)/w)<.16&&Math.abs(o.y-(b.originY+b.height/2)/h)<.23)
      if(recent)d.boundingBox={originX:(recent.x-recent.w/2)*w,originY:(recent.y-recent.h/2)*h,width:recent.w*w,height:recent.h*h}
     }
     positionTags(ready,w,h,now)
     verifyHandheld(frame,now)
     zoom=!zoom
    }
    liveTimer=setTimeout(tick,60)
   }catch(e){fallback(e)}
  }
  tick()
 }catch(e){fallback(e)}
}

const jokes=[
 ['3,500원','붕어빵 한 봉지에 섭외 가능'],
 ['8조 2천억 원','이적료로 구단 파산'],
 ['77,777원','오늘의 행운 담당'],
 ['1억 8천만 원','엄마한텐 비밀로 해'],
 ['4,500원','아아 한 잔이면 출동'],
 ['100조 원','국가 예산 회의 소집'],
 ['29,900원','지금 주문하면 내일 도착'],
 ['9억 9천만 원','10억에서 친구 할인'],
 ['5,000억 원','재벌 3세도 할부 문의'],
 ['12,345원','가격까지 줄 세우는 타입'],
 ['1조 원','일단 계약금은 떡볶이로'],
 ['36,500원','하루 100원씩 1년 구독']
]
function pickJoke(old){
 const options=jokes.filter(j=>j!==old&&!tracks.some(t=>t.joke===j))
 return options[Math.floor(Math.random()*options.length)]
}
$('flip').onclick=()=>{
 if(mode!=='live')return
 facing=videoEl.classList.contains('mirror')?'environment':'user'
 stop()
 openCamera()
}
$('snap').onclick=()=>{
 if(mode!=='live'||!videoEl.videoWidth)return
 const tags=tracks.filter(t=>t.label&&t.node.style.visibility==='visible')
 if(!tags.length){$('badge').textContent='가격표가 뜨면 찍어 주세요';return}
 const w=videoEl.clientWidth,h=videoEl.clientHeight
 const canvas=document.createElement('canvas')
 const scale=Math.min(1080/w,1920/(h+56))
 canvas.width=Math.round(w*scale);canvas.height=Math.round((h+56)*scale)
 const c=canvas.getContext('2d')
 c.scale(scale,scale)
 c.save()
 if(videoEl.classList.contains('mirror')){c.translate(w,0);c.scale(-1,1)}
 const sw=videoEl.videoWidth,sh=videoEl.videoHeight,r=Math.max(w/sw,h/sh)
 c.drawImage(videoEl,(w-sw*r)/2,(h-sh*r)/2,sw*r,sh*r)
 c.restore()
 const base=videoEl.getBoundingClientRect()
 c.textAlign='center'
 for(const t of tags){
  const box=t.node.getBoundingClientRect(),dot=t.dot.getBoundingClientRect()
  const x=box.left-base.left,y=box.top-base.top
  c.fillStyle=t.joke?'#ffdf53':'#121a30'
  c.beginPath();c.roundRect(x,y,box.width,box.height,13);c.fill()
  c.beginPath();c.arc(dot.left-base.left+7,dot.top-base.top+7,6,0,Math.PI*2);c.fill()
  c.lineWidth=2;c.strokeStyle='#fff';c.stroke()
  c.fillStyle=t.joke?'#121a30':'#fff'
  c.font='bold 12px sans-serif'
  c.fillText(t.node.firstChild.textContent,x+box.width/2,y+20,box.width-16)
  c.font='bold 16px sans-serif'
  c.fillText(t.node.lastChild.textContent,x+box.width/2,y+box.height-12,box.width-16)
 }
 c.fillStyle='#121a30';c.fillRect(0,h,w,57)
 c.fillStyle='#ffdf53';c.font='bold 16px sans-serif'
 c.fillText('얼마렌즈  ·  너도 찍어봐!',w/2,h+23)
 c.fillStyle='#fff';c.font='12px sans-serif'
 c.fillText('랜덤 몸값은 재미로만  ·  물건 가격은 추정치',w/2,h+43)
 const article=dialog.querySelector('article')
 const img=new Image()
 img.alt='가격표가 담긴 사진';img.className='sharePhoto'
 const note=document.createElement('p')
 note.textContent='함께 찍힌 사람에게 공유해도 되는지 먼저 물어보세요.'
 const share=document.createElement('button')
 share.textContent='사진 공유';share.className='shareButton'
 const saveLink=document.createElement('a')
 saveLink.textContent='사진 저장';saveLink.download='얼마렌즈.jpg'
 const title=document.createElement('h2')
 title.textContent='가격표 한 컷'
 article.replaceChildren(title,img,note)
 dialog.showModal()
 canvas.toBlob(blob=>{
  if(!blob||!dialog.open||!article.contains(img))return
  const url=URL.createObjectURL(blob)
  saveLink.href=img.src=url
  dialog.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
  const files=[new File([blob],saveLink.download,{type:blob.type})]
  if(navigator.canShare?.({files})){
   share.onclick=async()=>{
    try{await navigator.share({files,text:'너도 찍어봐! https://convoy-crew.github.io/price-lens/'})}
    catch(e){if(e.name!=='AbortError')note.textContent='사진을 저장해서 공유해 주세요.'}
   }
   article.append(share)
  }
  article.append(saveLink)
 },'image/jpeg',.92)
}
