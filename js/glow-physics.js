// Game units, not distances, energies or wavelengths. The dotted guide and
// the shots share one fixed-step collision model. Only H sites are targets.
export const W=640, H=356, origin={x:320,y:311};
export const step=1/120;
const speed=590, radius=13, rail=12+radius;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const layouts=[
  [[137,82,16,1],[320,166,0,0],[486,87,14,1.1]],
  [[136,80,26,1.15],[472,83,28,1.5],[185,180,48,1.7],[441,181,48,1.6]],
  [[103,79,12,1.7],[305,87,26,2],[501,76,13,1.6],[184,176,46,2.05],[432,180,50,2.22]]
];

export function createGame(emit) {
  const g={marathon:0,reduced:false,time:0,score:0,level:0,streak:0,triple:false,
    balls:[],targets:[],bumpers:[],roundScore:0,phase:'aim',lives:3,angle:0};

  function position() {
    for (const p of [...g.targets,...g.bumpers]) {
      if (p.hit) continue;
      const a=g.time*p.rate+p.phase;
      p.x=p.cx+(g.reduced?0:p.range*Math.sin(a));
      p.y=p.cy+(g.reduced?0:p.lift*Math.cos(a*.87));
      p.tilt=p.base+(g.reduced?0:.1*Math.cos(a));
    }
  }
  function setup(level,marathon=0) {
    g.marathon=marathon;
    g.level=level;
    g.roundScore=g.score;
    g.targets=layouts[level].map(([cx,cy,range,rate],i)=>({
      cx,cy,range,rate,lift:range?5:0,phase:i*1.72,hit:false,
      base:(i%2===0?-.14:.12)
    }));
    const pads=level===0?[]:level===1?[[320,225,22,35]]:[[214,249,18,52],[426,247,18,52]];
    g.bumpers=pads.map(([cx,cy,r,range],i)=>({
      cx,cy,r,range,lift:6,rate:1.8,phase:i*Math.PI+.75,base:0,flash:-10
    }));
    // The optional survival run has one shared set of lives. Keep the lanes
    // separate, but vary phase, speed, height and obstacles on each rack.
    if (marathon) {
      const pace=Math.min(1.85,1+.075*marathon);
      for (const p of g.targets) {
        p.cy+=Math.random()*12-6;
        p.cx+=Math.random()*14-7;
        p.rate*=pace*(.9+.2*Math.random());
        p.phase=Math.random()*2*Math.PI;
      }
      if(Math.random()<.5) g.bumpers.splice(0,2,
        {cx:320,cy:232,range:124,lift:8,r:22,phase:0,base:0,rate:1.55,flash:-10});
      for(const pad of g.bumpers) {
        pad.cx+=Math.random()*28-14;
        pad.phase=Math.random()*2*Math.PI;
        pad.rate*=pace;
      }
    }
    if (marathon<=1) g.lives=3;
    g.balls=[];
    g.phase='aim';
    g.angle=0;
    if (marathon<=1) {g.triple=false;g.streak=0;}
    g.hits=0;
    g.hint=g.triple?'triple':marathon?'survive':'aim';
    position();
    if (level) aim(g.targets[0].x,g.targets[0].y);
    emit('start');
  }
  function next() {
    if (g.marathon || g.phase==='won') {
      g.score=0;
      setup(0);
    } else if (g.phase==='lost') {
      g.score=g.roundScore;
      setup(g.level);
    } else if (g.phase==='clear') setup(g.level+1);
  }
  function aim(x,y,snap=0) {
    if (g.phase!=='aim') return;
    // A tap inside the atom's touch area aims through its current center.
    const lock=g.targets.find(p=>!p.hit && Math.hypot(p.x-x,p.y-y)<snap);
    g.angle=clamp(Math.atan2((lock?.x??x)-origin.x,Math.max(9,origin.y-(lock?.y??y))),-1.37,1.37);
  }
  function ball(angle) {
    const a=clamp(angle,-1.44,1.44);
    return {...origin,vx:Math.sin(a)*speed,vy:-Math.cos(a)*speed,age:0,bank:0,trail:[]};
  }
  function shoot() {
    if (g.phase!=='aim') return;
    g.phase='flight';
    g.hits=0;
    const offsets=g.triple?[-.32,0,.32]:[0];
    g.balls=offsets.map(offset=>ball(g.angle+offset));
    g.triple=false;
    emit('launch');
  }

  function advance(b,guide=false) {
    b.age+=step;
    b.x+=b.vx*step;
    b.y+=b.vy*step;
    let bounce=false;
    if ((b.x<rail && b.vx<0) || (b.x>W-rail && b.vx>0)) {
      b.x=clamp(b.x,rail,W-rail);
      b.vx*=-1;
      bounce=true;
    }
    if (b.y<rail && b.vy<0) {
      b.y=rail;
      b.vy*=-1;
      bounce=true;
    }
    for (const pad of g.bumpers) {
      const dx=b.x-pad.x,dy=b.y-pad.y;
      const d=Math.hypot(dx,dy);
      const limit=pad.r+radius;
      if (d>=limit || !d) continue;
      const nx=dx/d,ny=dy/d;
      const inward=b.vx*nx+b.vy*ny;
      if (inward>=0) continue;
      b.x=pad.x+nx*limit;
      b.y=pad.y+ny*limit;
      b.vx-=2*inward*nx;
      b.vy-=2*inward*ny;
      bounce=true;
      if (!guide) pad.flash=g.time;
    }
    if (bounce) {
      b.bank++;
      if (!guide) emit('bounce',b);
    }
    const hit=g.targets.find(p=>!p.hit && (b.x-p.x)**2+(b.y-p.y)**2<=31**2);
    if (hit) {
      if (!guide) {
        hit.hit=true;
        hit.when=g.time;
        g.hits++;
        g.streak++;
        const points=100*Math.min(g.streak,5)+75*b.bank;
        g.score+=points;
        emit('hit',{...hit,points,bank:b.bank});
      }
      return false;
    }
    return b.y<H+radius && b.age<1.9 && b.bank<6;
  }

  // Preview one reflection. A moving site can still leave the path.
  function guide() {
    const b=ball(g.angle), path=[{...origin}];
    for(let i=0;i<122;i++) {
      const prev=b.bank;
      const alive=advance(b,true);
      if (i%4===0 || !alive || prev!==b.bank) path.push({x:b.x,y:b.y});
      if (!alive || b.bank>1 || b.y>H-7) break;
    }
    return path;
  }
  function update() {
    g.time+=step;
    if (g.phase==='settle') {
      if (g.time>=g.until) {
        if (g.marathon && g.result==='won') {
          setup(2,g.marathon+1);
          return;
        }
        g.phase=g.result;
        emit(g.phase);
      }
      return;
    }
    if (g.phase!=='flight' && g.phase!=='aim') return;
    position();
    if (g.phase!=='flight') return;
    g.balls=g.balls.filter(b=>{
      b.trail.push({x:b.x,y:b.y});
      if (b.trail.length>17) b.trail.shift();
      return advance(b);
    });
    const clear=g.targets.every(p=>p.hit);
    if (!clear && g.balls.length) return;
    g.balls=[];
    if (!g.hits) g.lives--;
    if (g.hits) g.triple=Math.floor(g.streak/2)>Math.floor((g.streak-g.hits)/2);
    if (clear || g.lives===0) {
      g.phase='settle';
      g.result=!clear?'lost':g.level===layouts.length-1?'won':'clear';
      g.until=g.time+(g.reduced ? .22 : .85);
      if (clear) g.score+=g.lives*50;
      emit(clear?'finish':'miss');
      return;
    }
    if (!g.hits) {
      g.streak=0;
      g.hint='miss';
      emit('miss');
    } else {
      g.hint=g.triple?'triple':'combo';
    }
    g.phase='aim';
    emit('ready');
  }
  function endless() {
    if (g.phase!=='won' && !(g.marathon && g.phase==='lost')) return;
    g.score=0;
    setup(2,1);
  }
  return {g,setup,next,endless,aim,shoot,guide,update,position};
}
