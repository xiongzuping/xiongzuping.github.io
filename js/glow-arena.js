import * as THREE from 'three';
import {W,H,castTime,clamp,mix,track} from './glow-physics.js?v=4';
import {createImmortal} from './immortal.js?v=4';
import {createDragon} from './cloud-dragon.js?v=4';
import {createTemple,createPine} from './jade-temple.js?v=4';

const tau=Math.PI*2,F=H/(2*Math.tan(24*Math.PI/180));
function rng(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function texture(w,h,paint) {
  const el=document.createElement('canvas');
  el.width=w;el.height=h;
  paint(el.getContext('2d'));
  const tex=new THREE.CanvasTexture(el);
  tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}

// Painted distant layers stay far beyond the moving crags. A fixed seed
// prevents mist and silhouettes from flickering as the camera travels.
function sky() {
  const rand=rng(773);
  return texture(W*2,H*2,c=>{
    c.scale(2,2);
    const gradient=c.createLinearGradient(0,0,0,H);
    for(const [r,color] of [[0,'#124866'],[.22,'#81c9d4'],[.47,'#fff4d3'],[.7,'#add1d3'],[1,'#4b849c']]) gradient.addColorStop(r,color);
    c.fillStyle=gradient;c.fillRect(0,0,W,H);
    const gold=c.createRadialGradient(430,74,30,430,74,256);
    gold.addColorStop(0,'#ffedb2');gold.addColorStop(.25,'#ffcf96b9');gold.addColorStop(1,'#ffdba100');
    c.fillStyle=gold;c.fillRect(0,0,W,H);
    c.fillStyle='#fffde2';c.beginPath();c.arc(432,72,43,0,tau);c.fill();
    for(let i=0;i<52;i++) {
      const x=rand()*W,y=rand()*154,w=16+rand()*82;
      c.fillStyle='rgba(255,248,219,'+(.07+rand()*.24)+')';
      c.beginPath();c.moveTo(x-w,y);
      c.bezierCurveTo(x-w*.25,y+rand()*4,x,y-8,x+w,y+1);
      c.bezierCurveTo(x+w*.6,y,x-w*.25,y+rand()*5,x-w,y);c.fill();
    }
    for(let n=0;n<4;n++) {
      const y=152+n*39;
      const peaks=Array.from({length:21},()=>[rand()*W,5+rand()*26,18+rand()*83]);
      const ink=c.createLinearGradient(0,y-75,0,y+48);
      ink.addColorStop(0,['#6c909f80','#557e90a4','#34647ccc','#254968'][n]);
      ink.addColorStop(1,'#c5e3e7c0');
      c.fillStyle=ink;c.beginPath();c.moveTo(-1,H);
      let rough=0;
      for(let x=-1;x<=W+1;x+=.65) {
        let high=0;
        for(const [px,r,h] of peaks) high=Math.max(high,h/(1+((x-px)/r)**4));
        rough=rough*.82+(rand()-.5)*4;
        const notch=Math.sin(x*.2)*2+Math.cos(x*.72)*1.2+rough;
        const rim=y-high*(.83+.17*Math.cos(x*.03))+notch;
        c.lineTo(x,rim);
        if(rand()<.23) c.lineTo(x+.25,rim-rand()*7);
      }
      c.lineTo(W+1,H);c.fill();
    }
    for(let i=0;i<240;i++) {
      const x=rand()*W,y=146+rand()*217;
      c.fillStyle='rgba(218,239,245,'+rand()*.09+')';
      c.beginPath();c.ellipse(x,y,18+rand()*96,1+rand()*9,-.025,0,tau);c.fill();
    }
    for(let i=0;i<9;i++) {
      const x=272+i*12+rand()*4,y=47+Math.sin(i*.57)*9+rand()*9;
      const r=rand()*3+1;
      c.strokeStyle='#1a4557ac';c.lineWidth=.8;c.beginPath();c.moveTo(x-r,y-1);
      c.quadraticCurveTo(x,y-1,x,y+1);c.quadraticCurveTo(x+1,y-1,x+r,y-1);c.stroke();
    }
  });
}

function cloudMap() {
  const rand=rng(913);
  return texture(384,144,c=>{
    for(let i=0;i<170;i++) {
      const x=rand()*300+42,y=84+(rand()-.65)*53*Math.sin(x/384*Math.PI);
      const r=(14+rand()*43)*Math.sin(x/384*Math.PI);
      const grad=c.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,y<78?'#fff9e868':'#bfe0ec50');
      grad.addColorStop(1,'#f0ffff00');
      c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);
    }
  });
}

