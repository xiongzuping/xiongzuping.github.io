// World units are for gameplay only. The player and the simulated opponents
// exchange laser tags. The H emblem is a precision target, not an atom model.
export const W=640,H=356,step=1/120,F=H/(2*Math.tan(25*Math.PI/180)),horizon=124;
export const clamp=(v,low,high)=>Math.max(low,Math.min(high,v));
const lanes=[-1,0,1];
const random=(a,b)=>a+Math.random()*(b-a);
const magazine=12;
export function createGame(emit=()=>{}) {
  const g={time:0,launched:0,score:0,phase:'aim',level:0,marathon:0,reduced:false,
    aim:{x:W/2,y:142},enemies:[],playerX:0,hearts:5,shots:0,combo:0,focus:0};
  function spawn(lane,initial=false,boss=false) {
    const depth=boss?3.65:lane===0?4.7:3.64;
    const duration=Math.max(1.55,3.15-.37*g.level-.07*g.marathon);
    const hp=boss?20+Math.min(g.marathon,8):g.level===0?2:3;
    const e={barrier:0,lane,boss,depth,base:lane*depth*.49,seed:random(0,6.28),hp,max:hp,
      born:g.time-(initial?1:0),flash:-10,fire:-10,age:0,hidden:0,attack:0,
      countdown:boss?1.42:duration+(initial?(lane+1)*.86:random(.35,1.05)),duration};
    g.enemies.push(e);
    g.spawned++;
    return e;
  }
  function setup(level=0,marathon=0) {
    if (!level) {g.armor=false;g.rapid=false;g.quick=false;g.long=false;}
    Object.assign(g,{level,marathon,phase:'aim',roundScore:g.score,ammo:magazine,shots:0,
      hits:0,combo:0,focus:0,boost:0,playerX:0,playerY:1.46,move:0,held:false,
      aim:{x:W/2,y:135},cooldown:0,recoil:0,hurt:0,invincible:0,cover:0,lock:0,
      reload:0,kills:0,spawned:0,enemies:[],queue:[],goal:marathon?Math.min(15,7+marathon):[5,7,9][level]});
    g.maxHearts=g.armor?6:5;
    if (marathon<=1) g.hearts=g.maxHearts;
    else g.hearts=Math.min(g.maxHearts,g.hearts+1);
    for (const lane of lanes) spawn(lane,true);
    position();
    emit('start');
  }
  function restart() {g.score=0;setup();}
  function next(choice=0) {
    if (g.phase==='clear') {
      g[(g.level===0?['armor','rapid']:['quick','long'])[choice]]=true;
      setup(g.level+1);
    } else if (g.phase==='lost' && !g.marathon) {
      g.score=g.roundScore;setup(g.level);
    } else restart();
  }
  function endless() {
    if (g.phase!=='won' && !(g.phase==='lost' && g.marathon)) return;
    g.score=0;setup(2,1);
  }
  function aim(x,y) {
    g.aim.x=clamp(x,0,W);
    g.aim.y=clamp(y,0,H);
  }
  function position() {
    for (const e of g.enemies) {
      const phase=e.seed+g.time*(1.15+.18*g.level+.03*Math.min(g.marathon,8));
      const motion=g.reduced?0:g.phase==='aim' ? .18:Math.min(1,.18+1.9*(g.time-g.launched));
      e.walk=motion*Math.abs(Math.cos(phase))*(e.attack>.25 ? .12:1);
      e.z=e.depth+motion*.23*Math.cos(phase*.74);
      e.x=e.base+Math.sin(phase)*motion*(e.boss ? .62:e.lane===0 ? .71:.48);
      if (e.dash) {
        const sign=e.dash*(1-e.barrier/.82);
        e.x+=sign*(g.reduced?1.19:1.08+.58*Math.sin(3*g.time));
      }
      e.scale=F/e.z;
      // Keep each opponent fully targetable even when the player strafes.
      const edge=(W/2-41)/e.scale;
      e.x=clamp(e.x,g.playerX-edge,g.playerX+edge);
      e.drop=Math.max(e.hidden,clamp(1-(g.time-e.born)*4,0,1));
      e.sx=W/2+(e.x-g.playerX)*e.scale;
      e.sy=horizon+(g.playerY-1.33+e.drop*1.18)*e.scale;
    }
  }
  function recharge() {
    if (g.phase!=='flight' || g.ammo===magazine || g.reload || g.boost) return;
    g.reload=g.quick ? .56:.98;
    g.reloadTime=g.reload;
    emit('reload');
  }
  function cover() {
    if (g.phase!=='flight' || g.lock>0) return;
    g.cover=1.12;
    g.lock=3.1;
    recharge();
    emit('cover');
  }
  function finish(won) {
    g.phase='settle';
    g.result=won?(g.level===2?'won':'clear'):'lost';
    if (won) g.score+=g.hearts*75;
    g.until=g.time+(g.reduced ? .18 : .72);
    g.held=false;g.move=0;
    emit(won?'finish':'lostLife');
  }
  function tag(e,critical) {
    g.hits++;
    g.combo++;
    e.hp=Math.max(0,e.hp-(critical?2:1)-(g.boost?1:0));
    e.flash=g.time;
    const points=(critical?100:50)+10*Math.min(10,g.combo-1)+(e.hp?0:e.boss?600:100);
    g.score+=points;
    if (critical && !g.boost && ++g.focus>=3) {
      g.boost=g.long?4.2:2.75;
      g.ammo=magazine;
      g.focus=0;
      emit('boost');
    }
    if (e.boss && !e.dash && e.hp<=e.max/2) {
      e.dash=e.sx<W/2?1:-1;
      e.barrier=.82;
      e.countdown=1.26;
      e.attack=0;
      emit('dash',e);
    }
    if (!e.hp) {
      g.kills++;
      g.enemies.splice(g.enemies.indexOf(e),1);
      const regular=g.goal-(g.level===2?1:0);
      if (g.spawned+g.queue.length<regular) {
        g.queue.push({lane:e.lane,at:g.time+random(.53,.97)});
      }
      if (g.level===2 && g.kills===regular) {
        g.queue.push({lane:0,boss:true,at:g.time+.72});
      }
    } else if (!e.boss && critical) {
      e.countdown+=.46;
    }
    emit('hit',{x:e.sx,y:e.sy,points,critical,down:!e.hp});
    if (g.kills===g.goal) finish(true);
  }
  function shoot() {
    if (g.phase==='aim') {
      g.launched=g.time;
      g.phase='flight';
      emit('launch');
    }
    if (g.phase!=='flight' || g.cooldown>0 || g.cover>0 || g.reload>0) return;
    g.cooldown=g.boost ? .105:g.rapid ? .155:.208;
    g.recoil=1;
    if (!g.boost) g.ammo--;
    g.shots++;
    let best=Infinity, target=null;
    // Pick the nearest exposed suit. Aim assist keeps taps viable on phones.
    for (const e of g.enemies) {
      if (e.drop>.27 || e.barrier) continue;
      const dx=Math.abs(e.sx-g.aim.x),dy=g.aim.y-e.sy;
      const radius=Math.max(g.touch?24:16,e.scale*.168);
      const distance=Math.hypot(dx,dy)/radius;
      const body=dx<Math.max(25,.35*e.scale) && dy>-.57*e.scale && dy<.79*e.scale;
      if ((body || distance<=1.15) && distance<best) {
        best=distance;target=e;
      }
    }
    emit('shot',{...g.aim,boost:g.boost>0});
    if (target) tag(target,best<=1.15);
    else {g.combo=0;emit('miss');}
    if (!g.ammo && g.phase==='flight') recharge();
  }
  function enemyStep(e) {
    if (e.barrier) e.barrier=Math.max(0,e.barrier-step);
    e.countdown-=step;
    if (!e.boss && e.age>0 && e.countdown>1.25) {
      // Duck behind a temporary barrier between volleys.
      e.hidden=g.reduced?0:clamp(Math.min(e.age*6,(.7-e.age)*6),0,1);
    } else e.hidden=0;
    if (e.age>0) e.age+=step;
    const warn=e.boss ? .96:1.32;
    const attack=clamp(1-e.countdown/warn,0,1);
    if (attack>0 && !e.attack) {
      e.lockX=g.playerX;
      emit('warn',e);
    }
    e.attack=attack;
    if (e.countdown>0) return;
    e.fire=g.time;
    e.age=step;
    e.countdown=e.boss?1.65:e.duration+random(.2,.83);
    e.attack=0;
    const blocked=g.cover>0 || Math.abs(g.playerX-e.lockX)>.46 || g.invincible>0;
    if (!blocked) {
      g.hearts--;
      g.hurt=.38;g.invincible=.7;
      g.combo=0;
    }
    emit(blocked?'block':'damage',e);
    if (!g.hearts) finish(false);
  }
  function update() {
    g.time+=step;
    if (g.phase==='settle') {
      if (g.time>=g.until) {
        if (g.marathon && g.result==='won') {setup(2,g.marathon+1);return;}
        g.phase=g.result;
        emit(g.phase);
      }
      return;
    }
    if (g.phase==='aim') {position();return;}
    if (g.phase!=='flight') return;
    const reloading=g.reload,boosted=g.boost,covered=g.cover,locked=g.lock;
    for (const k of ['reload','boost','cooldown','hurt','invincible','cover','lock']) {
      g[k]=Math.max(0,g[k]-step);
    }
    if (reloading && !g.reload) {g.ammo=magazine;emit('loaded');}
    if ((boosted && !g.boost) || (covered && !g.cover) || (locked && !g.lock)) emit('ready');
    g.recoil=Math.max(0,g.recoil-step*6);
    g.playerX=clamp(g.playerX+g.move*step*2,-.65,.65);
    g.playerY=1.46-(g.reduced?0:Math.min(1,g.cover*8,(1.12-g.cover)*8)*.54);
    for (let i=g.queue.length-1;i>=0;i--) {
      const q=g.queue[i];
      if (q.at>g.time) continue;
      g.queue.splice(i,1);
      spawn(q.lane,false,q.boss);
      if (q.boss) emit('boss');
    }
    for (const e of g.enemies) {
      enemyStep(e);
      if (g.phase!=='flight') return;
    }
    position();
    if (g.held) shoot();
  }
  return {g,setup,next,endless,restart,aim,shoot,recharge,cover,update,position};
}
