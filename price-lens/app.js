const $=id=>document.getElementById(id)
const videoEl=$('video'),preview=$('preview'),primary=$('primary'),dialog=document.querySelector('dialog')
const sample=preview.src
// Rough illustrative ranges in thousands of KRW, followed by ImageNet class IDs.
const catalog=[
['무선 헤드폰',50,120],['스마트폰',100,500,487],['노트북',180,650,620,681],['태블릿',100,400,590],['무선 이어폰',25,100],['스마트워치',50,180,531],['카메라',150,650,759],['즉석 카메라',40,110,732],['모니터',50,200,664,782],['TV',80,400,851],['키보드',10,70,508],['마우스',5,45,673],['스피커',20,150,632],['데스크톱',150,650,527],['프린터',25,130,742],['프로젝터',50,350,745],['마이크',15,100,650],['게임기',80,350],['삼각대',10,60,872],['청소기',25,180,882],['전자레인지',20,70,651],['커피 머신',40,250,550],['세탁기',70,350,897],['냉장고',60,400,760],['선풍기',10,50,545],['토스터',8,40,859],['다리미',5,30,606],['식기세척기',100,400,534],['스탠드 조명',10,60,619,846],['책장',10,70,453],['테이블',20,120,532],['의자',10,90,559,765],['소파',50,300,831],['시계',5,40,409,530,892],['머그컵',2,12,504],['꽃병',5,30,883],['화분',3,30,738],['운동화',20,90,770],['백팩',15,80,414],['핸드백',20,150,748],['지갑',10,70,893],['선글라스',10,80,836,837],['청바지',8,40,608],['자전거',60,350,444,671],['헬멧',15,90,518],['통기타',40,200,402],['일렉 기타',80,350,546],['바이올린',50,250,889],['피아노',100,600,881],['우산',3,15],['여행 가방',20,100],['테니스 라켓',25,130],['스케이트보드',15,80],['공',3,25],['물병',2,15],['와인잔',2,20],['그릇',2,18],['침대',50,300],['리모컨',3,20],['오븐',25,160],['책',2,12],['인형',3,25],['헤어드라이어',10,60,589],
["자동차", 6500, 23500, 407, 436, 468, 479, 511, 609, 656, 817],
["오토바이", 800, 4200, 665, 670],
["트럭", 6000, 18000, 717],
["벤치", 25, 115],
["고양이", 0, 0],
["강아지", 0, 0],
["넥타이", 3, 19, 457],
["원반", 2, 12],
["스키", 60, 320, 795],
["스노보드", 70, 350],
["연", 3, 17],
["야구 방망이", 15, 95],
["야구 글러브", 20, 140],
["서핑 보드", 100, 400],
["포크", 1, 5],
["칼", 5, 35, 499],
["숟가락", 1, 5],
["바나나", 0.5, 1.5, 954],
["사과", 1, 3, 948],
["샌드위치", 4, 9],
["오렌지", 1, 3, 950],
["브로콜리", 1, 5, 937],
["당근", 0.5, 1.5],
["핫도그", 2, 5, 934],
["피자", 12, 28, 963],
["도넛", 2, 5],
["케이크", 15, 45],
["변기", 50, 150],
["세면대", 50, 190, 896],
["가위", 2, 10],
["칫솔", 1, 5],
["볼펜", 1, 5, 418],
["만년필", 15, 85, 563],
["후드티", 10, 50, 841],
["드라이버", 2, 12, 784],
["옷장", 30, 170, 894],
["양말", 1, 5, 806],
["책상", 20, 130, 526],
["주전자", 8, 32, 849, 505],
["체중계", 5, 35, 778],
["베개", 5, 25, 721],
["이불", 10, 60, 750],
["조이스틱", 10, 60, 613],
["쌍안경", 15, 85, 447],
["망치", 3, 15, 587],
["재봉틀", 40, 180, 786],
["손전등", 3, 27, 862],
["쓰레기통", 3, 25, 412],
["프라이팬", 5, 35, 567, 909],
["향수", 20, 120, 711],
["립스틱", 5, 25, 629],
["라디오", 5, 45, 754],
["목걸이", 15, 135, 679],
["아령", 5, 35, 543],
["필통", 2, 12, 709],
["외장 하드", 15, 105, 592],
["양초", 3, 15, 470],
["바구니", 3, 17, 790],
["아기 침대", 25, 175, 520],
["침낭", 10, 90, 797],
["라이터", 1, 9, 626],
["휴지", 1, 3, 999],
["아이스크림", 2, 6, 928],
["햄버거", 4, 12, 933],
["딸기", 4, 12, 949],
["파인애플", 3, 9, 953],
["피망", 1, 3, 945],
["레몬", 1, 3, 951],
["선크림", 5, 25, 838],
["장갑", 3, 27, 658],
["가디건", 10, 60, 474],
["자물쇠", 2, 14, 695],
["냄비", 8, 42, 521],
["빗자루", 2, 12, 462]]
let network,mode='home',session=0
function amount([,low,high]){
 return fmt((low+high)*500)+'원'
}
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
 show('price',false)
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
 for(const key of ['example','actions','badge','price'])show(key,false)
 show('busy',true)
 $('title').textContent='물건을 살펴보고 있어요'
 $('sub').textContent='첫 분석은 모델을 불러오느라 조금 더 걸릴 수 있어요.'
 let ranked=[],failed=false
 try{
  if(!window.offline)await loadExtras()
  const sceneScores=inspectScene(canvas)
  const scene=sceneChoice(sceneScores)
  if(scene&&scene.p>=.48&&!sensitive.has(catalog[scene.i][0]))ranked=[scene]
  else{
   ranked=await classify(canvas)
   if(scene&&ranked[0]?.i===scene.i)ranked[0].p=Math.min(1,ranked[0].p+scene.p*.65)
   if(sceneScores.length&&ranked[0]&&sensitive.has(catalog[ranked[0].i][0])&&
      scene?.i!==ranked[0].i&&!(catalog[ranked[0].i][0]==='스마트폰'&&phoneEvidence(sceneScores)))ranked=[]
  }
 }catch(e){failed=true;console.error(e)}
 if(session===id)result(ranked,failed)
}
function result(ranked,failed){
 mode='done'
 document.body.classList.add('done')
 show('busy',false)
 show('upload',false)
 show('actions',true)
 show('price',true)
 const [best,second]=ranked
 const known=best&&best.p>=.38&&best.p-(second?.p||0)>=.15
 $('price').textContent=known?amount(catalog[best.i]):'???'
 $('title').textContent='예상 가격'
 $('sub').textContent=failed?'분석을 불러오지 못했어요.':''
 button('다시 스캔하기')
 window.scrollTo(0,0)
}
function info(title,lines){
 const article=dialog.querySelector('article')
 article.replaceChildren()
 ;[title,...lines].forEach((line,i)=>{const node=document.createElement(i?'p':'h2');node.textContent=line;article.append(node)})
 dialog.showModal()
}
$('helpBtn').onclick=()=>info('얼마렌즈 사용법',['사람과 반려동물의 금액은 재미로 뽑는 무작위 숫자예요. 금액을 누르면 다시 뽑을 수 있어요.','물건과 음식은 품목별 예시 가격의 중간값을 표시해요. 실거래가와 다를 수 있고, 인식이 어려우면 ???가 떠요.','분석 기록은 남기지 않아요. 원하는 사진만 직접 저장하거나 공유할 수 있어요.','예시 사진 © C D-X / Unsplash · MobileNet · MediaPipe EfficientDet Lite0'])
primary.onclick=()=>{
 if(mode==='done'){home();return}
 if(mode==='live'){
 if(videoEl.videoWidth)analyze(crop(videoEl,videoEl.videoWidth,videoEl.videoHeight,true))
 }else if(mode!=='starting')openCamera()
}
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
function pause(){if(['live','starting'].includes(mode))home()}
window.addEventListener('pagehide',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})

