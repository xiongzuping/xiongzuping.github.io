import * as THREE from 'three';

// An original cloud guardian. Local +Z points out of the open muzzle.
// A single skin deforms the scales, belly, fins and legs along the spine.
const V=THREE.Vector3;
const tau=2*Math.PI, bones=40;
const jade=0x107783,deep=0x063449,ink=0x081729,aqua=0x44bdae;
const red=0x9b1932,flame=0xe14c2d,gold=0xffb448,ivory=0xffe1a2;
const vec=p=>Array.isArray(p)?new V(...p):p;

function batch(parent,material,build,skin=false) {
  const pos=[],rgb=[],idx=[],ids=[],weights=[],c=new THREE.Color();
  const emit=(p,color,u=0)=>{
    const i=pos.length/3;
    pos.push(p.x,p.y,p.z);
    c.set(color);rgb.push(c.r,c.g,c.b);
    if(skin) {
      const k=Math.max(0,Math.min(bones-1.001,u*(bones-1))),j=Math.floor(k);
      ids.push(j,j+1,0,0);weights.push(1-k+j,k-j,0,0);
    }
    return i;
  };
  const face=(i,j,k)=>idx.push(i,j,k);
  function bridge(a,b,n) {
    for(let i=0;i<n;i++) {
      const j=(i+1)%n;
      face(a+i,a+j,b+j);face(b+j,b+i,a+i);
    }
  }
  // Elliptic sections taper to sweeping points. Supply knot colors to
  // graduate the enamel from deep red at the root to pale gold at the tip.
  function sweep(points,radii,colors,sides=8,u=0,flat=1) {
    const line=points.map(vec);
    let prev,N;
    for(let k=0;k<line.length;k++) {
      const center=line[k],r=Math.max(.001,radii[k]);
      const dir=line[Math.min(k+1,line.length-1)].clone().sub(line[Math.max(k-1,0)]).normalize();
      if(!N) N=Math.abs(dir.z)>.92?new V(0,1,0):new V(0,0,1);
      N.addScaledVector(dir,-N.dot(dir)).normalize();
      const B=new V().crossVectors(dir,N);
      const start=pos.length/3;
      for(let i=0;i<sides;i++) {
        const a=tau*i/sides;
        emit(center.clone().addScaledVector(N,r*Math.cos(a)*flat).addScaledVector(B,r*Math.sin(a)),
          Array.isArray(colors)?colors[k]:colors,u);
      }
      if(k) bridge(prev,start,sides);
      if(!k || k===line.length-1) {
        const cap=emit(center,Array.isArray(colors)?colors[k]:colors,u);
        for(let i=0;i<sides;i++) {
          const j=(i+1)%sides;
          if(k) face(cap,start+i,start+j);
          else face(cap,start+j,start+i);
        }
      }
      prev=start;
    }
  }
  function oval(center,size,color,tilt=0,n=12,u=0) {
    const [x,y,z]=center,[rx,ry,rz]=size;
    let prev;
    const st=Math.sin(tilt),ct=Math.cos(tilt);
    for(let j=0;j<=n/2;j++) {
      const start=pos.length/3;
      const p=Math.PI*(2*j/n-.5);
      for(let i=0;i<n;i++) {
        const a=tau*i/n,X=rx*Math.cos(a)*Math.cos(p),Y=ry*Math.sin(p);
        emit(new V(x+X*ct-Y*st,y+X*st+Y*ct,z-rz*Math.sin(a)*Math.cos(p)),color,u);
      }
      if(j) bridge(prev,start,n);
      prev=start;
    }
  }
  build({emit,face,bridge,sweep,oval});
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  if(skin) {
    geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ids,4));
    geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  }
  const mesh=skin?new THREE.SkinnedMesh(geo,material):new THREE.Mesh(geo,material);
  parent.add(mesh);
  if(!skin) return mesh;
  const spine=Array.from({length:bones},()=>new THREE.Bone());
  mesh.add(...spine);
  mesh.bind(new THREE.Skeleton(spine));
  mesh.frustumCulled=false;
  return spine;
}

