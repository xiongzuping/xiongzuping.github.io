import { createGame, W, H, step } from './glow-physics.js?v=2';
import { createView } from './glow-view.js?v=2';

const text={
  en:{
    name:'Peptide Pinball',lang:'中文',source:'Nature Chemistry · In press · Read and cite',
    level:'Wave',score:'Score',lives:'Misses left',best:'Best',hit:'Hit',bank:'Bank shot',
    aim:['Tap H to launch CH₃. Two hits in a row unlock a triple shot.',
      'Bounce off the gold bumper or the walls for extra points.',
      'Time your shot between the bumpers. Bank shots earn a bonus.'],
    combo:'Hit another H for a triple shot!',triple:'Triple shot ready! Aim between two targets.',
    miss:'Try again. Drag to aim, then release to shoot.',
    pause:'Pause game', resume:'Resume game',paused:'Paused',sound:'Sound effects',
    expand:'Expand game',collapse:'Close expanded view',next:'Next wave',replay:'Play again',retry:'Retry wave',
    clear:['Hydrogen bond broken','Through-space interactions'],
    notes:['Replacing H with CH₃ removes that N–H donor. The dashed hydrogen bond disappears.',
      'In the materials studied, fewer competing hydrogen bonds can favor through-space conjugation.'],
    win:'Near-infrared unlocked!',nir:'In this study, emission shifted toward the near infrared. The glow uses false color. Your score measures skill.',
    lost:'Out of shots',try:'Follow the dotted guide. Three misses end a wave, even when you launch three balls at once.',
    pauseNote:'Take your time. Your streak is safe.',
    instructions:'Use left and right to aim, up or down to select an H, and Space or Enter to shoot. P pauses. The diagram shows amide fragments. Shots and rebounds are game mechanics.',
    endless:'Endless',survive:'Three lives for the whole run. Each wave gets faster!',over:'Run complete',
    armed:'Target',guide:'Aim at H to replace it with CH₃. The dashed line marks a hydrogen bond.',
    tripleShort:'Triple',remaining:'Sites left'
  },
  zh:{
    name:'多肽弹球',lang:'EN',source:'Nature Chemistry 待刊论文与引用信息',
    level:'关卡',score:'得分',lives:'剩余失误次数',best:'最高分',hit:'命中',bank:'反弹命中',
    aim:['瞄准 H 发射 CH₃，连中两次解锁三连发。','借金色挡板或侧壁反弹命中，获得额外分数。','看准挡板的空隙出手，试试反弹连击！'],
    combo:'再命中一个 H，就能解锁三连发！',triple:'三连发已就绪，瞄准两靶之间试试！',
    miss:'拖动瞄准，松开发射。虚线会提示反弹路线。',
    pause:'暂停游戏',resume:'继续游戏',paused:'已暂停',sound:'游戏音效',
    expand:'放大游戏',collapse:'关闭放大视图',next:'下一关',replay:'再玩一局',retry:'重试本关',
    clear:['成功阻断氢键','空间共轭'],
    notes:['用 CH₃ 替换 H 后，这个位点不再是 N–H 供体，表示氢键的虚线随之消失。',
      '在这项研究的材料中，减少竞争性氢键有利于增强空间共轭。'],
    win:'解锁近红外发光！',nir:'这项研究中，发光向近红外移动。画面用伪彩色示意，分数只代表游戏成绩。',
    lost:'弹球用完了',try:'拖动观察虚线轨迹。三连发全部落空，也只算一次失误。',
    pauseNote:'休息一下，连击还在。',
    instructions:'左右方向键瞄准，上下键选择 H，空格或回车发射，P 暂停。酰胺片段为示意图，发射和反弹为游戏规则。',
    endless:'无尽模式',survive:'无尽挑战共三次失误机会，靶位会变，速度也会加快。',over:'本次挑战结束',
    armed:'选中靶位',guide:'瞄准 H，用 CH₃ 替换它。虚线表示氢键。',tripleShort:'三连发',remaining:'剩余靶位'
  }
};

