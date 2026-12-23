import * as THREE from 'three';

// A sword rider in layered travelling robes. Local forward is -Z. Each rigid
// part is drawn as one indexed mesh. Streamers and hems share a wind field.
const {sin,cos,PI,pow,abs}=Math;
const tau=2*PI;
const V=THREE.Vector3;
const gold=0xe6b35d,sun=0xffe6a7,bronze=0x9d6332,cloud=0xe9e7d5,
  white=0xfff8e6,pearl=0xa8c4c3,teal=0x076974,jade=0x1f9b98,
  deep=0x0e3d51,navy=0x10233c,ink=0x080e1c,silk=0x26314a,leather=0x352336,
  dark=0x15111b,skin=0xf1bd93,amber=0xc3865e,light=0x7ffbfa;

function batch(parent,material,build) {
  const xyz=[],indices=[],rgb=[],weights=[];
  const color=new THREE.Color();
  // Surfaces optionally return two extra channels, softness and wave offset.
  function patch(cols,rows,point,dye) {
    const base=xyz.length/3;
    for (let j=0;j<=rows;j++) for (let i=0;i<=cols;i++) {
      const u=i/cols,v=j/rows,[x,y,z,w=0,p=0]=point(u,v);
      const k=base+j*(cols+1)+i;
      xyz.push(x,y,z);
      if (w) weights.push(3*k,w,p);
      color.set(typeof dye==='function'?dye(u,v):dye);
      rgb.push(color.r,color.g,color.b);
      if (i && j) indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
    }
  }
  // A horizontal section has y, radius X, radius Z, offset X and offset Z.
  function lathe(c,rows,n=14) {
    patch(n,rows.length-1,(u,v)=>{
      const [y,rx,rz,x=0,z=0]=rows[Math.round(v*(rows.length-1))];
      return [x+rx*sin(u*tau),y,z+rz*cos(u*tau)];
    },c);
  }
  function orb(c,x,y,z,rx,ry=rx,rz=rx,n=10) {
    patch(n,6,(u,v)=>{
      const a=(v-.5)*PI;
      return [x+rx*cos(a)*sin(tau*u),y+ry*sin(a),z+rz*cos(a)*cos(tau*u)];
    },c);
  }
  function thread(c,points,r=.006,n=6) {
    const tangent=new V(),normal=new V(),binormal=new V();
    const ref=new V(0,0,1);
    patch(n,points.length-1,(u,v)=>{
      const i=Math.round(v*(points.length-1));
      const [x,y,z,w=0,p=0]=points[i];
      if (!u) {
        tangent.fromArray(points[Math.min(i+1,points.length-1)])
          .sub(normal.fromArray(points[Math.max(i-1,0)])).normalize();
        if (i===0 && abs(tangent.z)>.91) ref.set(0,1,0);
        normal.crossVectors(tangent,ref).normalize();
        binormal.crossVectors(normal,tangent);
        ref.copy(binormal);
      }
      const R=typeof r==='function'?r(v):r;
      const a=R*cos(u*tau),b=R*sin(u*tau);
      return [x+normal.x*a+binormal.x*b,y+normal.y*a+binormal.y*b,z+normal.z*a+binormal.z*b,w,p];
    },c);
  }
  function trace(c,curve,r=.006,count=12,n=5) {
    thread(c,Array.from({length:count+1},(_,i)=>curve(i/count)),r,n);
  }
  build({patch,lathe,orb,thread,trace});
  const geom=new THREE.BufferGeometry();
  const pos=new THREE.Float32BufferAttribute(xyz,3);
  geom.setAttribute('position',pos);
  geom.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const mesh=new THREE.Mesh(geom,material);
  parent.add(mesh);
  if (!weights.length) return;
  mesh.frustumCulled=false;
  pos.setUsage(THREE.DynamicDrawUsage);
  const initial=pos.array.slice(),a=pos.array;
  return (t,b,d)=>{
    for(let i=0;i<weights.length;i+=3) {
      const j=weights[i],w=weights[i+1],p=weights[i+2],z=initial[j+2];
      const phase=4*t-5*z+p;
      a[j]=initial[j]+w*(.122*sin(phase)+.053*sin(.47*phase+t)-b*.39);
      a[j+1]=initial[j+1]+w*(.061*cos(phase*1.27)+.047*sin(3.3*t-3*z)+.26*d);
      a[j+2]=z+w*(.027*sin(phase)+.18*d);
    }
    pos.needsUpdate=true;
  };
}

