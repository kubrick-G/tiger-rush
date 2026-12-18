const $=s=>document.querySelector(s), canvas=$('canvas'), ctx=canvas.getContext('2d');
const sprites=['cast','map','jeep','tiger','police','ranger','tiger-y','police-y','ranger-y'].map(name=>{
  const img=new Image(); img.src='assets/'+name+'.png'; return img;
});
const [cast,park,jeep]=sprites;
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
  actor.vertical=Math.abs(dy)>Math.abs(dx)*(actor.vertical?.78:1.22);
  actor.up=dy<0;
  if(!actor.vertical)actor.flip=dx<0;
  actor.fast=fast;
  const before=actor.phase;
  actor.phase+=distance/(paw?(fast?1.85:1.52):(fast?1.34:.89));
  if(Math.floor(before*2)!==Math.floor(actor.phase*2)){
    footfall(paw,paw?.34:.26/(1+dist(cub,point)*.65),(point.x-8)/10);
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
    const sheet=sprites[6+kind];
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
  const image=sprites[3+kind];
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
// Road control points in the supplied image's 1672 × 941 coordinate space.
// Repeated coordinates join paths. The curved samples are shared by all ground actors.
const roads=[
 [[135,184],[285,182],[366,179],[417,166],[458,128],[462,106]],
 [[417,166],[442,193],[493,228],[546,276]],
 [[50,344],[200,352],[334,354],[439,330],[508,303],[546,276]],
 [[334,354],[326,400],[343,459],[366,520]],
 [[80,534],[250,525],[366,520],[464,542],[539,554],[626,538]],
 [[546,276],[638,265],[724,261],[933,270],[1030,263],[1098,242]],
 [[1098,242],[1074,193],[1063,149],[1044,122]],
 [[1098,242],[1218,238],[1366,250]],
 [[1366,250],[1393,187],[1368,150],[1325,111]],
 [[1366,250],[1438,283],[1516,311],[1541,350],[1525,382],[1448,405],[1329,429],[1198,479]],
 [[1198,479],[1196,521],[1206,563]],
 [[1206,563],[1326,609],[1411,653],[1434,697],[1400,739],[1260,749],[1157,747],[1004,740],[940,718],[894,661]],
 [[1157,747],[1143,678],[1137,640]],
 [[1196,521],[1118,547],[1000,568],[913,559],[775,551],[626,538]],
 [[626,538],[655,476],[645,404],[679,363],[739,330],[842,295],[933,270]],
 [[539,554],[548,588],[636,634],[715,659],[805,668],[894,661],[949,614],[1000,568]],
 [[715,659],[672,714],[586,749],[470,754],[332,761]],
 [[805,668],[805,734],[805,813],[805,877]],
 [[1198,479],[1155,452],[1136,416],[1090,397],[1010,379]]
];
const nodes=[],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function node(x,y){
  const p={x:x/100,y:y/100};
  const found=nodes.findIndex(n=>dist(n,p)<.002);
  if(found>=0)return found;
  return nodes.push({...p,links:[]})-1;
}
for(const line of roads){
  let prev=node(...line[0]);
  for(let k=1;k<line.length;k++){
    const a=line[k-2]||line[0],b=line[k-1],c=line[k],d=line[k+1]||c;
    const count=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/22);
    for(let j=1;j<=count;j++){
      const t=j/count;
      const point=b.map((v,i)=>v+.5*t*((c[i]-a[i])+t*((2*a[i]-5*v+4*c[i]-d[i])+t*(3*v-3*c[i]+d[i]-a[i]))));
      const id=node(...point);
      nodes[prev].links.push(id);nodes[id].links.push(prev);prev=id;
    }
  }
}
const pos=i=>nodes[i],x=i=>pos(i).x,y=i=>pos(i).y;
function nearest(p,ids=nodes.keys()){
  let best,range=Infinity;
  for(const i of ids){const d=dist(p,pos(i));if(d<range){range=d;best=i}}
  return best;
}
const at=(x,y)=>nearest({x:x/100,y:y/100});
const entrance=at(805,877),origin=at(285,182),base=at(1010,379);
const visitors=[{x:6.88,y:2.13,posts:[at(638,265),at(724,261)]},{x:11.2,y:4.88,posts:[at(1196,521),at(1118,547)]}];
const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
Object.assign(directions,{KeyW:directions.ArrowUp,KeyS:directions.ArrowDown,KeyA:directions.ArrowLeft,KeyD:directions.ArrowRight});
let frame,drone,held;
// Reverse shortest-path trees are cached for moving pursuit targets.
const routes=new Map();
function nextHop(from,to){
  if(from===to)return from;
  if(!routes.has(to)){
    const costs=nodes.map(()=>Infinity),hop=[],queue=[to];costs[to]=0;
    while(queue.length){
      const i=queue.shift();
      for(const j of pos(i).links){
        const cost=costs[i]+dist(pos(i),pos(j));
        if(cost<costs[j]){costs[j]=cost;hop[j]=i;queue.push(j)}
      }
    }
    routes.set(to,hop);
  }
  return routes.get(to)[from];
}
function steer(i,[dx,dy]){
  let chosen,score=.06;
  for(const j of pos(i).links){
    const dot=((x(j)-x(i))*dx+(y(j)-y(i))*dy)/dist(pos(i),pos(j));
    if(dot>score){score=dot;chosen=j}
  }
  if(chosen!==undefined)path.push(chosen);
}

