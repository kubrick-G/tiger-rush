const $=s=>document.querySelector(s), canvas=$('#board'), ctx=canvas.getContext('2d');
const sprites=['cast','jeep','tiger','police','ranger','tiger-y','police-y','ranger-y','stealth'].map(name=>{
  const img=new Image(); img.src='assets/'+name+'.png'; return img;
});
const [cast,jeep]=sprites;
const parks=['map','pond','TIGER-RUSH-Vandalur-Map'].map((name,i)=>{
  const image=new Image();
  image.src='assets/'+name+(i===2?'.webp':'.png');
  return image;
});
let park=parks[0];
for(const park of parks){
park.alt='';
park.draggable=false;
canvas.before(park);
park.hidden=true;
}
function sprite(index,w,h){
  if(!cast.naturalWidth)return;
  const size=cast.naturalWidth/3;
  ctx.drawImage(cast,index%3*size,Math.floor(index/3)*size,size,size,-w/2,-h/2,w,h);
}
const growl=new Audio('assets/growl.mp3');
growl.volume=.48;
let lastCall=-Infinity, tigerMotion;
function callTiger(){
  if(muted||performance.now()-lastCall<5500)return;
  lastCall=performance.now();
  growl.currentTime=0;
  growl.play().catch(()=>{});
}

