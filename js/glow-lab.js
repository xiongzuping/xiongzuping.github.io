import {createGame,W,sequence,step} from './glow-physics.js?v=4';
import {createView} from './glow-view.js?v=4';

const text={
  en:{
    name:'Swordflight',lang:'中文',source:'Nature Chemistry · In press · Read and cite',
    stage:['Gather','Thunder','Dragon'],score:'Score',lives:'Health',best:'Best',
    play:'Take flight',aim:'Ride a flying sword and assemble a six-residue peptide.',
    collect:'Steer through ',ring:' rings. Avoid the red flames.',
    trial:'Fly to N–H for a hydrogen shield, or parry the lightning.',
    fight:'Stay under the dragon to fire. Parry red orbs.',
    charged:'Unleash the Dageng Sword Array with Q or the button.',
    guard:'Parry',spell:'Array',cast:'Dageng Sword Array',
    pause:'Pause game',resume:'Resume',paused:'Paused',sound:'Sound effects',
    expand:'Expand game',collapse:'Close expanded view',replay:'Play again',retry:'Retry',
    clear:['Hexapeptide forged','Thunder trial cleared'],
    notes:['Gly–Sar–Gly–Sar–Gly–Sar. In the thunder trial, seek the N–H groups of internal Gly. Sar has N–CH₃.',
      'Keep the dragon above your sword to attack. Parry incoming orbs to charge your sword array.'],
    choose:'Choose a skill to continue.',
    perks:[['Longer parry','Stronger riposte'],['Rapid blades','Healing parry']],
    win:'The dragon yields',nir:'In the materials studied, disrupting hydrogen bonds shifted emission toward the near infrared. The pink light is symbolic.',
    lost:'Your qi is depleted',try:'Steer with ← → or drag. Parry just before impact with Space.',
    pauseNote:'Drag or use ← → to steer. Space parries. Q casts the sword array when charged.',
    instructions:'Enter to fly. Steer with left and right or A and D. Space to parry, Q for the sword array and P to pause. Fantasy mechanics illustrate a peptide model.',
    endless:'Endless',survive:'One heart regenerates between dragons.',over:'Trial complete',restart:'Restart'
  },
  zh:{
    name:'御剑凌霄',lang:'EN',source:'Nature Chemistry 待刊论文与引用信息',
    stage:['凝肽','渡劫','伏龙'],score:'得分',lives:'生命值',best:'最高分',
    play:'御剑启程',aim:'御剑穿云，集齐六个残基，炼成六肽。',
    collect:'左右移动，穿过 ',ring:' 灵环，避开赤焰。',
    trial:'移到 N–H 位点触发氢键护体，或在雷落前格挡。',
    fight:'对准云龙下方自动出剑，格挡赤焰可以反击。',
    charged:'剑阵已成！按 Q 或点「大庚剑阵」。',
    guard:'格挡',spell:'剑阵',cast:'大庚剑阵',
    pause:'暂停游戏',resume:'继续',paused:'已暂停',sound:'游戏音效',
    expand:'放大游戏',collapse:'关闭放大视图',replay:'再战一回',retry:'重试本关',
    clear:['六肽凝成','渡劫成功'],
    notes:['Gly–Sar–Gly–Sar–Gly–Sar。内部 Gly 的酰胺 N–H 可供氢，Sar 的酰胺氮已甲基化。下一关寻找 N–H。',
      '移到云龙下方自动出剑。格挡赤焰可反击，蓄满灵力后发动大庚剑阵。'],
    choose:'选一门功法，进入下一境。',
    perks:[['延长格挡','反击增伤'],['疾风连剑','格挡回血']],
    win:'云龙归伏',nir:'在论文研究的材料中，氢键破坏可使发光向近红外移动。剑阵以粉色光效示意。',
    lost:'灵力耗尽',try:'拖动或按左右方向键移动，攻击即将命中时按空格格挡。',
    pauseNote:'拖动或按左右方向键移动。空格格挡，蓄满灵力按 Q 发动大庚剑阵。',
    instructions:'回车启程。方向键或 A 和 D 移动，空格格挡，Q 释放大庚剑阵，P 暂停。多肽采用示意模型，法术为游戏设定。',
    endless:'无尽试炼',survive:'每伏一龙恢复一点生命，下一轮云龙更强。',over:'试炼结束',restart:'从头开始'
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
  let lang=navigator.language.startsWith('zh')?'zh':'en', paused=false, visible=false, frame=0, last=0, accumulator=0;
  const heldKeys=new Set();
  let pointer=null,lastPaint=0,warning=false,lockSeconds=0;
  let sound=false, audio;
  const best=[0,0];
  const key='swordflight-best-v1';
  const keys=[key,key+'-endless'];
  try { keys.forEach((k,i)=>{best[i]=Number(localStorage.getItem(k))||0;}); } catch { /* Optional. */ }
  const set=(id,v)=>{ if(el(id).textContent!==v) el(id).textContent=v; };
  const describe=(node,v)=>{ node.setAttribute('aria-label',v);node.title=v; };
  const finished=()=>['lost','won','clear'].includes(g.phase);
  const live=()=>!paused && ['aim','flight'].includes(g.phase);
  const cover=el('cover'),play=el('play'),array=el('array');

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
    g.dir=0;
    heldKeys.clear();
  }
  const danger=()=>g.objects.some(o=>o.kind!=='jade' && o.kind!=='donor' && o.left<.46);
  function hints() {
    const c=text[lang];
    lockSeconds=Math.ceil(g.lock*10);
    warning=danger();
    lab.dataset.warning=String(warning);
    let feedback=c.aim;
    if (paused) feedback=c.pauseNote;
    else if(g.phase==='clear') feedback=c.choose;
    else if(finished()) feedback=c.score+' '+g.score+'  ·  '+c.best+' '+best[g.marathon?1:0];
    else if(g.phase==='flight') feedback=!g.level?c.collect+(sequence[g.progress]||'')+c.ring:
      g.level===1?c.trial:g.charge>=4?c.charged:c.fight;
    set('feedback',g.burst && !paused?c.cast+' · '+(lang==='zh'?'近红外伪彩示意':'NIR in false color'):feedback);
    play.hidden=paused || g.phase!=='aim';
    cover.title=lang==='zh'?'空格 · 格挡反击':'Space · Parry';
    array.title=lang==='zh'?'Q · 大庚剑阵':'Q · Dageng Sword Array';
    set('play',c.play);
    cover.hidden=paused || !!g.burst || g.phase!=='flight' || !g.level;
    cover.disabled=!!g.lock;
    set('cover',g.lock?(lockSeconds/10).toFixed(1):c.guard);
    array.hidden=paused || !!g.burst || g.phase!=='flight' || g.level!==2;
    array.disabled=g.charge<4;
    set('array',g.charge<4?c.spell+' '+g.charge+'/4':c.cast);
  }
  function hud() {
    const c=text[lang];
    set('score',c.score+' '+g.score);
    set('streak',g.phase==='aim'?'(Gly–Sar)₃':g.progress+' / '+g.goal);
    const health='♥'.repeat(g.hearts)+'<span>'+'♥'.repeat(5-g.hearts)+'</span>';
    if(el('lives').innerHTML!==health)el('lives').innerHTML=health;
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
    const level=g.marathon?'∞ '+g.marathon:c.stage[g.level];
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
    if(type==='jade') chime([392,440,523,587,659,784][g.progress-1],.54);
    if(type==='ultimate') {
      [147,220,294].forEach(n=>chime(n,1.76,.18,n*1.25));
      chime(1320,.65,1.45,147);
    }
    if(type==='guard') chime(420,.19,0,820);
    if(type==='blade') chime(650,.12,0,225);
    if(type==='dodge' || type==='parry') chime(880,.38);
    if(type==='damage') chime(180,.31,0,65);
    if(type==='launch'||type==='finish'||type==='ultimate') {
      [294,440,587,659,880].forEach((n,i)=>chime(n,.57,i*.089));
    }
    if (g.phase==='flight' && type!=='launch' && type!=='start') {hud();hints();return;}
    const category=g.marathon?1:0;
    if ((finished() || (g.marathon && type==='finish')) && g.score>best[category]) {
      best[category]=g.score;
      try {localStorage.setItem(keys[category],String(g.score));} catch { /* Session only. */ }
    }
    if(['start','finish','defeat'].includes(type))release();
    ui();
  }
  function tick(now) {
    frame=0;
    if(last) accumulator+=Math.min(.085,(now-last)/1000);
    last=now;
    while(accumulator>=step && !finished()) {
      game.update();
      accumulator-=step;
    }
    if(g.phase==='flight' && (danger()!==warning || lockSeconds!==Math.ceil(g.lock*10))) hints();
    if(g.phase!=='aim' || now-lastPaint>55) {view.draw();lastPaint=now;}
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
  function begin() {
    game.play();canvas.focus({preventScroll:true});sync();
  }
  play.addEventListener('click',begin);
  cover.addEventListener('click',()=>{game.guard();canvas.focus({preventScroll:true});});
  array.addEventListener('click',()=>{game.ultimate();canvas.focus({preventScroll:true});});
  function steer(e) {
    const r=canvas.getBoundingClientRect();
    game.steer((e.clientX-r.left)*W/r.width);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!live() || !e.isPrimary || e.button!==0)return;
    const waiting=g.phase==='aim';
    begin();
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    if(!waiting)steer(e);
  });
  canvas.addEventListener('pointermove',e=>{
    if(live() && (pointer===e.pointerId || (pointer===null && e.pointerType==='mouse')))steer(e);
  });
  for(const type of ['pointerup','lostpointercapture','pointercancel']) {
    canvas.addEventListener(type,e=>{if(e.pointerId===pointer)pointer=null;});
  }
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  function axis() {
    g.dir=Number(heldKeys.has('d')||heldKeys.has('arrowright'))-Number(heldKeys.has('a')||heldKeys.has('arrowleft'));
  }
  canvas.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();
    if(k==='p'){e.preventDefault();if(!e.repeat)toggle();return;}
    if(!live() || !['arrowleft','arrowright','a','d','enter',' ','q'].includes(k))return;
    e.preventDefault();if(e.repeat)return;
    if(g.phase==='aim')begin();
    else if(k===' ')game.guard();
    else if(k==='q'||k==='enter')game.ultimate();
    if(['arrowleft','arrowright','a','d'].includes(k)){heldKeys.add(k);axis();}
  });
  canvas.addEventListener('keyup',e=>{heldKeys.delete(e.key.toLowerCase());axis();});
  canvas.addEventListener('blur',release);
  window.addEventListener('blur',release);
  // Reparent the canvas so expanding a run preserves its state.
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
