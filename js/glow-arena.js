import * as THREE from 'three';
import {W,H,horizon,F} from './glow-physics.js?v=3';
import {createSuit} from './glow-suit.js?v=3';
import {createBlaster} from './glow-blaster.js?v=3';

function lights(scene) {
  const key=new THREE.DirectionalLight(0xfff7e9,2.2);
  key.position.set(-4,6,3);
  const rim=new THREE.DirectionalLight(0x55caff,2.5);
  rim.position.set(3,4,-4);
  scene.add(key,rim,new THREE.HemisphereLight(0xe1ecff,0x7e77b4,1.75));
}
function map(width,height,paint) {
  const el=document.createElement('canvas');
  el.width=width;el.height=height;
  paint(el.getContext('2d'));
  const tex=new THREE.CanvasTexture(el);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}
function plane(scene,tex,x,y,z,w,h,flat=false) {
  const obj=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
    new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
  obj.position.set(x,y,z);
  if (flat) obj.rotation.x=-Math.PI/2;
  scene.add(obj);
  return obj;
}

// Static room geometry is batched by surface type for mobile WebGL.
function chamber(scene) {
  const solid=[],lit=[];
  const unit=new THREE.BoxGeometry().toNonIndexed();
  const m=new THREE.Matrix4(),v=new THREE.Vector3();
  function box(x,y,z,w,h,d,color,glow=false,angle=0) {
    const buffer=glow?lit:solid, c=new THREE.Color(color);
    m.makeRotationZ(angle).scale(v.set(w,h,d)).setPosition(x,y,z);
    const pos=unit.attributes.position,norm=unit.attributes.normal;
    for (let i=0;i<pos.count;i++) {
      v.fromBufferAttribute(pos,i).applyMatrix4(m);
      buffer.push(v.x,v.y,v.z);
      v.fromBufferAttribute(norm,i).transformDirection(m);
      buffer.push(v.x,v.y,v.z,c.r,c.g,c.b);
    }
  }
  const cyan=0x64f4ff,blue=0x258bff,ice=0xdaf9ff,orange=0xff965c;
  scene.background=new THREE.Color(0x071534);
  scene.fog=new THREE.FogExp2(0x0f2c60,.069);
  box(0,-.11,-6,17,.2,16,0x152d52);
  box(0,2,-12,16,9,.5,0x060e23);
  box(0,4.6,-6,14,.25,15,0x0a162d);
  for(let i=0;i<13;i++) {
    const z=-i*1.05;
    box(0,0,z,13,.015,.018,0x35517a,true);
    if(i%2===0) {
      box(0,4.1,z,13,.13,.27,0x172c4e);
      box(0,4.025,z,6.1,.028,.14,ice,true);
    }
  }
  for(const s of [-1,1]) {
    for(const d of [1.25,2.82,4.32,5.85]) {
      box(d*s,0,-6,.025,.012,13,0x487da3,true);
      box(d*s,4.18,-6,.1,.12,13,blue,true);
    }
    for(let i=0;i<8;i++) {
      const z=-.5-1.46*i;
      box(5.38*s,2,z,.23,4.5,1.43,i%2?0x0f2142:0x162a48);
      box(5.2*s,1.9,z,.16,1.8,1.35,0x1e518a,true);
      box(5.09*s,2,z-.64,.22,4.6,.18,0x243a57);
      box(5.02*s,1.98,z-.54,.13,2.49,.045,cyan,true);
      box(4.65*s,3.48,z,.2,2.05,.22,0x30496b,false,.75*s);
      box(4.6*s,3.44,z+.125,.035,1.66,.025,ice,true,.75*s);
      box(2.7*s,.015,z,.068,.016,.87,blue,true);
      box(1.32*s,.018,z,.03,.012,.45,cyan,true);
    }
    for (const [x,z] of [[3.32,-5.5],[2.78,-8.2],[4.6,-10.4]]) {
      box(x*s,2,z,.46,4.2,.54,0x263f62);
      box(x*s,2,z+.29,.31,3.86,.06,0x0b1b36);
      box(x*s,2.65,z+.33,.055,2.17,.03,cyan,true);
      box(x*s,.69,z+.33,.057,.65,.03,orange,true);
      box(x*s,3.87,z,.84,.48,.88,0x1a2841);
    }
    for (const [x,z,w,h] of [[.96,-5.63,1.36,.91],[2.95,-4.52,1.23,1.23],[2.14,-7.51,1.37,1.51],[3.34,-7.12,1.35,.84]]) {
      box(x*s,h/2,z,w,h,.92,0x203453);
      box(x*s,h*.5,z+.48,w*.88,h*.69,.06,0x0d1b35);
      box(x*s,h-.05,z+.51,w*.9,.038,.054,blue,true);
      for(const dx of [-1,1]) {
        box(x*s+dx*w*.39,h/2,z+.53,.088,h*.96,.12,0x415a7b);
        box(x*s+dx*w*.29,h*.66,z+.52,.085,.045,.022,orange,true);
      }
    }
    box(s*2.93,2.45,-11.1,.04,4,.07,blue,true);
    box(s*3.14,2.45,-11.1,.08,4,.08,cyan,true);
  }
  for (const [data,material] of [
    [solid,new THREE.MeshLambertMaterial({vertexColors:true})],
    [lit,new THREE.MeshBasicMaterial({vertexColors:true})]
  ]) {
    const geometry=new THREE.BufferGeometry();
    const attr=new THREE.InterleavedBuffer(new Float32Array(data),9);
    for(const [name,off] of [['position',0],['normal',3],['color',6]]) {
      geometry.setAttribute(name,new THREE.InterleavedBufferAttribute(attr,3,off));
    }
    scene.add(new THREE.Mesh(geometry,material));
  }
  unit.dispose();

  const portal=map(768,768,c=>{
    c.translate(384,384);
    const glow=c.createRadialGradient(0,0,40,0,0,382);
    glow.addColorStop(0,'#2475ff');glow.addColorStop(.63,'#1386ec');
    glow.addColorStop(1,'#143b9700');c.fillStyle=glow;c.fillRect(-384,-384,768,768);
    for(const [r,w,color] of [[289,49,'#061632'],[308,5,'#82f6ff'],[264,7,'#fff'],[250,3,'#a2efff'],[178,2,'#80b6ff']]) {
      c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
    }
    for(let i=0;i<72;i++) {
      c.fillStyle=i%6===0?'#ffb06f':'#2282da';
      c.fillRect(-4,276,8,i%6===0?26:13);c.rotate(Math.PI/36);
    }
    c.fillStyle='#c4f9ff';c.textAlign='center';c.font='bold 38px monospace';
    c.fillText('N—H ··· O',0,-113);
  });
  const gate=plane(scene,portal,0,1.95,-9.8,6.6,6.6);
  const light=map(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#69daff');g.addColorStop(.38,'#247eff82');g.addColorStop(1,'#004fff00');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  for (const s of [-1,1]) {
    plane(scene,light,3.32*s,2.6,-5.14,1.8,4.1).material.opacity=.32;
    plane(scene,light,2.65*s,.03,-4,.7,6,true).material.opacity=.34;
    plane(scene,light,1.24*s,.03,-5,.38,5,true).material.opacity=.25;
  }
  return gate;
}

