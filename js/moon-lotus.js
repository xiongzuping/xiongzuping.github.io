import {paintMoonrise,lanternLight} from './moon-landscape.js?v=1';
import {petalSurface} from './lotus-surface.js?v=1';
// A projected lotus on the 1000 × 800 pond. Only the night sky and the water
// come from the still backdrop. The corolla, filaments and dew are drawn live.
const {sin,cos,PI,hypot,atan2}=Math, tau=2*PI;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const ease=(a,b,x)=>smooth((x-a)/(b-a));

// Each phase runs on visible animation time. A gesture can recall the chain
// without changing the speed of the fish or skipping through any petal poses.
export function bloomClock(still) {
  let phase=still?'open':'opening',elapsed=0,span=still?14:6.8,from=0;
  let value=still?1:0,keep=0,previous=0;
  function start(name,seconds){
    phase=name;span=seconds;elapsed=0;from=value;
  }
  function invite(immediate=false,feed=false){
    keep=6;
    if(immediate){value=1;start('open',12);return;}
    if(phase!=='open')start('opening',feed?.86:Math.max(.75,2.8*(1-value)));
  }
  function sample(t,active) {
    const dt=Math.max(0,t-previous);
    previous=t;elapsed+=dt;keep=Math.max(0,keep-dt);
    if(active)keep=4;
    if(phase==='opening'||phase==='closing') {
      const u=clamp(elapsed/span);
      // Layers do their own easing. Brake gently on a change of direction.
      value=mix(from,phase==='opening'?1:0,u*.62+smooth(u)*.38);
    }
    if(elapsed>=span){
      if(phase==='opening') start('open',10+Math.random()*10);
      else if(phase==='open' && !keep) start('closing',5.2+Math.random()*1.7);
      else if(phase==='closing') start('bud',.9+Math.random()*1.9);
      else if(phase==='bud') start('opening',6.6+Math.random()*2.3);
    }
    return value;
  }
  return {sample,invite};
}