function crag(seed) {
  const rand=rng(seed);
  const geometry=new THREE.BufferGeometry(),positions=[],colors=[],indices=[];
  const count=42;
  const outline=Array.from({length:count},()=>rand()*.29+.87);
  const levels=[[.02,.83],[-.12,1],[-.36,1.02],[-1.2,1.05],[-3.6,1.17],[-5.9,1.41],[-9.3,1.74],[-32,1.82]];
  const stone=new THREE.Color();
  for(const [j,[y,size]] of levels.entries()) {
    for(let i=0;i<count;i++) {
      const a=tau*i/count,r=outline[i]*size*(.93+rand()*.13);
      const x=r*Math.sin(a),z=r*Math.cos(a);
      positions.push(x,y-.34*rand()*Math.min(j,1),z);
      const light=.49+rand()*.46+.22*Math.sin(a-1.3);
      stone.setHex(j===0?0x489177:j===1?0x2a645e:j===2?0x265663:0x28445a);
      stone.multiplyScalar(light);
      if(j>3) stone.lerp(new THREE.Color(0x8abbc5),Math.min(.76,.18*(j-3)));
      colors.push(stone.r,stone.g,stone.b);
      const k=j*count+i,m=j*count+(i+1)%count;
      if(j>0) indices.push(k-count,k,m,m,m-count,k-count);
      else if(i>0 && i<count-1) indices.push(0,i,i+1);
    }
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide}));
}

function landscape(scene) {
  scene.background=sky();
  const rand=rng(337),fog=cloudMap();
  const pine=createPine(),temple=createTemple();
  const banks=[],mists=[];
  function pillar(x,y,depth,r,complex=false) {
    const root=new THREE.Group();
    const rock=crag(Math.floor(rand()*9999));
    rock.scale.set(r,1.45,r*.88);root.add(rock);
    if (complex) {
      const house=temple.clone();
      house.scale.setScalar(r*.274);house.rotation.y=x<0 ? .61 : -.57;
      root.add(house);
    } else {
      for(let i=0;i<3;i++) {
        const tree=pine.clone();
        tree.scale.setScalar(.45+rand()*.48);
        tree.rotation.y=rand()*tau;
        tree.position.set((rand()-.5)*r*1.18,-.07,(rand()-.5)*r);
        root.add(tree);
      }
    }
    root.position.set(x,y,-depth);scene.add(root);
    banks.push({root,depth,x});
  }
  pillar(-8.6,1.42,14.8,3.54,true);
  pillar(10.4,.3,15.7,3.5,true);
  pillar(1.5,-.54,28,4.15,false);
  for(let i=0;i<12;i++) {
    pillar((i%2?-1:1)*(8+rand()*12),rand()*8-4,21+i*2.9,2.2+rand()*2.8,i===6);
  }
  for(let i=0;i<24;i++) {
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:fog,depthWrite:false,transparent:true,opacity:.64+rand()*.23}));
    const size=rand()*13+9;
    sprite.scale.set(size,size*(.14+rand()*.1),1);
    const x=(rand()-.5)*36,y=-2.4-rand()*4.1,depth=4+rand()*45;
    sprite.position.set(x,y,-depth);
    mists.push({sprite,x,depth});scene.add(sprite);
  }
  return (distance,t,pan)=>{
    for(const p of banks) {
      const d=4+((p.depth-4-distance)%53+53)%53;
      // Keep the flight corridor clear as peaks pass the camera.
      const side=Math.sign(p.x)*Math.max(Math.abs(p.x),11-.25*d);
      p.root.position.setX(side-pan);
      p.root.position.z=-d;
    }
    for(const p of mists) {
      p.sprite.position.x=p.x+Math.sin(.23*t+p.x)*1.1-pan*1.3;
      p.sprite.position.z=-1-((p.depth-1-distance)%49+49)%49;
    }
  };
}

function light(scene) {
  const sun=new THREE.DirectionalLight(0xffefd4,2.08);
  sun.position.set(-4,6,4);
  const rim=new THREE.DirectionalLight(0xffdda4,3);
  rim.position.set(4,4,-6);
  scene.add(sun,rim,new THREE.HemisphereLight(0xe8f5ff,0x748da6,1.95));
}