// Short low impacts plus a granular dirt scuff. Generate reusable buffers once.
const steps=[];
function footfall(paw,volume,pan){
  if(!audio||muted||volume<.02)return;
  const kind=(paw?0:3)+Math.floor(Math.random()*3);
  if(!steps[kind]){
    const rate=audio.sampleRate;
    const buf=audio.createBuffer(1,Math.floor(rate*.21),rate);
    const samples=buf.getChannelData(0);
    let low=0;
    for(let i=0;i<samples.length;i++){
      const t=i/rate,noise=Math.random()*2-1;
      low+=(noise-low)*(paw?.035:.08);
      const thud=Math.sin(2*Math.PI*(paw?98:138)*t/(1+3*t));
      const grit=(paw?.09:.2)*noise*Math.exp(-Math.abs(t-.034)*55);
      samples[i]=Math.min(1,t*420)*((low*1.5+thud*.52)*Math.exp(-t*31)+grit);
    }
    steps[kind]=buf;
  }
  const src=audio.createBufferSource(),gain=audio.createGain(),stereo=audio.createStereoPanner();
  src.buffer=steps[kind];src.playbackRate.value=.92+Math.random()*.16;
  gain.gain.value=volume;stereo.pan.value=pan;
  src.connect(gain).connect(stereo).connect(audio.destination);src.start();
}
function stride(actor,point,fast,paw=false){
  const dx=point.x-actor.lastX,dy=point.y-actor.lastY;
  actor.lastX=point.x;actor.lastY=point.y;
  const distance=Math.hypot(dx,dy);
  actor.moving=distance>.0001;
  if(!actor.moving)return;
  actor.vertical=Math.abs(dy)>Math.abs(dx)*(actor.vertical?.74:1.35);
  actor.up=dy<0;
  if(!actor.vertical)actor.flip=dx<0;
  actor.fast=fast;
  const before=actor.phase;
  actor.phase+=distance/(paw?(fast?57:52):(fast?46:34));
  if(Math.floor(before*2)!==Math.floor(actor.phase*2)){
    footfall(paw,paw?.34:.26/(1+dist(cub,point)*.025),clamp((point.x-cub.x)/250,-1,1));
  }
}
// Crop boundaries measured per row to keep the full silhouette in each pose.
const cuts=[
  [[0,76,152,227,302,378,452,528,600],[0,74,149,224,301,376,451,527,600]],
  [[0,75,150,225,300,375,454,523,600],[0,72,151,225,300,378,452,524,600]],
  [[0,75,150,225,300,375,450,525,600],[0,75,150,225,300,375,450,525,600]]
];
function gait(actor,kind){
  if(actor.vertical){
    const sheet=sprites[5+kind];
    if(!sheet.naturalWidth)return;
    const col=actor.moving?Math.floor(actor.phase*6)%6:0;
    const w=sheet.naturalWidth/6,h=sheet.naturalHeight/2;
    const offset=kind===2?(actor.up?[10,8,4,0,-6,-12]:[16,12,10,6,2,-2])[col]:0;
    ctx.save();
    if(kind===1){
      ctx.beginPath();ctx.ellipse(0,0,21,48,0,0,Math.PI*2);ctx.clip();
    }
    ctx.drawImage(sheet,(col+.12+offset/100)*w,actor.up?h:0,.76*w,h,-26,-46,52,92);
    ctx.restore();
    return;
  }
  const image=sprites[2+kind];
  if(!image.naturalWidth)return;
  const row=actor.fast&&actor.moving?1:0;
  const frame=actor.moving?Math.floor(actor.phase*8)%8:2;
  const edges=cuts[kind][row], scale=image.naturalWidth/600;
  const width=edges[frame+1]-edges[frame];
  const size=kind?1:1.46;
  ctx.save();
  if(actor.flip)ctx.scale(-1,1);
  ctx.drawImage(image,edges[frame]*scale,row*image.height/2,width*scale,image.height/2,
    -width*size/2,-50*size,width*size,100*size);
  ctx.restore();
}
let audio, muted=false;
function chirp(notes, length=.1, wave='sine'){
  if(muted || !window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume();
  notes.forEach((n,i)=>{
    const t=audio.currentTime+i*length, o=audio.createOscillator(), g=audio.createGain();
    o.type=wave;
    o.frequency.setValueAtTime(n*.72,t);
    o.frequency.exponentialRampToValueAtTime(n,t+.045);
    g.gain.setValueAtTime(.001,t);
    g.gain.exponentialRampToValueAtTime(.13,t+.015);
    g.gain.exponentialRampToValueAtTime(.001,t+length*1.6);
    o.connect(g).connect(audio.destination);o.start(t);o.stop(t+length*1.7);
  });
}
$('#sound').onclick=e=>{
  muted=!muted;growl.muted=muted;e.currentTarget.classList.toggle('muted',muted);
  e.currentTarget.setAttribute('aria-label',muted?'Enable sounds':'Mute sounds');
  chirp([440,880]);
};
function screen(id){
  for(const el of document.querySelectorAll('main,section'))el.hidden=el.id!==id;
}
function stop(){
  $('#pausePanel').hidden=true;paused=false;growl.pause();running=false; cancelAnimationFrame(frame); clearTimeout(deadline);
}
function menu(){stop();screen('menu');chirp([660,440])}
$('#home').onclick=$('#choose').onclick=menu;
$('#retry').onclick=()=>begin(level);
document.querySelectorAll('#menu button').forEach((el,i)=>el.onclick=()=>begin(i));
function finish(title,won=false){
  if(!running)return;
  stop();screen('result');
  $('#result').classList.toggle('won',won);
  const portrait=$('.face').getContext('2d');
  portrait.clearRect(0,0,360,360);
  const size=cast.naturalWidth/3;
  if(size)portrait.drawImage(cast,won?2*size:size,0,size,size,0,0,360,360);
  $('h2').textContent=title;
  $('#result p').textContent='★ '+(goal-stars.size)+' / '+goal+'  ·  '+['Easy','Medium','Hard'][level];
  chirp(won?[523,659,784,1047,784,1047]:[392,330,220,165],.14,'triangle');
  if(won)for(let i=0;i<45;i++){
    const piece=document.createElement('div');
    piece.style.cssText='position:fixed;pointer-events:none;width:11px;height:16px;top:-20px;left:'+Math.random()*98+'%;background:'+['gold','coral','aqua','white'][i%4];
    document.body.append(piece);
    piece.animate([{transform:'none'},{transform:'translateY(110vh) rotate(720deg)'}],{duration:1300+Math.random()*1900,delay:Math.random()*500}).onfinish=()=>piece.remove();
  }
}
const point=(x,y)=>center(snap({x,y}));
const levels=[
  {spawn:[26,430],stars:[[242,430],[456,164],[242,32]],exit:[574,32],lives:3,speed:78,seconds:120,
    patrols:[[574,296,26,296,1],[358,32,358,164,2],[26,164,242,164,1],[574,32,574,164,1]],
    bolts:[[134,430],[456,228],[386,32]],lights:[[306,296],[490,32]],people:[[266,398],[536,135]]},
  {spawn:[142,92],stars:[[166,178],[310,270],[468,134],[684,126],[574,224],[496,284]],exit:[402,438],lives:2,speed:90,seconds:150,
    patrols:[[548,122,272,138,3],[718,348,598,246,2],[356,330,182,260,1],[770,174,682,124,4],[270,138,166,178,1],[466,134,544,122,1],[448,330,500,284,1]],
    bolts:[[220,166],[324,204],[580,120],[744,200],[448,330]],lights:[[256,270],[638,120],[600,256]],people:[[337,131],[557,247]]},
  {spawn:[72,258],stars:[[290,252],[790,258],[1060,396],[1380,211],[1640,46],[1970,312],[2490,242],[2796,430],[3110,254]],exit:[3650,277],lives:1,speed:99,seconds:180}
];
const stations=[
  [636,260,460,258,1],[1118,258,914,440,1],[1380,232,1788,267,3],[2270,244,1930,310,2],
  [2590,402,2918,355,4],[3400,99,3020,236,1],[1460,70,1795,160,2],
  [400,258,242,252,1],[935,440,794,290,1],[1660,258,1480,258,1],
  [1990,310,2210,250,1],[2880,252,2530,242,1],[3240,238,3420,82,1]
];
let visitors;
const camera={x:0,y:0,w:0,h:0,scale:1};
const keys=new Set(),directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
Object.assign(directions,{KeyW:directions.ArrowUp,KeyS:directions.ArrowDown,KeyA:directions.ArrowLeft,KeyD:directions.ArrowRight});
let frame,drone,level,goal,lives,stars,cub,path,guards,start,previous,deadline,chase,shield,alarm,seconds,exit,running=false;
let debug=false,zoom=1,debugMap,boosts,boost,velocity,pursuitTick,scanners;
const lightning=[[330,254],[880,429],[1122,302],[1494,68],[1760,232],[2084,292],[2350,242],[2630,416],[2906,382],[3058,252],[3320,205]];
const towers=[[680,260],[1220,255],[1840,279],[2380,241],[3030,242],[3280,223]];
let heat=0,evade=0,cooldown=0,lastSiren=-10;
const dodgeButton=$('#dodge');
function dodge(){
  if(!running||paused||cooldown>0)return;
  evade=.4;cooldown=5.5;
  chirp([340,660],.06,'triangle');
}
dodgeButton.onclick=dodge;
const stealthArt=sprites.at(-1);
const scentMap=new Map();
const scentCell=14, scentCols=320;
const tileOf=p=>Math.floor(p.y/scentCell)*scentCols+Math.floor(p.x/scentCell);
const lifetime=left=>left>60?5.5:left>30?10:9999;
// Preserve the garden's numbered landmarks. Other maps use surveyed path anchors.
const landmarks=[
  {25:[500,164],38:[146,296],20:[146,164],60:[456,430],18:[26,164],36:[26,296]},
  {25:[610,120],38:[230,270],20:[274,138],60:[358,330],18:[166,178],36:[184,260]},
  {25:[1710,30],38:[756,258],20:[514,260],60:[1100,256],18:[132,258],36:[914,440]}
];
let items,timeLeft,blackout,decoy,decoyPing,washed,toast,lastTile,prowlToggle,paused,pauseAt;
const shifts=new Set();
const prowling=()=>prowlToggle||shifts.size>0;
const prowlButton=$('#prowl');
function showToast(text,duration=1.5){toast=text;announceUntil=duration}
function resetStealth(){
  items=[25,38,20,60].map((id,k)=>({...point(...landmarks[level][id]),id,icon:Math.max(0,k-1),cool:0,inside:false}));
  blackout=decoy=washed=announceUntil=0;timeLeft=seconds;
  decoyPing=null;scentMap.clear();lastTile=tileOf(cub);
  shifts.clear();paused=prowlToggle=false;
  $('#pausePanel').hidden=true;
}
function armTimer(){
  clearTimeout(deadline);
  deadline=setTimeout(()=>finish('Time’s up!'),Math.max(0,start+seconds*1000-performance.now()));
}
function pauseMatch(){
  if(!running)return;
  if(!paused){
    pauseAt=performance.now();paused=true;
    clearTimeout(deadline);cancelAnimationFrame(frame);growl.pause();
    keys.clear();shifts.clear();
    $('#pausePanel').hidden=false;$('#resume').focus();
  }else{
    paused=false;$('#pausePanel').hidden=true;$('#resume').blur();
    const now=performance.now();
    start+=now-pauseAt;previous=now;
    armTimer();frame=requestAnimationFrame(tick);
  }
}
$('#pause').onclick=$('#resume').onclick=pauseMatch;
$('#quit').onclick=menu;
prowlButton.onclick=()=>{if(!paused)prowlToggle=!prowlToggle};
function releaseGuard(g){
  g.post=null;g.goal=null;g.tracking=false;g.next=null;g.prevTile=null;
  g.path.length=0;g.lock=0;
}
function triggerItem(item){
  if(item.cool>0)return;
  if(item.icon===0){
    scentMap.clear();washed=1.15;decoy=chase=heat=alarm=0;
    for(const g of guards)releaseGuard(g);
    shield=Math.max(shield,.85);
    item.ripple=.85;
    chirp([790,520,330,220],.065,'triangle');showToast('TRAIL WASHED!');
  }else if(item.icon===1){
    item.cool=22;blackout=7;
    if(drone)drone.lock=0;
    chirp([390,196,98],.09,'triangle');showToast('BLACKOUT · 7s');
  }else{
    item.cool=18;decoy=6;washed=0;
    const id=cub.y>H/2?18:36;
    decoyPing=point(...landmarks[level][id]);
    for(const g of guards){releaseGuard(g);g.post=decoyPing}
    pursuitTick=0;
    chirp([300,410,275],.095,'triangle');showToast('FALSE SIGHTING');
  }
}
function updateStealth(dt,left){
  timeLeft=left;
  announceUntil=Math.max(0,announceUntil-dt);
  washed=Math.max(0,washed-dt);blackout=Math.max(0,blackout-dt);
  if(decoy>0){
    decoy=Math.max(0,decoy-dt);
    if(!decoy){for(const g of guards)releaseGuard(g);pursuitTick=0}
  }
  for(const [id,dot] of scentMap){
    dot.age+=dt;
    if(dot.age>=dot.maxLife)scentMap.delete(id);
  }
  let wet=false;
  for(const item of items){
    item.cool=Math.max(0,item.cool-dt);
    item.ripple=Math.max(0,(item.ripple||0)-dt);
    const inside=dist(item,cub)<=14&&clear(cub,item);
    if(inside&&!item.inside)triggerItem(item);
    if(inside&&!item.icon)wet=true;
    item.inside=inside;
  }
  const id=tileOf(cub);
  if(id!==lastTile&&!wet&&!prowling()){
    scentMap.set(id,{age:0,maxLife:lifetime(left),x:cub.x,y:cub.y,angle:cub.angle||0});
  }
  lastTile=id;
}
function trackScent(g){
  const id=tileOf(g);
  if(g.tile!==id){if(g.tile!==undefined)g.prevTile=g.tile;g.tile=id}
  if(g.post||washed||!scentMap.size){g.next=null;return false}
  if(g.next&&(dist(g,g.next)<.4||g.next.age>=g.next.maxLife))g.next=null;
  if(!g.next){
    let fresh=scentMap.get(id)?.age??Infinity;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const n=id+dx+dy*scentCols,dot=scentMap.get(n);
      if(!dot||n===g.prevTile||dot.age>=fresh||!open(dot.x,dot.y)||!clear(g,dot))continue;
      g.next=dot;fresh=dot.age;
    }
  }
  if(!g.next)return false;
  g.path[0]=g.next;g.path.length=1;g.goal=null;
  return true;
}
function icon(k,x,y,size){
  const w=stealthArt.naturalWidth/2;
  if(k>=2){
    ctx.save();ctx.beginPath();
    for(let i=0;i<24;i++){
      const r=size*(k===2&&i%2===0?.42:.49),a=i*Math.PI/12;
      ctx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));
    }
    ctx.closePath();ctx.clip();
  }
  ctx.drawImage(stealthArt,k%2*w,Math.floor(k/2)*w,w,w,x-size/2,y-size/2,size,size);
  if(k>=2)ctx.restore();
}
function drawStealth(t){
  const c=ctx;
  if(blackout)rect(camera.x,camera.y,camera.w,camera.h,0,'#03122a77');
  for(const dot of scentMap.values()){
    if(!visible(dot,10))continue;
    c.save();c.translate(dot.x,dot.y);c.rotate(dot.angle+Math.PI/2);
    c.globalAlpha=Math.max(0,1-dot.age/dot.maxLife);
    circle(0,0,7.5,'#ff8b0055');circle(0,0,6,'#ffae24');icon(3,0,0,11);c.restore();
  }
  for(const item of items){
    if(!visible(item))continue;
    const {x,y}=item;
    c.save();
    if(item.cool)c.globalAlpha=.5;
    icon(item.icon,x,y,item.icon?36:42);
    c.restore();
    if(item.cool){
      rect(x-12,y-8,24,16,4,'#031117dd');label(Math.ceil(item.cool)+'s',x,y,11);
    }
    if(!item.icon){
      c.strokeStyle='#a3f4ffbb';c.lineWidth=1;c.beginPath();
      c.ellipse(x,y,5+(t*10)%10,3+(t*5)%5,0,0,Math.PI*2);c.stroke();
      if(item.ripple){c.beginPath();c.arc(x,y,14+(.85-item.ripple)*46,0,Math.PI*2);c.stroke()}
    }
  }
  if(decoy){
    c.strokeStyle='#80d8ff';c.lineWidth=2;c.beginPath();
    c.arc(decoyPing.x,decoyPing.y,10+(t*35)%24,0,Math.PI*2);c.stroke();
    label('!',decoyPing.x,decoyPing.y,17);
  }
  if(timeLeft>30){
    c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();
    for(let i=1;i<=78;i++){
      const x=(i*197+t*39)%canvas.width,y=(i*131+t*(355+i%7*32))%canvas.height;
      c.moveTo(x,y);c.lineTo(x+1.4,y+9);
    }
    c.strokeStyle='#d4efff70';c.lineWidth=1;c.stroke();c.restore();
  }
}

