// An artistic cover layer. The interactive molecular model lives in oligo-scene.js.
import * as THREE from 'three';

const cover = document.querySelector('#home');
const canvas = document.querySelector('#photon-field');
const button = document.querySelector('#cover-motion');
const image = cover.querySelector('.filaments img');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

async function prepare() {
  await image.decode();
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, antialias: false, powerPreference: 'low-power'
  });
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const W = image.naturalWidth, H = image.naturalHeight, D = 1450;
  const camera = new THREE.PerspectiveCamera(2 * Math.atan(H / (2 * D)) * 180 / Math.PI, W / H, 50, 3500);
  const time = {value: 0}, density = {value: 1};
  const additive = {transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false};

  // Unproject the painted filaments onto a series of different focal planes.
  // The contact point is at z=0, so it stays registered as the eye moves.
  function inSpace([x, y, z]) {
    const k = 1 - z / D;
    return new THREE.Vector3((x - W / 2) * k, (H / 2 - y) * k, z);
  }
  const focus = [1550, 422, 0];
  const routes = [
    [[1940, -32, -185],[1766, 163, -150],[1525, 62, 65],[1305, 140, 190],
     [1175, 286, 115],[1245, 393, -90],[1408, 418, -96],focus],
    [[707, 907, 140],[819, 730, 250],[1030, 584, 80],[1246, 542, -155],
     [1395, 523, -200],[1502, 466, -65],focus],
    [focus,[1650, 362, 98],[1761, 369, 190],[1814, 462, 195],
     [1690, 553, 20],[1471, 590, -88],[1170, 664, -102],[911, 847, 170]]
  ];
  const paths = routes.map(row => new THREE.CatmullRomCurve3(row.map(inSpace)));
  const tau = Math.PI * 2;
  const glsl = `
    uniform float time;
    float arrival(float t){
      float u = fract(t + .5) - .5;
      return exp(-u*u*140.);
    }
  `;

  // Sub-pixel filaments are bundled into separate helices around each spine.
  // A real tube lets the strands roll around one another in perspective.
  for (const [index, path] of paths.entries()) {
    const frames = path.computeFrenetFrames(80, false);
    for (let strand=0; strand<7; strand++) {
      const phase = strand * 2.4 + index;
      const points = path.getSpacedPoints(80).map((p, i) => {
        const u = i/80;
        const r = (10+strand*5.4) * Math.sin(Math.PI*u);
        const a = phase + u * tau * 1.32;
        return p.addScaledVector(frames.normals[i], r*Math.cos(a))
                .addScaledVector(frames.binormals[i], r*Math.sin(a));
      });
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 145, 1.15, 4, false);
      const material = new THREE.ShaderMaterial({
        ...additive,
        uniforms: {time, phase: {value:phase}, outgoing:{value:index===2?1:0}},
        vertexShader: `
          uniform float time, phase;
          varying float u;
          void main(){
            u = uv.x;
            vec3 p=position;
            float a=phase + time*.66 + u*10.;
            p.xy += vec2(sin(a), cos(a)) * sin(3.14159*u)*13.;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,
        fragmentShader: glsl + `
          uniform float phase, outgoing;
          varying float u;
          void main(){
            float d = mix(1.-u,u,outgoing);
            float clock = time/7.6 + (1.-outgoing)*.77;
            float front = mod(clock - u*.77 + .04*sin(phase) + .5, 1.)-.5;
            float pulse = exp(-front*front*118.) + .27*exp(-front*front*12.);
            vec3 tint=mix(vec3(.19,.55,1.),vec3(1.,.54,.25),1.-smoothstep(.01,.17,d));
            float strength = (.06+.52*pulse) * (.77+.23*sin(time+phase)) * smoothstep(0.,.08,1.-d);
            gl_FragColor=vec4(tint,strength);
          }`
      });
      scene.add(new THREE.Mesh(tube, material));
    }
  }

  // One point buffer for the flowing beads, near-field dust, and warm sparks.
  let seed = 173;
  function rand() { seed = seed * 16807 % 2147483647; return seed/2147483647; }
  const xyz = [], params = [];
  function dot(p,size,phase,kind,shift) {
    xyz.push(p.x,p.y,p.z);
    params.push(size,phase,kind,shift);
  }
  for (const [i,path] of paths.entries()) {
    for(let j=0;j<360;j++){
      const u=rand(), p=path.getPointAt(u);
      const scatter=(8 + 109*rand()**3)*Math.sin(Math.PI*u);
      p.x+=(rand()-.5)*scatter;
      p.y+=(rand()-.5)*scatter;
      p.z+=(rand()-.5)*scatter*3;
      dot(p, 2+rand()**3*12, u, i===2?1:0, rand());
    }
    // Bright nuclei along the pulse, with a soft luminous tail.
    for(let j=0;j<192;j++){
      const u=j/192;
      dot(path.getPointAt(u),37,u,i===2?3:2,0);
    }
  }
  for(let j=0;j<160;j++){
    dot(inSpace([800+rand()*1150,60+rand()*710,(rand()-.48)*760]),3+rand()**5*25,rand(),4,rand());
  }
  for(let j=0;j<84;j++) dot(inSpace(focus),4+rand()*9,rand(),5,rand());
  dot(inSpace(focus),240,0,6,0);

  const particles = new THREE.BufferGeometry();
  particles.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  particles.setAttribute('data',new THREE.Float32BufferAttribute(params,4));
  const light = new THREE.ShaderMaterial({
    ...additive, uniforms:{time,density},
    vertexShader: glsl+`
      attribute vec4 data;
      uniform float density;
      varying vec3 tint;
      varying float brightness;
      varying float mode;
      void main(){
        vec3 p=position;
        float size=data.x, u=data.y, kind=data.z, a=data.w*6.2831853;
        mode=kind;
        float beat=time/7.6;
        float flare=arrival(beat-.022);
        if(kind<3.5){
          bool outgoing=kind==1. || kind==3.;
          float d=outgoing ? u : 1.-u;
          float trail=fract(beat+(outgoing ? 0. : .77)-u*.77+.045)-.045;
          float edge=smoothstep(0.,.06,1.-d);
          tint=mix(vec3(.40,.73,1.),vec3(1.,.65,.38),1.-smoothstep(.01,.19,d));
          if(kind<1.5){
            p.xy+=vec2(cos(time*.53+a+u*7.),sin(time*.66+a+u*7.))*17.*sin(3.14159*u);
            brightness=(.45+.30*sin(a+time*1.3))*(.37+1.23*exp(-trail*trail*28.))*edge;
          }else{
            float head=exp(-trail*trail*4400.);
            brightness=(.67*head+.54*exp(-abs(trail)*(trail<0.?190.:21.)))*edge;
            size*=.65+1.55*head;
          }
        }else if(kind<4.5){
          p.xy+=vec2(25.*sin(time*.28+a),32.*cos(time*.24+u*12.));
          p.z+=48.*sin(time*.43+a);
          tint=mix(vec3(.4,.64,1.),vec3(1.,.69,.42),step(.88,u));
          brightness=(.34+.25*sin(1.6*time+a))*(1.-.55*smoothstep(8.,28.,size));
        }else if(kind<5.5){
          float age=fract(beat*2.+u);
          float r=age*(40.+130.*u);
          p+=vec3(cos(a)*r,sin(a)*r+age*38.,sin(a*3.)*r);
          tint=vec3(1.,.55,.21);
          brightness=sin(3.14159*age)*(.24+.57*flare);
        }else{
          tint=vec3(1.,.43,.16);
          brightness=.12+.66*flare;
          size*=.74+.48*flare;
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=brightness<.003 ? 1. : max(1.,size*density*1450./(-eye.z));
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying float brightness;
      varying float mode;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float r2=dot(uv,uv);
        if(r2>1.) discard;
        float glow=exp(-r2*5.5);
        float core=exp(-r2*43.);
        float energy=mode>5.5 ? glow : (.52*glow+core);
        if(mode==2. || mode==3.) energy=.24*glow+.58*core+exp(-r2*223.);
        gl_FragColor=vec4(tint,brightness*energy);
      }`
  });
  scene.add(new THREE.Points(particles,light));
  // Match CSS object-fit:cover, including the portrait crop on small screens.
  let width, height, scale, left, top;
  const pointer = new THREE.Vector2(), eye = new THREE.Vector2();
  let frame=0, last=0, visible=false, paused=reduced.matches, lost=false;
  function draw() {
    const x=eye.x*93 + 34*Math.sin(time.value*.26);
    const y=eye.y*62 + 18*Math.cos(time.value*.35);
    camera.position.set(x,y,D);
    camera.setViewOffset(W*scale,H*scale,left-x*scale,top+y*scale,width,height);
    renderer.render(scene,camera);
  }
  function resize() {
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if (!width || !height) return;
    const crop = getComputedStyle(image).objectPosition.split(' ').map(v=>parseFloat(v)/100);
    scale=Math.max(width/W,height/H);
    left=(W*scale-width)*crop[0];
    top=(H*scale-height)*crop[1];
    const ratio=Math.min(devicePixelRatio,1.6,Math.sqrt(2200000/(width*height)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width,height,false);
    density.value=scale*ratio;
    if (visible && !lost) draw();
  }
  function tick(now) {
    frame=requestAnimationFrame(tick);
    if (now-last<1000/32) return;
    const dt=last?Math.min(.08,(now-last)/1000):0;
    last=now;
    time.value+=dt;
    eye.lerp(pointer,1-Math.exp(-3.6*dt));
    draw();
  }
  function sync() {
    const run=visible && !paused && !document.hidden && !lost;
    if (run && !frame) {
      last=0;
      frame=requestAnimationFrame(tick);
    }
    if (!run && frame) {
      cancelAnimationFrame(frame);
      frame=0;
    }
    button.classList.toggle('paused',paused);
    const label=paused?'Play cover animation':'Pause cover animation';
    button.setAttribute('aria-label',label);
    button.title=label;
    canvas.dataset.playback=run?'playing':paused?'paused':'idle';
  }
  cover.addEventListener('pointermove',e=>{
    if (paused || e.pointerType==='touch') return;
    const rect=cover.getBoundingClientRect();
    pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
  });
  cover.addEventListener('pointerleave',()=>pointer.set(0,0));
  button.addEventListener('click',()=>{paused=!paused;sync();});
  reduced.addEventListener('change',()=>{paused=reduced.matches;sync();});
  document.addEventListener('visibilitychange',sync);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;button.hidden=true;sync();});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;resize();button.hidden=false;sync();});
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize',resize);
  resize();
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if (visible && !lost) draw();
    sync();
  }).observe(canvas);
  sync();
  button.hidden=false;
}

prepare().catch(() => {
  // The underlying artwork and link to the scientific exhibit remain usable.
  canvas.hidden=true;
  button.hidden=true;
});