function coils({emit,face,bridge,sweep,oval}) {
  const path=new THREE.CatmullRomCurve3([
    [0,.24,-.38],[-1.1,-.57,-1],[-2.65,-1.16,-1.36],[-3.94,-.62,-1.92],
    [-4.13,.49,-2.28],[-3.25,1.46,-2.86],[-1.91,1.46,-3.7],
    [-.28,.43,-4.47],[1.66,-.99,-3.85],[3.38,-1.34,-3.35],
    [4.37,-.42,-2.62],[4.13,1.02,-2.24],[3.18,1.55,-1.9],
    [2.36,1.24,-1.56],[2.07,.73,-1.42],[1.75,.94,-1.32],[1.9,1.55,-1.48]
  ].map(vec));
  path.arcLengthDivisions=440;
  function section(u) {
    const center=path.getPointAt(u),T=path.getTangentAt(u);
    const N=new V(-T.y,T.x,0).normalize();
    const f=Math.max(0,Math.min(1,(u-.425)/.17));
    N.applyAxisAngle(T,.17-Math.PI*f*f*(3-2*f));
    const B=new V().crossVectors(T,N);
    const r=(.45+.055*Math.sin(u*4*Math.PI)-.18*u)*Math.min(1,Math.pow((1-u)*4.25,.63));
    return {r,center,T,N,B};
  }
  function point(s,a,d=1,k=0) {
    return s.center.clone().addScaledVector(s.N,s.r*d*Math.cos(a))
      .addScaledVector(s.B,s.r*d*Math.sin(a)).addScaledVector(s.T,k);
  }
  let prev;
  const rows=124,n=18;
  for(let i=0;i<=rows;i++) {
    const u=i/rows,s=section(u);
    let start;
    for(let j=0;j<n;j++) {
      const a=tau*j/n;
      const belly=Math.cos(a)<-.46;
      const v=emit(point(s,a),belly?(i%2?0xce8a41:ivory):Math.cos(a)>.8?jade:deep,u);
      if(!j) start=v;
    }
    if(i) bridge(prev,start,n);
    prev=start;
  }
  // Interlocking shield scales with a central ridge and a highlighted lip.
  for(let i=0;i<73;i++) {
    const u=.009+i*.0132,s=section(u);
    for(let j=-5;j<=5;j++) {
      const a=(j+.48*(i%2))*.393;
      const rim=Math.abs(j)===5;
      const color=rim?0xd59643:((i+j)%4===0?0x178e94:0x116173);
      const tip=rim?ivory:0x53d9be;
      const l=Math.min(.195,s.r*.79);
      const o=emit(point(s,a,1.126),color,u);
      const corners=[
        [-.25,-.5,1.015,deep],[0,-1,1.025,deep],[.25,-.5,1.015,deep],
        [.23,.27,1.03,color],[0,1.02,1.063,tip],[-.23,.27,1.03,color]
      ];
      for(const [da,k,d,c] of corners) emit(point(s,a+da,d,l*k),c,u+k*.0056);
      for(let q=0;q<6;q++) face(o,o+1+q,o+1+(q+1)%6);
    }
    if(i%2===0) {
      const h=1.07+.18*Math.cos(i*1.95);
      sweep([point(s,0,.78,-.12),point(s,0,1.16),point(s,0,h+.39,.136),point(s,0,h+.8,.34)],
        [.155,.161,.085,.001],[red,flame,0xf17432,gold],6,u,.7);
    }
  }
  for(let i=-3;i<=3;i++) {
    const x=i*.18;
    const k=i%2===0 ? .13 : -.08;
    sweep([[1.765,1.12,-1.37],[1.85+x*.26,1.54,-1.46],[2.04+x*.64,1.91-x*.24,-1.55],
      [2.48+x+k,2.15-.43*x-.42*x*x+k,-1.76+i*.081]],
      [.09,.123,.085,0],[red,flame,i%2===0?gold:flame,ivory],7,.984,.63);
  }
  // Forelimbs and hind legs, each with three curling talons and a dewclaw.
  function foot(u,elbow,wrist,s) {
    const start=path.getPointAt(u);
    const [x,y,z]=wrist;
    sweep([start,elbow,wrist],[.227,.165,.117],[deep,jade,aqua],10,u);
    oval(elbow,[.175,.177,.175],jade,0,8,u);
    oval(wrist,[.202,.127,.158],jade,.18*s,10,u);
    sweep([elbow,[elbow[0]+.24*s,elbow[1]+.094,elbow[2]],[elbow[0]+.53*s,elbow[1]+.34,elbow[2]]],
      [.121,.075,0],[red,flame,gold],7,u);
    for(let i=-1;i<=1;i++) {
      const toe=[x+.22*i,y-.088+.048*i*s,z+.177];
      const joint=[x+.29*i,y-.19+.054*i*s,z+.245];
      sweep([wrist,toe,joint],[.082,.07,.051],[jade,aqua,deep],7,u);
      sweep([joint,[x+.32*i,y-.29+.054*i*s,z+.25],[x+.28*i,y-.39+.06*i*s,z+.17]],
        [.055,.032,.001],[gold,ivory,ivory],7,u);
    }
    sweep([[x-.1*s,y,z],[x-.23*s,y+.08,z+.1],[x-.32*s,y+.01,z+.27]],[.066,.05,0],[jade,gold,ivory],7,u);
  }
  foot(.067,[-1.42,-1.18,-.38],[-1.94,-1.55,.16],-1);
  foot(.017,[.91,-.58,-1],[1.39,-1.2,-.24],1);
  foot(.627,[2.98,-1.38,-2.63],[2.71,-1.81,-2.04],1);
  foot(.702,[4.25,-1.07,-2.69],[4.48,-1.46,-2.2],1);
}