function startPursuit(){
  if(decoy||washed)return;
  const now=performance.now()/1000;
  if(now-lastSiren>2.5){chirp([545,765,545,765],.12,'triangle');lastSiren=now}
  heat=Math.min(5,heat+1);
  chase=8+level+heat*.6;
  pursuitTick=0;
  for(const g of guards)g.post=null;
}
// Look one short stretch ahead, following turns on the chosen trail.
function cutoff(){
  let origin=cub,budget=58+heat*6;
  for(const p of path){
    const length=dist(origin,p);
    if(length>budget)return {x:origin.x+(p.x-origin.x)*budget/length,y:origin.y+(p.y-origin.y)*budget/length};
    budget-=length;origin=p;
  }
  if(!path.length&&keys.size){
    const a=cub.angle||0;
    for(let r=budget;r>10;r-=10){
      const q={x:cub.x+Math.cos(a)*r,y:cub.y+Math.sin(a)*r};
      if(clear(cub,q))return q;
    }
  }
  return origin;
}
function scanPosition(s,time){
  return s.y+Math.sin(time*2.6+s.x)*14;
}
function follow(dt,instant=false){
  for(const [axis,extent,total] of [['x',camera.w,W],['y',camera.h,H]]){
    const delta=cub[axis]-camera[axis]-extent/2;
    const dead=Math.min(16,extent*.055);
    const shift=instant?delta:(delta-clamp(delta,-dead,dead))*(1-Math.exp(-7*dt));
    camera[axis]=clamp(camera[axis]+shift,0,total-extent);
  }
}
function resize(){
  if(!running)return;
  const r=canvas.getBoundingClientRect(),ratio=Math.min(1.6,devicePixelRatio||1,Math.sqrt(1800000/(r.width*r.height)));
  if(!r.width||!r.height)return;
  canvas.width=Math.round(r.width*ratio);canvas.height=Math.round(r.height*ratio);
  camera.scale=Math.max(canvas.height/H,canvas.width/W,Math.min(canvas.width/670,canvas.height/310))*zoom;
  camera.w=canvas.width/camera.scale;camera.h=canvas.height/camera.scale;
  park.style.width=W*r.width/camera.w+'px';
  park.style.height=H*r.height/camera.h+'px';
  camera.px=r.width/camera.w;camera.py=r.height/camera.h;
  follow(0,true);
}
new ResizeObserver(resize).observe(canvas);
$('#zoom').onclick=()=>{zoom=zoom===1?1.45:1;resize();$('#zoom').textContent=zoom===1?'+':'−'};
function world(clientX,clientY){
  const r=canvas.getBoundingClientRect();
  return {x:camera.x+(clientX-r.left)*camera.w/r.width,y:camera.y+(clientY-r.top)*camera.h/r.height};
}
function nextTarget(){return stars.values().next().value||exit}
function go(to){
  if(!running)return;
  if(paused)return;keys.clear();path=route(cub,to);
  chirp([420],.07);
}
$('#next').onclick=()=>go(nextTarget());
canvas.onpointerdown=e=>{
  const p=world(e.clientX,e.clientY),radius=Math.max(19,24*camera.w/canvas.clientWidth);
  let nearest=p,best=radius;
  for(const target of [...stars,...items,...boosts,exit]){
    const d=dist(target,p);if(d<best){nearest=target;best=d}
  }
  go(nearest);
};
window.onkeydown=e=>{
  if(!running)return;
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)pauseMatch();return}
  if(paused)return;
  if(e.key==='Shift'){shifts.add(e.code);return}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)dodge();return}
  if(e.code==='KeyN'&&!e.repeat){debug=!debug;return}
  if(!directions[e.code])return;
  e.preventDefault();keys.add(e.code);path=[];
};
window.onkeyup=e=>{keys.delete(e.code);shifts.delete(e.code)};
window.onblur=()=>{keys.clear();shifts.clear()};
function begin(i){
  stop();heat=evade=cooldown=0;lastSiren=-10;level=i;goal=3+i*3;
  zoom=1; $("#zoom").textContent="+";
  const mode=levels[i];
  loadLayout(i,mode.spawn);
  debugMap=null;debug=false;
  park.hidden=true;park=parks[i];park.hidden=false;
  visitors=(mode.people||[[479,236],[1270,280],[2030,332],[2830,218],[3335,174]]).map(([x,y])=>({x,y}));
  lives=mode.lives;seconds=mode.seconds;
  stars=new Set(mode.stars.map(p=>point(...p)));
  exit=point(...mode.exit);
  cub=point(...mode.spawn);path=[];keys.clear();chase=shield=alarm=0;boost=velocity=pursuitTick=0;
  boosts=new Set((mode.bolts||lightning).map(p=>point(...p)));
  scanners=(mode.lights||towers).map(p=>point(...p));
  tigerMotion={lastX:cub.x,lastY:cub.y,phase:0};
  drone=i===2?{x:1730,y:118}:null;
  resetStealth();
  visitors.forEach(v=>v.scared=false);
  guards=(mode.patrols||stations).map(([x,y,u,v,img],j)=>{
    const a=point(x,y),b=point(u,v);
    return {...a,a,b,img,aim:{},path:[],end:b,flank:j%3===1||img===3,angle:Math.atan2(b.y-a.y,b.x-a.x),phase:j/6,lastX:a.x,lastY:a.y,replan:0};
  });
  screen('play');running=true;resize();
  start=previous=performance.now();
  armTimer();
  chirp([330],.04);lastCall=-Infinity;callTiger();tick(start);
}
// Each movement consumes its distance budget, including any fractional turn.
function advance(p,points,budget){
  while(points.length&&budget>0){
    const q=points[0],gap=dist(p,q);
    if(gap<.0001){points.shift();continue}
    const ratio=Math.min(1,budget/gap);
    const to={x:p.x+(q.x-p.x)*ratio,y:p.y+(q.y-p.y)*ratio};
    if(!clear(p,to)){points.length=0;break}
    p.angle=Math.atan2(q.y-p.y,q.x-p.x);
    Object.assign(p,to);budget-=gap;
    if(ratio===1)points.shift();
  }
}
function steer(budget){
  let x=0,y=0;
  for(const code of keys){x+=directions[code][0];y+=directions[code][1]}
  if(!x&&!y)return;
  const angle=Math.atan2(y,x);
  for(const turn of [0,.35,-.35,.72,-.72,1.06,-1.06]){
    const to={x:cub.x+budget*Math.cos(angle+turn),y:cub.y+budget*Math.sin(angle+turn)};
    if(clear(cub,to)){Object.assign(cub,to);return}
  }
}
function sees(g,p){
  const d=dist(g,p);
  return (d<13||(d<g.range&&(p.x-g.x)*Math.cos(g.angle)+(p.y-g.y)*Math.sin(g.angle)>d*Math.cos(.46)))&&clear(g,p);
}
function step(dt,left){
  chase=Math.max(0,chase-dt);shield=Math.max(0,shield-dt);
  boost=Math.max(0,boost-dt);evade=Math.max(0,evade-dt);cooldown=Math.max(0,cooldown-dt);
  if(!chase)heat=0;
  const speed=(boost?180:chase?119:106)*(prowling()?.65:1)*(evade?1.65:1);
  velocity+=(speed-velocity)*(1-Math.exp(-dt*16));
  if(!keys.size&&!path.length)velocity=0;
  const travel=dt*(evade||prowling()?speed:velocity);
  if(keys.size)steer(travel);else advance(cub,path,travel);
  updateStealth(dt,left);
  for(const item of boosts){
    if(dist(item,cub)>13||!clear(cub,item))continue;
    boosts.delete(item);boost=1.85;
    chirp([480,720,960,1440],.066,'triangle');
  }
  for(const s of stars){
    if(dist(s,cub)>10||!clear(cub,s))continue;
    stars.delete(s);startPursuit();shield=Math.max(shield,[.66,.39,.26][level]);alarm=0;
    callTiger();chirp(stars.size?[784,1047,1319]:[659,784,1047,1319,1568]);
  }
  if(!stars.size&&dist(cub,exit)<12&&clear(cub,exit))return finish('Free at last!',true);

  for(const v of visitors){
    if(!v.scared&&dist(v,cub)<(blackout?24:56)&&!washed&&!decoy){
      v.scared=true;chirp([610,980,790],.065,'triangle');
      const nearby=guards.filter(g=>g.img!==3).sort((a,b)=>dist(a,v)-dist(b,v));
      nearby.slice(0,2).forEach((g,j)=>{releaseGuard(g);g.post=point(v.x+j*16,v.y)});
    }else if(dist(v,cub)>80)v.scared=false;
  }
  // Each observer needs a sustained lock. Passing alerts cannot stack.
  const oldAlarm=alarm;
  alarm=0;
  function detect(observer,seen,limit){
    observer.lock=seen&&!shield&&!evade?(observer.lock||0)+dt/limit:0;
    alarm=Math.max(alarm,observer.lock);
  }
  if(drone){
    const target=blackout?{x:W/2,y:H/2}:decoy?decoyPing:chase?cub:{x:1730,y:118};
    const f=Math.min(1,dt*(chase?91+heat*3:50)/(dist(drone,target)||1));
    drone.x+=(target.x-drone.x)*f;drone.y+=(target.y-drone.y)*f;
    detect(drone,!blackout&&!decoy&&chase&&dist(drone,cub)<19,.66);
  }
  for(const s of scanners){
    s.beam=scanPosition(s,seconds-left);
    const inLight=!blackout&&Math.hypot(cub.x-s.x,cub.y-s.beam)<19&&clear(s,cub);
    if(inLight&&!s.lit&&!shield){
      startPursuit();chirp([550,300],.09,'triangle');
    }
    s.lit=inLight;
    detect(s,inLight,.95);
  }
  pursuitTick-=dt;
  const update=(chase>0||decoy>0)&&pursuitTick<=0;
  if(update){alertField(decoy?decoyPing:cub);pursuitTick=.24}
  const lead=chase?cutoff():cub;
  let spotted=false;
  let planned=false;
  for(const g of guards){
    if(!decoy&&g.post&&dist(g,g.post)<3)releaseGuard(g);
    if(dist(g,g.end)<3)g.end=g.end===g.a?g.b:g.a;
    g.tracking=trackScent(g);
    if(decoy){
      if(update||!g.path.length)g.path=intercept(g,decoyPing);
      g.goal=null;
    }else if(g.tracking){
      // The trail supplies a one-tile destination, ahead of routine pursuit.
    }else if(chase&&!g.post){
      // Responders on open ground steer each step. Others share the route field.
      const near=Math.abs(g.x-cub.x)<280&&Math.abs(g.y-cub.y)<230;
      const ambush=near&&g.flank&&dist(g,cub)>38&&dist(g,lead)<dist(g,cub)&&clear(g,lead);
      const target=ambush?lead:cub;
      if(near&&clear(g,target)){
        g.aim.x=target.x;g.aim.y=target.y;
        g.path[0]=g.aim;g.path.length=1;
      }else if(update||!g.path.length||g.path[0]===g.aim)g.path=intercept(g,cub);
      g.goal=null;
    }else{
      const target=g.post||g.end;
      if(g.goal!==target){
        if(planned&&g.range)continue;
        g.path=route(g,target);g.goal=target;planned=true;
      }
    }
    const fast=!!(g.tracking||g.post||chase);
    const pace=levels[level].speed;
    const sprint=pace+heat*5+(g.img===3?16:0)+(g.flank?0:5);
    advance(g,g.path,dt*(g.tracking?sprint*1.09:fast?sprint:pace*.46)*(left<=30?1.22:1));
    g.range=([65,76,88][level]+heat*3)*(blackout?.5:1);
    const sight=sees(g,cub);
    if(sight&&!evade)spotted=true;
    const close=dist(g,cub)<16;
    detect(g,sight,boost?1.15:close?[.34,.26,.24][level]:[.98,.84,.78][level]);
  }
  if(spotted&&!washed&&!decoy){
    if(!chase)startPursuit();
    chase=Math.max(chase,3);
  }
  if(alarm&&!oldAlarm)chirp([240,370,240],.075,'triangle');
  if(alarm>=1){
    if(--lives===0)return finish('Safely caught');
    shield=2;alarm=0;chirp([360,180,90],.13);
  }
}
function tick(now){
  if(!running||paused)return;
  const left=seconds-(now-start)/1000;
  if(left<=0)return finish('Time’s up!');
  let remaining=clamp((now-previous)/1000,0,.16);previous=now;
  // Stable collision and stride timing even if a frame is late.
  do{
    const dt=Math.min(remaining,1/90);
    step(dt,left);if(!running)return;
    follow(dt);remaining-=dt;
  }while(remaining>1e-6);
  // Sample the whole frame, not the tiny remainder after a corner or substep.
  stride(tigerMotion,cub,!!(chase||boost),true);
  for(const g of guards)if(g.img!==3)stride(g,g,!!(chase||g.post||g.tracking));
  const target=nextTarget(),dx=target.x-cub.x,dy=target.y-cub.y;
  const arrow=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8];
  const wait=cooldown>0;
  if(dodgeButton.disabled!==wait)dodgeButton.disabled=wait;
  if(prowlButton.getAttribute('aria-pressed')!==String(prowling()))prowlButton.setAttribute('aria-pressed',String(prowling()));
  const values={wanted:'★'.repeat(heat)+'☆'.repeat(5-heat),dodge:wait?cooldown.toFixed(1)+'s':'Pounce',score:'★ '+(goal-stars.size)+'/'+goal,life:'♥'.repeat(lives),
    time:Math.floor(Math.ceil(left)/60)+':'+String(Math.ceil(left)%60).padStart(2,'0'),
    next:(stars.size?'★ ':'EXIT ')+arrow,
    hint:debug?'Navigation · N to hide':announceUntil?toast:evade?'Pounce!':alarm?'Spotted!':blackout?'Dark '+Math.ceil(blackout)+'s':decoy?'Decoy '+Math.ceil(decoy)+'s':boost?'⚡ '+boost.toFixed(1)+'s':!stars.size?'Find exit':shield?'Safe':chase?'Pursuit':'Tap ★'};
  for(const id in values){const el=$('#'+id);if(el.textContent!==values[id])el.textContent=values[id]}
  draw(seconds-left);frame=requestAnimationFrame(tick);
}
function rect(a,b,w,h,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(a,b,w,h,r);ctx.fill();
}
function circle(a,b,r,color){
  ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function label(str,a,b,size,color='white'){
  ctx.font='900 '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(str,a,b);
}
function star(a,b){
  ctx.beginPath();
  for(let i=0;i<10;i++){
    const angle=i*Math.PI/5-Math.PI/2,r=i%2?17:34;
    ctx.lineTo(a+r*Math.cos(angle),b+r*Math.sin(angle));
  }
  ctx.closePath();ctx.lineJoin='round';ctx.strokeStyle='#9a4806';ctx.lineWidth=8;ctx.stroke();
  ctx.strokeStyle='#fff5a0';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#ffcb05';ctx.fill();
}
function visible(p,pad=60){
  return p.x>camera.x-pad&&p.x<camera.x+camera.w+pad&&p.y>camera.y-pad&&p.y<camera.y+camera.h+pad;
}
function draw(t){
  const c=ctx,{x,y,w,h,scale}=camera;
  c.setTransform(1,0,0,1,0,0);
  park.style.transform='translate3d('+(-x*camera.px)+'px,'+(-y*camera.py)+'px,0)';
  c.clearRect(0,0,canvas.width,canvas.height);
  c.setTransform(scale,0,0,scale,-x*scale,-y*scale);
  if(debug){
    if(!debugMap){
      debugMap=document.createElement('canvas');debugMap.width=cols;debugMap.height=rows;
      const g=debugMap.getContext('2d');
      g.fillStyle='#ff22224d';g.fillRect(0,0,cols,rows);g.fillStyle='#00ffe7a0';
      for(const i of reachable)g.fillRect(i%cols,Math.floor(i/cols),1,1);
    }
    c.drawImage(debugMap,-1,-1,cols*2,rows*2);
    for(const line of trails)for(const [u,v] of line)if(visible({x:u,y:v}))circle(u,v,2,'white');
  }
  drawStealth(t);
  for(const s of scanners){
    if(blackout||!visible(s))continue;
    circle(s.x,s.beam,19,'#ef271841');
    c.strokeStyle='#bd211b';c.lineWidth=1.3;c.stroke();
    label('!',s.x,s.beam,15,'#a6150d');
  }
  for(const item of boosts){
    if(!visible(item))continue;
    c.save();c.translate(item.x,item.y+Math.sin(t*4)*1.5);
    circle(0,0,16,'#0e343b');c.strokeStyle='#49ffef';c.lineWidth=2;c.stroke();
    c.fillStyle='#6bfff1';c.beginPath();c.moveTo(4,-12);c.lineTo(-8,2);c.lineTo(-1,2);
    c.lineTo(-4,12);c.lineTo(8,-2);c.lineTo(1,-2);c.closePath();c.fill();
    c.restore();
  }
  for(const g of guards){
    if(!visible(g,100))continue;
    c.beginPath();c.moveTo(g.x,g.y);
    for(let i=-12;i<=12;i++){
      const a=g.angle+i*.46/12;
      let r=0;
      while(r<g.range&&open(g.x+r*Math.cos(a),g.y+r*Math.sin(a)))r+=1;
      c.lineTo(g.x+r*Math.cos(a),g.y+r*Math.sin(a));
    }
    c.closePath();c.fillStyle='#ff302d70';c.fill();c.strokeStyle='#f53e2b';c.lineWidth=1;c.stroke();
  }
  if(path.length){
    c.save();c.beginPath();c.moveTo(cub.x,cub.y);
    for(const p of path)c.lineTo(p.x,p.y);
    c.lineCap='round';c.setLineDash([.2,8]);c.lineWidth=4;c.strokeStyle='#063c39';c.stroke();
    c.lineWidth=2;c.strokeStyle='#fff';c.stroke();c.restore();
    const target=path.at(-1);if(dist(target,cub)>25)circle(target.x,target.y,4,'#0b5545');
  }
  if(visible(exit)){
    rect(exit.x-23,exit.y-13,46,26,5,stars.size?'#222e26':'#03764e');
    label('EXIT',exit.x,exit.y,13,stars.size?'#efba84':'white');
  }
  for(const s of stars){
    if(!visible(s))continue;
    c.save();c.translate(s.x,s.y);
    if(!level&&s===nextTarget())circle(0,0,21+3*Math.sin(t*5),'#fff9');
    c.scale(.44,.44);star(0,3*Math.sin(t*4));c.restore();
  }
  for(const g of guards){
    if(!visible(g))continue;
    const a=g.x,b=g.y;
    c.save();c.translate(a,b);c.scale(.4,.4);

    if(g.img===3){
      c.rotate(g.angle-Math.PI/2);
      c.drawImage(jeep,-44,-44,88,88);
      if(chase){
        rect(-15,-3,15,7,2,Math.sin(t*12)>0?'#ff3030':'#751114');
        rect(0,-3,15,7,2,Math.sin(t*12)>0?'#102987':'#65d6ff');
      }
    }else{
      c.translate(0,-22);
      gait(g,g.img===2?2:1);
      if(g.img===4){
        c.strokeStyle='#273528';c.lineWidth=3;c.beginPath();
        const side=g.flip?-1:1;
        c.moveTo(9*side,0);c.lineTo(31*side,-30);c.stroke();
        c.beginPath();c.ellipse(35*side,-35,10,14,.5*side,0,Math.PI*2);
        c.fillStyle='#ffffff77';c.fill();c.stroke();
      }
    }
    c.restore();
    if(g.tracking){
      circle(a+11,b-22,8,'#ffab23');icon(3,a+11,b-22,13);
    }else if(chase||g.post||sees(g,cub)){
      circle(a+10,b-23,8,g.post?'#1766c7':'#c71b22');
      label(g.post?'⚑':'!',a+10,b-23,13);
    }
  }
  for(const v of visitors){
    if(!visible(v))continue;
    c.save();c.translate(v.x+(v.scared?Math.sin(t*26):0),v.y);
    c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.clip();
    sprite(v.scared?7:6,33,33);c.restore();
    if(v.scared)label('!',v.x+13,v.y-10,17,'#fb4');
  }
  if(drone&&visible(drone)){
    circle(drone.x,drone.y,15,'#17222955');
    if(chase&&!blackout&&!decoy)circle(drone.x,drone.y,18,'#ff333335');
    c.save();c.translate(drone.x,drone.y-13+2*Math.sin(t*6));sprite(8,43,43);c.restore();
  }
  c.save();c.translate(cub.x,cub.y);
  if(prowling()){
    c.strokeStyle='#18e8a3';c.lineWidth=1.8;c.beginPath();c.arc(0,0,22,0,Math.PI*2);c.stroke();
  }
  if(boost||evade){
    c.save();c.rotate(cub.angle||0);c.strokeStyle=evade?'#fff':'#54fff6';c.lineWidth=1.6;
    for(const i of [-1,0,1]){
      c.beginPath();c.moveTo(-20,i*5);c.lineTo(-30-(i?0:7),i*5);c.stroke();
    }
    c.restore();
  }
  if(evade)c.translate(0,-9*Math.sin(Math.PI*evade/.4));
  c.scale(.44,.44);gait(tigerMotion,0);c.restore();
  if(alarm){
    rect(cub.x-19,cub.y+15,38,6,3,'white');rect(cub.x-18,cub.y+16,36*alarm,4,2,'#d62822');
  }
}
async function ready(){
  await Promise.all([...sprites,...parks].map(img=>img.decode()));
  document.querySelectorAll('.guide span').forEach((el,i)=>{
    const art=document.createElement('canvas'),w=stealthArt.naturalWidth/2;
    art.width=art.height=128;
    art.getContext('2d').drawImage(stealthArt,(i%2)*w,Math.floor(i/2)*w,w,w,0,0,128,128);
    el.prepend(art);
  });
  const portrait=$('#worried').getContext('2d'),size=cast.naturalWidth/3;
  portrait.drawImage(cast,size,0,size,size,0,0,96,96);
  for(const b of document.querySelectorAll('#menu button'))b.disabled=false;
}
ready().catch(()=>$('#menu p').textContent='Artwork unavailable. Reload to try again.');
