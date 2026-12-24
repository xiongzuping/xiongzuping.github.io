// The two koi belong to the illustration, not to the molecular model.
// Lengths below are in the same 1000 x 800 artboard as the lotus.
const {sin,cos,PI,hypot}=Math;
const mix=(a,b,f)=>a+(b-a)*f;
const ease=(a,b,t)=>{
  const f=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return f*f*(3-2*f);
};
const water=644;
const launch=.34, flight=2.36, land=launch+flight, end=3.84;

// The swimmer turns in a shallow ellipse. Sample a flexible spine from lip
// to tail, with a wave travelling backwards along it. Each rib then carries
// the markings, scales and fins as the fish bends.
function swim(lane,t,phase,size){
  const dir=lane?-1:1,cx=lane?790:309,rx=lane?96:105;
  const ribs=[];
  for(let i=0;i<=50;i++){
    const s=i*3,f=s/150,a=phase-s*size/rx;
    const wiggle=(1+10*f*f)*sin(t*3.9-s*.061+lane*2);
    const x=cx+dir*(rx+wiggle)*sin(a);
    const y=water-4+(21+wiggle*.49)*Math.tanh(2.75*cos(a))+sin(t*1.3+a);
    const mag=hypot(cos(a),.55*sin(a));
    ribs.push({x,y,nx:dir*size*.48*sin(a)/mag,ny:size*.78*cos(a)/mag});
  }
  return ribs;
}
function blend(a,b,v){
  return a.map((p,i)=>{
    const q=b[i];
    return {x:mix(p.x,q.x,v),y:mix(p.y,q.y,v),nx:mix(p.nx,q.nx,v),ny:mix(p.ny,q.ny,v)};
  });
}
// Ballistic arc. Follow its tangent at the snout, with increasing lag down
// the back. The tail is last to leave and to enter the water.
function leap(start,finish,u,size){
  const dir=Math.sign(finish-start);
  const h=443,dx=Math.abs(finish-start);
  let x=mix(start,finish,u),y=water-4*h*u*(1-u);
  const ribs=[];
  for(let i=0;i<=50;i++){
    const f=i/50;
    const angle=Math.atan2(4*h*(2*u-1),dx)
      -(.38+.60*sin(PI*u)**4)*f+.48*f*sin(10*u-5*f);
    const w=size*(1.14+.30*sin(PI*u));
    ribs.push({x,y,nx:-dir*w*sin(angle),ny:w*cos(angle)});
    x-=dir*3*w*cos(angle);y-=3*w*sin(angle);
  }
  return ribs;
}

