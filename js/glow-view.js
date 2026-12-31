import {createKoi,compact} from './moon-koi.js?v=5';
import {createLotus,bloomClock} from './moon-lotus.js?v=2';

// The lotus is the setting for the illustration. Only the hexapeptide uses
// molecular coordinates. All light, water and timing are artistic effects.
export const W=1000,H=800;
const tau=2*Math.PI;
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const lerp=(a,b,u)=>a+(b-a)*u;
const bell=(x,r)=>Math.exp(-(x*x)/(r*r));
const pigment={
  C:['#e6f6ff','#96bad9','#395173','#152a4a','#c6e4ff'],
  H:['#ffffff','#edf3ff','#afbcd8','#587192','#fff5ed'],
  N:['#bbf8ff','#5cbaff','#2658c2','#162878','#91ebff'],
  O:['#fff3db','#ff9880','#c43e50','#682242','#ffd1bc']
};
const radii={C:.416,H:.212,N:.4,O:.38};
function surface(side,paint) {
  const el=document.createElement('canvas');el.width=el.height=side;
  const c=el.getContext('2d');
  c.translate(side/2,side/2);c.scale(side/2,side/2);
  paint(c);
  return el;
}
function pearl([ice,light,mid,deep,rim]) {
  return surface(112,c=>{
    const shade=c.createRadialGradient(-.28,-.35,.04,0,0,1);
    const colors=['white',ice,light,mid,deep,mid,light,rim];
    [0,.12,.26,.48,.69,.8,.93,1].forEach((stop,i)=>shade.addColorStop(stop,colors[i]));
    c.fillStyle=shade;
    c.beginPath();c.arc(0,0,.99,0,tau);c.fill();c.clip();
    const gleam=c.createRadialGradient(.25,.68,.01,.17,.71,.59);
    gleam.addColorStop(0,'#ffe6d9ce');gleam.addColorStop(.39,rim+'66');gleam.addColorStop(1,'#fff0');
    c.fillStyle=gleam;c.fillRect(-1,-1,2,2);
    c.lineCap='round';
    for(const [rad,a,b,ink,w] of [[.95,0,tau,rim,.046],[.77,3.62,4.43,'#ffffffc9',.065],
      [.8,.58,1.38,'#fff5dfd4',.078],[.9,5.28,5.83,'#dfffffd1',.055]]) {
      c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.arc(0,0,rad,a,b);c.stroke();
    }
    c.fillStyle='#ffffffed';
    c.beginPath();c.ellipse(-.35,-.49,.265,.132,-.56,0,tau);c.fill();
    c.beginPath();c.arc(.49,-.41,.063,0,tau);c.fill();
  });
}
function halo(hex) {
  return surface(192,c=>{
    const gradient=c.createRadialGradient(0,0,0,0,0,1);
    for(const [r,a] of [[0,'ff'],[.08,'d4'],[.19,'88'],[.33,'49'],[.5,'24'],[.78,'08'],[1,'00']]){
      gradient.addColorStop(r,hex+a);
    }
    c.fillStyle=gradient;c.fillRect(-1,-1,2,2);
  });
}
export function createView(canvas,model,still=false) {
  const ctx=canvas.getContext('2d');
  const renderLotus=createLotus(canvas),flower=bloomClock(still);
  let reveal=1,zoom=1,lift=1;
  const pearls=Object.fromEntries(Object.entries(pigment).map(([k,v])=>[k,pearl(v)]));
  const gold=halo('#ffc47e'),opal=halo('#77baff'),blush=halo('#fa87c8'),white=halo('#ffefce');
  const light=[gold,opal,blush,white];
  const koi=createKoi(ctx,(x,y,r,a,ry)=>shine(gold,x,y,r,a,ry),dot,ripple);
  let seed=145;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const dust=Array.from({length:126},()=>({
    x:random()*955+22,y:random()*641+41,r:random()**3*2.2+.55,
    speed:.18+.42*random(),a:random()*tau,kind:random()<.45?0:1
  }));
  const owner=new Map(model.residues.flatMap((r,i)=>r.atomIds.map(id=>[id,i])));
  const atoms=model.atoms.map(({id,element,xyz})=>({
    element,xyz,res:owner.get(id),size:radii[element],x:0,y:0,z:0
  }));
  const ids=new Map(model.atoms.map(({id},i)=>[id,atoms[i]]));
  const rods=model.bonds.map(({a,b,order})=>({p:ids.get(a),q:ids.get(b),order,z:0}));
  const layers=[...atoms,...rods];
  const centers=model.residues.map(r=>r.atomIds.map(i=>ids.get(i)).filter(p=>p.element!=='H'));
  const sites=centers.map(()=>({x:0,y:0}));
  const heart={x:562,y:480};
  const pond={x:560,y:623};
  const drops=[],flares=[],seeds=[];
  let beam,lastFlower=-Infinity,lastOpening=0,lastBloom=0;
  function resize(force=false) {
    const small=compact.matches;
    const scale=Math.min(small?2.5:1.75,Math.max(small?1.45:1.2,window.devicePixelRatio||1));
    const w=Math.min(small?2100:1680,Math.round(canvas.clientWidth*scale));
    if(!w || (!force && beam && canvas.width===w))return false;
    lastFlower=-Infinity;
    canvas.width=w;canvas.height=Math.round(w*H/W);
    ctx.setTransform(w/W,0,0,canvas.height/H,0,0);
    ctx.lineCap=ctx.lineJoin='round';
    beam=ctx.createLinearGradient(0,-1,0,1);
    const colors=['#e8f7ff','#d2e9fa','#90b6da','#4a719b','#698eb7','#c7d4ef'];
    colors.forEach((c,i)=>beam.addColorStop(i/(colors.length-1),c));
    return true;
  }
  function shine(pic,x,y,r,alpha,ry=r) {
    if(alpha<=.003 || r<.01)return;
    ctx.globalAlpha=clamp(alpha);
    ctx.drawImage(pic,x-r,y-ry,2*r,2*ry);
  }
  function dot(x,y,r,ink,a=1) {
    if(a<.01 || r<.01)return;
    ctx.globalAlpha=clamp(a);ctx.fillStyle=ink;
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  function star(x,y,r,a) {
    shine(white,x,y,r*1.2,a*.81);
    shine(gold,x,y,r*1.8,a,r*.091);
    shine(white,x,y,r*.08,a,r*1.32);
    dot(x,y,r*.081,'#fffefa',a);
  }
  // One rigid rotation and orthographic projection for every atom, including
  // all hydrogens. Neither gestures nor the bloom change bond lengths.
  function project(t,tilt) {
    const roll=.105*Math.sin(t*.28)+tilt*.24;
    const a=-.61+roll;
    const b=.13+.59*roll+.018*Math.sin(.23*t),c=.14+.045*Math.sin(.33*t);
    const sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b),sc=Math.sin(c),cc=Math.cos(c);
    for(const p of atoms) {
      const [x,y,z]=p.xyz;
      const y1=y*ca-z*sa,z1=z*ca+y*sa,x1=(x+.22)*cb+z1*sb;
      p.x=lerp(heart.x,553,zoom)+(x1*cc-y1*sc)*25.9*zoom;
      p.y=lerp(heart.y-21,224+5*Math.sin(.44*t),lift)-(x1*sc+y1*cc)*25.9*zoom;
      p.z=z1*cb-(x+.22)*sb;
    }
    for(const b of rods)b.z=Math.min(b.p.z,b.q.z)-.01;
    layers.sort((p,q)=>p.z-q.z);
    for(const [i,row] of centers.entries()) {
      const center=sites[i];
      center.x=0;center.y=0;
      for(const p of row) {center.x+=p.x/row.length;center.y+=p.y/row.length;}
    }
  }
  function bond({p,q,order},lit) {
    const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
    const w=order===2?1.26:p.element==='H'||q.element==='H'?1.52:2.32;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(dy,dx));ctx.scale(1,w*zoom);
    for(let n=0;n<order;n++){
      const shift=order===2?(n?2.1:-2.1):0;
      ctx.save();ctx.translate(0,shift);
      ctx.globalAlpha=.94*reveal;ctx.fillStyle=beam;ctx.fillRect(0,-1,d,2);
      if(lit>0) {ctx.globalAlpha=lit*.85*reveal;ctx.fillStyle='#ffdfa7';ctx.fillRect(0,-.96,d,1.82);}
      ctx.restore();
    }
    ctx.restore();
  }
  function molecule(state,t,bloom) {
    if(reveal<.003)return;
    const flux=sites.map((s,i)=>{
      const age=state.time-state.hits[i];
      return Math.max(bloom,age<0?0:.48+.52*bell(age,.63),i===state.focus ? .41 : 0);
    });
    ctx.globalCompositeOperation='lighter';
    for(const [i,s] of sites.entries()){
      shine(opal,s.x,s.y,119,.14*reveal);
      shine(gold,s.x,s.y,91,.59*flux[i]*reveal);
    }
    for(const p of atoms) if(p.element!=='H'){
      shine(p.element==='O'?blush:opal,p.x,p.y,32,.34*reveal);
    }
    ctx.globalCompositeOperation='source-over';
    for(const o of layers) {
      if(o.p) {bond(o,Math.min(flux[o.p.res],flux[o.q.res]));continue;}
      const r=o.size*25.9*zoom;
      ctx.globalAlpha=reveal;
      ctx.drawImage(pearls[o.element],o.x-r,o.y-r,r*2,r*2);
      const a=flux[o.res]*reveal;
      if(a>.02){
        ctx.strokeStyle='#ffecb9';ctx.globalAlpha=a;ctx.lineWidth=1.45;
        ctx.beginPath();ctx.arc(o.x,o.y,r+.35,0,tau);ctx.stroke();
      }
    }
    ctx.globalCompositeOperation='lighter';
    for(const [i,s] of sites.entries()){
      const p=centers[i][0];
      const age=state.time-state.hits[i];
      if(age>=0)star(p.x-4,p.y-7,16+13*bell(age,.5),flux[i]*reveal);
      if(i===state.focus)shine(white,s.x,s.y,46,.46);
    }
  }
  function pollen(t,motion) {
    for(const p of dust) {
      const phase=t*p.speed+p.a;
      const x=p.x+11*Math.sin(phase*.83),y=p.y+18*Math.cos(phase*.72);
      const fade=clamp(Math.min((x-108)/116,(W-x)/108,y/112))*(.55+.44*Math.sin(phase*2));
      if(p.r>1.6)shine(light[p.kind],x,y,p.r*8,fade*.62);
      dot(x,y,p.r,p.kind?'#c9eaff':'#ffe3ad',fade*.77);
    }
    // Fine filaments and drifting grains rise out of the stamens.
    for(let k=0;k<6;k++){
      const side=k%2?1:-1;
      const theta=t*.21+k*1.4;
      const x1=heart.x+side*(63+35*Math.sin(theta));
      const x2=heart.x-side*(68+31*Math.cos(theta));
      const end=sites[k];
      const a=.056+.023*Math.sin(t*.5+k);
      ctx.globalAlpha=a*motion;
      ctx.strokeStyle=k%3?'#acdfff':'#ffd9a5';ctx.lineWidth=.94;
      ctx.beginPath();ctx.moveTo(heart.x,heart.y);
      ctx.bezierCurveTo(x1,361,x2,318,end.x,end.y);ctx.stroke();
      for(let j=0;j<5;j++){
        const u=(t*.093+k*.136+j*.211)%1,v=1-u;
        const x=v**3*heart.x+3*v*v*u*x1+3*v*u*u*x2+u**3*end.x;
        const y=v**3*heart.y+3*v*v*u*361+3*v*u*u*318+u**3*end.y;
        const f=Math.sin(u*Math.PI)*motion;
        shine(k%3?opal:gold,x,y,10+j,f*.43);
        dot(x,y,1.12,'#fff2d0',f*.9);
      }
    }
    shine(gold,heart.x,heart.y,133,.29+.15*Math.sin(t*.9));
  }
  function ripple(x,y,r,a) {
    if (a<.015 || r<1) return;
    ctx.save();
    ctx.translate(x,y);ctx.scale(1,.116);
    // The back of the wave disappears behind the petals.
    const front=y<=pond.y+.5;
    const end=front?Math.PI:tau;
    ctx.strokeStyle='#ffd69c';ctx.globalAlpha=a*.62;
    ctx.lineWidth=1.8;
    ctx.beginPath();ctx.arc(0,0,r,0,end);ctx.stroke();
    ctx.lineWidth=3;ctx.globalAlpha=a*.72;
    for(let j=0;j<4;j++){
      const p=(j+.12+.1*Math.sin(r*.03+j))*end/4;
      ctx.beginPath();ctx.arc(0,0,r,p,p+end*.127);ctx.stroke();
    }
    ctx.restore();
  }
  function charge(index,time) {
    const s=sites[index];
    flares.push({x:s.x,y:s.y,born:time,curve:(index-2.5)*34});
  }
  function touch(x,y,time) {
    if(drops.length>12)drops.shift();
    drops.push({x,y,born:time});
  }
  function shower(time) {
    for(let j=0;j<110;j++){
      const theta=random()*tau,velocity=41+random()*185;
      seeds.push({born:time+.46+random()*.65,vx:velocity*Math.sin(theta),
        vy:-135-Math.cos(theta)*velocity*.52,kind:j%4,life:1.1+random()*1.67,size:.5+random()*1.45});
    }
  }
  function wave(state,t,bloom) {
    const age=state.time-state.finish;
    if(bloom>0) {
      shine(blush,heart.x,heart.y,324,bloom*.59,207);
      shine(gold,heart.x,heart.y,191,bloom*.7);
      shine(opal,332,539,245,bloom*.47,153);
      shine(blush,791,536,210,bloom*.42,149);
      shine(gold,pond.x,668,72,bloom*.44,122);
      shine(white,heart.x,heart.y,276,bloom*.47,12);
    }
    for(let i=0;i<3;i++){
      const p=(t*.135+i/3)%1;
      ripple(pond.x,pond.y,p*450+4,.31*Math.sin(p*Math.PI));
      if(age>=0 && age<4.4){
        const u=clamp((age-.5-i*.26)/2.7);
        ripple(pond.x,pond.y,470*(1-(1-u)**1.6),Math.sin(Math.PI*u)*.82);
      }
    }
    for(let i=0;i<14;i++){
      const a=i*2.52;
      const phase=t*.71+a;
      const y=642+i*7.4;
      const x=pond.x+Math.cos(phase)*39+Math.sin(a)*77;
      shine(i%3?gold:opal,x,y,46+12*Math.sin(phase),(.36+bloom*.52)*(.65+.35*Math.cos(phase*3)),2.4);
    }
  }
  function animate(state) {
    const {time}=state;
    for(let j=flares.length-1;j>=0;j--){
      const f=flares[j],age=time-f.born;
      if(age>1.45){flares.splice(j,1);continue;}
      for(let k=0;k<18;k++){
        const u=(age-.016*k)/1.13;
        if(u<0 || u>1) continue;
        const s=u*u*(3-2*u);
        const x=lerp(f.x,heart.x,s)+f.curve*Math.sin(tau*u);
        const y=lerp(f.y,heart.y,u);
        const a=Math.sin(Math.PI*u)*(1-k/18);
        shine(k>7?opal:gold,x,y,21-k*.8,a*.5);
        dot(x,y,2.5-k*.117,'#fff2d6',a);
        if(k===0)star(x,y,26,a);
      }
    }
    for(let i=drops.length-1;i>=0;i--){
      const p=drops[i],u=(time-p.born)/1.5;
      if(u>=1){drops.splice(i,1);continue;}
      shine(gold,p.x,p.y,116,(1-u)**3*.7);
      star(p.x,p.y,26*(1-u),1-u);
      if(p.y>573) ripple(p.x,p.y,152*Math.sqrt(u),1-u);
    }
    for(let j=seeds.length-1;j>=0;j--){
      const p=seeds[j],age=time-p.born;
      if(age<0)continue;
      if(age>p.life){seeds.splice(j,1);continue;}
      const x=heart.x+p.vx*(1-Math.exp(-age*.72))*1.45;
      const y=heart.y+p.vy*age+age*age*40;
      const a=Math.sin(Math.PI*age/p.life);
      shine(light[p.kind],x,y,p.size*9,a*.65);
      dot(x,y,p.size,'#fff4cf',a);
    }
    if(state.inside) {
      shine(white,state.x,state.y,49,.44);
      star(state.x,state.y,18,.8);
    }
  }
  function clear() {flares.length=seeds.length=drops.length=0;}
  function draw(s) {
    const t=s.time,age=t-s.finish;
    const bloom=age<0?0:s.paused ? .86 :bell(age-1.25,1.04);
    const opening=flower.sample(t,koi.busy()||s.hits.some(hit=>t-hit<5 && hit<=t));
    const u=clamp((opening-.46)/.45),v=clamp((opening-.31)/.5);
    lift=v*v*(3-2*v);
    reveal=u*u*(3-2*u);
    zoom=.29+.71*reveal;
    // The lotus has its own canvas. Reuse its pixels between slow changes
    // without slowing the fish, the peptide, or a tap-triggered bloom.
    const interval=compact.matches ? .032 : opening>0 && opening<1 ? .060 : .096;
    if(t-lastFlower>=interval || Math.abs(opening-lastOpening)>.025 ||
       (s.paused && (opening!==lastOpening || bloom!==lastBloom))){
      renderLotus(t,opening,bloom);
      lastFlower=t;lastOpening=opening;lastBloom=bloom;
    }
    project(t,s.tilt);
    ctx.clearRect(0,0,W,H);
    ctx.globalCompositeOperation='lighter';
    const scene=koi.draw(t);
    const visible=scene?1-scene.approach+scene.returning:1;
    pollen(t,(.85+bloom*.36)*visible*reveal);
    const dawn=4*lift*(1-lift);
    shine(gold,heart.x,heart.y-12,144,dawn*.63);
    shine(white,heart.x,heart.y-22,38,dawn*.55,115);
    if(dawn>.001){
      for(let i=0;i<36;i++){
        const u=clamp(1.5*lift-(i%9)*.062);
        const target=sites[i%6],side=1-2*(i%2);
        const x=lerp(heart.x,target.x,u)+side*Math.sin(u*4+i)*26;
        const y=lerp(heart.y,target.y,u)-Math.sin(u*Math.PI)*34;
        const a=dawn*Math.sin(u*Math.PI);
        shine(i%3?gold:opal,x,y,11,a*.7);
        dot(x,y,1.1+.2*(i%4),'#fff5e6',a);
      }
    }
    wave(s,t,bloom);
    // The bite is a uniform screen-space transformation of the full model.
    // Only its apparent scale and position change, never atom IDs or bonds.
    if(scene && scene.approach>0) {
      const {mouth,lane,approach,bite,returning}=scene;
      const tip=returning>0 ? {x:553,y:224} :
        atoms.reduce((p,q)=>(lane?q.x>p.x:q.x<p.x)?q:p);
      const scale=(1-.33*approach)*(1-bite)+returning;
      if(scale>.006){
        ctx.save();
        const follow=returning>0?0:approach;
        ctx.translate(lerp(tip.x,mouth.x,follow),lerp(tip.y,mouth.y,follow));
        ctx.scale(scale,scale);ctx.translate(-tip.x,-tip.y);
        molecule(s,t,bloom);
        ctx.restore();
      }
    }else molecule(s,t,bloom);
    if(!s.paused)animate(s);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  return {resize,draw,sites,charge,touch,shower,clear,fishAt:koi.at,leap:koi.start,leaping:koi.busy,
    get frameInterval(){return compact.matches?15:30;},
    invite:flower.invite,traceable:()=>reveal>.84};
}