function crown({oval,sweep}) {
  oval([0,.38,-.24],[.651,.547,.6],deep,0,20);
  oval([0,.5,.033],[.557,.424,.441],jade,0,18);
  oval([0,.008,-.106],[.463,.46,.18],ink,0,16);
  oval([0,-.088,.04],[.368,.368,.095],0x660e26,0,16);
  // Stratified crest, nose bridge and the flared upper jaw.
  sweep([[0,.48,.431],[0,.398,.59],[0,.368,.804],[0,.297,.929]],
    [.143,.207,.228,.196],[jade,aqua,jade,deep],12,0,.73);
  oval([0,.306,.827],[.337,.124,.206],jade,0,14);
  oval([0,.379,.935],[.288,.156,.122],deep,0,16);
  oval([0,.462,.92],[.265,.064,.115],aqua,0,14);
  for(let i=0;i<5;i++) {
    const r=.154-i*.014;
    sweep([[0,.682+i*.04,.39-i*.088],[0,.808+i*.044,.426-i*.096],[0,.94+i*.062,.36-i*.175]],
      [r,r*.91,.001],[red,i%2?flame:0xe26635,gold],8,0,.67);
  }
  for(const s of [-1,1]) {
    const echo=(knots,r,c,n=8,flat=1)=>sweep(knots.map(([x,y,z])=>[x*s,y,z]),r,c,n,0,flat);
    // Layered cheek ruff and flame-like mane. Flatten the tufts into blades.
    for(let i=0;i<12;i++) {
      const a=(i/11-.46)*2.66;
      const b=.34+.76*Math.sin(a),w=.84*Math.cos(a);
      const tip=1.48-.36*(i%2)-.14*Math.cos(i*1.2);
      echo([[.186+w*.27,.33+.29*Math.sin(a),-.326],
        [.25+w*.56,b*.77,-.19],[.26+w*.91,b+.06,-.32],
        [.16+w*tip,.4+tip*.79*Math.sin(a)+.2,-.83+.14*Math.cos(i)]],
        [.103,.205,.133,.001],[red,red,i%2?flame:0xce2722,i%2?gold:flame],7,.68);
    }
    for(let i=0;i<6;i++) {
      const y=.675-i*.174;
      echo([[.38,y,-.06],[.596,y-.012,.122],[.817,y+.014,.084],[1.11-i*.045,y+.17,-.31]],
        [.092,.132,.093,.001],[red,flame,0xf68a3d,ivory],7,.6);
    }
    // Branching deer antlers and swept ears.
    echo([[.31,.624,-.091],[.382,.865,-.184],[.665,1.102,-.29],[.79,1.373,-.39],[.774,1.642,-.62]],
      [.135,.1,.074,.046,0],[0x7d3020,0xab582e,0xe49839,gold,ivory],10);
    echo([[.573,1.027,-.27],[.489,1.246,-.266],[.483,1.426,-.337]],[.068,.037,0],[0xb35724,gold,ivory]);
    echo([[.69,1.145,-.293],[.982,1.271,-.42],[1.167,1.515,-.64]],[.057,.045,0],[0xcd7a25,gold,ivory]);
    echo([[.605,.76,-.09],[.879,.878,-.034],[1.138,1.07,-.24]],[.103,.084,0],[deep,jade,aqua],8,.45);
    echo([[.34,.51,.232],[.574,.61,.183],[.799,.72,.033]],[.167,.108,.004],[deep,jade,gold]);
    // Black sockets, swept eyelids and gilded flame brows.
    oval([s*.334,.512,.393],[.242,.135,.095],ink,s*.39,14);
    echo([[.118,.503,.52],[.238,.609,.535],[.45,.733,.429],[.69,.74,.328],[.932,.878,.124]],
      [.029,.089,.102,.07,0],[ivory,0xffdd7d,gold,flame,red],9,.74);
    echo([[.126,.589,.512],[.255,.745,.469],[.394,.84,.262],[.562,.929,.12]],
      [.034,.091,.051,0],[flame,gold,0xf67026,ivory],8,.82);
    echo([[.183,.407,.398],[.403,.403,.461],[.6,.521,.327],[.819,.594,.103]],
      [.053,.062,.037,0],[deep,aqua,jade,ivory]);
    echo([[.327,.39,.269],[.486,.219,.226],[.588,-.063,.153],[.82,-.376,.03]],
      [.141,.152,.102,0],[jade,jade,aqua,ivory]);
    echo([[.18,.274,.831],[.291,.239,.689],[.331,.246,.427],[.42,.17,.256],[.543,.233,.228]],
      [.115,.114,.103,.099,.045],[jade,aqua,jade,deep,aqua]);
    echo([[.078,.191,.93],[.186,.189,.85],[.308,.168,.702],[.397,.161,.387],[.463,.219,.302]],
      [.041,.055,.058,.043,.007],[gold,ivory,gold,flame,red]);
    oval([s*.181,.412,1.009],[.098,.064,.047],ink,-s*.41,10);
    echo([[.333,.169,.711],[.339,.058,.787],[.299,-.079,.83]],[.071,.051,0],[gold,ivory,0xffffde],10);
    for(let i=0;i<3;i++) {
      const x=.359+i*.029,z=.612-i*.105;
      echo([[x,.148,z],[x+.007,.08,z+.04],[x-.026,.023+i*.012,z+.065]],
        [.042,.028,.002],[ivory,ivory,0xffffdf],6);
    }
    // Hanging beard blades outline the jaw.
    for(let i=0;i<4;i++) {
      const x=.362+i*.076,y=-.16+i*.073;
      echo([[x,y,.19],[x+.157,y-.19,.29],[x+.196,y-.454,.107],
        [x+.177+i*.131,y-.74,-.247]],[.079,.114,.079,.004],[red,flame,0xff8a30,gold],8,.65);
    }
  }
}
function jaw({sweep,oval}) {
  oval([0,-.289,.231],[.399,.12,.407],deep,0,14);
  oval([0,-.229,.31],[.293,.085,.288],0xa7233c,0,14);
  oval([0,-.292,.557],[.31,.14,.183],jade,0,14);
  for(const s of [-1,1]) {
    sweep([[0,-.294,.725],[.235*s,-.268,.61],[.36*s,-.236,.4],[.426*s,.05,.187]],
      [.042,.064,.057,.035],[ivory,gold,flame,red],9);
    sweep([[.265*s,-.238,.611],[.267*s,-.159,.68],[.236*s,-.087,.7]],
      [.047,.043,0],[gold,ivory,ivory],7);
    for(let i=0;i<3;i++) {
      const x=s*(.049+i*.074);
      sweep([[x,-.357,.488],[x*1.22,-.491,.52],[x*1.5,-.686+i*.05,.44],
        [x*1.77,-.955+i*.073,.241]],[.082,.091,.057,.002],[red,flame,0xff772a,gold],8);
    }
  }
}
function eyes({oval}) {
  for(const s of [-1,1]) {
    oval([s*.343,.498,.481],[.142,.056,.03],0xffb12e,s*.416);
    oval([s*.32,.494,.503],[.061,.043,.02],0xfffbaa,s*.416);
    oval([s*.316,.491,.523],[.012,.04,.003],ink,-s*.079,8);
  }
  oval([0,.724,.477],[.071,.101,.068],0xffd454);
}

