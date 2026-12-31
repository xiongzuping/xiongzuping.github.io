import {koiSurface} from './koi-skin.js?v=3';

const {sin,cos,PI,hypot,atan2,min,max}=Math;
const mix=(a,b,f)=>a+(b-a)*f;
const ease=(a,b,t)=>{
  const f=min(1,max(0,(t-a)/(b-a)));
  return f*f*(3-2*f);
};
const water=655,launch=.43,flight=2.07,land=launch+flight,end=3.84;
const size=id=>id ? .88 : 1.01;
export const compact=matchMedia('(max-width:820px), (max-height:540px)');
const phoneView=.42;

// Integrate fixed-length backbone segments, then project them onto the pond.
// A rigid head and a travelling lateral wave leave most flex in the tail.
// Positive z is towards the viewer. A roll rotates the fin attachments too.
function spine(x,y,anchor,scale,view,angles){
  const sv=sin(view),cv=cos(view);
  const vector=(x,y,z)=>({x,y:y*cv+z*sv,z:z*cv-y*sv});
  const nodes=[];
  let cx=0,cy=0,cz=0;
  for(let j=0;j<=52;j++){
    const [a,p,b]=angles(j*3),ca=cos(a),sa=sin(a),cp=cos(p),sp=sin(p),cb=cos(b),sb=sin(b);
    const forward=vector(ca*cp,sp,sa*cp);
    const lateral=vector(-sa*cb+ca*sp*sb,-cp*sb,ca*cb+sa*sp*sb);
    const dorsal=vector(ca*sp*cb+sa*sb,-cp*cb,sa*sp*cb-ca*sb);
    if(j){
      const prev=nodes[j-1].forward;
      cx-=1.5*scale*(forward.x+prev.x);
      cy-=1.5*scale*(forward.y+prev.y);
      cz-=1.5*scale*(forward.z+prev.z);
    }
    nodes.push({x:cx,y:cy,z:cz,forward,lateral,dorsal});
  }
  const dx=x-nodes[anchor].x,dy=y-nodes[anchor].y;
  for(const p of nodes){p.x+=dx;p.y+=dy;}
  const rig=s=>{
    const j=min(51,Math.floor(s/3)),f=s/3-j,l=nodes[j],r=nodes[j+1];
    if(!f)return l;
    const tween=(a,b)=>({x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),z:mix(a.z,b.z,f)});
    return {...tween(l,r),lateral:tween(l.lateral,r.lateral),dorsal:tween(l.dorsal,r.dorsal),forward:tween(l.forward,r.forward)};
  };
  function at(s,l=0,d=0){
    const p=rig(s),L=p.lateral,D=p.dorsal;
    return [p.x+scale*(l*L.x+d*D.x),p.y+scale*(l*L.y+d*D.y)];
  }
  return {rig,at,scale,nodes};
}

function route(lane,t,epoch,id){
  const time=t-epoch,dir=lane?-1:1;
  const small=compact.matches;
  const start=lane?(small ? .11 : -.39):.36;
  const a=start+time*(id ? .4 : .49)*(small ? .85 : 1)
    +(small ? .10 : .17)*sin(1.14*time+id)-.12*id;
  // Project the orbit and backbone at the same angle on the small pond.
  const rx=small?(lane?90:101):(lane?105:119),rz=small?70:81;
  const center=small?(lane?776:286):(lane?769:320);
  const x=center+dir*rx*sin(a);
  const y=water+1+(small?rz*sin(phoneView):14)*cos(a)+2.4*sin(t*.83+lane);
  const depth=.5-.5*cos(a);
  // Continuous yaw even when the tangent crosses the negative x axis.
  return {x,y,depth,a,heading:q=>(lane?PI:0)-dir*(q+atan2((rz-rx)*sin(q)*cos(q),rx*cos(q)**2+rz*sin(q)**2))};
}
function swim(lane,t,epoch,id,crossing=null){
  const small=compact.matches;
  let {x,y,depth,a,heading}=route(lane,t,epoch,id);
  let through=0,target=0;
  // Turn the companion toward the far shore first, then let it glide through
  // the reflected light. Interpolate headings, never the vertices of a fish.
  if(crossing){
    const s=(t-crossing.t)/end,dest=route(1-lane,t,crossing.t+end,id);
    // Start crossing at takeoff and clear the landing side before splashdown.
    const u=small?ease(launch/end,.81,s):ease(.08,.95,s);
    x=mix(x,dest.x,u);y=mix(y,dest.y,u)+(small?10:16)*sin(PI*u);
    if(small){
      // Round the far side of the turn with space for the trailing fin.
      const turn=sin(PI*ease(.65,1,s));
      x+=(lane?-1:1)*24*turn;
      y-=20*turn;
    }
    depth=mix(depth,dest.depth,u)+.55*sin(PI*u);
    through=ease(0,.27,s)-ease(.74,1,s);
    const second=s>.5;
    if(second){a=dest.a;heading=dest.heading;}
    const reference=second?route(1-lane,0,0,id):route(lane,crossing.t,epoch,id);
    target=(lane?PI:0);
    target+=2*PI*Math.round((reference.heading(reference.a)-target)/(2*PI));
  }
  const scale=size(id)*(1-.11*depth);
  const beat=t*(id?4.8:4.28)+.5*sin(t*1.2)+id*1.86;
  const drive=.71+.29*sin(t*1.16+id);
  const body=spine(x,y,12,scale,small?phoneView:.39,s=>{
    // The caudal fin follows the last vertebrae through the turn.
    const lag=small?(s-36-.63*max(0,s-96))/99:(s-36)/119;
    const f=s/150,q=a-lag*scale;
    const yaw=mix(heading(q),target,through);
    const bend=(.025+(small ? .44 : .63)*f*f*drive)*sin(beat-6.3*f);
    const pitch=small ? .025*sin(t*1.1-f*2) : .033*sin(t*1.1-f*2)-.16*sin(q)*(1-through);
    const bank=.14*sin(q)*cos(yaw)*(1-through)+.07*sin(beat-4*f);
    return [yaw+bend,pitch,bank];
  });
  return {...body,depth,beat};
}

