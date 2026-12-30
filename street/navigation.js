// Bounds-driven, player-centred flow field. World X/Z coordinates throughout.
// A 25 cm grid leaves room for a 52 cm-wide agent in narrow doors and lanes.
const RIGHT=1,LEFT=2,DOWN=4,UP=8,DR=16,UL=32,DL=64,UR=128;

export function createNavigation(bounds,obstacles,{step=.25,clearance=.26,refreshMs=180,goalSteps=Infinity}={}){
  const {xMin,xMax,zMin,zMax}=bounds;
  if(![xMin,xMax,zMin,zMax,step].every(Number.isFinite)||xMax<=xMin||zMax<=zMin||step<=0)
    throw new Error('Invalid navigation bounds');
  const cols=Math.ceil((xMax-xMin)/step)+1,rows=Math.ceil((zMax-zMin)/step)+1,total=cols*rows;
  const sx=(xMax-xMin)/(cols-1),sz=(zMax-zMin)/(rows-1);
  const xAt=i=>Math.min(xMax,xMin+(i%cols)*sx),zAt=i=>Math.min(zMax,zMin+Math.floor(i/cols)*sz);
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const col=x=>clamp(Math.round((x-xMin)/sx),0,cols-1),row=z=>clamp(Math.round((z-zMin)/sz),0,rows-1);
  const cell=(x,z)=>row(z)*cols+col(x);
  const inside=(x,z)=>x>=xMin&&x<=xMax&&z>=zMin&&z<=zMax;

  // Spatial buckets keep exact oriented-box segment checks local, even on large maps.
  const bucketSize=4,bxCount=Math.ceil((xMax-xMin)/bucketSize)+1,bzCount=Math.ceil((zMax-zMin)/bucketSize)+1;
  const bx=x=>clamp(Math.floor((x-xMin)/bucketSize),0,bxCount-1);
  const bz=z=>clamp(Math.floor((z-zMin)/bucketSize),0,bzCount-1);
  const buckets=Array.from({length:bxCount*bzCount},()=>[]);
  for(const o of obstacles){
    // Destroyed barrels use negative extents; never leave ghost collision.
    if(o.w<0||o.d<0||o.stepOver===true)continue;
    const c=Math.cos(o.yaw||0),s=Math.sin(o.yaw||0),w=o.w+clearance,d=o.d+clearance;
    const ex=Math.abs(c)*w+Math.abs(s)*d,ez=Math.abs(s)*w+Math.abs(c)*d;
    const b={x:o.x,z:o.z,c,s,w,d,minX:o.x-ex,maxX:o.x+ex,minZ:o.z-ez,maxZ:o.z+ez};
    if(b.maxX<xMin||b.minX>xMax||b.maxZ<zMin||b.minZ>zMax)continue;
    for(let j=bz(b.minZ);j<=bz(b.maxZ);j++)
      for(let i=bx(b.minX);i<=bx(b.maxX);i++)buckets[j*bxCount+i].push(b);
  }

  function hitsBox(x,z,tx,tz,b){
    const dx=x-b.x,dz=z-b.z,ex=tx-x,ez=tz-z;
    const a=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c;
    const da=ex*b.c-ez*b.s,dv=ex*b.s+ez*b.c;
    let lo=0,hi=1;
    if(Math.abs(da)<1e-10){if(Math.abs(a)>b.w)return false}
    else{
      const t1=(-b.w-a)/da,t2=(b.w-a)/da;
      lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));
      if(lo>hi)return false;
    }
    if(Math.abs(dv)<1e-10)return Math.abs(v)<=b.d;
    const t1=(-b.d-v)/dv,t2=(b.d-v)/dv;
    return Math.max(lo,Math.min(t1,t2))<=Math.min(hi,Math.max(t1,t2));
  }
  // Check the entire movement segment, not just its destination. Thin or rotated
  // walls cannot be crossed between grid samples, or by fast enemies at low FPS.
  function clear(x,z,tx=x,tz=z){
    if(!inside(x,z)||!inside(tx,tz))return false;
    const minX=Math.min(x,tx),maxX=Math.max(x,tx),minZ=Math.min(z,tz),maxZ=Math.max(z,tz);
    for(let j=bz(minZ);j<=bz(maxZ);j++)for(let i=bx(minX);i<=bx(maxX);i++){
      for(const b of buckets[j*bxCount+i]){
        if(maxX<b.minX||minX>b.maxX||maxZ<b.minZ||minZ>b.maxZ)continue;
        if(hitsBox(x,z,tx,tz,b))return false;
      }
    }
    return true;
  }

  // Bake only when bounds/solid obstacles change. Links cannot wrap across
  // row edges. Diagonals are allowed only when the swept segment is clear.
  const blocked=new Uint8Array(total),links=new Uint8Array(total);
  for(let i=0;i<total;i++)blocked[i]=clear(xAt(i),zAt(i))?0:1;
  for(let i=0;i<total;i++){
    if(blocked[i])continue;
    const x=xAt(i),z=zAt(i);
    if(i%cols<cols-1&&!blocked[i+1]&&clear(x,z,xAt(i+1),z)){
      links[i]|=RIGHT;links[i+1]|=LEFT;
    }
    if(i+cols<total&&!blocked[i+cols]&&clear(x,z,x,zAt(i+cols))){
      links[i]|=DOWN;links[i+cols]|=UP;
    }
    if(i+cols<total){
      if(i%cols<cols-1&&!blocked[i+cols+1]&&clear(x,z,xAt(i+cols+1),zAt(i+cols+1))){
        links[i]|=DR;links[i+cols+1]|=UL;
      }
      if(i%cols>0&&!blocked[i+cols-1]&&clear(x,z,xAt(i+cols-1),zAt(i+cols-1))){
        links[i]|=DL;links[i+cols-1]|=UR;
      }
    }
  }

  // Pick a nearby grid point reachable from the exact world position, not a
  // rounded point on the opposite side of a thin wall.
  function nearest(x,z,visible,reachable=null,maxRing=8){
    const c=col(x),r=row(z);
    let best=-1,bestD=Infinity;
    for(let ring=0;ring<=maxRing;ring++){
      for(let j=Math.max(0,r-ring);j<=Math.min(rows-1,r+ring);j++)
        for(let k=Math.max(0,c-ring);k<=Math.min(cols-1,c+ring);k++){
          if(Math.max(Math.abs(k-c),Math.abs(j-r))!==ring){
            k=c+ring-1;continue; // skip the interior of this ring
          }
          const i=j*cols+k;if(blocked[i]||(reachable&&reachable[i]<0))continue;
          const nx=xAt(i),nz=zAt(i),d=(nx-x)**2+(nz-z)**2;
          if(d>=bestD||(visible&&!clear(x,z,nx,nz)))continue;
          best=i;bestD=d;
        }
      if(best>=0&&Math.sqrt(bestD)<=(ring+.5)*Math.min(sx,sz))break;
    }
    return best;
  }
  function place(p){
    p.x=clamp(p.x,xMin,xMax);p.z=clamp(p.z,zMin,zMax);
    if(clear(p.x,p.z))return true;
    // One-time correction for a spawn inside cover, not a teleport during chase.
    const i=nearest(p.x,p.z,false,null,Math.max(cols,rows));
    if(i<0)return false;
    p.x=xAt(i);p.z=zAt(i);return true;
  }

  // Independent goals share the baked collision grid and links. Alarm fields
  // are created lazily, with a bounded search radius, not a second map bake.
  function createField(maxSteps=Infinity){
    // Signed 32-bit indices are needed: 64 x 180 m has >185k quarter-metre cells.
    let dist=new Int32Array(total),work=new Int32Array(total);
    const queue=new Int32Array(total);
    dist.fill(-1);
    let goal=-1,pending=-1,head=0,tail=0,lastStart=-Infinity,building=false,builds=0;
    function resetGoal(){
      goal=pending=-1;head=tail=0;building=false;lastStart=-Infinity;dist.fill(-1);
    }
    function update(p,now,budget=12000){
      if(!building&&now-lastStart>=refreshMs){
        lastStart=now;
        const visible=clear(p.x,p.z);
        const wanted=nearest(p.x,p.z,visible,null,visible?8:24);
        if(wanted!==goal){
          pending=wanted;head=tail=0;work.fill(-1);builds++;
          if(wanted>=0){work[wanted]=0;queue[tail++]=wanted}
          building=true;
        }
      }
      if(!building)return;
      // Keep the previous complete field while up to budget cells are processed.
      // No full-grid BFS on every frame and no restart storm as the player moves.
      const stop=head+budget;
      while(head<tail&&head<stop){
        const i=queue[head++],bits=links[i],d=work[i]+1;
        if(d>maxSteps)continue;
        if((bits&RIGHT)&&work[i+1]<0){work[i+1]=d;queue[tail++]=i+1}
        if((bits&LEFT)&&work[i-1]<0){work[i-1]=d;queue[tail++]=i-1}
        if((bits&DOWN)&&work[i+cols]<0){work[i+cols]=d;queue[tail++]=i+cols}
        if((bits&UP)&&work[i-cols]<0){work[i-cols]=d;queue[tail++]=i-cols}
        if((bits&DR)&&work[i+cols+1]<0){work[i+cols+1]=d;queue[tail++]=i+cols+1}
        if((bits&UL)&&work[i-cols-1]<0){work[i-cols-1]=d;queue[tail++]=i-cols-1}
        if((bits&DL)&&work[i+cols-1]<0){work[i+cols-1]=d;queue[tail++]=i+cols-1}
        if((bits&UR)&&work[i-cols+1]<0){work[i-cols+1]=d;queue[tail++]=i-cols+1}
      }
      if(head===tail){
        const old=dist;dist=work;work=old;goal=pending;building=false;
      }
    }

    function target(p,player,direct=clear(p.x,p.z,player.x,player.z)){
      if(direct)return {x:player.x,z:player.z};
      if(goal<0)return null;
      const i=nearest(p.x,p.z,true,dist,4);
      if(i<0)return null; // Unreachable component: do not walk into a wall.
      let best=i,score=Infinity;
      const bits=links[i];
      // Follow a strictly descending distance. Prefer the most direct heading
      // among equally short neighbours, but only if the actual segment is clear.
      for(const [bit,k] of [[RIGHT,i+1],[LEFT,i-1],[DOWN,i+cols],[UP,i-cols],[DR,i+cols+1],[UL,i-cols-1],[DL,i+cols-1],[UR,i-cols+1]]){
        if(!(bits&bit)||dist[k]<0||dist[k]>=dist[i])continue;
        const x=xAt(k),z=zAt(k);
        if(!clear(p.x,p.z,x,z))continue;
        const d=(x-player.x)**2+(z-player.z)**2;
        if(d<score){best=k;score=d}
      }
      return {x:xAt(best),z:zAt(best)};
    }
    return {update,target,resetGoal,distance:(x,z)=>dist[cell(x,z)],get goal(){return goal},get building(){return building},get builds(){return builds}};
  }
  // Sweep to first contact, then project remaining travel onto the contacted
  // OBB face. The old world-axis-only slide stalled on diagonal walls.
  function move(p,dx,dz,slide=true){
    if(!clear(p.x,p.z))return;
    for(let pass=0;pass<3;pass++){
      const x=clamp(p.x+dx,xMin,xMax),z=clamp(p.z+dz,zMin,zMax);
      dx=x-p.x;dz=z-p.z;
      if(Math.hypot(dx,dz)<1e-6)return;
      if(clear(p.x,p.z,x,z)){p.x=x;p.z=z;return}
      if(!slide)return;
      let first=1,normalX=0,normalZ=0;
      for(let j=bz(Math.min(p.z,z));j<=bz(Math.max(p.z,z));j++)
        for(let i=bx(Math.min(p.x,x));i<=bx(Math.max(p.x,x));i++)
          for(const b of buckets[j*bxCount+i]){
            const a=(p.x-b.x)*b.c-(p.z-b.z)*b.s,v=(p.x-b.x)*b.s+(p.z-b.z)*b.c;
            const da=dx*b.c-dz*b.s,dv=dx*b.s+dz*b.c;
            let lo=0,hi=1,nx=0,nz=0;
            for(const [q,d,r,c,s] of [[a,da,b.w,b.c,-b.s],[v,dv,b.d,b.s,b.c]]){
              if(Math.abs(d)<1e-10){if(Math.abs(q)>r){hi=-1;break}continue}
              const t=(-r-q)/d,u=(r-q)/d,enter=Math.min(t,u);
              if(enter>lo){lo=enter;nx=-Math.sign(d)*c;nz=-Math.sign(d)*s}
              hi=Math.min(hi,Math.max(t,u));
              if(lo>hi)break;
            }
            if(lo<=hi&&lo<first){first=lo;normalX=nx;normalZ=nz}
          }
      const t=Math.max(0,first-.002/Math.hypot(dx,dz));
      const tx=p.x+dx*t,tz=p.z+dz*t;
      if(clear(p.x,p.z,tx,tz)){p.x=tx;p.z=tz}
      dx*=1-first;dz*=1-first;
      const into=dx*normalX+dz*normalZ;
      if(into>=0)return;
      dx-=into*normalX;dz-=into*normalZ;
    }
  }
  const field=createField(goalSteps);
  // Lazy shared scratch space. One search per simulation frame, then each
  // listener retains its own furthest safe waypoint, even after a new noise.
  let work,lastFrame=-1;
  const shifts=[1,-1,cols,-cols,cols+1,-cols-1,cols-1,1-cols];
  function waypoint(a,p,end,frame){
    const w=a.waypoint??={x:0,z:0,until:-1};
    const goal=nearest(end.x,end.z,true);
    if(goal<0)return null;
    if(w.goal===goal&&w.until>frame&&Math.hypot(p.x-w.x,p.z-w.z)>.14&&clear(p.x,p.z,w.x,w.z))return w;
    if(lastFrame===frame)return null;
    lastFrame=frame;
    const start=nearest(p.x,p.z,true);
    if(start<0)return null;
    work??={heap:new Int32Array(4097),parent:new Int32Array(total),cost:new Uint16Array(total),seen:new Uint32Array(total),priority:new Float32Array(total),id:0};
    const {heap,parent,cost,seen,priority}=work,id=++work.id;
    let n=1;
    heap[1]=start;cost[start]=0;seen[start]=id;parent[start]=-1;
    for(let budget=3000;n&&budget--;){
      const i=heap[1],tail=heap[n--];
      if(i===goal){
        let k=i;
        while(k!==start&&!clear(p.x,p.z,xAt(k),zAt(k)))k=parent[k];
        w.x=xAt(k);w.z=zAt(k);w.goal=goal;w.until=frame+.85;
        return w;
      }
      let j=1;
      while(2*j<=n){
        let k=2*j;
        if(k<n&&priority[heap[k+1]]<priority[heap[k]])k++;
        if(priority[tail]<=priority[heap[k]])break;
        heap[j]=heap[k];j=k;
      }
      heap[j]=tail;
      for(let b=0;b<8;b++){
        if(!(links[i]&(1<<b)))continue;
        const k=i+shifts[b],g=cost[i]+(b<4?10:14);
        if(seen[k]===id&&cost[k]<=g)continue;
        if(n===4096)return null;
        seen[k]=id;parent[k]=i;cost[k]=g;
        const dx=Math.abs(k%cols-goal%cols),dz=Math.abs(Math.floor(k/cols)-Math.floor(goal/cols));
        priority[k]=g+10*Math.max(dx,dz)+4*Math.min(dx,dz);
        j=++n;
        while(j>1&&priority[heap[j>>1]]>priority[k]){heap[j]=heap[j>>1];j>>=1}
        heap[j]=k;
      }
    }
    return null;
  }
  return {waypoint,cols,rows,total,blocked,links,cell,xAt,zAt,clear,place,move,
    update:field.update,target:field.target,resetGoal:field.resetGoal,distance:field.distance,
    forkGoal:maxSteps=>createField(maxSteps),
    get goal(){return field.goal},get building(){return field.building},get builds(){return field.builds}};
}
