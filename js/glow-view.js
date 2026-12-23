import {W,H,horizon,clamp} from './glow-physics.js?v=3';
import {createArena} from './glow-arena.js?v=3';

const tau=Math.PI*2;
export function createView(canvas,{g}) {
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  let arena;
  try {arena=createArena(canvas,g);} catch (err) {console.warn('Using 2D arena',err);}
  const fx=[];
  let vignette,bar,impact=-1;
  function resize() {
    const dpr=Math.min(2.5,Math.max(1.25,window.devicePixelRatio||1));
    canvas.width=Math.round(canvas.clientWidth*dpr);
    canvas.height=Math.round(canvas.clientHeight*dpr);
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineCap=ctx.lineJoin='round';
    vignette=ctx.createRadialGradient(320,149,110,320,149,372);
    vignette.addColorStop(0,'#06133100');vignette.addColorStop(1,'#04081c99');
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
  function beam(x,y,x2,y2,color) {
    line(x,y,x2,y2,color+'60',10);
    line(x,y,x2,y2,color,4);
    line(x,y,x2,y2,'#fff',1.7);
    glow(x,y,37,color);dot(x,y,6,'#fff');
    glow(x2,y2,19,color);
  }
  // Keep the same hit testing, cover and scoring without a WebGL2 context.
  function flatRoom() {
    rect(0,0,W,H,'#112c54');
    glow(320,130,220,'#158eff');
    for (let i=0;i<3;i++) ring(320,130,105+i*7,'#50d9ff',2);
    rect(0,198,W,H-198,'#092143');
    for(let x=-520;x<1250;x+=110) line(320+(x-320)*.3,198,x,H,'#245487',2);
    for(const y of [203,217,244,285,349]) line(0,y,W,y,'#255784',2);
    for (const e of g.enemies) {
      const accent=e.boss?'#ff45a6':'#ff9648';
      const s=e.scale/100;
      ctx.save();ctx.translate(e.sx,e.sy);ctx.scale(s,s);
      const bottom=1.33-e.drop*1.18;
      ctx.beginPath();ctx.rect(-90,-80,180,bottom*100+80);ctx.clip();
      for (const d of [-1,1]) {
        line(11*d,43,24*d,123,'#111830',24);
        line(18*d,84,23*d,111,'#839cc2',19);
        line(24*d,121,24*d,125,'#07162a',18);
        line(24*d,-4,35*d,31,'#192938',19);
        line(24*d,-5,31*d,8,'#d9efff',20);
      }
      rect(-20,2,40,51,'#132542');
      rect(-21,-14,42,38,e.boss?'#fbad49':'#d3ecff');
      dot(0,-35,18,'#d1e7fb');line(-10,-35,10,-35,'#132035',18);
      line(-10,-36,10,-36,accent,9);
      line(-35,32,-36,6,'#2c3b57',16);dot(-36,3,11,'#070c15');
      ctx.restore();e.mx=e.sx-36*s;e.my=e.sy;
    }
    const x=382+(g.aim.x-320)*.32,y=240+(g.aim.y-150)*.27;
    line(x,y,x+165,y+138,'#040b27',70);line(x,y,x+165,y+129,'#8ba4c4',50);
    line(x+10,y-10,x+176,y+107,'#233965',24);
    line(x+12,y-9,x+112,y+62,'#5be4ff',5);ring(x+25,y-6,20,'#13213e',9);
    return {x,y};
  }
  function target(e,t) {
    const x=e.sx,y=e.sy,s=e.scale;
    const r=Math.max(14,s*.153);
    const top=Math.max(11,y-s*.68);
    const alarm=e.attack>0,color=alarm?'#ff695f':e.boss?'#ff97d4':'#56faff';
    if (e.hidden) {
      const floor=horizon+g.playerY*s;
      rect(x-.55*s,floor-s*e.hidden,.1*s+s,s*e.hidden,'#0b457fe6');
      line(x-.55*s,floor-s*e.hidden,x+.55*s,floor-s*e.hidden,'#76eeff',3);
    }
    if (e.drop>.27) return;
    if (e.barrier) {
      dot(x,y,65,'#7d51f67a');ring(x,y,65,'#ff91ff',3);
      label(canvas.lang==='zh'?'护盾':'SHIELD',x,y,17);
    } else {
      glow(x,y,r*2,color);
      dot(x,y,r,'#061934');
      ring(x,y,r,color,2.6);
      label('H',x,y,19,'#f3ffff');
    }
    if (e.hp<e.max || e.boss) {
      const w=e.boss?154:54;
      line(x-w/2,top,x+w/2,top,'#010c24',8);
      line(x-w/2,top,x-w/2+w*e.hp/e.max,top,color,4);
    }
    if (alarm) {
      ring(x,y,r+8,'#31061fbb',5);
      ring(x,y,r+8,'#ff514f',5,-Math.PI/2,-Math.PI/2+tau*e.attack);
      glow(e.mx,e.my,10+e.attack*31,'#ff513c');
      dot(e.mx,e.my,e.attack*6,'#fff7a3');
      const k=top-(e.boss?17:12);
      dot(x,k,11,'#e13442');
      label('!',x,k,17);
    } else if (g.phase==='aim' && !g.reduced) {
      ring(x,y,r+5+1.2*Math.sin(t*4),'#90f8ff99',1.4);
    }
  }
  function effect(type,p) {
    if (type==='start') {fx.length=0;impact=-1;}
    if (type==='hit') impact=g.time;
    const ttl={hit:.64,shot:.11,damage:.21,block:.19,finish:.73,boost:.88,boss:.69};
    if (ttl[type]) fx.push({type,p,time:g.time,life:ttl[type]});
  }
  function drawEffects(muzzle,zh) {
    for (let i=fx.length-1;i>=0;i--) {
      const {type,p,time,life}=fx[i],age=g.time-time;
      if (age>life) {fx.splice(i,1);continue;}
      const t=age/life;
      ctx.save();
      ctx.globalAlpha=Math.min(1,2*(1-t));
      if (type==='shot') {
        beam(muzzle.x,muzzle.y,p.x,p.y,p.boost?'#ff4a99':'#63faff');
      } else if (type==='hit' || type==='finish') {
        const x=p?.x??320,y=p?.y??154,win=type==='finish';
        if (!g.reduced) {
          const n=win?96:p.down?30:12;
          for(let j=0;j<n;j++) {
            const a=j*2.39,r=t*(54+19*(j%6))*(win?2:1);
            const u=x+r*Math.sin(a),v=y+r*Math.cos(a)+35*t*t;
            line(u,v,u+9*(1-t)*Math.sin(a),v+9*(1-t)*Math.cos(a),j%2?'#84ffff':'#ffcd85',2.7);
          }
        }
        if (!win) {
          ctx.shadowBlur=7;ctx.shadowColor='#010416';
          label((p.critical?'H  ':'')+'+'+p.points,clamp(x+39,53,W-53),Math.max(24,y-37-(g.reduced?0:33*t)),20,p.critical?'#ffdc8c':'white');
        }
      } else if (type==='damage' || type==='block') {
        beam(p.mx,p.my,type==='block'?120:320,H-24,'#ff5e51');
      } else {
        const msg=type==='boss'?(zh?'队长登场':'CAPTAIN'):(zh?'近红外连射':'NIR BURST');
        rect(224,8,192,32,'#441337dc');label(msg,320,24,20,'#ffceea');
      }
      ctx.restore();
    }
  }
  function draw() {
    const zh=canvas.lang==='zh';
    const t=g.reduced?0:g.time;
    ctx.clearRect(0,0,W,H);
    const muzzle=arena?.draw(t) || flatRoom();
    rect(0,0,W,H,vignette);
    for (const e of g.enemies) target(e,t);
    rect(0,0,W,H,bar);
    drawEffects(muzzle,zh);
    if (g.hurt || g.boost || g.cover) {
      const color=g.hurt?'#ff443d':g.cover?'#3bfaff':'#ff4c97';
      const glow=ctx.createRadialGradient(320,160,84,320,160,351);
      glow.addColorStop(0,color+'00');glow.addColorStop(1,color+(g.hurt?'ac':'62'));
      rect(0,0,W,H,glow);
    }
    if (g.cover) {
      rect(0,215,W,H-215,'#112d56f5');
      line(0,217,W,217,'#71f4ff',4);
      for(let i=0;i<13;i++) line(i*55,222,i*55-60,330,'#245792',3);
    }
    const {x,y}=g.aim, hit=g.time-impact<.15;
    if (!g.cover && (g.phase==='flight' || g.aiming)) {
      const radius=hit?11:23+g.recoil*3;
      for (let j=0;j<4;j++) {
        const a=j*tau/4+(hit?Math.PI/4:0),c=Math.cos(a),s=Math.sin(a);
        for(const [weight,color] of [[4,'#041125'],[2,hit?'#ffcf63':'#ffffff']]) {
          line(x+c*radius,y+s*radius,x+c*(radius+8),y+s*(radius+8),color,weight);
        }
      }
      if (!g.enemies.some(e=>Math.hypot(e.sx-x,e.sy-y)<18)) dot(x,y,2.3,'white');
    }
    const remaining=g.reload?1-g.reload/g.reloadTime:g.cover?g.cover/1.12:0;
    if (g.cover || g.reload) {
      rect(231,234,178,42,'#040e26df');
      label(g.cover?(zh?'掩护中':'IN COVER'):(zh?'换弹中':'RELOADING'),320,251,17);
      rect(240,267,160*remaining,3,'#73ffff');
    }
    // Two gauges show ammunition and the three precision tags needed for NIR.
    ctx.save();
    ctx.shadowBlur=5;ctx.shadowColor='#011024';
    label(g.boost?'∞':String(g.ammo).padStart(2,'0'),40,312,31,g.ammo<4?'#ffb78b':'#ffffff');
    label('/ 12',85,316,17,'#bcd6ed');
    for (let i=0;i<12;i++) rect(19+7.5*i,334,5,7,i<g.ammo?'#b0faff':'#46618d');
    label('NIR',153,322,18,g.boost?'#ffb1d3':'#ebf3ff');
    if (g.boost) rect(179,318,78*g.boost/(g.long?4.2:2.75),8,'#ff79ad');
    else for (let i=0;i<3;i++) rect(179+27*i,318,23,8,i<g.focus?'#ff78ad':'#5c7296');
    if (g.combo>1) label('×'+g.combo,294,322,21,'#ffdc99');
    ctx.restore();
  }
  return {draw,resize,effect};
}
