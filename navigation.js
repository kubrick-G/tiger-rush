// Coordinates are half-resolution map pixels. Each knot is [x, y, safe radius].
// The radius describes usable ground for an actor's feet, inside the painted edges.
const sanctuary = [
  // Entrance, aviaries and rocky habitats
  [[17,257,16],[76,258,19],[147,259,20],[214,255,18],[286,251,17],[350,254,18],[431,263,21],[510,262,21],[591,257,19],[710,259,21],[790,259,22],[940,259,21],[1121,259,22],[1250,258,22]],
  [[66,259,14],[66,307,9],[70,351,9],[94,383,20],[111,418,31],[113,464,27],[111,490,17]],
  [[151,259,16],[154,307,10],[148,342,10],[134,382,15],[114,405,25]],
  [[285,250,15],[290,204,8],[288,155,6],[274,125,4]],
  [[575,259,17],[584,215,8],[592,182,5],[586,130,4],[606,80,4]],
  [[511,258,10],[512,311,6],[541,340,4],[578,371,5],[585,421,6],[601,459,5]],
  [[800,257,15],[803,214,11],[801,187,7],[788,163,4]],
  [[790,259,14],[791,308,10],[799,348,10],[827,393,11],[863,424,12],[903,441,12],[950,441,11],[990,431,11],[1046,402,11],[1093,375,10],[1112,350,10],[1121,310,9],[1121,259,17]],
  // Lakeside bypass and grassland bend
  [[1250,258,22],[1376,258,22],[1540,257,21],[1745,257,21],[1790,263,20],[1860,287,16],[1924,309,15],[1970,313,15],[2012,310,15],[2072,296,14],[2152,268,14],[2210,250,13],[2266,242,12],[2390,242,12],[2500,242,12]],
  [[1378,259,14],[1381,209,8],[1372,166,7],[1375,136,7],[1390,105,7],[1416,83,6],[1451,69,5],[1480,67,5],[1540,71,4],[1598,64,4],[1636,49,4],[1675,26,4],[1708,19,4],[1741,21,4],[1779,34,5],[1811,57,5],[1829,82,6],[1834,105,6],[1825,137,7],[1808,155,6],[1774,174,6],[1753,195,7],[1745,222,10],[1745,257,15]],
  [[2152,268,9],[2156,312,4],[2156,353,4],[2171,373,4],[2203,381,4],[2276,385,4],[2320,376,4],[2345,360,4],[2340,333,4],[2324,310,4],[2325,276,4],[2332,242,7]],
  // Woodland plaza, south loop and sanctuary
  [[2500,242,12],[2690,242,12],[2740,242,15],[2800,246,22],[2864,254,23],[2900,231,15],[2934,205,14],[2950,182,8],[2985,198,7],[3020,230,12],[3060,252,14],[3120,254,15],[3200,248,13],[3250,237,12],[3295,220,10],[3335,199,10],[3368,172,9],[3387,144,7],[3396,106,6],[3408,87,5],[3435,79,4],[3462,82,4]],
  [[2834,251,16],[2885,245,9],[2925,249,9],[2964,266,7],[2999,260,17],[3055,251,13]],
  [[2556,242,9],[2553,272,5],[2529,306,5],[2521,334,5],[2527,357,5],[2546,379,5],[2582,402,4],[2632,419,4],[2690,430,4],[2744,434,4],[2800,429,4],[2852,415,4],[2890,396,5],[2916,374,5],[2924,354,5],[2921,319,5],[2951,308,4],[2976,288,6],[2964,266,7]],
  [[3361,180,7],[3393,193,4],[3413,205,4],[3421,222,4],[3416,241,4],[3428,255,4],[3452,273,4],[3480,290,4],[3520,301,4],[3576,308,4],[3611,319,4],[3630,337,4],[3638,356,4],[3628,378,4],[3602,397,4],[3570,407,4],[3531,410,4],[3490,399,4],[3444,380,4],[3403,354,4],[3365,332,4],[3363,313,4],[3379,297,4],[3414,286,4],[3452,273,4]],
  [[3462,82,5],[3469,113,11],[3474,139,19],[3505,175,12],[3553,193,13],[3571,225,9],[3548,246,9],[3576,266,18]],
  [[3452,273,4],[3474,249,6],[3495,222,8],[3505,175,15]],
  [[3500,182,9],[3464,187,7],[3436,199,4],[3413,205,4]],
  [[3564,222,17],[3587,186,12],[3623,152,14],[3626,107,17],[3673,91,17],[3704,132,21],[3715,191,17],[3692,264,11],[3660,280,9],[3620,281,9],[3576,266,12],[3525,254,18],[3495,222,10],[3537,202,20],[3564,222,17]]
];
const lakeside=[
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
].map((line,k)=>line.map(([x,y])=>[x/2,y/2,[14,18].includes(k)?4:7]));
// Trace the actual openings between the hedges in the original garden.
const garden=[
  ...[32,164,296,430].map(y=>[[26,y,14],[574,y,14]]),
  ...[26,574].map(x=>[[x,32,13],[x,430,13]]),
  ...[242,358].flatMap(x=>[[[x,32,8],[x,164,8]],[[x,296,8],[x,430,8]]]),
  ...[145,456].map(x=>[[x,164,6],[x,296,6]])
];
const layouts=[[600,466,garden],[836,470.5,lakeside],[3747,512,sanctuary]];
let W,H,trails;
const cell=2,cols=1874,rows=256,count=cols*rows;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const grid=new Uint8Array(count);
const center=i=>({x:i%cols*cell,y:Math.floor(i/cols)*cell});
const index=(x,y)=>Math.round(y/cell)*cols+Math.round(x/cell);
const open=(x,y)=>x>=0&&x<W&&y>=0&&y<H&&!!grid[index(x,y)];
const reachable=[];
function loadLayout(level,spawn){
  [W,H,trails]=layouts[level];
  source=-1;cache.clear();grid.fill(0);reachable.length=0;
  for(const trail of trails){
  for(let k=1;k<trail.length;k++){
    const [x,y,r]=trail[k-1], [u,v,s]=trail[k], steps=Math.ceil(Math.hypot(u-x,v-y));
    for(let j=0;j<=steps;j++){
      const f=j/steps,cx=x+(u-x)*f,cy=y+(v-y)*f,radius=r+(s-r)*f;
      for(let a=Math.ceil((cx-radius)/cell)*cell;a<=cx+radius;a+=cell)
        for(let b=Math.ceil((cy-radius)/cell)*cell;b<=cy+radius;b+=cell)
          if((a-cx)**2+(b-cy)**2<=radius**2)grid[index(a,b)]=1;
    }
  }
}
// Keep only the connected component reachable from the entrance.
reachable.push(index(...spawn));
grid[reachable[0]]=2;
for(const i of reachable){
  for(const d of [-cols,cols,1,-1])if(grid[i+d]===1){grid[i+d]=2;reachable.push(i+d)}
}
for(let i=0;i<count;i++)grid[i]=Number(grid[i]===2);
}
function snap(p){
  if(open(p.x,p.y))return index(p.x,p.y);
  let best=Infinity,id;
  for(const i of reachable){
    const d=(i%cols*cell-p.x)**2+(Math.floor(i/cols)*cell-p.y)**2;
    if(d<best){id=i;best=d}
  }
  return id;
}
// Supercover line test. Crossing a grid corner needs both neighboring cells.
function clear(a,b){
  const dx=b.x-a.x,dy=b.y-a.y;
  let i=index(a.x,a.y),end=index(b.x,b.y);
  if(!grid[i]||!grid[end])return false;
  const sx=Math.sign(dx),sy=Math.sign(dy),p=center(i);
  let tx=dx?(p.x+sx-a.x)/dx:Infinity,ty=dy?(p.y+sy-a.y)/dy:Infinity;
  const ux=cell/Math.abs(dx),uy=cell/Math.abs(dy);
  while(i!==end){
    if(i%cols===end%cols)tx=Infinity;
    if(Math.floor(i/cols)===Math.floor(end/cols))ty=Infinity;
    if(Math.abs(tx-ty)<1e-9&&(!grid[i+sx]||!grid[i+sy*cols]))return false;
    if(tx<ty){i+=sx;tx+=ux}else{i+=sy*cols;ty+=uy}
    if(!grid[i])return false;
  }
  return true;
}
const costs=new Float64Array(count),parent=new Int32Array(count),visited=new Uint32Array(count);
let search=0;
const cache=new Map();
function route(a,b){
  if(!a||!b||![a.x,a.y,b.x,b.y].every(Number.isFinite))return [a];
  const start=snap(a),end=snap(b);
  if(start===undefined||end===undefined||!grid[start]||!grid[end])return [a];
  const goal=center(end),key=start*count+end;
  if(clear(a,goal))return [goal];
  if(!cache.has(key)){
    const heap=[];
    search++;
    function push(i,g,prev){
      visited[i]=search;costs[i]=g;parent[i]=prev;
      const dx=Math.abs(i%cols-end%cols),dy=Math.abs(Math.floor(i/cols)-Math.floor(end/cols));
      const entry={i,g,f:g+Math.max(dx,dy)+.41421356*Math.min(dx,dy)};
      let k=heap.length;
      while(k&&heap[(k-1)>>1].f>entry.f){heap[k]=heap[(k-1)>>1];k=(k-1)>>1}
      heap[k]=entry;
    }
    push(start,0,-1);
    while(heap.length){
      const {i,g}=heap[0],last=heap.pop();
      if(i===end)break;
      if(heap.length){
        let k=0;
        while(2*k+1<heap.length){
          let j=2*k+1;
          if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
          if(heap[j].f>=last.f)break;
          heap[k]=heap[j];k=j;
        }
        heap[k]=last;
      }
      if(g>costs[i])continue;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const n=i+dx+cols*dy;
        if(!grid[n]||!grid[i+dx]||!grid[i+cols*dy])continue;
        const cost=g+(dx&&dy?Math.SQRT2:1);
        if(visited[n]!==search||cost<costs[n])push(n,cost,i);
      }
    }
    // Typed-array equivalent of parent.has(end) for this A* generation.
    if(visited[end]!==search)return [a];
    const raw=[];
    for(let i=end;i!==-1;i=parent[i])raw.push(center(i));
    raw.reverse();
    const points=[raw[0]];
    for(let i=0;i<raw.length-1;){
      let j=i+1;
      while(j+1<raw.length&&clear(raw[i],raw[j+1]))j++;
      points.push(raw[j]);i=j;
    }
    if(cache.size>=128)cache.delete(cache.keys().next().value);
    cache.set(key,points);
  }
  const path=cache.get(key).slice();
  if(path.length>1&&clear(a,path[1]))path.shift();
  return path;
}

// One reverse search serves every responder, including those far off screen.
// Reuse the fixed-size queue, generation marks and next-hop table for each alert.
const responseQueue=new Int32Array(count);
const toward=new Int32Array(count),marks=new Uint32Array(count);
let revision=0,source=-1;
function alertField(target){
  const root=snap(target);
  if(source===root)return;
  source=root;revision++;
  responseQueue[0]=root;marks[root]=revision;toward[root]=root;
  let tail=1;
  for(let head=0;head<tail;head++){
    const i=responseQueue[head];
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const n=i+dx+dy*cols;
      if(!grid[n]||marks[n]===revision||!grid[i+dx]||!grid[i+dy*cols])continue;
      marks[n]=revision;toward[n]=i;responseQueue[tail++]=n;
    }
  }
}
function intercept(actor,target){
  if(clear(actor,target))return [{x:target.x,y:target.y}];
  // Only smooth the next stretch. The tiger will move before we reach the rest.
  let i=snap(actor),anchor=actor;
  const points=[];
  for(let n=0;n<36&&i!==source;n++){
    const next=toward[i];
    if(!clear(anchor,center(next))){
      anchor=center(i);points.push(anchor);
    }
    i=next;
  }
  points.push(center(i));
  return points;
}
