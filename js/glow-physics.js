// A fixed-step flying game. The player steers on the near plane. Incoming
// objects share an arrival time and destination with their landing markers.
export const W=640,H=356,step=1/120,track=233;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export const castTime=2.48;
export const sequence=['Gly','Sar','Gly','Sar','Gly','Sar'];
export const lanes=[84,202,320,438,556];
const random=n=>Math.floor(Math.random()*n);
const nearest=x=>clamp(Math.round((x-84)/118),0,4);
export function createGame(emit=()=>{}) {
  const g={time:0,level:0,reduced:false,score:0,phase:'aim',distance:0};
  function setup(level=0,marathon=0) {
    if (!level) Object.assign(g,{ward:false,revenge:false,flurry:false,heal:false});
    const max=level===2?24+Math.min(36,marathon*4):level?5:sequence.length;
    const carry=marathon>1;
    Object.assign(g,{level,marathon,goal:max,progress:0,roundScore:g.score,
      hearts:carry?Math.min(g.hearts+1,5):5,combo:0,guard:0,lock:0,invincible:0,
      x:320,dest:320,dir:0,bank:0,burst:0,cast:0,hurt:0,volley:0,spawn:0,
      charge:level===2?1:0,dragonX:430,dragonY:103,dragonHit:0,angry:false,
      age:0,orbit:0,aligned:false,zoom:level||marathon?1:0,delay:level ? .72:1.08,nextShot:0,
      objects:[],swords:[],phase:level?'flight':'aim'});
    emit('start');
  }
  function restart(){g.score=0;setup();}
  function play(){
    if (g.phase!=='aim') return;
    g.phase='flight';emit('launch');
  }
  function steer(x) {if(g.phase==='flight') g.dest=clamp(x,51,W-51);}
  function guard() {
    if(g.phase!=='flight' || g.lock>0 || g.burst) return;
    g.guard=g.ward ? .72:.5;
    g.lock=g.ward?1.03:1.25;
    emit('guard',{x:g.x,y:track});
  }
  function charge(n=1) {
    const was=g.charge;
    g.charge=Math.min(4,g.charge+n);
    if (was<4 && g.charge===4) emit('charged');
  }
  function points(n) {
    g.combo++;
    const total=n+Math.min(10,g.combo-1)*15;
    g.score+=total;
    return total;
  }
  function end(ok) {
    if (g.phase!=='flight') return;
    if(ok) g.score+=g.hearts*75;
    g.phase='settle';
    g.result=!ok?'lost':g.level===2?'won':'clear';
    g.until=g.time+(g.reduced ? .24:.9);
    g.objects=[];g.swords=[];g.dir=0;g.burst=0;
    emit(ok?'finish':'defeat');
  }
  function next(choice=0) {
    if (g.phase==='clear') {
      g[(g.level===0?['ward','revenge']:['flurry','heal'])[choice]]=true;
      setup(g.level+1);
    } else if (g.phase==='lost' && !g.marathon) {
      g.score=g.roundScore;
      setup(g.level);
    } else restart();
  }
  function endless() {
    if (g.phase!=='won' && !(g.phase==='lost' && g.marathon)) return;
    g.score=0;setup(2,1);
  }
  function sword(x,y,bend,power,delay=0) {
    g.swords.push({x,y,bend,power,age:-delay,life:.39+Math.abs(bend)*.0005});
  }
  function ultimate() {
    if (g.phase!=='flight'||g.charge<4||g.level!==2||g.burst) return;
    g.charge=0;g.burst=castTime;
    g.objects=[];g.delay=1.45;
    g.invincible=Math.max(g.invincible,castTime);
    for(let i=0;i<14;i++) {
      const a=(i/14)*2*Math.PI;
      sword(g.x+Math.cos(a)*68,track+Math.sin(a)*38,Math.cos(a)*155,i%2,1.42+.032*i);
    }
    emit('ultimate',{x:g.x,y:track});
  }
  function hurt() {
    if (g.invincible) return;
    g.hearts--;g.hurt=.45;g.invincible=1.05;g.combo=0;
    emit('damage',{x:g.x,y:track});
    if(!g.hearts) end(false);
  }
  function add(kind,x,life,name) {
    const boss=g.level===2;
    g.objects.push({kind,x,name,life,left:life,ox:boss?g.dragonX:320,oy:boss?g.dragonY:100});
  }
  function spawn() {
    const n=g.spawn++,lane=nearest(g.x);
    if(g.level===0) {
      // Choose the next residue, reading the modeled hexapeptide N to C.
      let gly=n===0?2:random(5);
      if(n>0 && gly===g.lastGate) gly=(gly+1)%5;
      g.lastGate=gly;
      const sar=(gly+2+random(2))%5;
      const life=n<2?1.97:1.72;
      add('jade',lanes[gly],life,'Gly');
      add('jade',lanes[sar],life,'Sar');
      if(n>=2) add('fire',lanes[(gly+1)%5],life);
      g.delay=life+.12;
      return;
    }
    if (g.level===1) {
      // Only the two internal Gly amides can supply this N–H. Sar is
      // N-methylated. The lightning and riposte are fictional rewards.
      const safe=lane<=1?2:lane>=3?0:random(2)*2;
      const pick=n%3===1?1:safe;
      for (let i=0;i<3;i++) {
        add(i===pick?'donor':'bolt',lanes[i*2],1.56,i===pick?(n%2?'Gly³':'Gly⁵'):'Sar');
      }
      g.delay=1.78;
      return;
    }
    const speed=Math.min(.32,g.marathon*.035);
    const life=(g.angry?1.23:1.52)-speed;
    const wave=n%4;
    if (g.angry && wave===2) {
      const gap=lane===4?lane-1:lane+1;
      for(let i=0;i<5;i++) if(i!==gap) add('bolt',lanes[i],life);
    } else {
      add('fire',g.x,life);
      if (wave===1 || g.angry) {
        for(const d of [-145,145]) if(g.x+d>20 && g.x+d<W-20) add('fire',g.x+d,life);
      }
    }
    g.delay=(g.angry?1.46:1.76)-speed;
    emit('warn');
  }
  // Resolve one telegraphed wave together. A perfect guard reflects even
  // several simultaneous projectiles only once and never costs extra health.
  function arrive(wave) {
    const jade=wave.find(p=>p.kind==='jade' && p.name===sequence[g.progress]);
    const donor=wave.find(p=>p.kind==='donor' && Math.abs(p.x-g.x)<99);
    const danger=g.level===1?!donor:wave.some(p=>['fire','bolt'].includes(p.kind) && Math.abs(p.x-g.x)<(p.kind==='bolt'?61:48));
    const caught=jade && Math.abs(jade.x-g.x)<61;
    if (caught) {
      g.progress++;
      const value=points(120);
      emit('jade',{x:jade.x,y:track,value});
    } else if (danger && g.guard>0) {
      const value=points(225);
      if(g.level===2) {
        sword(g.x,track,g.x<320?-95:95,g.revenge?6:4);
        charge(2);
        if (g.heal) g.hearts=Math.min(5,g.hearts+1);
      }
      g.lock=0;
      emit('parry',{x:g.x,y:track,value});
    } else if (danger) hurt();
    else if (jade) {g.combo=0;emit('miss');}
    else if (g.level===1) {
      const value=points(85);
      emit('dodge',{x:g.x,y:track,value});
    }
    if (g.phase!=='flight') return;
    if (g.level===1 && (donor || g.guard>0)) g.progress++;
    if (g.level<2 && g.progress>=g.goal) end(true);
    else emit('progress');
  }
  function fight() {
    const t=g.age;
    const rate=g.angry?1.42:1.05;
    // Integrate phase continuously so the dragon never teleports at half health.
    if (!g.burst) g.orbit+=rate*step*(g.reduced ? .62:1);
    g.dragonX=320+Math.sin(g.orbit)*174;
    g.dragonY=97+(g.reduced?0:Math.sin(t*2)*19);
    g.aligned=Math.abs(g.x-g.dragonX)<(g.flurry?86:69);
    if (g.aligned && g.nextShot<=0 && !g.burst) {
      g.cast=.34;
      g.nextShot=g.flurry ? .43:.58;
      const side=g.volley++%2===0?1:-1;
      sword(g.x+side*23,track-9,side*54,1);
      if(g.volley%2===0) charge();
      emit('blade');
    }
    for(let i=g.swords.length-1;i>=0;i--) {
      const s=g.swords[i];
      s.age+=step;
      if (s.age<s.life) continue;
      g.swords.splice(i,1);
      if(!s.power) continue;
      g.dragonHit=.23;
      g.score+=s.power*55;
      g.progress=Math.min(g.goal,g.progress+s.power);
      emit('hit',{x:g.dragonX,y:g.dragonY,power:s.power});
      if (g.progress>=g.goal) {end(true);return;}
      if(!g.angry && g.progress>=g.goal/2) {g.angry=true;emit('rage');}
    }
  }
  function update() {
    g.time+=step;
    if (g.phase==='settle') {
      if (g.time>=g.until) {
        if (g.marathon && g.result==='won') {setup(2,g.marathon+1);return;}
        g.phase=g.result;emit(g.phase);
      }
      return;
    }
    if (g.phase!=='flight') return;
    g.age+=step;
    g.zoom=Math.min(1,g.zoom+step*1.1);
    g.distance+=step*(g.reduced?0:g.burst?1.6:3.7+g.level*1.15);
    const casting=g.burst;
    for (const k of ['lock','guard','hurt','cast','invincible','burst','dragonHit','nextShot']) {
      g[k]=Math.max(0,g[k]-step);
    }
    if (casting && !g.burst) emit('released');
    if (g.dir) g.dest=clamp(g.x+g.dir*540*step,51,W-51);
    const change=clamp(g.dest-g.x,-step*810,step*810);
    g.x+=change;
    g.bank=mix(g.bank,change/(step*650),.105);
    if (g.level===2) fight();
    if (g.phase!=='flight' || g.burst) return;
    g.delay-=step;
    if(g.delay<=0) spawn();
    if (g.objects.length) {
      for (const p of g.objects) p.left-=step;
      if (g.objects[0].left<=0) {
        const wave=g.objects.filter(p=>p.left<=0);
        g.objects=g.objects.filter(p=>p.left>0);
        arrive(wave);
      }
    }
  }
  return {g,setup,restart,play,next,endless,steer,guard,ultimate,update};
}