function flyingSword(parent,metal,glow) {
  // The bevel runs the length of the blade and catches the back light.
  batch(parent,metal,({patch,thread,orb,trace})=>{
    const rows=[[-1.66,0],[-1.11,.164],[-.51,.245],[.51,.245],[.76,.185],[.80,.13]];
    const widths=[-1,-.92,-.76,-.68,-.22,0,.22,.68,.76,.92,1];
    const tones=[sun,white,pearl,gold,teal,jade,teal,gold,pearl,white,sun];
    for(const s of [-1,1]) {
      patch(10,rows.length-1,(u,v)=>{
        const f=widths[Math.round(u*10)],[z,r]=rows[Math.round(v*(rows.length-1))];
        return [f*r,-.034+s*.038*(1-abs(f)),z];
      },u=>tones[Math.round(u*10)]);
      thread(gold,[[0,-.026,.79],[s*.12,-.022,.79],[s*.254,.009,.716],[s*.32,.026,.586]],v=>.052*(1-v)+.011,9);
      thread(bronze,[[0,-.025,.82],[s*.152,-.022,.85],[s*.258,.012,.789]],v=>.044*(1-v)+.007,8);
      trace(sun,u=>[s*(.12+.042*sin(u*PI)),.006,.692-u*.25],.008,7);
    }
    thread(navy,[[0,-.027,.8],[0,-.027,1.32]],.05,10);
    for(let i=0;i<7;i++) {
      const z=.92+i*.058;
      thread(i%2?bronze:gold,[[0,-.027,z],[0,-.027,z+.016]],.052,10);
    }
    orb(gold,0,-.024,1.34,.073,.067,.09);
    orb(gold,0,-.018,.807,.104,.077,.131);
  });
  batch(parent,glow,({thread,orb})=>{
    for (const s of [-1,1]) {
      thread(0x9afcff,[[0,-.03,-1.67],[s*.165,-.03,-1.11],[s*.247,-.03,-.51],
        [s*.247,-.03,.51],[s*.184,-.03,.76]],.012);
    }
    orb(light,0,.032,.809,.059,.035,.079);
    orb(light,0,-.027,1.4,.045);
  });
}

