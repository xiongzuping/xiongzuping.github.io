import {createView,W,H} from './glow-view.js?v=13';

const copy={
  en:{
    name:'Moonlit lotus',play:'Light the peptide',info:'About the molecule',expand:'Open immersive view',close:'Close',
    resume:'Resume motion',pause:'Pause motion',audio:'Play chimes',lang:'中文',figure:'Molecular photophysics',
    Gly:'Glycine',Sar:'Sarcosine',hint:'Tap a koi or trace the peptide',again:'Trace again',done:'A kiss of light',
    bud:'Tap the lotus to reveal the peptide',
    help:'Tap the lotus to open it, or a koi to feed it. K feeds a koi. Trace the chain, or use Enter or Space to light six residues. P pauses motion.',
    count:n=>n+' of 6 residues illuminated.',
    model:'Three repeats of glycine and sarcosine form this hexapeptide. The internal glycine amides can donate hydrogen bonds. Sarcosine’s amide nitrogen carries a methyl group in place of hydrogen.',
    note:'The molecular geometry comes from a computational model. The koi, lotus and light are artistic imagery. The animation does not depict a chemical reaction, measured emission or an energy transfer pathway.',
    paper:'View the Nature Chemistry paper and citation'
  },
  zh:{
    name:'月下凝光',play:'点亮肽链',info:'关于这条六肽',expand:'沉浸欣赏',close:'关闭',
    resume:'继续光影',pause:'暂停光影',audio:'开启琴音',lang:'EN',figure:'分子光物理',
    Gly:'甘氨酸',Sar:'肌氨酸',hint:'轻点锦鲤，或划过肽链',again:'再次点亮',done:'锦鲤衔光',
    bud:'轻触莲花，唤出肽链',
    help:'轻触莲花让它绽开。点锦鲤或按 K 键投喂。划过肽链，或按回车、空格逐个点亮六个残基。P 暂停。',
    count:n=>'六个残基已点亮 '+n+' 个。',
    model:'甘氨酸（Gly）与肌氨酸（Sar）交替组成这条六肽。链内 Gly 的酰胺 N–H 可作为氢键供体。Sar 的酰胺氮已甲基化，没有 N–H。',
    note:'分子构象来自计算建模。锦鲤衔光与莲花是艺术意象，不代表化学反应、实测发射光谱或能量传递路径。',
    paper:'查看 Nature Chemistry 论文和引用信息'
  }
};