// Open tip position, depth (positive towards the viewer), half width,
// twist and whorl. Rear petals are painted before the nectar cup.
const petals=[
  [653,324,-232,91,-.39,1], [424,371,-198,76,.1,1],
  [325,398,-132,84,.31,1], [879,366,-149,106,-.29,1],
  [540,365,-196,69,.07,2], [716,351,-100,74,-.33,2],
  [489,388,-120,58,-.12,2], [212,447,-67,91,.32,0],
  [931,489,-72,92,-.2,0], [447,402,-48,64,.13,2],
  [832,404,-55,86,-.24,1], [336,451,-30,68,.22,1],
  [393,422,7,62,.32,2], [751,437,10,63,-.22,2],
  [118,531,74,111,.36,0], [970,512,87,113,-.34,0],
  [281,493,145,96,.32,1], [800,462,132,84,-.28,1],
  [451,465,151,74,.34,2], [662,463,177,83,-.41,2],
  [388,537,232,113,.39,1], [733,503,222,111,-.37,1]
];
const shades=[
  ['#e0afb1','#7e7d9e','#52618c','#334b77','#2a415f'],
  ['#ffd7be','#997d99','#7e7fac','#536698','#31466d'],
  ['#ffecbb','#e4b7a1','#c899be','#898bba','#616b99']
];
function grad(c,a,b,colors) {
  const g=c.createLinearGradient(a[0],a[1],b[0],b[1]);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function pool(r,g,b) {
  const image=document.createElement('canvas');
  image.width=image.height=160;
  const c=image.getContext('2d'),h=c.createRadialGradient(80,80,0,80,80,80);
  for(const u of [0,.13,.26,.42,.61,.8,1])h.addColorStop(u,'rgba('+[r,g,b,(1-u)**2.6].join(',')+')');
  c.fillStyle=h;c.fillRect(0,0,160,160);
  return image;
}
const honey=pool(255,182,88),lilac=pool(205,139,246),moon=pool(86,171,253),shadow=pool(1,12,30);
const stages=Array.from({length:25},(_,j)=>{
  const u=j/24,v=1-u;
  return {u,v,a:3*v*v*u,b:3*v*u*u,d:u*u*u,
    bell:Math.pow(Math.max(0,sin(PI*u)),.89)*(1.14-.21*u),curl:sin(PI*u)};
});
// Only the rib positions change with the breeze. Cache the offset of each
// vein from the midrib so both renderers follow the same paths.
const pattern=petals.map((_,i)=>{
  const phase=i*2.394,veins=[];
  function vein(f,wave,start,end,width,alpha){
    const weights=Float64Array.from(stages,({curl},k)=>f+wave*curl*sin(k*.36+f*13+phase));
    veins.push({weights,start,end,width,alpha});
  }
  for(const f of [-1,1])vein(f*.953,.021,3,24,.6,.44);
  for(let j=0;j<19;j++)vein((j-9+.38*sin(j*4+i))/9.8,.046,0,24,
    .52+.92*sin(7*j+i)**4,.23+.57*cos(2.3*j+phase)**4);
  for(let j=0;j<37;j++)vein((j-18)/19,.064,1+j%6,20+j%5,.45,.19);
  return {veins,sign:petals[i][0]>560?1:-1};
});
export function createLotus(overlay) {
  const plate=overlay.previousElementSibling;
  const stage=document.createElement('canvas'),c=stage.getContext('2d');
  if(!c)return ()=>{};
  stage.className='lotus-stage';
  stage.setAttribute('aria-hidden','true');
  const backdrop=document.createElement('canvas'),bg=backdrop.getContext('2d');
  const glowOnWater=lanternLight();
  const reflection=document.createElement('canvas');
  reflection.width=420;reflection.height=92;
  const water=reflection.getContext('2d');
  let loaded=false,surface;
  try {surface=petalSurface(shades,pattern);}
  catch(error){console.warn('Using canvas petals',error);}
  stage.dataset.renderer=surface?'webgl2':'canvas';
  function halo(pic,x,y,w,h,opacity){
    c.globalAlpha=clamp(opacity);c.drawImage(pic,x-w,y-h,w*2,h*2);
  }
  function environment(width){
    backdrop.width=stage.width=width;
    backdrop.height=stage.height=Math.round(width*.8);
    for(const g of [c,bg])g.setTransform(width/1000,0,0,stage.height/800,0,0);
    bg.fillStyle=grad(bg,[0,315],[0,630],['#0b1829','#102139','#1e324e','#12253f','#0a192f']);
    bg.fillRect(0,0,1000,800);
    if(plate.naturalWidth){
      // Sample the clear sky and the surface under the waterline only.
      bg.drawImage(plate,0,0,1402,442,0,0,1000,315);
      bg.fillStyle=grad(bg,[0,212],[0,315],['#0b182900','#0b1829']);
      bg.fillRect(0,212,1000,104);
      bg.drawImage(plate,0,875,1402,247,0,606,1000,194);
      bg.fillStyle=grad(bg,[0,576],[0,664],['#12253f00','#11233a','#0e2138','#14253c66','#19283b00']);
      bg.fillRect(0,576,1000,89);
      loaded=true;
    }
    const haze=bg.createRadialGradient(589,491,0,589,491,471);
    haze.addColorStop(0,'#566b9475');haze.addColorStop(1,'#06102000');
    bg.fillStyle=haze;bg.fillRect(0,0,1000,800);
    bg.globalAlpha=.12;
    bg.drawImage(moon,538,261,480,266);
    bg.globalAlpha=.46;
    bg.drawImage(lilac,351,353,483,240);
    bg.globalAlpha=1;
    paintMoonrise(bg);
    c.lineCap=c.lineJoin='round';
    if(!stage.isConnected){overlay.before(stage);plate.hidden=true;}
  }
  function drop(x,y,r,twinkle) {
    const g=c.createRadialGradient(x-r*.22,y-r*.38,r*.15,x,y,r);
    g.addColorStop(0,'#516fa188');g.addColorStop(.53,'#817fb060');
    g.addColorStop(.82,'#d9f3ffbc');g.addColorStop(1,'#fff2d2f5');
    c.globalAlpha=.96;c.fillStyle=g;
    c.beginPath();c.arc(x,y,r,0,tau);c.fill();
    c.fillStyle='#fff9f0';
    c.beginPath();c.ellipse(x-.43*r,y-.52*r,.29*r,.14*r,-.68,0,tau);c.fill();
    c.globalAlpha=.37+.6*twinkle;c.strokeStyle='#fff4c9';c.lineWidth=.14*r;
    c.beginPath();c.arc(x,y,.82*r,.43,1.77);c.stroke();
    halo(honey,x+.2*r,y+.65*r,r*2,r*1.3,.32+.55*twinkle);
  }

  // A cubic midrib articulated at its root. Width, transverse cupping and
  // twist are measured along the rib and projected with the same low eye line.
  const ribs=stages.map(()=>({}));
  function petal(i,t,opening,baseX,baseY){
    const [tx,ty,z,width,twist,ring]=petals[i];
    const phase=i*2.394, pulse=sin((.82+.17*cos(phase))*t+phase),flutter=sin(t*1.41+i);
    const delay=ring*.11+.041*(1+sin(phase));
    const q=ease(delay,.70+delay,opening);
    const sign=tx>560?1:-1, dx=tx-560;
    const bearing=atan2(z,dx)+.019*sin(t*.88+phase)+.034*(1-q)*cos(phase);
    const ax=cos(bearing),az=sin(bearing);
    const reach=hypot(dx,z),rise=615-ty+.115*z;
    const length=hypot(reach,rise);
    const angle=mix(.17+.045*ring+.052*cos(phase),atan2(reach,rise),q)+.025*pulse+.01*flutter;
    const L=mix(287+ring*35+18*sin(phase)-az*42,length,q),r=L*sin(angle),h=L*cos(angle);
    // The bases are distributed around a submerged receptacle. Their lower
    // edges disappear into the pool at different depths as the flower rises.
    const x0=baseX+ax*3,y0=baseY+az*3+19;
    const curve=(1-q)*(.31+.036*cos(phase))*L;
    const r1=r*.47+curve*1.38,r2=r*.62+curve*.93;
    const h1=h*(.15+.13*ring)+curve*.36, h2=h*(.98-.1*ring)+q*L*(.13-ring*.07+.045*sin(phase));
    const tip=[baseX+ax*r,baseY-h+.115*az*r];
    const tilt=atan2(ax*r,h-.115*az*r);
    const bend=tilt+twist*.43+.042*pulse;
    for(let j=0;j<stages.length;j++){
      const {u,v,a,b,d,bell,curl}=stages[j],p=ribs[j];
      const R=a*r1+b*r2+d*r, Y=a*h1+b*h2+d*h;
      const w=width*bell*(.84+Math.abs(az)*.15)*(1-.37*q*ax*ax),fold=sin(u*PI*1.65+phase);
      const roll=bend+sign*(.45-u)*.44+.08*fold;
      p.x=baseX+(x0-baseX)*v*v+ax*R+curl*(5*flutter+10*sin(phase));
      p.y=baseY+(y0-baseY)*v*v-Y+az*R*.115+curl*(4*pulse+5*cos(phase));
      p.wx=w*cos(roll);
      p.wy=w*sin(roll);
      p.cx=w*ax*(.11+.11*v);
      p.cy=-w*(.12+.12*u+.05*fold);
      if(z>0)p.y-=w*.44*q;
      if(i===14 || i===15) p.y+=curl*q*(13*sin((u-.12)*tau+sign*.22)-12);
      // The two nearest blades roll past each other as they lower toward
      // the water. Their lips turn back at different points along the rib.
      if(i>=20){
        const left=i===20;
        const edgeX=baseX+(x0-baseX)*v*v+a*(left?51:-55)+b*(left?-83:151)+d*ax*r;
        const edgeY=baseY+(y0-baseY)*v*v-a*(left?67:57)-b*(left?52:116)+d*(-h+.115*az*r);
        p.x=mix(p.x,edgeX+curl*4*flutter,q);
        p.y=mix(p.y,edgeY+curl*(pulse*3+sin(5*u+phase)*7),q);
        p.wx=mix(p.wx,bell*(left?-.3:.49)*width,q);
        p.wy=mix(p.wy,bell*(left?-.47:.36)*width,q);
        p.cx=mix(p.cx,sign*bell*(27-15*u),q);
        p.cy=mix(p.cy,-bell*9,q);
      }
    }
    const front=z>80,sway=sin(.94*t+phase);
    if(surface){
      surface.petal(i,ribs,x0,y0,tip,ring,front,L,pulse,flutter,sway,sin(t*.79+i),baseX,baseY);
    }else{
      function strand(f,back=false,vein=null){
        const start=vein?vein.start:0,end=vein?vein.end:24;
        for(let j=start;j<=end;j++){
          const k=back?24-j:j,p=ribs[k],w=vein?vein.weights[k]:f;
          const x=p.x+p.wx*w+p.cx*w*w,y=p.y+p.wy*w+p.cy*w*w;
          if(j===start&&!back)c.moveTo(x,y);else c.lineTo(x,y);
        }
      }
      c.save();
      c.beginPath();strand(-1);strand(1,true);c.closePath();
      const base=[x0,y0];
      c.fillStyle=grad(c,base,tip,shades[ring]);
      c.globalAlpha=front?.91:.83;c.fill();
      c.strokeStyle='#ffe1c5';c.lineWidth=1.05;c.globalAlpha=.81;c.stroke();
      c.clip();
      const mid=ribs[14],sheen=ribs[18];
      halo(moon,mid.x+mid.wx*sway,mid.y+mid.wy*sway,46,33,.2*(1+sway));
      c.globalCompositeOperation='lighter';
      halo(lilac,mid.x,mid.y,L*.43,L*.42,.14+.08*pulse);
      halo(moon,sheen.x+.44*sheen.wx,sheen.y+.44*sheen.wy,L*.33,L*.29,.21+.11*sin(t*.79+i));
      halo(honey,tip[0],tip[1],56,61,.29+.09*flutter);
      halo(honey,baseX,baseY-95,205,183,front?.13:.34);
      c.globalCompositeOperation='source-over';
      c.fillStyle=grad(c,[0,565],[0,631],['#2e335500','#39406418','#211e41be']);
      c.globalAlpha=1;c.fillRect(0,565,1000,75);
      const litEdge=grad(c,base,tip,['#ffe0a9','#ffecddab','#d1daff6b','#ffcda993','#fff4cb']);
      c.strokeStyle=litEdge;
      const {veins}=pattern[i];
      for(let j=0;j<21;j++){
        const v=veins[j];
        if(j<2){
          c.beginPath();strand(j?1:-1);
          c.globalAlpha=.11;c.lineWidth=8;c.stroke();
          c.globalAlpha=.72;c.lineWidth=1.5;c.stroke();
        }
        c.beginPath();strand(0,false,v);
        c.lineWidth=v.width;c.globalAlpha=v.alpha;c.stroke();
      }
      c.beginPath();
      for(let j=21;j<veins.length;j++)strand(0,false,veins[j]);
      c.globalAlpha=.19;c.lineWidth=.45;c.stroke();
      c.beginPath();
      for(let j=0;j<20;j++){
        const f=sin(j*1.26+i),k=4+(j*7+i)%16,p=ribs[k],n=ribs[k+3];
        const g=f*.81+.14*sign;
        c.moveTo(p.x+p.wx*f+p.cx*f*f,p.y+p.wy*f+p.cy*f*f);
        c.quadraticCurveTo(p.x+p.wx*g+p.cx*g*g,p.y+p.wy*g+p.cy*g*g,
          n.x+n.wx*g+n.cx*g*g,n.y+n.wy*g+n.cy*g*g);
      }
      c.globalAlpha=.18;c.lineWidth=.52;c.stroke();
      c.restore();
    }
    for(let j=1;j<6;j++){
      const k=9+((j*7+i*3)%15),p=ribs[k],f=(j%2?1:-1);
      const x=p.x+p.wx*f+p.cx,y=p.y+p.wy*f+p.cy;
      const glint=(.5+.5*sin(t*1.62+phase+j*1.85))**5;
      if(surface){surface.point(x,y,11,glint);continue;}
      if(glint>.16)halo(honey,x,y,11,11,glint*.86);
      c.fillStyle='#ffedcc';c.globalAlpha=.46+glint*.54;
      c.beginPath();c.arc(x,y,.66+glint*.76,0,tau);c.fill();
    }
    if([0,2,3,7,8,14,15,20,21].includes(i)){
      const p=ribs[i===14?17:19],f=i===14?.24:i>=20?-sign:-1;
      const radius=i===14?12:i===20?7:3.4+1.3*sin(i);
      const drawDrop=surface?surface.point:drop;
      drawDrop(p.x+p.wx*f+p.cx*f*f,p.y+p.wy*f+p.cy*f*f-radius*.33,radius,.5+.5*pulse);
    }
  }
  // All anthers share the same gradient. Rotate a high-resolution stamp
  // with each individual moving filament instead of rebuilding the fill.
  const anther=document.createElement('canvas');
  anther.width=36;anther.height=48;
  const pen=anther.getContext('2d');
  pen.setTransform(3,0,0,3,18,24);
  pen.fillStyle=grad(pen,[-5,-4],[5,4],['#fff9dc','#ffd592','#b5673e','#ffd88a']);
  pen.beginPath();pen.ellipse(0,0,4.6,6.7,0,0,tau);pen.fill();
  pen.strokeStyle='#ffebbf';pen.lineWidth=.92;pen.stroke();
  function crown(x,y,t,opening){
    const q=ease(.21,.91,opening);
    const cy=y-97-23*q;
    halo(honey,x,cy-12,150,160,.69+.2*q);
    c.lineCap='round';
    for(let i=0;i<31;i++){
      const a=i*2.4,wave=sin(t*1.33+a);
      const side=cos(a)*(.37+.63*(i%9)/8);
      const fx=x+side*(39+61*q)+5*wave,fy=cy-74+sin(a)*26-11*sin(i*1.4)+wave*4;
      const g=grad(c,[x,cy+29],[fx,fy],['#fff8cf','#ffcb85','#ca7d58','#ffdb98']);
      c.globalAlpha=.9;c.beginPath();c.moveTo(x+side*17,y-34);
      c.quadraticCurveTo(x+side*19,cy-9,fx,fy);c.lineWidth=3.5;
      c.strokeStyle=g;c.stroke();c.lineWidth=1.1;c.strokeStyle='#fff9e4';c.stroke();
      c.save();c.translate(fx,fy);c.rotate(side*.83+.22*wave);
      c.drawImage(anther,-6,-8,12,16);c.restore();
    }
    c.globalCompositeOperation='lighter';
    halo(honey,x,cy,125,113,.72+.18*sin(1.27*t));
    halo(honey,x,cy-18,47,86,.88);
    c.globalCompositeOperation='source-over';
  }
  // Draw the contact shadow before the petals. Their curved cut line sits
  // behind a shallow meniscus, unlike the faster wavelets further out.
  function waterline(x,u,t){
    const d=(u-x)/122;
    return 619+7*Math.exp(-d*d)+.85*sin(u*.051+t*1.17)+.43*sin(u*.092-t*.73);
  }
  function edge(x,t,left,right){
    c.beginPath();c.moveTo(left,waterline(x,left,t));
    for(let u=left+4;u<=right;u+=4)c.lineTo(u,waterline(x,u,t));
  }
  function mirror(t,x,width,opening,lamps){
    const scale=width/1000;
    water.drawImage(stage,0,399*scale,width,227*scale,0,0,420,92);
    water.globalCompositeOperation='destination-in';
    water.fillStyle=grad(water,[0,0],[420,0],['#0000','#0003','#000d','#0009','#0000']);
    water.fillRect(0,0,420,92);
    water.globalCompositeOperation='source-over';
    c.save();
    edge(x,t,0,1000);c.lineTo(1000,800);c.lineTo(0,800);c.closePath();c.clip();
    // Each moving wave samples a different height of the flower. Narrow
    // specular streaks break up the reflected petals near the waterline.
    for(let j=0;j<48;j++){
      const v=j/48,dy=92*v**1.4;
      const w=sin(2*t+dy*.4)+.58*cos(.9*t+dy*1.3);
      const dx=(2+v*18)*w+1.3*sin(2*j+t);
      const sy=clamp(.985-.85*v+.055*w+.035*cos(j*2.48+t))*88;
      c.globalAlpha=(1-v)**1.6*(.26+.07*sin(j*1.94+t*.8));
      c.drawImage(reflection,0,sy,420,3,dx-8,614+dy,1016,2.3+v*2.4);
    }
    halo(shadow,x,626,216,22,.73);
    halo(shadow,x,626,135,9,.68);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<lamps.length;i++)glowOnWater(c,t,lamps[i],i);
    halo(honey,x,634,104,11,.14+.08*opening);
    for(let i=0;i<32;i++){
      const u=(i*.61803)%1,dy=2+62*u*u;
      const cx=x+(45+dy*1.3)*sin(i*2.1+.16*t)+6*cos(t+dy);
      halo(i%4?honey:moon,cx,626+dy+1.4*sin(1.3*t+i),16+23*u,1.1+u,
        (.17+.12*sin(t*1.5+i*4))*(1-u));
    }
    c.restore();
    c.save();
    c.strokeStyle=grad(c,[x-166,0],[x+166,0],['#89adff00','#adc9f65c','#f5d2a794','#f5dfbf72','#96bfff00']);
    c.lineWidth=.85;edge(x,t,x-166,x+166);c.stroke();
    c.restore();
  }
  return function render(t,opening,bloom,lamps=[]) {
    const width=Math.min(1720,overlay.width);
    if(width<2)return;
    if(stage.width!==width||(!loaded&&plate.naturalWidth))environment(width);
    c.globalAlpha=1;c.drawImage(backdrop,0,0,1000,800);
    const x=562+4.5*sin(.73*t)+1.2*sin(1.34*t),y=620+1.35*sin(t*1.1);
    const shine=.52+.15*sin(t*1.2)+.24*opening;
    c.globalCompositeOperation='lighter';
    halo(lilac,x,485,402,252,.14*shine);
    halo(honey,x,663,99,71,.18*shine);
    c.globalCompositeOperation='source-over';
    halo(shadow,x,619,337+opening*120,42,.84);
    c.save();edge(x,t,0,1000);c.lineTo(1000,0);c.lineTo(0,0);c.closePath();c.clip();
    c.globalAlpha=1;
    c.fillStyle=grad(c,[x,563],[x,629],['#ebc79d','#c39183','#684864']);
    c.beginPath();c.ellipse(x,611,24,38,0,0,tau);c.fill();
    if(surface?.lost){surface=null;stage.dataset.renderer="canvas";}
    for(let i=0;i<petals.length;i++){
      if(!surface&&i===14)crown(x,y,t,opening);
      petal(i,t,opening,x,y);
    }
    if(surface)surface.draw(c,width,()=>crown(x,y,t,opening));
    c.restore();
    c.globalCompositeOperation='lighter';
    halo(honey,x,y-126,147,136,.25*shine+.18*bloom);
    c.globalCompositeOperation='source-over';
    mirror(t,x,width,opening,lamps);
    c.globalAlpha=1;
  };
}
