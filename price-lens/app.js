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
 $('title').textContent='이 물건, 얼마일까?'
 $('sub').textContent=message||'카메라로 비추면 물건 위에 예상 중고가가 떠요.'
 $('badge').textContent='예시'
 for(const id of ['example','actions','badge','upload'])show(id,true)
 show('result',false)
 show('busy',false)
 button('실시간 가격표 켜기')
 window.scrollTo(0,0)
}
async function openCamera(){
 if(!navigator.mediaDevices?.getUserMedia||mode==='native')return $('capture').click()
 const id=++session
 mode='starting'
 button('카메라 연결 중…')
 try{
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false})
 if(session!==id)return stream.getTracks().forEach(t=>t.stop())
 videoEl.srcObject=stream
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
$('helpBtn').onclick=()=>info('얼마렌즈 사용법',['카메라로 컵, 휴대폰, 노트북, 의자 등을 비추면 최대 세 개까지 예상 가격표가 따라다녀요. 인식되지 않으면 사진으로 확인해 주세요.','모델명과 흠집은 자동으로 판별하지 않아요. 품목별 임의 기준가에 상태를 반영한 참고용 추정치이며 실거래가와 다를 수 있어요.','구매가 입력 시 사용감 많음은 12~28%, 보통은 30~55%, 거의 새것은 60~80%를 적용해요.','다시 스캔할 때 품목과 가격 기록만 이 브라우저에 최대 10건 남아요.','예시 사진 © C D-X / Unsplash · MobileNet · MediaPipe EfficientDet Lite0'])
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
  if(d.key==='remote'){
   // A single confident remote prediction must not eclipse a phone, mouse or keyboard.
   if(matches.length<3||peak<.62||!matches.some(o=>o.zoom!==zoom&&o.score>=.42))continue
   if(evidence.slice(-3).some(f=>f.frame.some(o=>['cell phone','mouse','keyboard'].includes(o.key)&&overlap(o,d)>.32&&o.score>.37)))continue
  }else if(peak<.38||matches.length<(peak>=.5?2:3))continue
  accepted.push({categories:[{categoryName:d.key,score:d.score}],boundingBox:{originX:(d.x-d.w/2)*w,originY:(d.y-d.h/2)*h,width:d.w*w,height:d.h*h}})
 }
 return accepted
}
function endTracking(){
 evidence=[]
 clearTimeout(liveTimer)
 tracks=[]
 $('tracks').replaceChildren()
 document.body.classList.remove('scanning')
 show('closeLive',false)
}
$('closeLive').onclick=()=>home()
function newTag(name){
 const [,low,high]=catalog.find(row=>row[0]===name)
 const node=document.createElement('div')
 node.className='priceTag'
 const dot=document.createElement('span')
 dot.className='anchor'
 const value=document.createElement('strong')
 node.append(name,value)
 value.textContent=fmt(low*1000)+' ~ '+fmt(high*1000)+'원'
 $('tracks').append(dot,node)
 return {node,dot,name,hits:0}
}
function positionTags(found,w,h,now){
 const remaining=new Set(tracks),next=[]
 for(const {categories,boundingBox:b} of found){
  const name=liveNames[categories[0].categoryName]
  if(!name||!b)continue
  const x=clamp((b.originX+b.width/2)/w,0,1),y=clamp((b.originY+b.height/2)/h,0,1)
  const distance=t=>Math.hypot(t.x-x,t.y-y)
  if(next.some(t=>t.name===name&&distance(t)<.08))continue
  const old=[...remaining].filter(t=>t.name===name&&distance(t)<.38).sort((a,b)=>distance(a)-distance(b))[0]
  if(next.some(t=>Math.hypot(t.x-x,t.y-y)<.055&&t.name!==name))continue
  const t=old||newTag(name)
  remaining.delete(t)
  t.x=old?x*.78+t.x*.22:x
  t.y=old?y*.78+t.y*.22:y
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
  const x=t.x*width,y=t.y*height
  const tw=t.node.offsetWidth,th=t.node.offsetHeight
  const left=clamp(x-tw/2,6,width-tw-6)
  const candidates=[y-th-16,y+16,y-th*2-26,y+th+26].map(v=>clamp(v,54,height-th-8))
  const top=candidates.find(v=>placed.every(p=>Math.abs(p.top-v)>th+4||Math.abs(p.left-left)>tw+4))
  t.node.style.visibility=t.dot.style.visibility=top==null?'hidden':'visible'
  if(top==null)continue
  placed.push({left,top})
  t.dot.style.transform='translate('+x+'px,'+y+'px)'
  t.node.style.transform='translate('+left+'px,'+top+'px)'
 }
 $('badge').textContent=tracks.length?'실시간 · '+tracks.length+'개':'물건을 중앙에 맞춰 주세요'
}
async function startTracking(id){
 const active=()=>session===id&&mode==='live'
 document.body.classList.add('scanning')
 show('closeLive',true)
 $('badge').textContent='가격표 준비 중…'
 $('sub').textContent='보통 상태 기준 예상 중고가 · 실거래가 미반영'
 button('사진으로 자세히 보기')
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
     positionTags(confirmObjects(detections,w,h,zoom,now),w,h,now)
     zoom=!zoom
    }
    liveTimer=setTimeout(tick,60)
   }catch(e){fallback(e)}
  }
  tick()
 }catch(e){fallback(e)}
}
