import { createView } from './glow-view.js?v=1';

// A qualitative puzzle inspired by the study linked in the publication list.
// These capped amide fragments illustrate an N–H donor and a carbonyl acceptor.
// The dial positions are game controls, never molecular or spectroscopic data.
const copy = {
  en: {
    title:'Peptide glow', language:'中文', source:'Nature Chemistry paper in press. Open the citation.',
    questions:['Build a hydrogen bond', 'Block the hydrogen bond', 'Where does the emission shift?'],
    hints:[
      'Rotate the right fragment to place O in the dotted circle.',
      'Drag CH₃ onto the highlighted H, or tap that H to replace it.',
      'Fewer competing H-bonds favored through-space conjugation. Where would you look for the signal?'
    ],
    answers:[
      'N–H donates a hydrogen bond to the carbonyl oxygen. Follow the dashed line.',
      'N-methylation removes this N–H donor. Nearby groups can now pack differently.',
      'In these materials, stronger through-space conjugation can shift emission into the near infrared.'
    ],
    wrong:[
      'Move O into the dotted circle, then try again.',
      'Replace the H attached to the left nitrogen. Keep the backbone intact.',
      'Look beyond visible red. Move the detector toward longer wavelengths.'
    ],
    results:['H-bond formed','Donor blocked','Near-infrared'],
    guide:'Amide schematic · R = rest of chain',
    detector:'Near-infrared shown in false color',
    ring:'Aligned · Try forming the bond', picked:'Tap the H on the left N–H group.',
    label:'Two amide fragments. Blue N is nitrogen, coral O is oxygen, and H is hydrogen.',
    changed:'The left amide nitrogen now carries a methyl group in place of hydrogen.',
    controls:['Bond','Hint','Scan'], next:'Next →', replay:'Replay',
    rotation:'Rotate the right fragment', spectrum:'Detector region', site:'Replace atom',
    regions:['Blue','Green','Red','NIR'], pause:'Pause animation', play:'Play animation',
    token:'Methyl group. Select, then tap the left N–H hydrogen.', turn:'Rotation', left:'left', right:'right'
  },
  zh: {
    title:'多肽追光', language:'EN', source:'查看 Nature Chemistry 待刊论文与引用信息',
    questions:['让两个片段形成氢键','如何阻断这条氢键？','发光会移向哪个波段？'],
    hints:[
      '转动右侧片段，让羰基氧 O 对准左侧的 N–H。',
      '把 CH₃ 拖到高亮的氢原子 H 上，或直接点它进行替换。',
      '在这项研究中，减少竞争性氢键有利于空间共轭。移动探测器，寻找新的发光波段。'
    ],
    answers:[
      '左侧 N–H 是供体，右侧羰基氧是受体。虚线表示两者之间的氢键。',
      'N-甲基化使这个位点失去供氢能力，邻近基团的堆积方式也可能改变。',
      '找到近红外信号了！在这类材料中，空间共轭增强可使发光向更长波长移动。'
    ],
    wrong:[
      '把右侧的 O 移进虚线圆圈，再试一次。',
      '替换左侧 N–H 上的 H，保留主链。',
      '试着把探测器移向更长波长，越过可见红光。'
    ],
    results:['已形成氢键','已阻断供体','近红外发光'],
    guide:'酰胺片段示意 · R 代表其余链段',
    detector:'探测器示意 · 近红外以伪彩色显示',
    ring:'已对准，试着形成氢键', picked:'点击左侧 N–H 上的 H。',
    label:'两个酰胺片段。蓝色 N 为氮，珊瑚色 O 为氧，H 为氢。', changed:'左侧的酰胺氮连着甲基，原来的氢已被替换。',
    controls:['形成氢键','提示','探测'], next:'下一关 →', replay:'再玩一次',
    rotation:'转动右侧片段', spectrum:'探测波段', site:'替换原子',
    regions:['蓝光','绿光','红光','近红外'], pause:'暂停动画', play:'播放动画',
    token:'选择甲基后，点击左侧 N–H 的氢原子。', turn:'转动', left:'左侧', right:'右侧'
  }
};