function attire(parent,cloth) {
  return batch(parent,cloth,({lathe,orb,thread,trace,patch})=>{
    for (const s of [-1,1]) {
      const x=.113*s,z=.226*s;
      // Knee-high lacquered boots and a bent-knee stance.
      lathe(navy,[[.25,.075,.068,x,z],[.431,.081,.083,x,z-.064],
        [.53,.079,.09,x,z-.087],[.72,.122,.12,x,.59*z-.05],[.92,.122,.13,s*.086,0]]);
      lathe(leather,[[.003,.062,.136,x,z-.046],[.048,.069,.144,x,z-.05],
        [.082,.065,.089,x,z-.014],[.131,.059,.066,x,z],[.35,.08,.09,x,z-.031],
        [.45,.09,.093,x,z-.068]]);
      lathe(dark,[[.002,.067,.143,x,z-.048],[.027,.07,.148,x,z-.048]]);
      lathe(gold,[[.117,.066,.078,x,z],[.135,.067,.078,x,z],[.142,.06,.067,x,z]]);
      lathe(bronze,[[.387,.085,.091,x,z-.046],[.42,.091,.096,x,z-.06]]);
    }
    // Pleats on a bias flare from a narrow waist, with the back hem caught
    // in the slipstream. The split in front leaves room for the leading boot.
    for (const s of [-1,1]) {
      function skirt(u,v) {
        const a=.035+u*2.80;
        const fold=.017*sin(a*14+.8*v)*v;
        const train=pow((1+cos(a))/2,1.33);
        const flow=v*v*train;
        return [
          s*((.143+.286*v+fold)*sin(a)+.136*flow+.035*v),
          .977-.814*v+.166*flow+.095*v*pow(u,7)+fold,
          (.138+.24*v+fold)*cos(a)+.594*flow+.072*v,
          .58*flow+.18*v*v,0
        ];
      }
      patch(30,13,skirt,(u,v)=>v===1?deep:u<.22?deep:u<.63?
        (sin(u*36)>0?teal:deep):navy);
      // Outer silk robe. Narrow stripes are stitched along the selvedges.
      function outer(u,v) {
        const a=.37+2.40*u;
        const train=pow((1+cos(a))/2,1.29);
        const pleat=.023*sin(13*a+v*1.22)*v;
        return [s*((.174+.32*v+pleat)*sin(a)+.19*v*v*train+.048*v),
          .991-(.584+.155*cos(u*2*PI))*v+.162*v*v*train+.019*sin(7*u)*v,
          (.152+.31*v+pleat)*cos(a)+.65*train*v*v+.092*v,
          (.85*train+.177)*v*v,.1*s];
      }
      patch(26,13,outer,u=>u<.071?deep:u<.136?teal:u>.92?jade:sin(u*30)>0?white:pearl);
      for(const u of [0,.062,.137,.964]) trace(u===.062?sun:gold,v=>outer(u,v),u===0?.012:.005,14);
      for(const v of [1,.948]) trace(v===1?teal:gold,u=>outer(u,v),v===1?.017:.006,26);
      trace(gold,t=>outer(.185+t*.389,.878-.083*sin(t*PI*3)),.0048,20);
      trace(sun,t=>outer(.245+.078*cos(8*t)*(1-t),.825-.089*sin(8*t)*(1-t)),.004,18);
    }
    // Inner tunic, crossed lapels, high collar, and back mantle.
    lathe(teal,[[.89,.164,.15],[1,.158,.134],[1.1,.174,.118,0,-.01],
      [1.298,.225,.146,0,-.041],[1.385,.264,.127,0,-.067],
      [1.466,.199,.112,0,-.086],[1.51,.082,.08,0,-.109]],22);
    lathe(amber,[[1.451,.07,.069,0,-.101],[1.585,.071,.072,0,-.128]]);
    lathe(navy,[[1.407,.15,.133,0,-.081],[1.531,.093,.083,0,-.116]]);
    lathe(sun,[[1.517,.102,.093,0,-.112],[1.535,.095,.086,0,-.116]]);
    for (const s of [-1,1]) {
      function front(u,v) {
        return [s*(.098-.232*v+.064*u),1.5-v*.375-.022*u,
          -.185-.02*sin(PI*v)-s*.007];
      }
      patch(3,10,front,u=>u>.75?teal:cloud);
      trace(gold,v=>front(0,v),.006,9);
      function cape(u,v) {
        const angle=u*2.22;
        return [s*(.115+v*.17)*sin(angle),1.51-.266*v-.13*v*cos(angle*2),
          -.097+.066*v+(.096+v*.107)*cos(angle),.08*v*v,0];
      }
      patch(19,7,cape,(u,v)=>v>.79?navy:u<.35?deep:cloud);
      for(const v of [1,.765]) trace(gold,u=>cape(u,v),.0075,19);
      trace(sun,t=>cape(.28+.18*t,.515+.14*sin(2*PI*t)),.005,9);
      // A paired cloud brooch on either shoulder.
      orb(gold,s*.23,1.411,-.051,.063,.031,.083);
      orb(jade,s*.23,1.428,-.051,.043,.018,.051);
    }
    lathe(leather,[[.935,.186,.164],[.981,.183,.158],[1.064,.177,.151,0,-.005]],20);
    for (const y of [.942,1.054]) lathe(gold,[[y,.189,.164],[y+.014,.189,.164]],20);
    for(let i=0;i<12;i++) {
      const a=i*tau/12;
      orb(bronze,.181*sin(a),1.001,.155*cos(a),.027,.039,.025,7);
    }
    orb(gold,0,.991,.162,.075,.071,.022);
    orb(jade,0,.993,.18,.045,.048,.014);
    for(const s of [-1,1]) {
      // Wind-swept waist streamers and fine gold cord.
      function ribbon(u,v) {
        const f=(u-.5)*(.075+.058*v);
        return [s*(.116+.249*v+.054*sin(8*v)+f*cos(4*v)),
          1-.205*v-.166*sin(PI*v)+f*sin(4*v),.129+1.017*v,
          .85*v,.72*s];
      }
      patch(5,20,ribbon,(u,v)=>v>.944?sun:u<.4?jade:teal);
      for(const u of [0,1]) trace(gold,v=>ribbon(u,v),.006,20);
      trace(sun,v=>[s*(.144+.332*v),1.02-.8*v+.513*v*v,.09+.843*v,v,s],.007,18);
    }
  });
}