function start() {
  const el=id=>document.getElementById('glow-'+id);
  const lab=el('lab'), canvas=el('canvas'), card=el('card'), next=el('next');
  const dialog=document.getElementById('pin-dialog'), slot=document.getElementById('game-slot');
  const coverPause=document.getElementById('cover-motion');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const game=createGame(event), {g}=game;
  const view=createView(canvas,game);
  if (!view) return;
  let lang='en', paused=false, visible=false, frame=0, last=0, accumulator=0;
  let pointer=null, keyboardTarget=-1;
  let sound=false, audio;
  const best=[0,0];
  const key='peptide-pinball-best-v1';
  const keys=[key,key+'-endless'];
  try { keys.forEach((k,i)=>{best[i]=Number(localStorage.getItem(k))||0;}); } catch { /* Optional. */ }
  const set=(id,v)=>{ if(el(id).textContent!==v) el(id).textContent=v; };
  const describe=(node,v)=>{ node.setAttribute('aria-label',v);node.title=v; };
  const finished=()=>['lost','won','clear'].includes(g.phase);
  const ready=()=>g.phase==='aim' && !paused;
  const remaining=()=>g.targets.filter(p=>!p.hit);

  // Audio starts only after the player explicitly enables it.
  function chime(freq,length=.12,delay=0) {
    if (!audio || !sound || document.hidden) return;
    const o=audio.createOscillator(), gain=audio.createGain();
    const when=audio.currentTime+delay;
    o.frequency.value=freq;
    gain.gain.setValueAtTime(.0001,when);
    gain.gain.exponentialRampToValueAtTime(.053,when+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,when+length);
    o.connect(gain);gain.connect(audio.destination);
    o.start(when);o.stop(when+length+.02);
  }
  el('sound').addEventListener('click',()=>{
    if (!audio) audio=new AudioContext();
    sound=!sound;
    if (sound) { audio.resume().catch(()=>{});chime(660); }
    el('sound').setAttribute('aria-pressed',String(sound));
  });
  el('sound').hidden=!('AudioContext' in window);

  function ui() {
    const c=text[lang];
    const state=paused?'paused':g.phase;
    const entering=card.hidden && (paused || finished());
    lab.dataset.state=state;
    lab.lang=lang==='zh'?'zh-CN':'en';
    set('name',c.name);set('language',c.lang);
    el('language').lang=lang==='zh'?'en':'zh-CN';
    describe(el('source'),c.source);
    const level=g.marathon?'∞ '+g.marathon:c.level+' '+(g.level+1)+'/3';
    set('level',level);
    set('score',c.score+' '+g.score);
    set('streak',g.triple && g.phase==='aim'?c.tripleShort:g.streak>1?'⚡ '+g.streak:'');
    el('lives').innerHTML='♥'.repeat(g.lives)+'<span>'+'♥'.repeat(3-g.lives)+'</span>';
    el('lives').setAttribute('aria-label',c.lives+' '+g.lives);
    let feedback=g.hint==='aim'?c.aim[g.level]:c[g.hint];
    if (finished()) feedback=c.score+' '+g.score+'  ·  '+c.best+' '+best[g.marathon?1:0];
    set('feedback',paused?c.guide:feedback);
    set('keys',c.instructions);
    canvas.setAttribute('aria-label',c.name+' · '+level+' · '+c.remaining+' '+remaining().length);
    describe(el('expand'),dialog.open?c.collapse:c.expand);
    el('expand').setAttribute('aria-expanded',String(dialog.open));
    describe(el('sound'),c.sound);
    for(const b of [coverPause,el('pause')]) {
      b.classList.toggle('paused',paused);
      describe(b,paused?c.resume:c.pause);
      b.disabled=finished();
    }
    el('pause').hidden=!dialog.open;
    coverPause.hidden=dialog.open;
    card.hidden=!paused && !finished();
    if (!card.hidden) {
      const title=paused?c.paused:state==='won'?c.win:state==='lost'?(g.marathon?c.over:c.lost):c.clear[g.level];
      const note=paused?c.pauseNote:state==='won'?c.nir:state==='lost'?(g.marathon?c.survive:c.try):c.notes[g.level];
      set('title',title);set('note',note);
      set('next',paused?c.resume:state==='won' || g.marathon?c.replay:state==='lost'?c.retry:c.next);
      el('endless').hidden=paused || (!g.marathon && state!=='won');
      set('endless',c.endless);
      set('status',title+' '+note);
      if (entering && lab.contains(document.activeElement)) next.focus({preventScroll:true});
    }
  }
  function event(type,p) {
    view.effect(type,p);
    const c=text[lang];
    if (type==='hit') {
      chime(392*2**(Math.min(12,2*g.streak)/12),.23);
      set('status',(p.bank?c.bank:c.hit)+' +'+p.points+' · '+c.remaining+' '+remaining().length);
    } else if (type==='bounce') {chime(330,.08);return;}
    else if (type==='launch') chime(247,.09);
    else if (type==='miss') chime(146,.23);
    else if (type==='finish') {
      [523,659,784,1046].forEach((n,i)=>chime(n,.31,i*.09));
    } else if (type==='ready') {
      if (!g.hits) set('status',c.miss+' '+c.lives+' '+g.lives);
      if (g.triple) set('status',c.triple);
    }
    const category=g.marathon?1:0;
    if ((finished() || (g.marathon && type==='finish')) && g.score>best[category]) {
      best[category]=g.score;
      try { localStorage.setItem(keys[category],String(g.score)); } catch { /* Keep session best. */ }
    }
    ui();
  }

  // Fixed time steps avoid frame-rate dependent collisions. Hidden tabs
  // and off-screen games stop entirely and never catch up on return.
  function tick(now) {
    frame=0;
    if (last) accumulator+=Math.min(.065,(now-last)/1000);
    last=now;
    while (accumulator>=step && !finished()) {
      game.update();
      accumulator-=step;
    }
    view.draw();
    sync();
  }
  function sync() {
    const running=(visible || dialog.open) && !document.hidden && !paused && !finished()
      && (!g.reduced || g.phase!=='aim');
    if (running && !frame) frame=requestAnimationFrame(tick);
    if (!running) {
      cancelAnimationFrame(frame);
      frame=last=accumulator=0;
    }
    const playback=paused?'paused':running?'playing':'idle';
    if (canvas.dataset.playback!==playback) canvas.dataset.playback=playback;
  }
  function redraw() {ui();view.draw();sync();}
  function resize() {view.resize();view.draw();}
  function toggle() {
    if (finished()) return;
    pointer=null;
    paused=!paused;
    redraw();
    if (!paused) canvas.focus({preventScroll:true});
  }
  for (const b of [coverPause,el('pause')]) b.addEventListener('click',toggle);
  el('endless').addEventListener('click',()=>{
    keyboardTarget=-1;
    game.endless();
    redraw();
    canvas.focus({preventScroll:true});
  });
  next.addEventListener('click',()=>{
    if (paused) {toggle();return;}
    keyboardTarget=-1;
    game.next();
    redraw();
    canvas.focus({preventScroll:true});
  });
  el('language').addEventListener('click',()=>{
    lang=lang==='en'?'zh':'en';
    redraw();
  });

  function aimAt(e) {
    const r=canvas.getBoundingClientRect();
    const x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
    game.aim(x,y,Math.max(26,22*W/r.width));
    if (g.reduced) view.draw();
  }
  function fire() {
    keyboardTarget=-1;
    game.shoot();
    view.draw();
    sync();
  }
  canvas.addEventListener('pointerdown',e=>{
    if (!ready() || !e.isPrimary || e.button!==0) return;
    canvas.focus({preventScroll:true});
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    aimAt(e);
  });
  canvas.addEventListener('pointermove',e=>{
    if (ready() && (pointer===e.pointerId || (pointer===null && e.pointerType==='mouse'))) aimAt(e);
  });
  canvas.addEventListener('pointerup',e=>{
    if (pointer!==e.pointerId || !ready()) return;
    pointer=null;
    aimAt(e);fire();
  });
  canvas.addEventListener('lostpointercapture',()=>{pointer=null;});
  canvas.addEventListener('pointercancel',()=>{pointer=null;});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('keydown',e=>{
    if (e.key.toLowerCase()==='p') {e.preventDefault();if(!e.repeat)toggle();return;}
    if (!ready() || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(e.key)) return;
    e.preventDefault();
    if (e.key==='Enter'||e.key===' ') {if(!e.repeat)fire();return;}
    if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
      g.angle=Math.max(-1.37,Math.min(1.37,g.angle+(e.key==='ArrowLeft'?-1:1)*.039));
      keyboardTarget=-1;
    } else {
      const live=remaining();
      keyboardTarget=keyboardTarget<0?0:(keyboardTarget+(e.key==='ArrowDown'?1:-1)+live.length)%live.length;
      const p=live[keyboardTarget];
      game.aim(p.x,p.y);
      set('status',text[lang].armed+' '+(keyboardTarget+1)+' / '+live.length);
    }
    view.draw();
  });

  // Move the same canvas into a modal so the shot and score survive a resize.
  function collapse() {
    if (!dialog.open) return;
    dialog.close();
    slot.append(lab);
    slot.style.removeProperty('height');
    resize();redraw();
    el('expand').focus({preventScroll:true});
  }
  el('expand').addEventListener('click',()=>{
    if (dialog.open) {collapse();return;}
    slot.style.height=slot.offsetHeight+'px';
    dialog.append(lab);
    dialog.showModal();
    resize();redraw();
    (card.hidden?canvas:next).focus({preventScroll:true});
  });
  dialog.addEventListener('cancel',e=>{e.preventDefault();collapse();});
  el('source').addEventListener('click',collapse);
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',()=>{
    g.reduced=motion.matches;
    game.position();
    redraw();
  });
  g.reduced=motion.matches;
  lab.hidden=false;
  document.getElementById('home').classList.add('has-glow');
  game.setup(0);
  resize();
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    sync();
  }).observe(canvas);
}
start();
