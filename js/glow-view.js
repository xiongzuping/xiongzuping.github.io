import {W,H,castTime,track,sequence,clamp,mix} from './glow-physics.js?v=4';
import {createArena} from './glow-arena.js?v=4';

const tau=Math.PI*2;
export function createView(canvas,{g}) {
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  let arena;
  try {arena=createArena(canvas,g);} catch (err) {console.warn('Using 2D arena',err);}
  const fx=[];
  let vignette,bar;
  function resize() {
    const dpr=Math.min(2.5,Math.max(1.25,window.devicePixelRatio||1));
    canvas.width=Math.round(canvas.clientWidth*dpr);
    canvas.height=Math.round(canvas.clientHeight*dpr);
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineCap=ctx.lineJoin='round';
    vignette=ctx.createRadialGradient(320,149,110,320,149,372);
    vignette.addColorStop(0,'#06133100');vignette.addColorStop(1,'#021b3285');
    bar=ctx.createLinearGradient(0,H-87,0,H);
    bar.addColorStop(0,'#010c2300');bar.addColorStop(1,'#02091fca');
    arena?.resize();
  }
  function ring(x,y,r,color,w=1.5,a=0,b=tau) {
    ctx.strokeStyle=color;ctx.lineWidth=w;
    ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke();
  }
  function dot(x,y,r,color) {
    ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  function line(x,y,u,v,color,w=2) {
    ctx.strokeStyle=color;ctx.lineWidth=w;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function label(text,x,y,size,ink='#fff') {
    ctx.font='bold '+size+'px Arial,sans-serif';
    ctx.fillStyle=ink;
    ctx.fillText(text,x,y+1);
  }
  function rect(x,y,w,h,color) {
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  }
  function glow(x,y,r,color) {
    const fade=ctx.createRadialGradient(x,y,0,x,y,r);
    fade.addColorStop(0,color);fade.addColorStop(1,color+'00');
    rect(x-r,y-r,r*2,r*2,fade);
  }
  const jade='#64fff0',gold='#ffe399',red='#ff6651';
  function badge(x,y,w,h,fill,stroke) {
    ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,h/2);
    ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.4;ctx.stroke();}
  }
  // Project the very same modeled atomic coordinates as the peptide viewer.
  // Rotate rigidly, never warp a bond. The ghost of each uncollected residue
  // is still shown, avoiding detached or chemically incomplete fragments.
  const model=window.INTERACTION_MODEL;
  const order=new Map(model.residues.flatMap(r=>r.atomIds.map(id=>[id,r.index])));
  function peptide(x,y,scale,t,count=6) {
    const a=t*.65+.43,cos=Math.cos(a),sin=Math.sin(a);
    const atoms=[];
    for(const {id,element,xyz:[u,v,w]} of model.atoms) {
      atoms[id]={element,x:x+scale*u,y:y-scale*(v*cos-w*sin),depth:v*sin+w*cos,on:order.get(id)<=count};
    }
    for(const b of model.bonds) {
      const p=atoms[b.a],q=atoms[b.b];
      const ink=p.on&&q.on?'#ddfff9ce':'#b1c7d65c';
      const angle=Math.atan2(q.y-p.y,q.x-p.x);
      for(let n=0;n<b.order;n++) {
        const d=(n-(b.order-1)/2)*scale*.33,dx=d*Math.sin(angle),dy=-d*Math.cos(angle);
        line(p.x+dx,p.y+dy,q.x+dx,q.y+dy,ink,b.order===2?1.15:scale*.17);
      }
    }
    const palette={C:'#91bbc7',N:'#5f9dff',O:'#ff7566',H:'#ffffff'};
    for(const atom of atoms.filter(Boolean).sort((a,b)=>a.depth-b.depth)) {
      const {x,y,element,on}=atom,r=(element==='H' ? .17:.36)*scale;
      dot(x,y,r+1,'#061a3566');
      dot(x,y,r,on?palette[element]:'#537488');
      if(on) dot(x-r*.3,y-r*.38,r*.28,'#fffffff7');
    }
  }
  function sigil(x,y,r,a,ink) {
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    ring(0,0,r,ink,1.6);ring(0,0,r*.92,ink,1);
    for(let j=0;j<12;j++){
      ctx.rotate(tau/12);
      line(-r*.23,-r*.77,0,-r*.92,ink,1.5);
      line(r*.23,-r*.77,0,-r*.92,ink,1.5);
      dot(0,-r*.74,r*.03,ink);
    }
    ctx.restore();
  }
  function rune(p,t) {
    const f=clamp(1-p.left/p.life,0,1),u=.35+.65*f**1.58;
    const x=mix(p.ox,p.x,g.level===0?Math.max(.59,u):u),y=mix(p.oy,track,f**1.5);
    const good=p.kind==='jade' || p.kind==='donor';
    const target=g.level===0 && p.name===sequence[g.progress];
    const ink=good?(p.name==='Sar'?gold:jade):red;
    const r=12+u*30;
    ctx.save();
    // The destination pips stay at the true collision coordinate.
    ctx.globalAlpha=.56;
    line(x,y,p.x,track,ink,2);
    ctx.beginPath();ctx.ellipse(p.x,track+8,g.level===1?86:46,11,0,0,tau);
    ctx.fillStyle=ink+'59';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=ink;ctx.stroke();
    ctx.globalAlpha=1;
    glow(x,y,r*1.6,ink);
    if(good) {
      dot(x,y,r*.85,'#032435ae');
      sigil(x,y,r,t,ink);
      if(target) ring(x,y,r+5,'#fffde1',2);
    } else if(p.kind==='bolt') {
      for(let j=0;j<2;j++){
        const k=x+(j?1:-1)*7;
        line(k-15,y-50,k+6,y-21,'#b53b3e',5);
        line(k+6,y-21,k-9,y-21,'#ffd795',3);
        line(k-9,y-21,k+2,y+4,'#fff1cc',4);
      }
    } else {
      line(x,y,mix(p.ox,x,.82),mix(p.oy,y,.82),'#f43a279c',r*.8);
      dot(x,y,r*.55,'#ee4128');
      dot(x,y,r*.34,'#ffbf56');
      dot(x,y,r*.2,'#fff2b0');
    }
    if(p.name && p.left>.21) {
      const txt=g.level===1?(good?'N–H':'N–CH₃'):p.name;
      badge(x,y,g.level===1?84:59,29,'#052b38f2',ink);
      label(txt,x,y,18,ink);
    }
    if(!good && p.left<.5 && Math.abs(g.x-p.x)<102) {
      ring(p.x,track,34+p.left*38,'#ffddac',2);
      ring(p.x,track,36+p.left*38,'#ec3925',3);
    }
    ctx.restore();
  }
  function effects(type,p) {
    if(type==='start')fx.length=0;
    if(['jade','parry','dodge','damage','hit','finish','miss','charged','rage'].includes(type)){
      fx.push({type,p,when:g.time});
    }
  }
  function particles(zh) {
    const words=zh?{jade:'入链',parry:'反击',dodge:'氢键护体',miss:'错过灵环',charged:'剑阵已成',rage:'龙怒'}:
      {jade:'Linked',parry:'Counter',dodge:'H-bond',miss:'Missed',charged:'Array ready',rage:'Enraged'};
    for(let i=fx.length-1;i>=0;i--){
      const {type,p,when}=fx[i],age=g.time-when;
      if(age>.8){fx.splice(i,1);continue;}
      const x=p?.x??320,y=p?.y??160;
      ctx.save();ctx.globalAlpha=clamp(2.5-age*3.1,0,1);
      if(!g.reduced && type!=='miss'){
        for(let j=0;j<(type==='finish'?80:18);j++){
          const a=2.4*j,r=(type==='finish'?265:81)*age*(1+j%4*.4);
          const u=x+Math.sin(a)*r,v=y+Math.cos(a)*r+age*age*30;
          line(u,v,u+Math.sin(a)*5,v+Math.cos(a)*5,j%2?gold:'#e0ffff',2);
        }
      }
      ctx.shadowBlur=8;ctx.shadowColor='#040b23';
      if(words[type]) {
        const str=words[type]+(p?.value?' +'+p.value:'');
        const px=clamp(x,86,W-86),py=y-50-(g.reduced?0:age*46);
        badge(px,py,Math.max(134,ctx.measureText(str).width+28),32,'#142435ea');
        label(str,px,py,19,gold);
      }
      ctx.restore();
    }
  }
  function backup(t) {
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#34768d');sky.addColorStop(.5,'#ffe2ae');sky.addColorStop(1,'#367d8d');
    rect(0,0,W,H,sky);dot(438,70,44,'#fff9de');
    for(let j=0;j<3;j++) for(let i=0;i<12;i++){
      const x=i*75-90+(g.distance*8%(75)),y=125+j*66+48*Math.sin(i*7+j);
      ctx.fillStyle=['#668e9a99','#396e81cc','#255971'][j];
      ctx.beginPath();ctx.moveTo(x-91,H);ctx.lineTo(x-13,y+36);ctx.lineTo(x,y);
      ctx.lineTo(x+19,y+20);ctx.lineTo(x+59,H);ctx.fill();
    }
    if(!g.zoom || g.level===2) {
      const x=g.dragonX,y=g.dragonY;
      for(let i=56;i>=0;i--){
        const a=i/9;
        dot(x+Math.sin(a)*124,y+Math.sin(2*a)*42,16-i*.2,'#14666a');
        dot(x+Math.sin(a)*124,y+Math.sin(2*a)*42-8,3,gold);
      }
      for(const d of [-1,1]){
        line(x+d*7,y,x+d*22,y-30,gold,5);
        dot(x+d*7,y,10,'#174553');dot(x+d*8,y,4,gold);
      }
    }
    ctx.save();ctx.translate(mix(165,g.x,g.zoom),track+40);
    const size=2.2-g.zoom*1.18;ctx.scale(size,size);
    line(-61,6,58,-3,jade,3);
    ctx.fillStyle='#083653';ctx.beginPath();ctx.moveTo(-8,-75);ctx.lineTo(-32,2);
    ctx.lineTo(18,0);ctx.lineTo(10,-70);ctx.fill();
    line(-28,-39,0,-65,'#c9f3e3',9);line(0,-65,26,-49,'#c9f3e3',9);
    line(-11,-51,11,-51,gold,3);
    dot(0,-80,10,'#111a25');line(0,-79,-13,-35,'#111a25',8);
    ctx.restore();
  }
  function arrayEffect(t,zh,flat) {
    const age=castTime-g.burst;
    const open=clamp(Math.min(age,g.burst)*3,0,1);
    const impact=Math.max(0,1-Math.abs(age-1.93)*2.05);
    const rise=clamp(age*2.7,0,1);
    ctx.save();
    ctx.globalAlpha=open;
    for(let i=0;i<85;i++) {
      const v=(t*.45+i*.731)%1;
      dot((i*53)%W,H*(1-v),.4+(i%6)*.26,i%2?gold:jade);
    }
    ctx.translate(320,164);ctx.scale(1.33,.765);
    if (flat) {
      for(let i=0;i<72;i++) {
        const rank=Math.floor(i/24),a=i*tau/24+(rank===1?-1:1)*t;
        const radius=(76+rank*44)*open*clamp(2.2-age,0,1);
        ctx.save();ctx.rotate(a);ctx.translate(radius,0);
        line(-11,0,10,0,jade,3);
        line(10,0,17,0,gold,2);
        line(9,-4,9,4,gold,2);ctx.restore();
      }
    }
    sigil(0,0,175,t*.23,'#ffedb393');
    ring(0,0,111,'#82ffef97',1.25);
    ring(0,0,127,'#ffdd9973',1.6);
    for(let i=0;i<24;i++) {
      const a=tau*i/24-t*.32;
      ring(0,0,143,i%2?'#fff5c6':'#96fff8',1.55,a,a+.16);
    }
    ctx.restore();
    const y=mix(318,167,rise);
    glow(320,y,68,'#23e8d4');
    ctx.save();ctx.translate(320,y);ctx.scale(2.4,.74);glow(0,0,60,'#06273c');ctx.restore();
    peptide(320,y,7.5,t);
    ctx.save();
    ctx.globalAlpha=impact;
    // Pseudocolor marks the NIR-inspired effect. Its duration is a game timer.
    ctx.translate(320,109);ctx.scale(2.75,.88);
    glow(0,0,112,'#ff246c');glow(0,0,67,'#ff96b8');glow(0,0,25,'#fffbd8');
    ctx.restore();
    ctx.save();ctx.shadowColor='#27061a';ctx.shadowBlur=10;
    label(zh?'大  庚  剑  阵':'Dageng Sword Array',320,319,24,gold);
    line(151,320,202,320,gold,1);line(438,320,489,320,gold,1);
    ctx.restore();
  }
  function relic(t) {
    // Floating gold threads tie the sword tip to the molecular model.
    const x=453,y=226;
    ctx.save();
    ctx.translate(x,y);ctx.scale(2.95,.78);
    glow(0,0,65,'#052738');glow(0,0,50,'#002338');
    ctx.restore();
    for(let i=0;i<6;i++){
      const angle=t*.96+i*.46;
      ctx.strokeStyle=i%2?'#ffe8a091':'#85fff59c';ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(321,253);
      ctx.bezierCurveTo(377,252+Math.sin(angle)*12,429,252+8*Math.sin(angle),503,253-9*Math.sin(angle));
      ctx.bezierCurveTo(563,251,597+15*Math.cos(angle),218,551,221-18*Math.cos(angle));
      ctx.stroke();
      glow(446+127*Math.cos(angle),227+28*Math.sin(angle),6,i%2?gold:jade);
    }
    glow(321,253,16,'#ffec9e');
    ctx.shadowBlur=5;ctx.shadowColor='#04233c';
    peptide(x,y,9.4,t);
    ctx.shadowBlur=0;
  }
  function draw() {
    const zh=canvas.lang==='zh',t=g.reduced?0:g.time;
    ctx.clearRect(0,0,W,H);
    const flat=!arena?.draw(t);
    if(flat)backup(t);
    rect(0,0,W,H,vignette);
    rect(0,0,W,H,bar);
    if(g.phase==='aim') {
      for(let i=0;i<32;i++) {
        const x=(i*133+t*6)%W,y=206+Math.sin(i*2.22+t*.4)*106;
        glow(x,y,4+(i%4),'#ffe4a0');
      }
      relic(t);
      return;
    }
    if(g.angry && !g.burst) rect(0,0,W,H,'#8b182827');
    if(g.phase==='flight') {
      // Wind trails make the bank and the pace readable at small sizes.
      if(!g.reduced && !g.burst) for(let i=0;i<26;i++){
        const a=i*2.4,u=(i*.67+t*.68)%1;
        const dx=Math.cos(a)*423,dy=55+Math.abs(Math.sin(a))*172;
        line(320+dx*u,131+dy*u,320+dx*(u+.052),131+dy*(u+.052),'#f1ffff60',1.3);
      }
      if(g.level<2){
        badge(320,30,424,43,'#051f34dc','#ffd891ab');
        if(!g.level) {
          for(let i=0;i<6;i++){
            const x=157+i*65,ink=i%2?gold:jade;
            if(i)line(x-38,30,x-26,30,i<=g.progress?'#fffbd2':'#92aabc',2);
            if(i===g.progress)badge(x,30,56,31,ink);
            label(sequence[i],x,30,19,i===g.progress?'#11202c':i<g.progress?ink:'#9ab2bf');
          }
        } else label('Gly   N–H ··· O=C      /      Sar   N–CH₃',320,30,20);
      } else {
        badge(320,17,262,17,'#321c27d9','#ffe2a5');
        const hp=1-g.progress/g.goal;
        line(198,17,198+hp*244,17,g.angry?'#ff7053':gold,8);
        if(g.burst) {
          arrayEffect(t,zh,flat);
          return;
        }
        line(g.dragonX,g.dragonY+39,g.dragonX,track,g.aligned?'#fffbbbde':'#fcf8e977',1.6);
        line(g.dragonX-43,track,g.dragonX+43,track,g.aligned?gold:'#f7ffff9b',4);
        if(g.aligned) ring(g.dragonX,g.dragonY,38,gold,1.8,t*3,t*3+4.8);
      }
      if (g.hurt) rect(0,0,W,H,'#e538295c');
      if (g.guard) {
        glow(g.x,track,72,'#6cfff5');
        sigil(g.x,track,58,t*4,gold);
      }
      for (const p of g.objects) rune(p,t);
      for (const s of g.swords) {
        if(s.age<0)continue;
        const u=s.age/s.life,v=Math.max(0,u-.23);
        const point=k=>[mix(s.x,g.dragonX,k)+Math.sin(k*Math.PI)*s.bend,
          mix(s.y,g.dragonY,k)-Math.sin(k*Math.PI)*55];
        const [x,y]=point(u),[px,py]=point(v);
        line(px,py,x,y,s.power>1?'#ff9e37':'#28cdbf',6);
        line(px,py,x,y,'#fffacf',2.4);glow(x,y,17,gold);
      }
      if(!g.level || g.level===2) {
        badge(320,321,226,54,'#021b31d9',g.charge===4?gold:'#95e6d884');
        peptide(320,318,8.5,t,g.level===0?g.progress:6);
        if(g.level===2) for(let i=0;i<4;i++)line(232+46*i,340,268+46*i,340,i<g.charge?gold:'#586783',3.5);
      }
    }
    particles(zh);
  }
  return {draw,resize,effect:effects};
}
