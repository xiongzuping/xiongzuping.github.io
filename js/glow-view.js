import {W,H,origin} from './glow-physics.js?v=2';

const colors = {
  C:['#dfecff','#799ac9','#263865','#96bcf6'],
  N:['#d5feff','#337ddb','#142e91','#58deff'],
  H:['#ffffff','#e1eeff','#8aaed9','#ecfeff'],
  O:['#fff1da','#ee766a','#941e44','#ffac7b'],
  'CH₃':['#fff6d5','#ffbc64','#9f4918','#ffdfa8']
};

function sprite(paint) {
  const image = document.createElement('canvas');
  image.width = image.height = 144;
  const ctx = image.getContext('2d');
  ctx.translate(72,72);
  ctx.scale(72,72);
  paint(ctx);
  return image;
}

function sphere([light,base,shade,rim]) {
  return sprite(ctx => {
    const g = ctx.createRadialGradient(-.36,-.53,.05,0,0,1);
    const colors = ['#ffffff',light,base,shade,shade,base,rim];
    [0,.1,.33,.61,.77,.94,1].forEach((p,i) => g.addColorStop(p,colors[i]));
    ctx.fillStyle = g;
    ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
    ctx.fillStyle = '#ffffffce';
    ctx.beginPath();ctx.ellipse(-.37,-.58,.21,.09,-.44,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = .06;
    ctx.beginPath();ctx.arc(.03,.03,.84,.33,1.34);ctx.stroke();
  });
}
function haze(rgb) {
  return sprite(ctx => {
    const g = ctx.createRadialGradient(0,0,0,0,0,1);
    for (const [r,a] of [[0,.92],[.19,.66],[.43,.29],[.71,.09],[1,0]]) {
      g.addColorStop(r,'rgba('+rgb+','+a+')');
    }
    ctx.fillStyle = g;
    ctx.fillRect(-1,-1,2,2);
  });
}


const tau=Math.PI*2;
export function createView(canvas,game) {
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  const {g}=game;
  const balls=Object.fromEntries(Object.entries(colors).map(([k,v])=>[k,sphere(v)]));
  const blue=haze('32,109,255'), ice=haze('82,216,255'), amber=haze('255,166,68'), rose=haze('255,41,104');
  const tracks=[], bursts=[];
  let base,beam;
  function resize() {
    const dpr=Math.min(2.5,window.devicePixelRatio||1);
    canvas.width=Math.round(canvas.clientWidth*dpr);
    canvas.height=Math.round(canvas.clientHeight*dpr);
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.lineCap=ctx.lineJoin='round';
    base=ctx.createLinearGradient(0,0,0,H);
    base.addColorStop(0,'#091530db');base.addColorStop(.53,'#0c205287');base.addColorStop(1,'#020b21de');
    beam=ctx.createLinearGradient(0,0,W,0);
    beam.addColorStop(0,'#75dfff');beam.addColorStop(.5,'#406cbe66');beam.addColorStop(1,'#75dfff');
  }
  function stamp(img,x,y,r,a=1) {
    ctx.globalAlpha=Math.min(1,Math.max(0,a));
    ctx.drawImage(img,x-r,y-r,r*2,r*2);
    ctx.globalAlpha=1;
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
  function atom(k,x,y,r,size) {
    stamp(balls[k],x,y,r);
    if (size) label(k,x,y,size,k==='H'?'#102453':'white');
  }
  function board(t) {
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle=base;ctx.fillRect(0,0,W,H);
    const finish=g.marathon || g.phase==='won'||(g.phase==='settle'&&g.result==='won');
    const light=finish?rose:blue;
    stamp(light,W*.45,66,330,.28);
    stamp(light,W*.8,202,209,.25);
    stamp(light,42,265,176,.3);
    // Field lines and a sparse star field, kept behind the collision rails.
    for (let i=0;i<10;i++) {
      ctx.beginPath();
      ctx.moveTo(-4,230+i*5);
      ctx.bezierCurveTo(178,148+15*i+12*Math.sin(t*.53),383,407-i*10,648,84+7*i);
      ctx.strokeStyle='#83cfff16';ctx.lineWidth=1.15;ctx.stroke();
    }
    for (let i=0;i<95;i++) {
      const a=i*8.92+t*.68;
      const x=(i*187.13)%W,y=H*((.618*i)%1)+6*Math.sin(a);
      ctx.globalAlpha=.24+.21*Math.cos(a);
      dot(x,y,.5+i%5*.23,'#b0e7ff');
      ctx.globalAlpha=1;
    }
    ctx.strokeStyle=beam;
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(12,H-26);ctx.lineTo(12,35);
    ctx.quadraticCurveTo(12,12,36,12);ctx.lineTo(W-36,12);
    ctx.quadraticCurveTo(W-12,12,W-12,35);ctx.lineTo(W-12,H-26);ctx.stroke();
    for (const x of [12,W-12]) {
      stamp(ice,x,42,50,.52);
      line(x,49,x,93,'#acfff9',3);
      line(x,267,x,310,'#acfff9',3);
      stamp(blue,x,298,54,.7);
      for(let i=0;i<7;i++) line(x,123+i*19,x,127+i*19,'#9cd4ff99',3);
    }
  }

  // Local amide contacts only. Fading stubs indicate the rest of each chain.
  function site(p,t) {
    const age=g.time-p.when;
    if (p.hit && age>1.12) return;
    const fade=p.hit?Math.min(1,(1.12-age)*3):1;
    const f=p.hit?Math.min(1,age*8):0;
    ctx.save();
    ctx.translate(p.x,p.y);ctx.rotate(p.tilt);
    const s=fade*(1+.055*Math.sin(15*(p.hit?age:0)));
    ctx.scale(s,s);
    stamp(p.hit?amber:blue,0,0,94,.65);
    // Carbonyl and two single bonds on the amide nitrogen.
    line(-36,0,-56,-26,'#97bfe7',5);
    line(-36,0,-53,27,'#abc6e9',5);
    line(-56,-26,-78,-23,'#88b4d6',4);
    line(-58,-27,-50,-45,'#b3cbee',2.3);
    line(-52,-24,-44,-42,'#b3cbee',2.3);
    atom('C',-56,-26,7);
    atom('O',-47,-46,8);
    atom('C',-53,27,6);
    atom('C',-78,-23,5);
    line(-36,0,0,0,'#bddafa',6);
    ctx.save();
    ctx.translate(14*f,-18*f);
    // Carbonyl oxygen on the opposing fragment accepts the H-bond.
    line(49,-3,78,9,'#d6e0ff',3);
    line(47,3,76,15,'#d6e0ff',3);
    line(76,12,92,1,'#91b0d6',3);
    line(76,12,79,31,'#91b0d6',3);
    atom('C',76,12,7);
    stamp(rose,48,0,33,.35);
    atom('O',48,0,15,16);
    ctx.restore();
    atom('N',-36,0,16,17);
    if (!p.hit) {
      line(21,0,24,0,'#80fff4',3);
      line(29,0,31,0,'#80fff4',3);
      stamp(ice,0,0,43,.55);
      const a=t*1.34+p.phase;
      for (let i=0;i<3;i++) ring(0,0,23+Math.sin(a)*1.2,'#73fff5',2.3,a+i*tau/3,a+i*tau/3+1.12);
      atom('H',0,0,16,19);
    } else {
      stamp(amber,6,0,50,.74);
      atom('CH₃',6,0,22,15);
    }
    ctx.restore();
  }

  function bumper(p,t) {
    const r=p.r;
    stamp(amber,p.x,p.y,r*2.5,.52);
    dot(p.x,p.y,r,'#381b44');
    ring(p.x,p.y,r,'#ffcf7d',3);
    ring(p.x,p.y,r-5,'#ff7f58',2,t*3,t*3+4.4);
    for (let i=0;i<4;i++) {
      const a=i*Math.PI/2+.5;
      line(p.x,p.y,p.x+Math.cos(a)*7,p.y+Math.sin(a)*7,'#fff1bd',3);
    }
    if (g.time-p.flash<.22) stamp(amber,p.x,p.y,r*3.2,.96);
  }
  function launcher(t) {
    const {x,y}=origin;
    // A pair of launch lights shows how close the next triple volley is.
    for (const side of [-1,1]) {
      for (let k=0;k<2;k++) {
        const charged=g.triple || (g.streak%2 && k===0);
        const sx=x+side*(63+22*k);
        if(charged) stamp(amber,sx,y,20,.8);
        dot(sx,y,5,charged?'#ffe6aa':'#45649a');
        ring(sx,y,7.5,charged?'#ffb552':'#95bffd80',1.4);
      }
      line(x+side*100,y,x+side*154,y,'#6690ca69',1.5);
    }
    const active=g.phase==='aim';
    if (active) {
      const path=game.guide();
      const last=path[path.length-1];
      ctx.save();
      ctx.strokeStyle=g.triple?'#fdd299':'#c0fffb';
      ctx.setLineDash([2.4,10]);ctx.lineDashOffset=-t*27;
      ctx.lineWidth=3.1;ctx.beginPath();
      for(const p of path) ctx.lineTo(p.x,p.y);
      ctx.stroke();ctx.restore();
      ring(last.x,last.y,5,'#f0ffff',2);
    }
    stamp(g.triple?amber:ice,x,y,78,.65);
    ctx.save();ctx.translate(x,y);ctx.rotate(g.angle);
    ring(0,0,33,'#90ccff77',4);
    ring(0,0,33,'#ffda95',4,3.9,5.52);
    ctx.fillStyle='#ffe0aa';
    ctx.beginPath();ctx.moveTo(-7,-38);ctx.lineTo(0,-49);ctx.lineTo(7,-38);ctx.fill();
    if(active) {
      stamp(amber,0,0,46,.76);
      if (g.triple) for (const offset of [-1,1]) atom('CH₃',offset*30,-16,13);
    }
    ctx.restore();
    if (active) atom('CH₃',x,y,25,18);
    else ring(x,y,16,'#8cd2ff',2);
  }

  function effect(type,p) {
    if (type==='start') {bursts.length=0;tracks.length=0;return;}
    if (type!=='hit' && type!=='bounce' && type!=='finish') return;
    const win=type==='finish';
    const x=win?320:p.x, y=win?160:p.y;
    if(type==='hit') tracks.push({x,y,when:g.time,value:p.points,bank:p.bank});
    if (g.reduced) return;
    const count=win?90:type==='hit'?28:8;
    for(let i=0;i<count;i++) {
      const a=i*2.4, v=(win?350:170)*(.4+.7*Math.random());
      bursts.push({x,y,vx:Math.sin(a)*v,vy:Math.cos(a)*v-70,
        when:g.time,life:win ? .85 : type==='hit' ? .49 : .21,hot:i%3===0});
    }
  }
  function draw() {
    const t=g.reduced?0:g.time;
    board(t);
    for(const p of g.targets) site(p,t);
    for(const pad of g.bumpers) bumper(pad,t);
    launcher(t);
    for(const b of g.balls) {
      b.trail.forEach((p,i)=>{
        const u=(i+1)/b.trail.length;
        stamp(amber,p.x,p.y,18*u,u*.6);
        dot(p.x,p.y,4*u,'#fff5ce');
      });
      stamp(amber,b.x,b.y,39,.7);
      atom('CH₃',b.x,b.y,16,12);
    }
    for(let i=bursts.length-1;i>=0;i--) {
      const s=bursts[i],d=g.time-s.when;
      if (d>s.life) {bursts.splice(i,1);continue;}
      const x=s.x+s.vx*d,y=s.y+s.vy*d+132*d*d;
      stamp(s.hot?amber:ice,x,y,11,(1-d/s.life)*.88);
      dot(x,y,2.4*(1-d/s.life),s.hot?'#ffe9a4':'#a4fff7');
    }
    for(let i=tracks.length-1;i>=0;i--) {
      const p=tracks[i],d=g.time-p.when;
      if(d>.8) {tracks.splice(i,1);continue;}
      ctx.save();
      ctx.shadowBlur=5;ctx.shadowColor='#001634';
      const msg=(p.bank?'↗ ':'')+'+'+p.value;
      label(msg,p.x,Math.max(26,p.y-31-(g.reduced?0:40*d)),23,'#ffdd9e');
      ctx.restore();
    }
  }
  return {draw,resize,effect};
}