function sleeve(body,mat,s) {
  const joint=new THREE.Group();
  joint.position.set(s*.198,1.393,-.066);
  body.add(joint);
  const reach=s<0?.62:.454;
  const rise=s<0?-.16:.09;
  const depth=s<0?.197:-.408;
  const sway=batch(joint,mat,({patch,thread,trace,orb})=>{
    function silkPanel(u,v) {
      const a=tau*u;
      const bend=sin(PI*v);
      const drop=(1-cos(a))*.5;
      const fold=sin(a*6+2*v)*.014*v;
      return [s*(reach*v+.04*sin(a)-.069*drop*v),
        rise*v-.12*bend+.089*cos(a)+fold-.328*drop*v,
        depth*v+(.102+.069*v+fold)*sin(a)+.483*drop*v,
        drop*v*.43,s*.68];
    }
    patch(26,13,silkPanel,(u,v)=>v<.15?deep:v>.82?teal:sin(u*32+v*1.7)>.05?white:pearl);
    for(const v of [1,.928,.82,.169]) trace(v===.928?sun:gold,u=>silkPanel(u,v),.007,26);
    trace(gold,v=>silkPanel(.195+.023*sin(10*v),v),.005,14);
    orb(cloud,0,-.026,0,.09,.079,.106);
    thread(navy,[[s*.155,-.089,-.04],[reach*s,rise,depth],[s*(reach+.023),rise+.017,depth]],.063,11);
    const hand=[s*(reach+.039),rise+.009,depth-.026];
    orb(skin,...hand,.06,.043,.064);
    for (let i=0;i<4;i++) {
      const sign=i-1.5;
      const [x,y,z]=hand;
      const x1=x+s*.027;
      const start=[x1,y+.015,z+.021*sign];
      const finish=s<0?[x-.117+.008*abs(sign),y-.021-i*.005,z+.028*sign]:
        [x+.031,y+(i<2?.153:.05),z-(i<2?.075:.03)+.022*sign];
      thread(skin,[start,finish],v=>.014-.004*v,6);
      orb(skin,...finish,.01,.012,.009,6);
    }
    orb(skin,s*(reach+.043),rise+.031,depth-.066,.024,.03,.033);
  });
  return {joint,sway};
}