// The snout leads a ballistic arc. The rest of the backbone follows with
// progressively delayed pitch and a diminishing lateral tail beat.
function leap(x,to,u,id,t){
  const dir=Math.sign(to-x),h=450,dx=Math.abs(to-x);
  const body=spine(mix(x,to,u),water-4*h*u*(1-u),0,size(id)*1.06,.04,s=>{
    const f=s/150;
    const p=atan2(4*h*(2*(u-.128*f)-1),dx);
    const yaw=(dir>0?0:PI)+(.11+.41*f*f)*sin(t*6-5.8*f+id);
    return [yaw,p+.15*f*sin(7*u-3*f),dir*(-.24+.19*sin(5*u-.7))];
  });
  return {...body,beat:t*6,depth:0};
}

export function createKoi(c,glow,glint,ripple) {
  // Finish one opaque fish before applying immersion or a dive fade. Each
  // koi owns both its skin pixels and its fin layer, including during a leap.
  const resolution=compact.matches?1.5:2,span=208;
  const screen=c.canvas;
  const layers=[false,true].map(gold=>{
    const layer=document.createElement('canvas');
    layer.width=layer.height=span*resolution;
    return {layer,pen:layer.getContext('2d'),surface:koiSurface(gold,compact.matches?256:384)};
  });
  let epoch=0,swapped=0,jump=null;
  const lanes=[null,null];
  function fish(body,id,t,alpha,air,open){
    const {layer,pen,surface}=layers[id],mid=body.rig(70);
    const x=Math.floor(mid.x)-span/2,y=Math.floor(mid.y)-span/2;
    pen.setTransform(1,0,0,1,0,0);
    pen.clearRect(0,0,layer.width,layer.height);
    pen.setTransform(resolution,0,0,resolution,-x*resolution,-y*resolution);
    paint(pen,surface,body,id,t,air,open);
    if(!air){
      pen.save();
      pen.globalCompositeOperation='source-atop';
      pen.globalAlpha=.065+.16*body.depth;
      pen.fillStyle='#143d64';pen.fillRect(x,y,span,span);
      pen.restore();
    }
    c.save();
    c.globalCompositeOperation='source-over';c.globalAlpha=alpha;
    c.drawImage(layer,x,y,span,span);
    c.restore();
  }
  function paint(c,surface,body,id,t,air,open){
    const {at,rig,scale,beat}=body;
    const stroke=(pts,color,width)=>{
      c.beginPath();c.moveTo(...pts[0]);
      for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
      c.lineWidth=width;c.strokeStyle=color;c.stroke();
    };
    const spot=(point,r,fill)=>{
      c.beginPath();c.arc(...point,r*scale,0,2*PI);c.fillStyle=fill;c.fill();
    };
    // Fan-shaped membranes and fin rays are tied to the local body axes.
    // The two lobes of the tail are vertical, unlike the paired ventral fins.
    function fin(root,tip,point,rays,weight){
      const edge=[];
      for(let i=0;i<=rays;i++)edge.push(point(i/rays,1));
      const g=c.createLinearGradient(...root,...tip);
      g.addColorStop(0,id?'#df9022f5':'#cc805fee');
      g.addColorStop(.38,id?'#f6c457ca':'#f5dbbfcd');
      g.addColorStop(.8,id?'#ffed9a88':'#f4f3ee8e');
      g.addColorStop(1,'#d5e4ed4a');
      c.beginPath();c.moveTo(...root);
      for(let n=1;n<6;n++)c.lineTo(...point(0,n/6));
      for(const q of edge)c.lineTo(...q);
      for(let n=5;n>=0;n--)c.lineTo(...point(1,n/6));
      c.closePath();c.fillStyle=g;c.fill();
      for(let i=0;i<=rays;i++){
        const pts=[];
        for(let j=0;j<=6;j++)pts.push(point(i/rays,j/6));
        stroke(pts,i===0?'#f5e8c9ad':i%2?'#70554f69':'#fff1cf94',weight*(i===0?1.25:.68));
      }
    }
    function tail(){
      const wave=sin(beat-6.2);
      for(const sign of [-1,1]){
        const point=(u,v)=>{
          const reach=42-21*u+3.9*sin(u*PI)+2*wave*sign;
          return at(99+v*reach,6*v*v*wave,
            sign*(1-u)*(5+v*(13+2*wave)+3.4*sin(PI*v))+2.6*sin(PI*v)*wave);
        };
        fin(at(101),point(0,1),point,12,.76);
      }
    }
    function paired(side,pelvic){
      const f=pelvic ? .59 : 1,s=pelvic?61:25,l=side*(pelvic?8.9:11.6);
      const phase=t*2.86+side*.8+id;
      const wave=sin(phase),spread=1-.37*air+.13*wave;
      const point=(u,v)=>{
        const fan=sin(PI*u);
        const length=18+8*u+6*fan+2.6*wave;
        return at(s+6*u+v*length*f,
          l+side*f*v*(16-13*u+6*fan)*spread,
          -5.7-f*v*(6+4.6*wave+2*fan)+f*1.7*sin(PI*v+phase));
      };
      fin(point(0,0),point(.25,1),point,10,.68);
    }
    function dorsal(){
      const point=(u,v)=>at(36+47*u+9*v,(.5+2.6*v)*sin(beat-1.4-u*3),
        16.2-11*u*u+v*(3+8*(1-u)**2+3*cos(2*PI*u)));
      fin(point(0,0),point(.09,1),point,21,.73);
    }
    c.save();
    c.lineJoin=c.lineCap='round';
    const near=Math.sign(rig(26).lateral.z)||1;
    tail();
    paired(-near,false);paired(-near,true);
    const high=rig(50).dorsal.z>0;
    if(!high)dorsal();
    const showNear=Math.abs(rig(26).lateral.z)>.28;
    if(!showNear){paired(near,true);paired(near,false);}
    // Limit supersampling on a small desktop canvas. Keep the denser
    // sampling for phones, high-DPI displays and the expanded viewer.
    const sampling=compact.matches?2.35:min(2.35,max(1.55,screen.width/700));
    surface(c,rig,t,scale,sampling);
    if(high)dorsal();
    if(showNear){paired(near,true);paired(near,false);}
    for(const side of [-1,1]){
      const eye=rig(11);
      const facing=eye.lateral.z*side*.8+eye.dorsal.z*.41+eye.forward.z*.4;
      if(facing<-.1)continue;
      const e=at(11,side*10.8,3.3);
      spot(e,2.35,'#825336');spot(e,1.99,'#e8b355');spot(e,1.53,'#171926');
      spot([e[0]-.47,e[1]-.58],.61,'#fefaff');
      const lip=at(2,side*3.6,-1.2);
      c.beginPath();c.moveTo(...lip);
      c.quadraticCurveTo(...at(3,side*9,-3),...at(9,side*10.9,-4+sin(beat)*1.1));
      c.strokeStyle=id?'#deb673b8':'#d7bcafa8';c.lineWidth=.71;c.stroke();
    }
    if(rig(0).forward.z>-.32){
      const lip=at(0,0,-1);
      spot(lip,1.56+open*2.1,id?'#c9873b':'#d48b79');
      if(open>.02)spot(lip,open*2.83,'#511f23');
    }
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
  function swimmer(body,id,t,fade=1){
    if(fade<=0)return;
    if(compact.matches){
      // At phone scale the offset shadow and bright wake read as a second
      // contour. Keep one silhouette and let depth change its colour.
      fish(body,id,t,fade,0,0);
      return;
    }
    const {rig,at,depth}=body,center=rig(45);
    // Leave a soft displaced shadow under the swimmer and broken glints on
    // the surface above its back, so it reads as immersed even while gliding.
    c.save();c.globalCompositeOperation='source-over';
    c.globalAlpha=fade*(.53-.13*depth);
    c.translate(center.x+4,center.y+9);
    c.rotate(atan2(center.forward.y,center.forward.x));
    c.scale(83-23*Math.abs(center.forward.z),18);
    const shade=c.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,'#020b19cf');shade.addColorStop(1,'#03102600');
    c.fillStyle=shade;c.fillRect(-1,-1,2,2);
    c.restore();
    fish(body,id,t,fade*(.94-.21*depth),0,0);
    // Surface light crosses both the flank and the translucent fins.
    c.save();
    c.globalCompositeOperation='source-atop';
    for(let k=0;k<8;k++){
      const y=center.y+(k-4)*7.3+3.8*sin(k*2.1-t);
      const x=center.x+38*cos(k*4.1+t*.51);
      c.globalAlpha=fade*(.1+.08*sin(t*1.96+k));
      c.strokeStyle=k%3?'#cceaff':'#ffe7bf';
      c.lineWidth=1.2+1.8*(.5+.5*sin(k*1.74+t));
      c.beginPath();c.moveTo(x-77,y);
      c.bezierCurveTo(x-20,y+4,x+2,y-5,x+71,y+1.9*sin(t+k));c.stroke();
    }
    c.restore();
    c.save();
    c.globalCompositeOperation='lighter';
    for(let i=0;i<9;i++){
      const s=8+11*i,m=at(s,0,0);
      const v=sin(t*2.14+i*1.97+id);
      const x=m[0]+v*6,y=m[1]+4*sin(.8*t+3*i);
      glow(x,y,12+6*v,fade*(.11+.06*v),.9);
    }
    c.restore();
    // A short V wake starts alongside the gills and fades behind the fins.
    const forward=rig(24).forward;
    const heading=atan2(forward.z,forward.x);
    c.save();
    c.globalCompositeOperation='source-over';
    c.translate(rig(22).x,rig(22).y);c.scale(1,.24);c.rotate(heading);
    c.strokeStyle='#e9f8ff';c.lineWidth=1.1;
    for(const side of [-1,1]){
      for(let j=0;j<3;j++){
        const u=(t*.81+j/3)%1;
        c.globalAlpha=max(0,fade*(1-depth*.74)*sin(PI*u)*.48);
        c.beginPath();c.moveTo(15-54*u,side*(19+12*u));
        c.quadraticCurveTo(8-73*u,side*(30+14*u),-34-68*u,side*(32+21*u));
        c.stroke();
      }
    }
    c.restore();
  }
  function start(lane,t){
    if(jump)return;
    const pos=swim(lane,t,epoch,lane^swapped).rig(0);
    jump={t,lane,x:pos.x,to:lane?282:821};
  }
  function at(x,y,pad){
    if(jump)return -1;
    return lanes.findIndex(body=>body && body.nodes.some((p,i)=>i%2===0 && hypot(p.x-x,p.y-y)<pad));
  }
  function draw(t){
    if(jump && t-jump.t>=end){
      swapped^=1;epoch=jump.t+end;jump=null;
    }
    if(!jump){
      for(let lane=0;lane<2;lane++){
        const id=lane^swapped;
        lanes[lane]=swim(lane,t,epoch,id);
        swimmer(lanes[lane],id,t);
      }
      return null;
    }
    const {lane,x,to}=jump,id=lane^swapped,a=t-jump.t,u=(a-launch)/flight;
    const other=1-id,dir=lane?-1:1,next=jump.t+end;
    // The second koi slips underneath the flower and resurfaces opposite.
    swimmer(swim(1-lane,t,epoch,other,jump),other,t,1-.33*sin(PI*a/end));
    if(a<launch)swimmer(swim(lane,t,epoch,id),id,t,1-ease(0,launch,a));
    const flying=leap(x,to,max(0,u),id,t);
    const mouth=flying.rig(0);
    if(a>=launch && a<=land+.22){
      c.save();
      c.beginPath();c.rect(0,0,1000,water+2);c.clip();
      fish(flying,id,t,1,1,ease(.22,.33,u)-ease(.47,.57,u));
      c.restore();
    }
    if(a>land+.22)swimmer(swim(1-lane,t,next,id),id,t,ease(land+.22,end,a));
    splash(x,a-launch+.05,dir);
    splash(to,a-land,-dir);
    const flash=ease(.21,.45,u)-ease(.54,.74,u);
    if(flash>0){
      glow(mouth.x,mouth.y,49,flash*.44);
      for(let j=0;j<18;j++){
        const r=13+((19*j+95*a)%53),angle=j*2.4+a;
        glint(mouth.x+r*cos(angle),mouth.y+r*sin(angle),1+j%3*.35,'#fff1ba',flash*(1-r/71));
      }
    }
    return {mouth,lane,approach:ease(.05,.31,u),bite:ease(.24,.565,u),returning:ease(land+.05,end,a)};
  }
  return {at,start,draw,busy:()=>jump!==null};
}