function init(model) {
  const byId=id=>document.getElementById(id);
  const el=key=>byId('glow-'+key);
  const lab=el('lab'),canvas=el('canvas'),dots=[...el('progress').children];
  const holder=byId('pond-slot'),viewer=byId('pond-dialog'),notes=el('notes');
  const pause=byId('cover-motion'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const sound=el('sound'),expand=el('expand');
  const view=createView(canvas,model,motion.matches);
  const sequence=model.residues.map(({name})=>{
    const span=document.createElement('span');
    span.textContent=name;
    el('sequence').append(span);
    return span;
  });
  const s={time:0,hits:Array(6).fill(Infinity),finish:Infinity,tilt:0,
    focus:-1,x:0,y:0,inside:false,paused:motion.matches};
  let lang=navigator.language.startsWith('zh')?'zh':'en';
  let frame=0,last=0,visible=false,pointer=null,previous=-1,targetTilt=0;
  let audio=null,enabled=false;
  let oneLeap=false;
  const count=()=>s.hits.filter(Number.isFinite).length;
  const text=(id,value)=>{el(id).textContent=value;};
  const describe=(node,label)=>{node.title=label;node.setAttribute('aria-label',label);};
  function hint() {
    const c=copy[lang],r=model.residues[s.focus];
    const label=!view.traceable()?c.bud:r?r.name+' '+r.index+' · '+c[r.name]:c.hint;
    text('hint',count()<6?label:s.paused&&!view.leaping()?c.again:c.done);
  }
  function state() {
    const c=copy[lang];
    const n=count();
    dots.forEach((d,i)=>{
      const lit=Number.isFinite(s.hits[i]);
      d.classList.toggle('lit',lit);
      sequence[i].classList.toggle('lit',lit);
    });
    hint();
    text('status',n===6?c.done:n?c.count(n):'');
    lab.dataset.lit=n;
    pause.classList.toggle('paused',s.paused);
    describe(pause,s.paused?c.resume:c.pause);
    describe(expand,viewer.open?c.close:c.expand);
    expand.setAttribute('aria-expanded',String(viewer.open));
  }
  function language() {
    const c=copy[lang];
    lab.lang=viewer.lang=notes.lang=lang==='zh'?'zh-CN':'en';
    lab.setAttribute('aria-label',c.name);viewer.setAttribute('aria-label',c.name);
    text('inscription',c.name);
    canvas.setAttribute('aria-label',c.play);
    describe(el('info'),c.info);describe(el('close'),c.close);describe(sound,c.audio);
    text('keys',c.help);text('title',c.name);text('figure',c.figure);text('description',c.model);
    text('caveat',c.note);text('language',c.lang);el('language').lang=lang==='zh'?'en':'zh-CN';
    describe(el('source'),c.paper);
    state();
  }
  // A quiet pentatonic scale, enabled only by an explicit gesture.
  function chime(i,delay=0) {
    if(!enabled || !audio || document.hidden)return;
    const f=[293.66,329.63,369.99,440,493.88,587.33][i];
    for(const [multiple,volume,duration] of [[1,.039,2.1],[2,.009,1.14],[3,.003,.56]]) {
      const note=audio.createOscillator(),gain=audio.createGain();
      const start=audio.currentTime+delay;
      note.frequency.value=f*multiple;
      gain.gain.setValueAtTime(.00001,start);
      gain.gain.exponentialRampToValueAtTime(volume,start+.024);
      gain.gain.exponentialRampToValueAtTime(.00001,start+duration);
      note.connect(gain);gain.connect(audio.destination);note.start(start);note.stop(start+duration);
    }
  }
  sound.hidden=!('AudioContext' in window);
  sound.addEventListener('click',()=>{
    if(!audio)audio=new AudioContext();
    enabled=!enabled;
    if(enabled){audio.resume().catch(()=>{});chime(0);chime(3,.2);}
    else audio.suspend().catch(()=>{});
    sound.setAttribute('aria-pressed',String(enabled));
  });
  function reset() {
    s.finish=Infinity;s.hits.fill(Infinity);s.focus=previous=-1;view.clear();state();
  }
  function complete(lane){
    s.finish=s.time;
    if(!s.paused){
      view.shower(s.time);
      view.leap(lane,s.time);
    }
  }
  function light(i) {
    if(Number.isFinite(s.hits[i]))return;
    if(!count()||!view.traceable())view.invite(s.paused);
    s.hits[i]=s.time;
    if(!s.paused)view.charge(i,s.time);
    chime(i);
    if(count()===6) {
      // The fish nearest the last residue jumps. They trade sides on landing.
      complete(i<3?0:1);
      chime(3,.42);chime(5,.69);
    }
    state();
  }
  function feed(lane){
    if(view.leaping())return;
    view.invite(s.paused,true);
    if(count()===6)reset();
    // An explicit tap can play one leap with ambient motion switched off.
    if(s.paused){oneLeap=true;pauseMotion(false);}
    s.hits.fill(s.time);
    complete(lane);
    state();view.draw(s);
  }
  function touchNext() {
    if(view.leaping())return;
    if(count()===6)reset();
    s.focus=s.hits.indexOf(Infinity);
    light(s.focus);
    view.draw(s);
  }
  // Carry late frames forward instead of adding a fresh delay each time
  // the browser misses a display refresh. Never replay missed frames.
  const interval=1000/60;
  let next=0;
  function tick(now) {
    frame=0;
    if(!last || now>=next-1) {
      next=(!last || now>=next+interval ? now : next)+interval;
      const dt=last?Math.min(.065,(now-last)/1000):0;
      last=now;s.time+=dt;
      s.tilt+=(targetTilt-s.tilt)*(1-Math.exp(-dt*3.5));
      if(s.time-s.finish>4.4){
        reset();
        if(oneLeap){pauseMotion(true);return;}
      }
      const ready=view.traceable();
      view.draw(s);
      if(ready!==view.traceable()){
        // A triggered bloom must not clear the splash halfway through a leap.
        if(ready || view.leaping())hint();
        else reset();
      }
    }
    sync();
  }
  function sync() {
    const run=(visible||viewer.open) && !document.hidden && !notes.open && !s.paused;
    if(run && !frame)frame=requestAnimationFrame(tick);
    if(!run) {cancelAnimationFrame(frame);last=frame=0;}
    const playback=run?'playing':s.paused?'paused':'idle';
    if(canvas.dataset.playback!==playback)canvas.dataset.playback=playback;
  }
  function resize(force=false){if(view.resize(force))view.draw(s);}
  function clearPointer(keepLabel=false) {
    s.inside=false;previous=-1;pointer=null;targetTilt=0;
    if(!keepLabel && s.focus>=0){
      s.focus=-1;hint();
      if(s.paused)view.draw(s);
    }
  }
  function pauseMotion(value) {
    s.paused=value;
    if(value)oneLeap=false;
    clearPointer();view.clear();state();view.draw(s);sync();
  }
  pause.addEventListener('click',()=>pauseMotion(!s.paused));
  motion.addEventListener('change',()=>pauseMotion(motion.matches));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearPointer();sync();});
  function point(e,tap) {
    const r=canvas.getBoundingClientRect();
    s.x=(e.clientX-r.x)*W/r.width;s.y=(e.clientY-r.y)*H/r.height;
    s.inside=true;
    if(view.leaping())return;
    if(tap && s.y>570){
      const lane=view.fishAt(s.x,s.y,Math.max(27,19*W/r.width));
      if(lane>=0){feed(lane);return;}
    }
    if(tap && !view.traceable()){
      view.invite(s.paused);
      if(!s.paused)view.touch(s.x,s.y,s.time);
      view.draw(s);hint();return;
    }
    targetTilt=Math.max(-.95,Math.min(.95,(s.y-233)/235));
    let best=-1,distance=Infinity;
    for(const [i,site] of view.sites.entries()){
      const d=Math.hypot(site.x-s.x,(site.y-s.y)*.58);
      if(d<distance){best=i;distance=d;}
    }
    const near=view.traceable() && distance<Math.min(124,Math.max(76,34*W/r.width));
    const current=near?best:-1;
    if(s.focus!==current){s.focus=current;hint();}
    if(tap){
      if(count()===6)reset();
      if(!s.paused)view.touch(s.x,s.y,s.time);
    }
    // A fast sweep may cross several residues between successive events.
    if(near && (tap || !s.paused || pointer!==null)) {
      if(previous>=0 && previous!==best && !tap) {
        const step=Math.sign(best-previous);
        for(let i=previous+step;i!==best;i+=step)light(i);
      }
      light(best);previous=best;
    } else {
      previous=-1;
      if(tap && count()<6)light(s.hits.indexOf(Infinity));
    }
    if(s.paused||tap)view.draw(s);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary)return;
    pointer=e.pointerId;canvas.setPointerCapture(pointer);point(e,true);
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId===pointer || (pointer===null && e.pointerType==='mouse'))point(e,false);
  });
  for(const k of ['pointerup','pointercancel','lostpointercapture','pointerleave']) {
    canvas.addEventListener(k,e=>{
      if(pointer===null||e.pointerId===pointer)clearPointer(e.pointerType==='touch' && k!=='pointercancel');
    });
  }
  canvas.addEventListener('keydown',e=>{
    if(e.key===' ' || e.key==='Enter'){e.preventDefault();if(!e.repeat)touchNext();}
    if(e.key.toLowerCase()==='p' && !e.repeat)pauseMotion(!s.paused);
    if(e.key.toLowerCase()==='k' && !e.repeat)feed(s.focus<3?0:1);
    if(!view.leaping() && (e.key==='ArrowRight'||e.key==='ArrowLeft')) {
      e.preventDefault();
      const i=s.focus<0?(e.key==='ArrowRight'?0:5):(s.focus+(e.key==='ArrowRight'?1:5))%6;
      s.focus=i;light(i);hint();view.draw(s);
    }
  });
  canvas.addEventListener('click',e=>{if(e.detail===0 && !e.pointerType)touchNext();});
  function collapse() {
    if(!viewer.open)return;
    viewer.close();holder.append(lab);state();resize(true);sync();
    expand.focus({preventScroll:true});
  }
  expand.addEventListener('click',()=>{
    if(viewer.open){collapse();return;}
    clearPointer();viewer.append(lab);viewer.showModal();
    state();resize(true);sync();canvas.focus({preventScroll:true});
  });
  viewer.addEventListener('cancel',e=>{e.preventDefault();collapse();});
  el('info').addEventListener('click',()=>{clearPointer();notes.showModal();sync();});
  el('language').addEventListener('click',()=>{lang=lang==='zh'?'en':'zh';language();});
  el('close').addEventListener('click',()=>notes.close());
  notes.addEventListener('close',sync);
  notes.addEventListener('click',e=>{
    if(e.target!==notes)return;
    const r=notes.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)notes.close();
  });
  el('source').addEventListener('click',()=>{notes.close();collapse();});
  language();
  lab.querySelector('.pond-tools').hidden=false;
  lab.querySelector('.pond-legend').hidden=false;
  const backdrop=lab.querySelector('.filaments img');
  if(!backdrop.complete)backdrop.addEventListener('load',()=>resize(true),{once:true});
  resize();hint();
  new ResizeObserver(()=>resize()).observe(canvas);
  new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;
    if(!visible && !viewer.open)clearPointer();
    sync();
  }).observe(canvas);
}
if(window.INTERACTION_MODEL?.residue_count===6)init(window.INTERACTION_MODEL);