function head(body,mat) {
  const face=new THREE.Group();
  face.position.set(.012,1.525,-.128);
  face.rotation.y=-.32;
  body.add(face);
  batch(face,mat,({lathe,orb,thread,trace})=>{
    lathe(skin,[[.008,.033,.034,0,-.068],[.033,.058,.071,0,-.041],[.077,.085,.095,0,-.013],
      [.122,.092,.099,0,-.002],[.177,.087,.087],[.212,.071,.064],[.235,.027,.033]],18);
    orb(skin,0,.089,-.101,.013,.027,.016);
    thread(amber,[[-.025,.057,-.109],[0,.055,-.111],[.025,.057,-.109]],.0035);
    for(const s of [-1,1]) {
      orb(skin,s*.087,.099,.004,.014,.028,.017);
      thread(dark,[[s*.015,.126,-.102],[s*.048,.137,-.093],[s*.072,.142,-.071]],.005);
      thread(dark,[[s*.018,.112,-.103],[s*.046,.114,-.094],[s*.061,.118,-.084]],.003);
    }
    lathe(dark,[[.078,.084,.069,0,.043],[.17,.102,.115,0,.011],
      [.215,.087,.093],[.242,.063,.073],[.25,.019,.035]],20);
    orb(ink,0,.262,.031,.066,.068,.067);
    for (const s of [-1,1]) {
      for(let j=0;j<5;j++) {
        const k=j/4;
        trace(j%2?silk:dark,t=>[s*(.043+.053*sin(PI*t))*(1-.25*k),
          .19-.091*k+.045*t+.037*sin(t*PI),-.087+.181*t+.051*k],
          t=>.014+.008*sin(PI*t),10);
      }
      thread(ink,[[s*.082,.184,-.059],[s*.093,.076,-.051],[s*.105,.008,-.035],
        [s*.148,-.101,.097]],v=>.016*(1-v)+.001);
      trace(gold,t=>[s*(.038+.045*sin(PI*t)),.231+.087*t,.01+.041*t],.01,8);
      thread(sun,[[0,.265,.095],[s*.044,.303,.061],[s*.076,.332,.048]],v=>.013*(1-.68*v));
    }
    lathe(gold,[[.23,.076,.084,0,.022],[.243,.081,.081,0,.022],[.254,.073,.08,0,.023]]);
    thread(gold,[[-.123,.289,.035],[.119,.293,.035]],.008);
    orb(gold,0,.307,.075,.026,.033,.023);
    orb(light,0,.311,.092,.016,.02,.011);
  });
  return batch(body,mat,({trace,patch})=>{
    // Broad locks move together at the roots and separate into fine tips.
    for (let i=-5;i<=5;i++) {
      const s=i/5;
      const len=1-.222*abs(s)+.065*sin(i*6.7);
      function lock(u,v) {
        const a=u*tau,r=(.037+.013*cos(PI*v))*(1-v*v*v);
        return [
          .071*s+.211*v*s+.135*v*v+.033*sin(6*v+i)*v+sin(a)*r,
          1.687-(.942*v-.394*v*v)*len+.011*cos(i*2+v*4)+cos(a)*r,
          -.069+(.445*v+.529*v*v)*len+r*cos(a)-.032*s*s,
          v*v*.83,.21*s
        ];
      }
      patch(8,18,lock,u=>u<.19?0x24263a:u<.53?ink:dark);
      if (i%2===0) trace(0x38334a,t=>lock(.054,t),v=>.004*(1-v),14,4);
    }
    for (const s of [-1,1]) {
      function ribbon(u,v) {
        const f=(u-.5)*.048;
        return [s*(.039+.422*v+.04*sin(7*v)+f*cos(5*v)),
          1.782-.241*v+.052*sin(7*v)+f*sin(5*v),-.05+v*.897,
          .81*v*v,s*1.25];
      }
      patch(3,20,ribbon,s<0?jade:gold);
      trace(sun,v=>ribbon(1,v),.004,20,4);
    }
  });
}

export function createImmortal() {
  const root=new THREE.Group(),body=new THREE.Group();
  root.add(body);
  const cloth=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,
    specular:0x383039,shininess:19});
  const metal=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,
    specular:0xfef4c8,shininess:55});
  const glow=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  flyingSword(root,metal,glow);
  const robe=attire(body,cloth);
  const hair=head(body,cloth);
  const left=sleeve(body,cloth,-1),right=sleeve(body,cloth,1);
  function pose(time,bank=0,casting=0,dash=0) {
    const breath=.025*sin(time*2.2);
    // Rotate the two arms around their shoulders and bank into the turn.
    body.rotation.z=-bank*.141;
    body.rotation.x=-dash*.104;
    left.joint.rotation.z=breath+.047-dash*.108-bank*.12;
    right.joint.rotation.z=-.066-breath+casting*.21;
    right.joint.rotation.y=.17*casting;
    robe(time,bank,dash);
    hair(time,bank,dash);
    left.sway(time,bank,dash);
    right.sway(time,bank,dash);
  }
  pose(0);
  return {root,pose};
}
