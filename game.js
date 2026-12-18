const $=s=>document.querySelector(s), canvas=$('canvas'), ctx=canvas.getContext('2d');
const sprites=['cast','map','jeep','tiger','police','ranger','tiger-y','police-y','ranger-y'].map(name=>{
  const img=new Image(); img.src='assets/'+name+'.png'; return img;
});
const [cast,park,jeep]=sprites;
const landscape=document.createElement('canvas');
landscape.width=1350;landscape.height=1050;
// Align each planting bed and path to its corresponding walkable boundaries.
function preparePark(){
  const bg=landscape.getContext('2d');
  const rows=[0,58,141,186,273,318,405,466];
  const outer=[0,46,229,257,344,372,556,600];
  const middle=[0,46,135,156,444,467,556,600];
  for(let r=0;r<7;r++){
    if(r%2===0){
      bg.drawImage(park,0,rows[r]*park.height/466,park.width,(rows[r+1]-rows[r])*park.height/466,0,r*150,1350,150);
      continue;
    }
    const src=r===3?middle:outer;
    const dst=r===3?[0,1,2,3,6,7,8,9]:[0,1,3,4,5,6,8,9];
    for(let k=1;k<src.length;k++){
      bg.drawImage(park,src[k-1]*park.width/600,rows[r]*park.height/466,
        (src[k]-src[k-1])*park.width/600,(rows[r+1]-rows[r])*park.height/466,
        dst[k-1]*150,r*150,(dst[k]-dst[k-1])*150,150);
    }
  }
}
park.onload=preparePark;
if(park.complete&&park.naturalWidth)preparePark();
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
  actor.vertical=Math.abs(dy)>Math.abs(dx);
  actor.up=dy<0;
  if(!actor.vertical)actor.flip=dx<0;
  actor.fast=fast;
  const before=actor.phase;
  actor.phase+=distance/(paw?(fast?1.85:1.52):(fast?1.34:.89));
  if(Math.floor(before*2)!==Math.floor(actor.phase*2)){
    footfall(paw,paw?.34:.26/(1+dist(cub,point)*.65),(point.x-4)/6);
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
const x=i=>i%9, y=i=>Math.floor(i/9), pos=i=>({x:x(i),y:y(i)});
const walls=new Set([10,11,13,15,16,28,30,31,32,34,46,47,49,51,52]);
const open=i=>i>=0&&i<63&&!walls.has(i);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const visitors=[46,16].map(i=>({...pos(i),scared:false}));
let frame,drone,held;
const directions={ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9,KeyW:-9,KeyS:9,KeyA:-1,KeyD:1};
function steer(i,d){
  if(open(i+d)&&Math.abs(x(i)-x(i+d))<=1)path.push(i+d);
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
  stars=new Set([[56,22,6],[36,0,21,58,42,6],[36,0,3,21,24,58,62,42,6]][i]);
  visitors.forEach(v=>v.scared=false);
  tigerMotion={lastX:0,lastY:6,phase:0};held=null;
  drone=i===2?pos(13):null;
  cub=pos(54);path=[];chase=shield=alarm=0;
  // Patrol endpoints, sprite and starting position along each lane.
  guards=[[18,26,1,.72],[3,57,2,.1],[36,44,3,.68],[5,59,4,.32]]
    .slice(0,2+i).map(([a,b,img,p])=>({
      ...pos(a+Math.round(dist(pos(a),pos(b))*p)*(x(a)===x(b)?9:1)),
      a,b,img,end:b,angle:x(a)===x(b)?Math.PI/2:0
    }));
  for(const g of guards)Object.assign(g,{lastX:g.x,lastY:g.y,phase:g.img/5});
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
// Shortest path from the next tile center. Never cut across a hedge on retarget.
function go(to){
  if(!running||!open(to))return;
  const from=path[0]??Math.round(cub.x)+9*Math.round(cub.y);
  path=route(from,to);
  chirp([420],.07);
}
function route(from,to){
  const q=[from],parent=new Map([[from,null]]);
  for(const v of q){
    if(v===to)break;
    for(const n of [v-9,v+1,v-1,v+9]){
      if(open(n)&&Math.abs(x(v)-x(n))<=1&&!parent.has(n)){parent.set(n,v);q.push(n)}
    }
  }
  const tiles=[];
  for(let v=to;v!==null;v=parent.get(v))tiles.unshift(v);
  return tiles;
}
canvas.onpointerdown=e=>{
  held=null;
  const r=canvas.getBoundingClientRect();
  go(Math.floor(9*(e.clientX-r.left)/r.width)+9*Math.floor(7*(e.clientY-r.top)/r.height));
};
window.onkeydown=e=>{
  if(!running)return;
  const d=directions[e.code];
  if(!d)return;
  e.preventDefault();
  if(e.repeat)return;
  held=e.code;
  const v=path[0]??Math.round(cub.x)+9*Math.round(cub.y);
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
      cub=next;path.shift();move-=d;
      if(!path.length&&held)steer(i,directions[held]);
      if(stars.delete(i)){
        chase=[6,7,8][level];alarm=0;
        shield=Math.max(shield,[.55,.45,.35][level]);
        callTiger();
        chirp(stars.size?[784,1047,1319]:[659,784,1047,1319,1568]);
      }
      if(i===8&&!stars.size)return finish('Free at last!',true);
    }else{
      cub.x+=(next.x-cub.x)*move/d;cub.y+=(next.y-cub.y)*move/d;break;
    }
  }
  stride(tigerMotion,cub,chase>0,true);
  for(const v of visitors){
    const distance=dist(v,cub);
    if(!v.scared && distance<1.53 && (cub.x>0 || cub.y<6)){
      v.scared=true;
      // Dispatch both officers to separate accessible sides of the hedge.
      const posts=v.x===1?[45,37]:[17,25];
      guards[0].post=posts[0];guards[1].post=posts[1];
      chirp([610,980,790],.065,'triangle');
    }else if(distance>1.85)v.scared=false;
  }
  let seen=false;
  if(drone){
    const target=chase?cub:pos(13);
    const gap=dist(drone,target);
    const fraction=Math.min(1,dt*(chase?1.52:1.15)/(gap||1));
    drone.x+=(target.x-drone.x)*fraction;
    drone.y+=(target.y-drone.y)*fraction;
    seen=chase>0&&dist(drone,cub)<.72;
  }
  for(const g of guards){
    // Replan at intersections, so even a moving target never pulls a patrol through hedges.
    if(!g.next){
      const here=Math.round(g.x)+9*Math.round(g.y);
      if(here===g.end)g.end=g.end===g.a?g.b:g.a;
      if(here===g.post)g.post=null;
      const target=g.post??(chase?Math.round(cub.x)+9*Math.round(cub.y):g.end);
      if(here!==target)g.next=pos(route(here,target)[1]);
    }
    if(g.next){
      const gap=dist(g,g.next);
      const speed=g.post?[3.1,2.2,2.2][level]:chase?[3.45,2.5,2.2][level]:.72+level*.34;
      const stride=dt*speed*(left<=30?1.22:1);
      g.angle=Math.atan2(g.next.y-g.y,g.next.x-g.x);
      if(gap<=stride){Object.assign(g,g.next);g.next=null}
      else{g.x+=stride*Math.cos(g.angle);g.y+=stride*Math.sin(g.angle)}
    }
    if(g.img!==3)stride(g,g,!!(chase||g.post));
    g.range=chase?1.15+level*.12:1.7+level*.3;
    const d=dist(cub,g);
    const dot=(cub.x-g.x)*Math.cos(g.angle)+(cub.y-g.y)*Math.sin(g.angle);
    if(d<.56||(d<g.range&&dot>d*Math.cos(.43)&&clear(g,cub)))seen=true;
  }
  if(seen&&!shield){
    if(!alarm)chirp([220,370,220],.075,'triangle');
    alarm+=dt/[.54,.55,1.02][level];
    if(alarm>=1){
      if(--lives===0)return finish('Caught!');
      shield=3;alarm=0;chirp([360,180,90],.13);
    }
  }else alarm=0;
}
function clear(g,t){
  for(let i=1;i<=12;i++){
    const a=Math.round(g.x+(t.x-g.x)*i/12),b=Math.round(g.y+(t.y-g.y)*i/12);
    if(a<0||a>8||!open(a+9*b))return false;
  }
  return true;
}
function tick(now){
  if(!running)return;
  const left=seconds-(now-start)/1000;
  if(left<=0)return finish('Time’s up!');
  step(Math.min(.06,(now-previous)/1000),left);previous=now;
  if(!running)return;
  $('#score').textContent='★ '+(goal-stars.size)+'/'+goal;
  $('#life').textContent=['EASY','MEDIUM','HARD'][level];
  $('#time').textContent=Math.floor(Math.ceil(left)/60)+':'+String(Math.ceil(left)%60).padStart(2,'0');
  const msg=alarm?'Run!':!stars.size?'Tap the green exit!':chase?'They’re chasing you!':shield?'Safe for now!':left<=30?'Patrols speeding up!':'Tap stars · Avoid red lights';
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
function draw(t){
  const c=ctx;
  c.drawImage(landscape,0,0,900,700);
  rect(805,15,88,70,6,stars.size?'#182421ee':'#00724e');
  label('EXIT',849,37,23);
  if(stars.size){
    c.strokeStyle='#ffab65';c.lineWidth=3;c.beginPath();c.arc(849,62,7,Math.PI,0);c.stroke();
    rect(839,62,20,13,2,'#ffab65');
  }else label('↗',849,65,31);
  for(const g of guards){

    c.beginPath();c.moveTo(50+g.x*100,50+g.y*100);
    for(let j=-16;j<=16;j++){
      const ang=g.angle+j*.43/16;
      let r=0;
      while(r<g.range){
        const u=g.x+r*Math.cos(ang),v=g.y+r*Math.sin(ang);
        if(u<-.5||u>8.5||v<-.5||v>6.5||!open(Math.round(u)+9*Math.round(v)))break;
        r+=.05;
      }
      c.lineTo(50+100*(g.x+r*Math.cos(ang)),50+100*(g.y+r*Math.sin(ang)));
    }
    c.closePath();c.fillStyle='#fa373374';c.fill();c.strokeStyle='#ee4933';c.lineWidth=3;c.stroke();
  }
  for(const i of path)circle(50+x(i)*100,50+y(i)*100,9,'#008d96');
  for(const i of stars){
    if(guards.some(g=>dist(g,pos(i))<.68))continue;
    const a=50+x(i)*100,b=50+y(i)*100;
    if(!level&&i===stars.values().next().value){
      circle(a,b,44+4*Math.sin(t*5),'#fff9');
    }
    star(a,b+4*Math.sin(t*4+i));
  }
  for(const g of guards){
    const a=50+g.x*100,b=50+g.y*100;
    c.save();c.translate(a,b);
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
      c.save();c.translate(74+x(i)*100,24+y(i)*100);c.scale(.65,.65);
      star(0,0);c.restore();
    }
  }
  // Visitors watch from behind hedges, outside the walking lanes.
  for(const v of visitors){
    c.save();
    c.translate(50+100*v.x,50+100*v.y);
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
    const u=50+100*drone.x,v=50+100*drone.y;
    const lift=Math.min(v-40,22+5*Math.sin(t*6));
    circle(u,v,36,'#25224242');
    if(chase)circle(u,v,72,'#ff333335');
    c.save();c.translate(u,v-lift);
    c.shadowColor="white";c.shadowBlur=6;
    sprite(8,94,94);c.restore();
  }
  const a=cub.x*100+50,b=cub.y*100+50;
  c.save();c.translate(a,b);
  c.strokeStyle=alarm?'#ff3728':shield?'#73ebff':'#fff6d4';c.lineWidth=3;
  c.beginPath();c.arc(0,0,44,0,Math.PI*2);c.stroke();
  c.shadowColor='#291407';c.shadowBlur=6;c.shadowOffsetY=4;
  gait(tigerMotion,0);
  c.restore();
  if(alarm){
    rect(a-40,b+30,80,14,7,'white');rect(a-38,b+32,76*alarm,10,5,'#d62822');
  }
}
