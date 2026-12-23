import {createGame,W,H,step} from './glow-physics.js?v=3';
import {createView} from './glow-view.js?v=3';

const text={
  en:{
    name:'Photon Arena',lang:'中文',source:'Nature Chemistry · In press · Read and cite',
    level:'Wave',score:'Score',lives:'Health',best:'Best',hit:'Tag',
    aim:'Hold to fire. Hit H three times for an NIR burst.',
    rally:'Drag to aim. Take cover when you see red.',
    burst:'NIR burst! Hold to fire without reloading.',
    warning:'Incoming! Take cover or move with A / D.',
    boss:'Captain! Track the H as the shield drops.',
    cover:'Cover',safe:'Protected',charging:'Wait',
    pause:'Pause game',resume:'Resume',paused:'Paused',sound:'Sound effects',
    expand:'Expand game',collapse:'Close expanded view',replay:'Play again',retry:'Retry wave',
    clear:['Hydrogen bonds','Through-space conjugation'],
    notes:['The H target marks the hydrogen in N–H···O. Replacing it with CH₃ removes that hydrogen bond donor.',
      'In the materials studied, fewer competing hydrogen bonds can favor through-space conjugation.'],
    choose:'Choose one upgrade to continue.',
    perks:[['+1 health','Rapid fire'],['Fast reload','Longer burst']],
    win:'Near-infrared unlocked!',nir:'In this study, emission shifted toward the near infrared. The pink glow is false color.',
    lost:'Shields down',try:'Tap Cover to dodge a volley and reload. H targets take double damage.',
    pauseNote:'Aim for H. Hold to shoot. Use A / D to dodge, Space for cover and R to reload.',
    instructions:'Shoot virtual opponents. Arrow keys aim, E selects a target, hold Enter to fire, A and D move, Space takes cover, R reloads, P pauses. The game is a metaphor, not a simulation.',
    endless:'Endless',survive:'Survive as many waves as you can. Each clear restores one health.',over:'Run complete',
    guide:'Three H hits charge the near-infrared burst.',
    remaining:'Opponents left',restart:'Restart',ready:'Ready'
  },
  zh:{
    name:'光子竞技场',lang:'EN',source:'Nature Chemistry 待刊论文与引用信息',
    level:'关卡',score:'得分',lives:'生命值',best:'最高分',hit:'命中',
    aim:'按住开火，击中三次 H 触发近红外连射。',
    rally:'拖动瞄准，出现红色预警时点「掩护」。',
    burst:'近红外连射！按住开火，暂时无需换弹。',
    warning:'对方即将开火！点「掩护」或用 A / D 横移。',
    boss:'追踪队长，护盾消失时瞄准 H！',
    cover:'掩护',safe:'掩护中',charging:'冷却',
    pause:'暂停游戏',resume:'继续',paused:'已暂停',sound:'游戏音效',
    expand:'放大游戏',collapse:'关闭放大视图',replay:'再玩一局',retry:'重试本关',
    clear:['氢键的供体','空间共轭'],
    notes:['靶心 H 对应 N–H···O 里的氢。用 CH₃ 替换 H 后，这个位点就不再是氢键供体。',
      '在这项研究的材料中，减少竞争性氢键有利于增强空间共轭。'],
    choose:'选择一项强化，进入下一关。',
    perks:[['生命 +1','加快射速'],['快速换弹','延长连射']],
    win:'解锁近红外发光！',nir:'在这项研究中，发光向近红外移动。游戏里的粉色光效是伪彩色示意。',
    lost:'护盾耗尽',try:'点「掩护」躲开齐射并自动换弹，命中 H 有双倍伤害。',
    pauseNote:'按住射击，瞄准 H。A / D 横移，空格掩护，R 换弹。',
    instructions:'与虚拟对手进行激光对战。方向键瞄准，E 切换目标，按住回车射击，A / D 横移，空格掩护，R 换弹，P 暂停。玩法仅为创意示意。',
    endless:'无尽模式',survive:'在无尽挑战中尽量多撑几波，每过一波恢复一点生命。',over:'本次挑战结束',
    guide:'击中三次 H 充满近红外能量。',
    remaining:'剩余对手',restart:'重新开始',ready:'就绪'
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
  const heldKeys=new Set();
  let pointer=null,keyboardTarget=-1,lastPaint=0,warning=false,lockSeconds=0;
  let sound=false, audio;
  const best=[0,0];
  const key='photon-arena-best-v1';
  const keys=[key,key+'-endless'];
  try { keys.forEach((k,i)=>{best[i]=Number(localStorage.getItem(k))||0;}); } catch { /* Optional. */ }
  const set=(id,v)=>{ if(el(id).textContent!==v) el(id).textContent=v; };
  const describe=(node,v)=>{ node.setAttribute('aria-label',v);node.title=v; };
  const finished=()=>['lost','won','clear'].includes(g.phase);
  const live=()=>!paused && ['aim','flight'].includes(g.phase);
  const remaining=()=>g.goal-g.kills;
  const cover=el('cover');

  // Audio starts only after the player explicitly enables it.
  function chime(freq,length=.12,delay=0,end=freq) {
    if (!audio || !sound || document.hidden) return;
    const o=audio.createOscillator(), gain=audio.createGain();
    const when=audio.currentTime+delay;
    o.frequency.setValueAtTime(freq,when);
    o.frequency.exponentialRampToValueAtTime(end,when+length);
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

  function release() {
    pointer=null;
    g.held=false;g.move=0;
    heldKeys.clear();
  }
  function hints() {
    const c=text[lang];
    lockSeconds=Math.ceil(g.lock);
    warning=g.enemies.some(e=>e.attack>0);
    lab.dataset.warning=String(warning);
    let feedback=c.aim;
    if (paused) feedback=c.guide;
    else if (g.phase==='clear') feedback=c.choose;
    else if (finished()) feedback=c.score+' '+g.score+'  ·  '+c.best+' '+best[g.marathon?1:0];
    else if (g.phase==='flight') feedback=warning&&!g.lock?c.warning:g.enemies[0]?.boss?c.boss:g.boost?c.burst:c.rally;
    set('feedback',feedback);
    cover.title=lang==='zh'?'按空格掩护并换弹':'Press Space to dodge and reload';
    cover.hidden=paused || g.phase!=='flight';
    cover.disabled=!!g.lock;
    set('cover',g.cover?c.safe:g.lock?c.charging+' '+Math.ceil(g.lock):c.cover);
  }
  function hud() {
    const c=text[lang];
    set('score',c.score+' '+g.score);
    set('streak',g.kills+' / '+g.goal);
    el('streak').title=c.remaining+' '+remaining();
    const health='♥'.repeat(g.hearts)+'<span>'+'♥'.repeat(g.maxHearts-g.hearts)+'</span>';
    if (el('lives').innerHTML!==health) el('lives').innerHTML=health;
    el('lives').setAttribute('aria-label',c.lives+' '+g.hearts);
  }
  function ui() {
    const c=text[lang],state=paused?'paused':g.phase;
    const entering=card.hidden && (paused || finished());
    lab.dataset.state=state;
    lab.lang=lang==='zh'?'zh-CN':'en';
    canvas.lang=lang;
    set('name',c.name);set('language',c.lang);
    el('language').lang=lang==='zh'?'en':'zh-CN';
    describe(el('source'),c.source);
    const level=g.marathon?'∞ '+g.marathon:c.level+' '+(g.level+1)+'/3';
    set('level',level);
    hud();hints();
    set('keys',c.instructions);
    canvas.setAttribute('aria-label',c.name+' · '+level);
    describe(el('expand'),dialog.open?c.collapse:c.expand);
    el('expand').setAttribute('aria-expanded',String(dialog.open));
    describe(el('sound'),c.sound);
    for (const b of [coverPause,el('pause')]) {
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
      set('next',paused?c.resume:state==='clear'?c.perks[g.level][0]:state==='won' || g.marathon?c.replay:c.retry);
      el('endless').hidden=state==='lost' && !g.marathon;
      set('endless',paused?c.restart:state==='clear'?c.perks[g.level][1]:c.endless);
      set('status',title+' '+note);
      if (entering && lab.contains(document.activeElement)) next.focus({preventScroll:true});
    }
  }
  function event(type,p) {
    view.effect(type,p);
    const c=text[lang];
    if (type==='hit') {
      chime(p.critical?830:460,.11,0,p.critical?1280:630);
      set('status',c.hit+' +'+p.points+' · '+c.remaining+' '+remaining());
    } else if (type==='shot') {chime(p.boost?1150:710,.113,0,108);return;}
    else if (type==='warn') chime(465,.1);
    else if (type==='reload') chime(133,.14);
    else if (type==='loaded') chime(333,.09,0,510);
    else if (type==='boost') chime(430,.42,0,1590);
    else if (type==='damage') chime(219,.24,0,55);
    else if (type==='finish') [523,659,784,1046].forEach((n,i)=>chime(n,.31,i*.09));
    if (g.phase==='flight' && type!=='launch') {hud();hints();return;}
    const category=g.marathon?1:0;
    if ((finished() || (g.marathon && type==='finish')) && g.score>best[category]) {
      best[category]=g.score;
      try {localStorage.setItem(keys[category],String(g.score));} catch { /* Session only. */ }
    }
    if (type==='start' || type==='finish' || type==='lostLife') {release();keyboardTarget=-1;g.aiming=false;}
    ui();
  }
  function tick(now) {
    frame=0;
    if (last) accumulator+=Math.min(.085,(now-last)/1000);
    last=now;
    while (accumulator>=step && !finished()) {
      if (live() && heldKeys.size) {
        const axis=(pos,neg)=>Number(heldKeys.has(pos))-Number(heldKeys.has(neg));
        g.move=axis('d','a');
        game.aim(g.aim.x+axis('arrowright','arrowleft')*step*330,
          g.aim.y+axis('arrowdown','arrowup')*step*330);
      }
      game.update();
      accumulator-=step;
    }
    if (g.phase==='flight' && (warning!==g.enemies.some(e=>e.attack>0) || lockSeconds!==Math.ceil(g.lock))) hints();
    if (g.phase!=='aim' || g.reduced || now-lastPaint>48 || heldKeys.size) {view.draw();lastPaint=now;}
    sync();
  }
  function sync() {
    const running=(visible || dialog.open) && !document.hidden && !paused && !finished()
      && (!g.reduced || g.phase!=='aim' || heldKeys.size);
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
    if (finished() || g.phase==='settle') return;
    release();
    paused=!paused;
    redraw();
    if (!paused) canvas.focus({preventScroll:true});
  }
  for (const b of [coverPause,el('pause')]) b.addEventListener('click',toggle);
  for (const [i,button] of [next,el('endless')].entries()) {
    button.addEventListener('click',()=>{
      if (paused && !i) {toggle();return;}
      keyboardTarget=-1;
      if (paused) {paused=false;game.restart();}
      else if (i && g.phase!=='clear') game.endless();
      else game.next(i);
      redraw();canvas.focus({preventScroll:true});
    });
  }
  el('language').addEventListener('click',()=>{
    lang=lang==='en'?'zh':'en';
    redraw();
  });
  cover.addEventListener('click',()=>{
    game.cover();
    canvas.focus({preventScroll:true});
  });
  function aimAt(e) {
    const r=canvas.getBoundingClientRect();
    g.aiming=true;
    g.touch=e.pointerType==='touch';
    game.aim((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height);
    if (g.reduced && g.phase==='aim' && !frame) frame=requestAnimationFrame(tick);
  }
  canvas.addEventListener('pointerdown',e=>{
    if (!live() || !e.isPrimary || e.button!==0) return;
    canvas.focus({preventScroll:true});
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    aimAt(e);
    g.held=true;
    game.shoot();
    view.draw();sync();
  });
  canvas.addEventListener('pointermove',e=>{
    if (live() && (pointer===e.pointerId || (!pointer && e.pointerType==='mouse'))) aimAt(e);
  });
  for (const type of ['pointerup','lostpointercapture','pointercancel']) {
    canvas.addEventListener(type,e=>{
      if (e.pointerId===pointer) {g.held=false;pointer=null;}
    });
  }
  canvas.addEventListener('pointerleave',()=>{
    if (g.phase==='aim') {g.aiming=false;view.draw();}
  });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();
    if (k==='p') {e.preventDefault();if(!e.repeat)toggle();return;}
    if (!live() || !['arrowleft','arrowright','arrowup','arrowdown','a','d','enter',' ','r','e'].includes(k)) return;
    e.preventDefault();
    if (e.repeat) return;
    g.aiming=true;
    if (k==='enter') {g.held=true;game.shoot();}
    else if (k===' ') game.cover();
    else if (k==='r') game.recharge();
    else if (k==='e') {
      const targets=g.enemies.filter(t=>t.drop<=.27);
      if (!targets.length) return;
      keyboardTarget=(keyboardTarget+1)%targets.length;
      const p=targets[keyboardTarget];
      game.aim(p.sx,p.sy);
    } else {
      heldKeys.add(k);
      const nudge={arrowleft:[-6,0],arrowright:[6,0],arrowup:[0,-6],arrowdown:[0,6]}[k];
      if (nudge) game.aim(g.aim.x+nudge[0],g.aim.y+nudge[1]);
    }
    view.draw();sync();
  });
  canvas.addEventListener('keyup',e=>{
    const k=e.key.toLowerCase();
    heldKeys.delete(k);
    if (k==='enter') g.held=false;
    if (k==='a' || k==='d') g.move=0;
  });
  canvas.addEventListener('blur',release);
  window.addEventListener('blur',release);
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
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) release();
    sync();
  });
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
    if (!visible && !dialog.open) release();
    sync();
  }).observe(canvas);
}
start();