export function createKoi(c,glow,glint,ripple) {
  let epoch=0,swapped=0,jump=null;
  const lanes=[null,null];
  const size=id=>id ? .96 : 1.08;
  const idle=(lane,t,origin,id)=>swim(lane,t,(t-origin)*(lane ? .37 : .41)+(lane ? .62 : .93),size(id));
  function fish(ribs,id,t,alpha,air,open) {
    const at=(u,v=0)=>{
      const i=Math.min(49,Math.floor(u/3)),k=u/3-i,p=ribs[i],q=ribs[i+1];
      return [mix(p.x,q.x,k)+v*mix(p.nx,q.nx,k),mix(p.y,q.y,k)+v*mix(p.ny,q.ny,k)];
    };
    // All curves are specified in the fish's own length and width coordinates.
    function path(points,fill,line,width=.7){
      c.beginPath();c.moveTo(...at(...points[0]));
      for(let n=1;n<points.length;n++){
        const p=points[n];
        if(p.length===2)c.lineTo(...at(...p));
        else c.bezierCurveTo(...at(p[0],p[1]),...at(p[2],p[3]),...at(p[4],p[5]));
      }
      if(fill){c.closePath();c.fillStyle=fill;c.fill();}
      if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke();}
    }
    function gradient(from,to,colors){
      const g=c.createLinearGradient(...at(...from),...at(...to));
      colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
      return g;
    }
    function spot(u,v,r,color){
      c.beginPath();c.arc(...at(u,v),r,0,2*PI);c.fillStyle=color;c.fill();
    }
    c.save();c.globalCompositeOperation='source-over';c.globalAlpha=alpha;
    const bone=id?'#fff0b9':'#fff4e1',rim=id?'#ffedb8c2':'#e2f5ffe3';
    const silk=gradient([79,0],[147,0],id?['#ef9a3fdd','#ffdea093','#fffbd831']:['#ff9d78db','#ffe0caaf','#ebfaff37']);
    const tail=3.8*sin(t*4.6+id);
    for(const side of [-1,1]){
      // Two translucent, independently flexing lobes, each with fin rays.
      const a=side,d=tail+17*a;
      path([[82,0],[97,9*a,116,23*a,147,d],[128,tail+14*a,122,2*a,100,1*a],
        [94,0,90,0,82,0]],silk,rim,.83);
      for(let j=1;j<5;j++){
        const k=j/5;
        path([[88,0],[108,a*(2+12*k),117,a*(1+18*k),119+26*k,d*k]],null,'#fff8df85',.48);
      }
      const w=1.6*sin(5*t+a+id)+air*4;
      const fin=gradient([30,8*a],[49,26*a],['#ffb65fc9','#ffe8c5a3','#ecf7ff33']);
      path([[22,9*a],[24,18*a,38,(29+w)*a,52,(26+w)*a],
        [49,19*a,43,15*a,35,10*a]],fin,rim);
      for(let j=1;j<5;j++)path([[24,10*a],[31,(14+j)*a,36,(17+1.6*j)*a,41+j*1.7,(18+1.7*j+w)*a]],null,'#fff8e68a',.48);
      path([[59,5*a],[62,11*a,72,16*a,80,14*a],[75,10*a,72,8*a,67,4*a]],fin,rim,.6);
    }
    const pearl=gradient([32,-14],[32,14],id?
      ['#aa583c','#f3a333','#fff0ae','#f9bf51','#b85c31']:
      ['#ab95aa','#ffe9e0','#fffef8','#ffe6cf','#a8b4cb']);
    const body=[[0,0],[1,-6,10,-11,21,-12],[34,-15,45,-13,57,-10],
      [69,-7,80,-3,91,-3],[93,-1,93,1,91,3],[80,3,69,7,57,10],
      [45,13,34,15,21,12],[10,11,1,6,0,0]];
    path(body,pearl,bone,.95);
    c.save();c.clip();
    const patch=gradient([30,-13],[30,13],id?
      ['#cb702ceb','#fff5b5dd','#ffe5a0dd','#c47138f5']:
      ['#c83232','#fa5131','#ff803a','#e23e2e','#862445']);
    path([[5,0],[8,-9,14,-10,21,-6],[22,-2,16,0,19,5],[13,10,7,7,5,0]],patch);
    path([[25,-13],[35,-18,44,-9,41,-4],[39,1,49,0,48,7],
      [39,11,41,14,31,12],[24,7,30,2,25,-2],[22,-6,26,-7,25,-13]],patch);
    path([[53,-8],[58,-12,65,-7,69,-5],[65,-2,70,2,61,5],[52,7,56,1,50,-2]],patch);
    path([[73,5],[73,0,79,-4,85,-3],[89,2,86,2,85,5]],patch);
    for(let row=-2;row<=2;row++)for(let u=24+Math.abs(row%2)*2;u<76;u+=5){
      const y=row*3.4;
      path([[u,y-1.8],[u+3,y-1,u+3,y+1,u,y+1.8]],null,'#fffce589',.43);
    }
    path([[14,-8],[30,-14,46,-11,61,-7]],null,'#fffbe4cf',1.5);
    path([[22,-1],[38,-6,51,-2,73,0],[46,1,37,4,22,-1]],'#fffade77','#fffde596',.5);
    c.restore();
    for(const a of [-1,1]){
      spot(10,8*a,2.1,bone);spot(10,8*a,1.55,'#39233a');spot(9.6,7.6*a,.63,'white');
      path([[3,3*a],[1,7*a,6,9*a,5,13*a]],null,'#ffe8b0cb',.67);
      path([[18,8*a],[21,7*a,23,5*a,24,3*a]],null,'#ac463671',.7);
    }
    if(open>.02)spot(1,0,3.3*open,'#ae3828');
    c.restore();
  }
  function splash(x,age,dir){
    if(age<0||age>1.45)return;
    ripple(x,water,161*Math.sqrt(age/1.45),.94*(1-age/1.45));
    if(age>.12)ripple(x,water,95*Math.sqrt(age-.12),.73*(1-age/1.45));
    for(let j=0;j<34;j++){
      const a=age-(j%6)*.033;
      if(a<0)continue;
      const height=a*(82+175*sin(j*3.32)**2-315*a);
      if(height<=0)continue;
      const px=x+dir*a*(36+133*sin(j*1.72)),py=water-height;
      const v=Math.min(1,height/16);
      glow(px,py,8,v*.61);
      glint(px,py,.7+(j%5)*.27,'#fff6dd',v);
    }
  }
  function swimmer(p,id,t,a=1) {
    glow(p[12].x,p[12].y,78,.22*a,31);
    fish(p,id,t,.9*a,0,0);
    c.save();c.globalCompositeOperation='lighter';
    const {x,y}=p[39];
    for(let j=0;j<4;j++){
      const phase=t*2+j*2.3;
      glint(x+20*sin(phase),y+10*cos(j*1.7),1.15,'#ffefcf',a*.61);
    }
    c.restore();
  }
  function start(lane,t){
    if(jump)return;
    const nose=idle(lane,t,epoch,lane^swapped)[0];
    jump={t,lane,x:nose.x,to:lane?266:840};
  }
  function at(x,y,pad){
    if(jump)return -1;
    return lanes.findIndex(p=>p && p.some((q,i)=>i%3===0 && hypot(q.x-x,q.y-y)<pad));
  }
  function draw(t) {
    if(jump && t-jump.t>=end){
      swapped^=1;epoch=jump.t+end;jump=null;
    }
    if(!jump){
      for(let lane=0;lane<2;lane++){
        const id=lane^swapped;
        lanes[lane]=idle(lane,t,epoch,id);
        swimmer(lanes[lane],id,t);
      }
      return null;
    }
    const {lane,x,to}=jump,id=lane^swapped,a=t-jump.t,u=(a-launch)/flight;
    const other=1-id,dir=lane?-1:1;
    // The second fish crosses the pool while its partner is in the air.
    const v=ease(.06,end,a),next=jump.t+end;
    const from=idle(1-lane,t,epoch,other),dest=idle(lane,t,next,other);
    const swimThrough=blend(from,dest,v);
    for(const q of swimThrough)q.y-=11*sin(PI*v);
    const depth=ease(.08,.34,v)-ease(.66,.92,v);
    if(depth<1)swimmer(swimThrough,other,t,1-depth);
    const arc=leap(x,to,Math.max(0,u),size(id));
    const flying=a<launch?blend(idle(lane,t,epoch,id),arc,ease(0,launch,a)):arc;
    const mouth=flying[0];
    if(a<land+.41){
      c.save();
      // Submerge each part of the body as it crosses the water line.
      c.beginPath();c.rect(0,0,1000,water+36*(1-ease(0,launch,a))+4);c.clip();
      glow(flying[12].x,flying[12].y,112,.23);
      fish(flying,id,t,1,ease(0,launch,a),ease(.21,.32,u)-ease(.56,.63,u));
      c.restore();
    }
    if(a>land+.26)swimmer(idle(1-lane,t,next,id),id,t,ease(land+.26,end,a));
    splash(x,a-launch+.05,dir);
    splash(to,a-land,-dir);
    const flash=ease(.21,.45,u)-ease(.54,.74,u);
    if(flash>0){
      glow(mouth.x,mouth.y,72,flash);
      for(let j=0;j<18;j++){
        const r=13+((19*j+95*a)%53),angle=j*2.4+a;
        glint(mouth.x+r*cos(angle),mouth.y+r*sin(angle),1+j%3*.35,'#fff1ba',flash*(1-r/71));
      }
    }
    return {mouth,lane,approach:ease(.05,.31,u),bite:ease(.24,.565,u),returning:ease(land+.05,end,a)};
  }
  return {at,start,draw,busy:()=>jump!==null};
}