// Live detection uses the same "보통" ranges as the photo estimator.
const liveNames={
 person:'사람',
 'car':'자동차',
 'motorcycle':'오토바이',
 'truck':'트럭',
 'bench':'벤치',
 'cat':'고양이',
 'dog':'강아지',
 'tie':'넥타이',
 'frisbee':'원반',
 'skis':'스키',
 'snowboard':'스노보드',
 'kite':'연',
 'baseball bat':'야구 방망이',
 'baseball glove':'야구 글러브',
 'surfboard':'서핑 보드',
 'fork':'포크',
 'knife':'칼',
 'spoon':'숟가락',
 'banana':'바나나',
 'apple':'사과',
 'sandwich':'샌드위치',
 'orange':'오렌지',
 'broccoli':'브로콜리',
 'carrot':'당근',
 'hot dog':'핫도그',
 'pizza':'피자',
 'donut':'도넛',
 'cake':'케이크',
 'toilet':'변기',
 'sink':'세면대',
 'scissors':'가위',
 'toothbrush':'칫솔',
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
  runningMode:'VIDEO',scoreThreshold:.26,maxResults:14,categoryAllowlist:Object.keys(liveNames)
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
  if(!liveNames[key]||score<.27||b.width*b.height<w*h*.002)continue
  const d={key,score,zoom,now,x:(b.originX+b.width/2)/w,y:(b.originY+b.height/2)/h,w:b.width/w,h:b.height/h}
  if(frame.some(f=>overlap(d,f)>.62))continue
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
   if(matches.length<2||peak<.46)continue
  }else if(d.key==='remote'){
   // A single confident remote prediction must not eclipse a phone, mouse or keyboard.
   if(matches.length<3||peak<.62||!matches.some(o=>o.zoom!==zoom&&o.score>=.42))continue
   if(evidence.slice(-3).some(f=>f.frame.some(o=>['cell phone','mouse','keyboard'].includes(o.key)&&overlap(o,d)>.32&&o.score>.37)))continue
  }else{
   const consistent=matches.length>=3&&matches.some(o=>o.zoom!==zoom)
   if(peak<(consistent ? .30 : .38)||matches.length<(peak>=.48?2:3))continue
  }
  const distance=Math.hypot(d.x-.5,d.y-.5)
  const priority=peak-.85*distance+(d.key==='person' ? .09:0)
  accepted.push({priority,categories:[{categoryName:d.key,score:d.score}],boundingBox:{originX:(d.x-d.w/2)*w,originY:(d.y-d.h/2)*h,width:d.w*w,height:d.h*h}})
 }
 return accepted.sort((a,b)=>b.priority-a.priority)
}
function endTracking(){
 resetExtras()
 evidence=[]
 clearTimeout(liveTimer)
 tracks=[]
 $('tracks').replaceChildren()
 document.body.classList.remove('scanning')
 show('closeLive',false)
 show('unknown',false)
 show('badge',true)
 show('snap',false)
 show('flip',false)
}
$('closeLive').onclick=()=>home()
// Do not price lookalike handheld objects using a detector label alone.
const sensitive=new Map([['리모컨',761],['스마트폰',487]])
let checking=false
const playful=name=>['사람','고양이','강아지'].includes(name)
function paintTag(t){
 const label=!sensitive.has(t.name)||t.verified?t.name:null
 t.label=label
 t.node.classList.toggle('uncertain',!label)
 if(playful(t.name)){
  t.randomPrice??=pickPrice()
  t.node.textContent=fmt(t.randomPrice)+'원'
  t.node.setAttribute('aria-label',t.node.textContent+' 다시 뽑기')
 }else{
  t.node.textContent=label?amount(catalog.find(row=>row[0]===label)):'???'
 }
}
function newTag(name){
 const person=playful(name)
 const node=document.createElement(person?'button':'div')
 node.className=person?'priceTag joke':'priceTag'
 const dot=document.createElement('span')
 dot.className='anchor'
 $('tracks').append(dot,node)
 const t={node,dot,name,hits:0,votes:0,checked:-Infinity}
 if(person)node.onclick=()=>{
  t.randomPrice=pickPrice()
  paintTag(t)
 }
 paintTag(t)
 return t
}
async function verifyHandheld(frame,now){
 if(checking)return
 const t=tracks.filter(t=>t.last===now&&sensitive.has(t.name)&&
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
  const scene=inspectScene(c)
  if(t.name==='스마트폰'&&phoneEvidence(scene)){
   agrees=true
  }else{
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
  }
 }catch{
  // A missing secondary model must never count as confirmation.
  t.checked=performance.now()+5000
 }finally{checking=false}
 if(id!==session||!tracks.includes(t)||Math.hypot(t.x-x,t.y-y)>.14||performance.now()-now>850)return
 t.votes=agrees?t.votes+1:0
 t.verified=t.votes>=2
 paintTag(t)
}
function positionTags(found,w,h,now){
 const remaining=new Set(tracks),next=[]
 for(const foundItem of found){
  const {categories,boundingBox:b}=foundItem
  const name=foundItem.estimated||liveNames[categories[0].categoryName]
  if(!name||!b)continue
  const x=clamp((b.originX+b.width/2)/w,0,1),y=clamp((b.originY+b.height/2)/h,0,1)
  const distance=t=>Math.hypot(t.x-x,t.y-y)
  if(next.some(t=>t.name===name&&distance(t)<.08))continue
  const old=[...remaining].filter(t=>t.name===name&&distance(t)<(sensitive.has(name) ? .14 : .38)).sort((a,b)=>distance(a)-distance(b))[0]
  // A hand-held item and the person holding it may have the same centre.
  if(next.some(t=>Math.hypot(t.x-x,t.y-y)<.055&&t.name!==name&&
   Math.min(t.box.width*t.box.height,b.width*b.height)>.46*Math.max(t.box.width*t.box.height,b.width*b.height)))continue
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
  if(now-t.last<470&&next.length<3&&!next.some(n=>Math.hypot(n.x-t.x,n.y-t.y)<.07&&n.name!==t.name&&Math.min(n.box.width*n.box.height,t.box.width*t.box.height)>.46*Math.max(n.box.width*n.box.height,t.box.width*t.box.height))&&!next.some(n=>n.name===t.name&&n.hits===1))next.push(t)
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
 show('badge',false)
 show('unknown',placed.length===0)
}
// Additional models are local and optional. Do not block the first live frame on their download.
let extrasPromise,sceneModel,faceModel
function loadExtras(){
 if(window.offline)return Promise.resolve()
 return extrasPromise??=(async()=>{
  const {FilesetResolver,ImageClassifier,FaceDetector}=await import('./vision/vision_bundle.mjs')
  const wasm=await FilesetResolver.forVisionTasks(new URL('vision/wasm',document.baseURI).href)
  const options=file=>({modelAssetPath:new URL('vision/'+file+'.tflite',document.baseURI).href})
  try{faceModel=await FaceDetector.createFromOptions(wasm,{baseOptions:options('face'),minDetectionConfidence:.67})}catch(e){console.warn(e)}
  try{sceneModel=await ImageClassifier.createFromOptions(wasm,{baseOptions:options('classifier'),maxResults:10})}catch(e){console.warn(e)}
 })().catch(e=>{extrasPromise=null;console.warn(e)})
}
const byIndex=new Map()
for(const [i,row] of catalog.entries())for(const index of row.slice(3))byIndex.set(index,i)
const groupIds={
 '머그컵':[968,967],'시계':[826],'침대':[564],'공':[429,430,574,722,768,805,852,890],
 '와인잔':[572],'그릇':[659,809],'물병':[898],'인형':[850],'테니스 라켓':[752],
 '우산':[879],'오븐':[766,827],'책':[917],'운동화':[630,774]
}
for(const [name,ids] of Object.entries(groupIds)){
 const i=catalog.findIndex(row=>row[0]===name)
 if(i>=0)for(const index of ids)byIndex.set(index,i)
}
function inspectScene(c){
 if(!sceneModel)return []
 try{return sceneModel.classify(c).classifications[0].categories}
 catch(e){console.warn(e);sceneModel=null;return []}
}
function sceneChoice(scores){
 if(!scores.length)return
 const i=byIndex.get(scores[0].index)
 if(i===undefined)return
 const p=scores.reduce((n,s)=>n+(byIndex.get(s.index)===i?s.score:0),0)
 const rival=scores.find(s=>byIndex.get(s.index)!==i)?.score||0
 if(p<.28||p-rival<.10)return
 return {i,p}
}
function phoneEvidence(scores){
 const score=id=>scores.find(c=>c.index===id)?.score||0
 const mobile=score(487)+score(590)+score(605)
 return mobile>=.33&&score(761)<.30&&(score(487)>=.035||mobile>=.48)
}
const detailView=document.createElement('canvas')
detailView.width=detailView.height=224
let lastFace,lastDetail,lastChoice,centred,faces
function resetExtras(){
 lastFace=lastDetail=-Infinity
 lastChoice=centred=null
 faces=[]
}
resetExtras()
function supplement(ready,frame,now,zoom){
 const w=frame.width,h=frame.height
 if(ready.some(d=>d.categories[0].categoryName==='person')){
  faces=[];lastFace=now
 }else if(faceModel&&now-lastFace>=280){
  lastFace=now
  try{faces=faceModel.detect(frame).detections.slice(0,3)}
  catch(e){console.warn(e);faceModel=null;faces=[]}
 }
 for(const face of faces){
  if(!face.boundingBox)continue
  ready.unshift({categories:[{categoryName:'person',score:1}],boundingBox:face.boundingBox})
 }
 const occupied=ready.some(({boundingBox:b})=>Math.abs((b.originX+b.width/2)/w-.5)<.24&&Math.abs((b.originY+b.height/2)/h-.5)<.24)
 if(occupied||faces.length){centred=lastChoice=null;return}
 if(!sceneModel)return
 if(now-lastDetail>=270){
  const side=Math.min(w,h)*(lastChoice?.tight ? .98 : .82)
  const ctx=detailView.getContext('2d')
  ctx.drawImage(frame,(w-side)/2,(h-side)/2,side,side,0,0,224,224)
  const choice=sceneChoice(inspectScene(detailView))
  const name=choice&&catalog[choice.i][0]
  const match=name&&lastChoice?.name===name&&now-lastDetail<1100
  if(match&&!sensitive.has(name)){
   centred={estimated:name,categories:[{categoryName:'center',score:choice.p}],boundingBox:{
    originX:(w-side)/2,originY:(h-side)/2,width:side,height:side}}
  }else centred=null
  lastChoice={name,tight:!lastChoice?.tight}
  lastDetail=now
 }
 if(centred)ready.push(centred)
}

async function startTracking(id){
 const active=()=>session===id&&mode==='live'
 document.body.classList.add('scanning')
 show('flip',true)
 show('snap',true)
 show('closeLive',true)
 $('badge').textContent='가격표 준비 중…'
 $('sub').textContent='사람·반려동물은 랜덤 · 물건은 추정가'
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
  if(!active())return
  loadExtras()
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
     supplement(ready,frame,now,zoom)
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

const randomPrices=[3500,8200000000000,77777,180000000,4500,100000000000000,29900,990000000,500000000000,12345,1000000000000,36500]
function pickPrice(){
 const options=randomPrices.filter(n=>!tracks.some(t=>t.randomPrice===n))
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
 const tags=tracks.filter(t=>t.node.style.visibility==='visible')
 if(!tags.length){
  if($('unknown').hidden)return
  tags.push({node:$('unknown')})
 }
 const w=videoEl.clientWidth,h=videoEl.clientHeight
 const canvas=document.createElement('canvas')
 const scale=Math.min(1080/w,1920/h)
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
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
  const box=t.node.getBoundingClientRect(),dot=t.dot?.getBoundingClientRect()
  const x=box.left-base.left,y=box.top-base.top
  c.fillStyle=t.randomPrice?'#ffdf53':'#121a30'
  c.beginPath();c.roundRect(x,y,box.width,box.height,13);c.fill()
  if(dot){
   c.beginPath();c.arc(dot.left-base.left+7,dot.top-base.top+7,6,0,Math.PI*2);c.fill()
   c.lineWidth=2;c.strokeStyle='#fff';c.stroke()
  }
  c.fillStyle=t.randomPrice?'#121a30':'#fff'
  c.font='bold 17px sans-serif'
  c.textBaseline='middle'
  c.fillText(t.node.textContent,x+box.width/2,y+box.height/2,box.width-16)
 }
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
    try{await navigator.share({files})}
    catch(e){if(e.name!=='AbortError')note.textContent='사진을 저장해서 공유해 주세요.'}
   }
   article.append(share)
  }
  article.append(saveLink)
 },'image/jpeg',.92)
}