export function createArena(canvas,g) {
  const layer=document.createElement('canvas');
  const ctx=layer.getContext('webgl2',{alpha:false,antialias:true});
  if (!ctx) return null;
  const renderer=new THREE.WebGLRenderer({canvas:layer,context:ctx,antialias:true});
  renderer.autoClear=false;
  layer.className='arena-layer';
  layer.setAttribute('aria-hidden','true');
  const room=new THREE.Scene(),gunScene=new THREE.Scene();
  lights(room);lights(gunScene);
  const gate=chamber(room);
  const camera=new THREE.PerspectiveCamera(50,W/H,.035,28);
  camera.setViewOffset(W,H,0,H/2-horizon,W,H);
  const gunCamera=new THREE.PerspectiveCamera(50,W/H,.01,6);
  const weapon=createBlaster();
  gunScene.add(weapon.root);
  const shadow=map(96,96,c=>{
    const ramp=c.createRadialGradient(48,48,0,48,48,48);
    ramp.addColorStop(0,'#010619');ramp.addColorStop(.53,'#010719cd');ramp.addColorStop(1,'#01071c00');
    c.fillStyle=ramp;c.fillRect(0,0,96,96);
  });
  const suits=[false,false,false,true].map((boss,i)=>{
    const suit=createSuit(boss,i-1);
    room.add(suit.root);
    suit.shadow=plane(room,shadow,0,.042,0,1.58,1.03,true);
    return suit;
  });
  const v=new THREE.Vector3();
  canvas.before(layer);
  function resize() {
    const w=Math.min(1560,canvas.width);
    renderer.setSize(w,Math.round(w*H/W),false);
  }
  function draw(t) {
    if (ctx.isContextLost()) {layer.hidden=true;return null;}
    layer.hidden=false;
    const mode=g.boost?3:g.level;
    room.fog.color.setHex([0x0f2c60,0x215969,0x492355,0x721543][mode]);
    gate.material.color.setHex([0xffffff,0x66ffbe,0xf58eff,0xff629a][mode]);
    camera.position.set(g.playerX,g.playerY,0);
    for(const s of suits) s.root.visible=s.shadow.visible=false;
    for(const e of g.enemies) {
      const suit=suits[e.boss?3:e.lane+1];
      suit.root.visible=suit.shadow.visible=true;
      suit.root.position.set(e.x,-e.drop*1.18,-e.z);
      suit.shadow.position.set(e.x,.042,-e.z);
      suit.root.rotation.y=Math.atan2(g.playerX-e.x,e.z);
      suit.pose(t,e.walk,e.attack,Math.max(0,1-(g.time-e.flash)*5));
    }
    renderer.clear();
    renderer.render(room,camera);
    for(const e of g.enemies) {
      const s=suits[e.boss?3:e.lane+1];
      s.muzzle.getWorldPosition(v).project(camera);
      e.mx=W*(.5+v.x*.5);
      e.my=H*(.5-v.y*.5);
    }
    const {root,muzzle}=weapon;
    const yaw=(g.aim.x-W/2)/F,pitch=(g.aim.y-145)/F;
    root.rotation.set(-pitch*.36,-yaw*.34,-yaw*.075);
    root.position.y=g.cover ? -.12 : 0;
    weapon.pose(t,g.reduced?0:g.recoil,g.reload?1-g.reload/g.reloadTime:0,!!g.boost);
    renderer.clearDepth();
    renderer.render(gunScene,gunCamera);
    muzzle.getWorldPosition(v).project(gunCamera);
    return {x:W*(.5+v.x*.5),y:H*(.5-v.y*.5)};
  }
  return {resize,draw};
}