let running=false,level,goal,lives,stars,cub,path,guards,start,previous,deadline,chase,shield,alarm,seconds;
function screen(id){
  for(const el of document.querySelectorAll('main,section'))el.hidden=el.id!==id;
}
function stop(){
  growl.pause();running=false; cancelAnimationFrame(frame); clearTimeout(deadline);
}
function menu(){stop();screen('menu');chirp([660,440])}
$('#home').onclick=$('#choose').onclick=menu;
$('#retry').onclick=()=>begin(level);
document.querySelectorAll('#menu button').forEach((el,i)=>el.onclick=()=>begin(i));
function begin(i){
  stop();level=i; goal=3+i*3;lives=1;
  const targets=[
    [[546,276],[366,520],[715,659]],
    [[334,354],[539,554],[626,538],[933,270],[1366,250],[1198,479]],
    [[334,354],[366,520],[626,538],[933,270],[1218,238],[1541,350],[1090,397],[1434,697],[1000,568]]
  ];
  stars=new Set(targets[i].map(p=>at(...p)));
  visitors.forEach(v=>v.scared=false);
  cub={...pos(origin)};path=[];chase=shield=alarm=0;
  tigerMotion={lastX:cub.x,lastY:cub.y,phase:0};held=null;
  drone=i===2?{...pos(base)}:null;
  guards=[[1098,242,334,354],[1196,521,539,554],[1434,697,546,276],[655,476,1541,350]]
    .slice(0,2+i).map(([u,v,w,z],k)=>{
      const a=at(u,v),b=at(w,z),p=pos(a);
      return {...p,here:a,a,b,end:b,img:k+1,angle:Math.PI,lastX:p.x,lastY:p.y,phase:k/5};
    });
  seconds=[120,105,90][i];start=previous=performance.now();
  deadline=setTimeout(()=>finish('Time’s up!'),seconds*1000);
  screen('play');running=true;chirp([330],.04);lastCall=-Infinity;callTiger();tick(start);
}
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
function go(to){
  if(!running||!pos(to))return;
  let from=path[0]??nearest(cub);
  path=[from];
  while(from!==to){from=nextHop(from,to);path.push(from)}
  chirp([420],.07);
}
canvas.onpointerdown=e=>{
  held=null;
  const r=canvas.getBoundingClientRect();
  const p={x:16.72*(e.clientX-r.left)/r.width,y:9.41*(e.clientY-r.top)/r.height};
  const star=nearest(p,stars);
  const radius=Math.max(.55,300/r.width);
  if(star!==undefined&&dist(p,pos(star))<radius)return go(star);
  if(Math.abs(p.x-8.05)<.96&&p.y>7.15)return go(entrance);
  go(nearest(p));
};
window.onkeydown=e=>{
  if(!running)return;
  const d=directions[e.code];
  if(!d)return;
  e.preventDefault();
  if(e.repeat)return;
  held=e.code;
  const v=path[0]??nearest(cub);
  path=dist(cub,pos(v))>0?[v]:[];
  steer(v,d);
};
window.onkeyup=e=>{if(held===e.code)held=null};
window.onblur=()=>held=null;
function step(dt,left){
  chase=Math.max(0,chase-dt);shield=Math.max(0,shield-dt);
  // Carry unused travel through turns even on low frame rates.
  let move=dt*[3.6,3.2,3][level];
  while(path.length && move>0){
    const i=path[0], next=pos(i), d=dist(cub,next);
    if(d<=move){
      cub={...next};path.shift();move-=d;
      if(!path.length&&held)steer(i,directions[held]);
      if(stars.delete(i)){
        chase=[6,7,8][level];alarm=0;
        shield=Math.max(shield,[.4,.56,.6][level]);
        callTiger();
        chirp(stars.size?[784,1047,1319]:[659,784,1047,1319,1568]);
      }
      if(i===entrance&&!stars.size)return finish('Free at last!',true);
    }else{
      cub.x+=(next.x-cub.x)*move/d;cub.y+=(next.y-cub.y)*move/d;break;
    }
  }
  stride(tigerMotion,cub,chase>0,true);
  for(const v of visitors){
    const distance=dist(v,cub);
    if(!v.scared && distance<1.05){
      v.scared=true;
      // Dispatch both officers to separate accessible sides of the hedge.
      const posts=v.posts;
      guards[0].post=posts[0];guards[1].post=posts[1];
      chirp([610,980,790],.065,'triangle');
    }else if(distance>1.32)v.scared=false;
  }
  let seen=false;
  if(drone){
    const target=chase?cub:pos(base);
    const gap=dist(drone,target);
    const fraction=Math.min(1,dt*(chase?1.33:1.15)/(gap||1));
    drone.x+=(target.x-drone.x)*fraction;
    drone.y+=(target.y-drone.y)*fraction;
    seen=chase>0&&dist(drone,cub)<.72;
  }
  for(const g of guards){
    let budget=dt*(g.post?2.1:chase?[2.4,2.21,2.15][level]:.85+level*.18)*(left<=30?1.22:1);
    while(budget>0){
      if(g.next===undefined){
        if(g.here===g.post)g.post=null;
        if(g.here===g.end)g.end=g.end===g.a?g.b:g.a;
        const target=g.post??(chase?nearest(cub):g.end);
        if(target===g.here)break;
        g.next=nextHop(g.here,target);
      }
      const p=pos(g.next),gap=dist(g,p);
      g.angle=Math.atan2(p.y-g.y,p.x-g.x);
      if(gap<=budget){
        g.x=p.x;g.y=p.y;g.here=g.next;g.next=undefined;budget-=gap;
      }else{
        g.x+=budget*Math.cos(g.angle);g.y+=budget*Math.sin(g.angle);break;
      }
    }
    if(g.img!==3)stride(g,g,!!(chase||g.post));
    g.range=chase?1.15+level*.12:1.7+level*.3;
    g.local=nodes.filter(p=>dist(g,p)<g.range+.55);
    const d=dist(cub,g);
    const dot=(cub.x-g.x)*Math.cos(g.angle)+(cub.y-g.y)*Math.sin(g.angle);
    if(d<.42||(d<g.range&&dot>d*Math.cos(.43)&&clear(g,cub)))seen=true;
  }
  if(seen&&!shield){
    if(!alarm)chirp([220,370,220],.075,'triangle');
    alarm+=dt/[.5,.53,1.16][level];
    if(alarm>=1){
      if(--lives===0)return finish('Caught!');
      shield=3;alarm=0;chirp([360,180,90],.13);
    }
  }else alarm=0;
}
// Restrict visibility to the local path corridor around the officer.
function sight(g,angle){
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const local=g.local;
  let r=.25;
  for(;r<g.range;r+=.09){
    const px=g.x+dx*r,py=g.y+dy*r;
    if(!local.some(p=>(p.x-px)**2+(p.y-py)**2<.17))break;
  }
  return r;
}
function clear(g,t){return dist(g,t)<=sight(g,Math.atan2(t.y-g.y,t.x-g.x))}
function tick(now){
  if(!running)return;
  const left=seconds-(now-start)/1000;
  if(left<=0)return finish('Time’s up!');
  step(Math.min(.06,(now-previous)/1000),left);previous=now;
  if(!running)return;
  $('#score').textContent='★ '+(goal-stars.size)+'/'+goal;
  $('#life').textContent=['EASY','MEDIUM','HARD'][level];
  $('#time').textContent=Math.floor(Math.ceil(left)/60)+':'+String(Math.ceil(left)%60).padStart(2,'0');
  const msg=alarm?'Run!':!stars.size?'Tap the main gate ↓':chase?'They’re chasing you!':shield?'Safe for now!':left<=30?'Patrols speeding up!':'Tap stars · Avoid red lights';
  if($('#hint').textContent!==msg)$('#hint').textContent=msg;
  draw(now/1000);
  frame=requestAnimationFrame(tick);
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
function perspective(y){
  const scale=(.78+.00032*y)*(canvas.clientWidth<640?1.32:1);
  ctx.scale(scale,scale);
}
function draw(t){
  const c=ctx;
  if(park.naturalWidth)c.drawImage(park,0,0,1672,941);
  rect(746,856,118,51,6,stars.size?'#182421ee':'#00724e');
  label(stars.size?'EXIT':'EXIT ↓',805,882,30,stars.size?'#ffb473':'white');
  for(const g of guards){
    c.beginPath();c.moveTo(g.x*100,g.y*100);
    for(let j=-12;j<=12;j++){
      const ang=g.angle+j*.43/12,r=sight(g,ang);
      c.lineTo(100*(g.x+r*Math.cos(ang)),100*(g.y+r*Math.sin(ang)));
    }
    c.closePath();c.fillStyle='#fa373374';c.fill();c.strokeStyle='#ee4933';c.lineWidth=3;c.stroke();
  }
  for(const i of path)circle(x(i)*100,y(i)*100,5,'#0a5949');
  for(const i of stars){
    if(guards.some(g=>dist(g,pos(i))<.68))continue;
    const a=x(i)*100,b=y(i)*100;
    if(!level&&i===stars.values().next().value){
      circle(a,b,44+4*Math.sin(t*5),'#fff9');
    }
    star(a,b+4*Math.sin(t*4+i));
  }
  for(const g of guards){
    const a=g.x*100,b=g.y*100;
    c.save();c.translate(a,b);perspective(b);
    c.shadowColor='#1c100ae6';c.shadowBlur=7;c.shadowOffsetY=5;
    if(g.img===3){
      c.rotate(g.angle-Math.PI/2);
      if(jeep.naturalWidth)c.drawImage(jeep,-48,-48,96,96);
    }else{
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
    if(g.post||chase){
      circle(a+25,b-23,15,g.post?'#1766c7':'#c71b22');
      label(g.post?'⚑':'!',a+25,b-22,25);
    }
  }
  for(const i of stars){
    if(guards.some(g=>dist(g,pos(i))<.68)){
      c.save();c.translate(24+x(i)*100,y(i)*100-26);c.scale(.65,.65);
      star(0,0);c.restore();
    }
  }
  // Visitors watch from behind hedges, outside the walking lanes.
  for(const v of visitors){
    c.save();
    c.translate(100*v.x,100*v.y);perspective(v.y*100);
    if(v.scared){
      c.translate(2*Math.sin(t*26),-4);
      c.scale(1.11,1.11);
    }
    c.save();
    c.beginPath();c.arc(0,0,39,0,Math.PI*2);c.clip();
    c.fillStyle='#1b2a20aa';c.fillRect(-40,-40,80,80);
    sprite(v.scared?7:6,86,86);
    c.restore();
    if(v.scared){
      circle(31,-29,15,'#df3321');
      label('!',31,-27,25);
    }
    c.restore();
  }
  if(drone){
    const u=100*drone.x,v=100*drone.y;
    const lift=Math.min(v-40,22+5*Math.sin(t*6));
    circle(u,v,36,'#25224242');
    if(chase)circle(u,v,72,'#ff333335');
    c.save();c.translate(u,v-lift);
    c.shadowColor="white";c.shadowBlur=6;
    sprite(8,94,94);c.restore();
  }
  const a=cub.x*100,b=cub.y*100;
  c.save();c.translate(a,b);perspective(b);
  c.strokeStyle=alarm?'#ff3728':shield?'#73ebff':'#fff6d4';c.lineWidth=3;
  c.beginPath();c.arc(0,0,44,0,Math.PI*2);c.stroke();
  c.shadowColor='#291407';c.shadowBlur=6;c.shadowOffsetY=4;
  gait(tigerMotion,0);
  c.restore();
  // Draw the foreground lintel over actors passing underneath it.
  if(park.naturalWidth){
    c.save();c.beginPath();
    c.moveTo(681,711);c.lineTo(808,660);c.lineTo(933,709);
    c.lineTo(933,798);c.lineTo(681,798);c.closePath();c.clip();
    c.drawImage(park,0,0,1672,941);c.restore();
  }
  if(alarm){
    rect(a-40,b+30,80,14,7,'white');rect(a-38,b+32,76*alarm,10,5,'#d62822');
  }
}