function start() {
  const byId = id => document.getElementById('glow-'+id);
  const lab=byId('lab'), canvas=byId('canvas'), sites=byId('sites');
  const view=createView(canvas,sites);
  if (!view) return;
  const action=byId('action'), range=byId('range'), methyl=byId('methyl');
  const pause=document.getElementById('cover-motion');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reduced.matches, visible=false, frame, clock=0, last=0, flash=-5;
  let lang='en';
  const state={stage:0,solved:false,tilt:15,scan:8,notice:''};
  Object.defineProperties(state,{
    aligned:{get:()=>Math.abs(state.tilt-62)<=9},
    methylated:{get:()=>state.stage===2 || (state.stage===1 && state.solved)},
    bonded:{get:()=>state.stage===0 ? state.solved : state.stage===1 && !state.solved}
  });
  const region=()=>state.scan<27?0:state.scan<54?1:state.scan<76?2:3;
  const text=(id,value)=>{const el=byId(id);if (el.textContent!==value) el.textContent=value;};

  function draw() {
    view.draw(state,clock,paused?10:clock-flash);
  }
  function tick(now) {
    frame=requestAnimationFrame(tick);
    if (last && now-last<1000/30) return;
    if (last) clock+=Math.min(.08,(now-last)/1000);
    last=now;
    draw();
  }
  function playback() {
    const run=visible && !paused && !document.hidden;
    if (run && !frame) {
      last=0;
      frame=requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame=0;
    }
    pause.classList.toggle('paused',paused);
    pause.title=paused?copy[lang].play:copy[lang].pause;
    pause.setAttribute('aria-label',pause.title);
    canvas.dataset.playback=run?'playing':paused?'paused':'idle';
    draw();
  }

  function show() {
    const {stage,solved,notice}=state, c=copy[lang];
    lab.lang=lang==='zh'?'zh-CN':'en';
    lab.dataset.round=String(stage+1);
    lab.toggleAttribute('data-solved',solved);
    text('name',c.title);
    text('language',c.language);
    byId('language').lang=lang==='zh'?'en':'zh-CN';
    byId('source').setAttribute('aria-label',c.source);
    byId('source').title=c.source;
    text('progress',(stage+1)+' / 3');
    text('question',solved && stage===2 ? (lang==='en'?'Near-infrared unlocked!':'解锁近红外发光！') : c.questions[stage]);
    text('formula',stage===2 ? c.regions[region()]+' · '+c.detector : c.guide);
    canvas.setAttribute('aria-label',state.methylated?c.changed:c.label);
    byId('dial').hidden=solved || stage===1;
    sites.hidden=methyl.hidden=solved || stage!==1;
    sites.classList.toggle('hint',notice==='picked');
    methyl.setAttribute('aria-label',c.token);
    for (const site of sites.children) {
      const id=site.dataset.atom;
      const side=id.endsWith('2')?c.right:c.left;
      site.setAttribute('aria-label',c.site+' '+side+' '+id[0]);
    }
    byId('result').hidden=!solved;
    text('result',c.results[stage]);
    text('action',solved?(stage===2?c.replay:c.next):c.controls[stage]);
    text('low',stage===0?'↶':c.regions[0]);
    text('high',stage===0?'↷':c.regions[3]);
    range.value=stage===0?state.tilt:state.scan;
    range.setAttribute('aria-label',stage===0?c.rotation:c.spectrum);
    range.setAttribute('aria-valuetext',stage===0?(state.aligned?c.ring:c.turn+' '+state.tilt+'%'):c.regions[region()]);
    const message = solved ? c.answers[stage] : notice==='wrong' ? c.wrong[stage]
      : notice==='picked' ? c.picked : stage===0 && state.aligned ? c.ring : c.hints[stage];
    text('feedback',message);
    view.layout(state);
    draw();
  }

  function attempt(success) {
    state.solved=success;
    state.notice=success?'':'wrong';
    if (success) {
      flash=clock;
      if (state.stage===0) state.tilt=62;
    }
    const wasSite=sites.contains(document.activeElement) || document.activeElement===methyl;
    show();
    if (success && wasSite) action.focus({preventScroll:true});
  }
  function hint() {
    state.notice='picked';
    show();
    sites.firstElementChild.focus({preventScroll:true});
  }
  action.addEventListener('click',()=>{
    if (state.solved) {
      state.stage=(state.stage+1)%3;
      state.solved=false;
      state.notice='';
      if (state.stage===0) {state.tilt=15;state.scan=8;}
      show();
      byId('question').focus({preventScroll:true});
    } else if (state.stage===1) hint();
    else attempt(state.stage===0?state.aligned:region()===3);
  });
  byId('language').addEventListener('click',()=>{
    lang=lang==='en'?'zh':'en';
    show();
    playback();
  });
  range.addEventListener('input',()=>{
    if (state.stage===0) state.tilt=range.valueAsNumber;
    else state.scan=range.valueAsNumber;
    state.notice='';
    show();
  });

  // Drag the right-hand amide vertically, or use the keyboard-accessible slider.
  let rotation;
  canvas.addEventListener('pointerdown',e=>{
    if (state.stage!==0 || state.solved || !e.isPrimary || e.button!==0) return;
    rotation={y:e.clientY,start:state.tilt};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if (!rotation || !canvas.hasPointerCapture(e.pointerId)) return;
    const change=(rotation.y-e.clientY)*165/canvas.clientHeight;
    state.tilt=Math.round(Math.max(0,Math.min(100,rotation.start+change)));
    state.notice='';
    show();
  });
  canvas.addEventListener('lostpointercapture',()=>{rotation=null;});

  // Both a tap and a drag can complete substitution. The N–H site is also a
  // native button so keyboard users never need to simulate a drag.
  for (const id of ['H','N1','O1','C1','O2','H2','N2','C2']) {
    const site=document.createElement('button');
    site.type='button';
    site.dataset.atom=id;
    site.addEventListener('click',()=>attempt(id==='H'));
    sites.append(site);
  }
  const target=sites.firstElementChild;
  let drag, moved=false;
  methyl.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    moved=false;
    drag={x:e.clientX,y:e.clientY};
    methyl.setPointerCapture(e.pointerId);
  });
  function onTarget(e) {
    const r=target.getBoundingClientRect();
    return Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<Math.max(24,r.width*.8);
  }
  methyl.addEventListener('pointermove',e=>{
    if (!drag || !methyl.hasPointerCapture(e.pointerId)) return;
    const x=e.clientX-drag.x, y=e.clientY-drag.y;
    if (Math.hypot(x,y)<5 && !moved) return;
    moved=true;
    methyl.classList.add('dragging');
    methyl.style.transform='translate('+x+'px,'+y+'px)';
    target.classList.toggle('hover',onTarget(e));
  });
  function stopDrag() {
    drag=null;
    methyl.style.transform='';
    methyl.classList.remove('dragging');
    target.classList.remove('hover');
  }
  methyl.addEventListener('pointerup',e=>{
    if (drag && moved) attempt(onTarget(e));
    stopDrag();
  });
  methyl.addEventListener('lostpointercapture',stopDrag);
  methyl.addEventListener('click',e=>{
    if (!state.solved && (!e.detail || !moved)) hint();
  });

  pause.addEventListener('click',()=>{paused=!paused;playback();});
  reduced.addEventListener('change',()=>{paused=reduced.matches;playback();});
  document.addEventListener('visibilitychange',playback);
  function resize() {view.resize();view.layout(state);draw();}
  lab.hidden=false;
  pause.hidden=false;
  document.getElementById('home').classList.add('has-glow');
  resize();
  show();
  playback();
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    playback();
  }).observe(canvas);
}

start();