// Three concentric, contra-rotating ranks of 24 original jade blades.
function swordArray(stage) {
  const xyz=[],cols=[];
  const tri=(color,a,b,c)=>{
    xyz.push(...a,...b,...c);
    const ink=new THREE.Color(color);
    for(let k=0;k<3;k++) cols.push(ink.r,ink.g,ink.b);
  };
  const edge=[0,.6,0],ridge=[0,-.22,.035];
  for (const d of [-1,1]) {
    const tip=[d*.063,.39,0],heel=[d*.056,-.23,0],base=[0,-.23,0];
    const color=d<0?0xfff6ae:0x41fff2;
    tri(color,edge,tip,ridge);tri(color,ridge,tip,heel);
    tri(0x20889c,base,heel,ridge);
    tri(0xffb137,[d*.19,-.16,0],[0,-.29,0],[0,-.19,.05]);
    tri(0xffe69e,[0,-.25,0],[d*.029,-.25,0],[d*.02,-.47,0]);
    tri(0xffe69e,[0,-.25,0],[d*.02,-.47,0],[0,-.48,0]);
    tri(0x8ffffe,[0,-.45,0],[d*.055,-.51,0],[0,-.61,0]);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  const mesh=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),72);
  const pivot=new THREE.Object3D();
  mesh.frustumCulled=false;stage.add(mesh);
  return (g,t)=>{
    mesh.visible=g.burst>0;
    if(!mesh.visible)return;
    const elapsed=castTime-g.burst;
    for(let i=0;i<72;i++) {
      const rank=Math.floor(i/24);
      const age=elapsed-.105*rank;
      const open=clamp(age/.42,0,1),fall=clamp((age-1.21-(i%6)*.052)/.52,0,1);
      const a=(i%24)*tau/24+(rank===1?-1:1)*(g.reduced?0:t*(.67+rank*.27));
      const r=(1-(1-open)**3)*(1-fall*fall)*(76+rank*44);
      const d=9+Math.sin(a)*r*.008+rank*.15;
      const x=320+r*Math.cos(a)*1.33;
      const y=164+r*Math.sin(a)*.765;
      pivot.position.set((mix(x,320,fall)-W/2)*d/F,(H/2-mix(y,103,fall))*d/F,-d);
      pivot.rotation.set(.1*Math.sin(a),0,Math.PI*.5-a+open*.33);
      pivot.scale.setScalar(.84*open*(1-fall));
      pivot.updateMatrix();mesh.setMatrixAt(i,pivot.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  };
}

export function createArena(canvas,g) {
  const layer=document.createElement('canvas');
  const ctx=layer.getContext('webgl2',{alpha:false,antialias:true});
  if(!ctx) return null;
  const renderer=new THREE.WebGLRenderer({canvas:layer,context:ctx,antialias:true});
  renderer.autoClear=false;
  layer.className='arena-layer';
  layer.setAttribute('aria-hidden','true');
  const world=new THREE.Scene(),stage=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(48,W/H,.08,72);
  light(world);light(stage);
  world.fog=new THREE.FogExp2(0xc3dadb,.037);
  const fly=landscape(world);
  const mist=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false,fog:false});
  const veil=new THREE.Mesh(new THREE.PlaneGeometry(4,3),mist);
  veil.position.z=-1;veil.renderOrder=999;
  world.add(veil);
  const rider=createImmortal(),dragon=createDragon();
  stage.add(rider.root,dragon.root);
  const blades=swordArray(stage);
  canvas.before(layer);
  function resize(){
    const width=Math.min(1580,canvas.width);
    renderer.setSize(width,Math.round(width*H/W),false);
  }
  function place(object,x,y,d) {
    object.position.set((x-W/2)*d/F,(H/2-y)*d/F,-d);
  }
  function draw(t) {
    if(ctx.isContextLost()){layer.hidden=true;return false;}
    layer.hidden=false;
    const q=g.zoom*g.zoom*(3-2*g.zoom);
    const bank=g.reduced?0:clamp(g.bank,-1,1);
    fly(g.distance,t,(g.x-320)*.005*q);
    world.fog.color.setHex([0xc3dadb,0x9dadce,0x88a3b1][g.level]);
    const night=g.burst?clamp(Math.min(castTime-g.burst,g.burst)*3.3,0,1):0;
    mist.color.setHex(g.level===1?0x071944:0x020828);
    mist.opacity=mix([0,.42,.24][g.level],.93,night);
    veil.visible=mist.opacity>0;
    renderer.clear();renderer.render(world,camera);
    // A close three-quarter portrait eases into a rear pursuit camera.
    const x=mix(169,g.x,q),y=mix(263,track+44,q)+Math.sin(t*2)*2.4;
    const depth=mix(3.62,8.32,q);
    place(rider.root,x,y,depth);
    rider.root.rotation.set(q*-.09,mix(-1.04,-bank*.37,q),-bank*.27);
    rider.pose(t,bank,Math.min(1,g.guard*3+g.burst+g.cast*2),Math.min(1,g.burst*2));
    dragon.root.visible=q<1 || g.level===2;
    if(dragon.root.visible) {
      const boss=g.level===2;
      const d=boss?12.5+(g.angry?-1.8:0)+Math.sin(t*1.6)*.65+night*4.6:17.6+q*35;
      const charge=boss?clamp(1-g.delay/.8,0,1):.12;
      place(dragon.root,boss?mix(g.dragonX,320,night):439,boss?mix(g.dragonY,103,night):140-220*q+5*Math.sin(1.3*t),d);
      dragon.root.rotation.y=boss?(320-g.dragonX)*.0019:-.32;
      dragon.pose(t,charge,g.dragonHit/.23,g.angry);
    }
    blades(g,t);
    renderer.clearDepth();
    renderer.render(stage,camera);
    return true;
  }
  return {resize,draw};
}