export function createDragon() {
  const root=new THREE.Group(),head=new THREE.Group(),lower=new THREE.Group();
  root.add(head);head.add(lower);
  const lacquer=new THREE.MeshPhongMaterial({vertexColors:true,specular:0x4e4444,shininess:41});
  const glow=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const spine=batch(root,lacquer,coils,true);
  batch(head,lacquer,crown);
  batch(lower,lacquer,jaw);
  batch(head,glow,eyes);
  const ribbons=batch(head,glow,({sweep})=>{
    for(const s of [-1,1]) {
      const knots=[[.27,.26,.857],[.51,.173,.901],[.782,.031,.743],[1.028,.033,.571],
        [1.313,.132,.295],[1.58,.191,.035],[1.776,.148,-.199],[1.902,.009,-.41],
        [1.887,-.192,-.509],[1.767,-.285,-.619],[1.703,-.297,-.667],[1.671,-.206,-.74]];
      sweep(knots.map(([x,y,z])=>[x*s,y,z]),[.031,.025,.021,.02,.018,.017,.016,.013,.011,.009,.006,.001],gold,6);
    }
  });
  const orb=new THREE.Group();
  head.add(orb);
  orb.position.set(0,-.038,.842);
  const core=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),
    new THREE.MeshBasicMaterial({color:0xfffacc,toneMapped:false}));
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.27,.043,5,36),
    new THREE.MeshBasicMaterial({color:0xffb52d,toneMapped:false}));
  const shell=new THREE.Mesh(new THREE.IcosahedronGeometry(1.51,1),
    new THREE.MeshBasicMaterial({color:0xff8528,wireframe:true,transparent:true,opacity:.46}));
  orb.add(core,shell,ring);
  const rgba=new Uint8Array(64*64*4);
  for(let i=0;i<64*64;i++) {
    const r=Math.min(1,Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32);
    rgba.set([255,240-166*r,146*(1-r)**4,255*(1-r)**1.52],i*4);
  }
  const texture=new THREE.DataTexture(rgba,64,64);
  texture.magFilter=texture.minFilter=THREE.LinearFilter;
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.needsUpdate=true;
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,blending:THREE.AdditiveBlending,
    transparent:true,depthWrite:false,toneMapped:false}));
  halo.scale.setScalar(7.5);halo.position.z=.89;orb.add(halo);
  function pose(t,charge=0,hit=0,rage=false) {
    const speed=rage?2.43:1.76;
    const power=.82+.18*Math.cos(t*13);
    for(let i=0;i<bones;i++) {
      const u=i/(bones-1),f=Math.min(1,u*13),a=t*speed-u*15.6;
      const swing=(.19+u*.14)*f*(rage?1.32:1);
      spine[i].position.set(swing*Math.sin(a),swing*Math.sin(a+1.08),
        .48*f*Math.cos(a*.64)-.3*hit);
    }
    head.rotation.set(.046*Math.sin(t*1.3)-.14*charge-.19*hit,.12*Math.sin(1.05*t),.085*Math.sin(t*1.62));
    head.position.z=.095*Math.sin(t*1.82)+charge*.185-.24*hit;
    lower.rotation.x=.03+.24*charge+.035*Math.sin(t*2.4);
    ribbons.rotation.x=.1*Math.sin(t*2.54);
    ribbons.rotation.z=.067*Math.cos(t*2.14);
    lacquer.emissive.setRGB(.52*hit+(rage ? .105:0)+.048*charge,.32*hit,.11*hit+(rage ? .02:0));
    orb.scale.setScalar(.097+.101*charge+.014*power);
    shell.rotation.set(t*.82,t*2.12,t*.53);
    ring.rotation.x=.52*Math.sin(t*3.3);
    ring.rotation.y=.63*Math.cos(t*3.3);
    halo.material.opacity=.53+.45*charge;
    halo.material.color.setHex(rage?0xff7479:0xffffff);
  }
  pose(0);
  return {root,pose,orb};
}
