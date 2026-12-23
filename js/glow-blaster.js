import * as THREE from 'three';

// A view model in camera space. Local +Z runs from the emitter to the stock.
// Batch the hard surfaces and light pipes separately, including both gloves.
export function createBlaster() {
  const root=new THREE.Group(), rig=new THREE.Group(), muzzle=new THREE.Object3D();
  root.add(rig);
  rig.add(muzzle);
  const shell={positions:[],colors:[]}, lights={positions:[],colors:[]};
  const white=0xeaf4ff, silver=0x88a9c4, navy=0x213352, black=0x101a2a;
  const rubber=0x202a37, grip=0x374560, gold=0xff9d29, neon=-1;
  const paint=new THREE.Color();
  function face(color,a,b,c,d) {
    const buf=color===neon?lights:shell;
    paint.setHex(color===neon?0xffffff:color);
    for (const xyz of d?[a,b,c,a,c,d]:[a,b,c]) {
      buf.positions.push(...xyz);
      buf.colors.push(paint.r,paint.g,paint.b);
    }
  }
  function stitch(color,a,b) {
    for (let i=0;i<a.length;i++) {
      const j=(i+1)%a.length;
      face(color,a[i],a[j],b[j],b[i]);
    }
  }
  // Each section is [z, half-width, half-height, chamfer, x, y].
  function plate(color,...sections) {
    let last;
    sections.forEach(([z,w,h,r,x=0,y=0],i)=>{
      const loop=[[w-r,h],[-w+r,h],[-w,h-r],[-w,-h+r],
        [-w+r,-h],[w-r,-h],[w,-h+r],[w,h-r]].map(([a,b])=>[a+x,b+y,z]);
      if (last) stitch(color,last,loop);
      if (!i || i===sections.length-1) {
        for (let k=1;k<7;k++) face(color,loop[0],loop[i?k:k+1],loop[i?k+1:k]);
      }
      last=loop;
    });
  }
  function block(color,x,y,z,w,h,d,r=Math.min(w,h)*.2) {
    plate(color,[z-d/2,w/2,h/2,r,x,y],[z+d/2,w/2,h/2,r,x,y]);
  }
  function ring(color,z,d,r,hole=0,y=0) {
    const loop=(z,r)=>Array.from({length:16},(_,i)=>{
      const a=(i+.5)*Math.PI/8;
      return [Math.cos(a)*r,Math.sin(a)*r+y,z];
    });
    const a=loop(z,r),b=loop(z+d,r),c=loop(z+d,hole),e=loop(z,hole);
    stitch(color,a,b);stitch(color,b,c);stitch(color,e,a);
    if (hole) stitch(color,c,e);
  }
  function limb(color,p,q,r,s=r) {
    const a=new THREE.Vector3(...p),b=new THREE.Vector3(...q);
    const n=b.clone().sub(a).normalize();
    const u=new THREE.Vector3(0,1,0).cross(n).normalize(),v=n.clone().cross(u);
    const loop=(center,r)=>Array.from({length:10},(_,i)=>{
      const t=i*Math.PI/5;
      return center.clone().addScaledVector(u,Math.cos(t)*r).addScaledVector(v,Math.sin(t)*r).toArray();
    });
    const start=loop(a,r),end=loop(b,s);
    stitch(color,start,end);
    for (let i=0;i<10;i++) {
      const j=(i+1)%10;
      face(color,p,start[j],start[i]);face(color,q,end[i],end[j]);
    }
  }

  // Forward ceramic shroud and luminous induction coils.
  ring(black,0,.205,.035);
  ring(silver,.002,.012,.041);
  ring(neon,.016,.009,.041);
  ring(navy,.026,.064,.045);
  ring(white,.033,.038,.047);
  ring(gold,.072,.01,.046);
  ring(neon,.094,.095,.039);
  for (let i=0;i<4;i++) ring(navy,.10+.024*i,.011,.046);
  block(black,0,-.042,.148,.05,.031,.221);
  block(navy,0,.042,.147,.041,.012,.148);
  block(neon,0,.05,.151,.008,.005,.12);
  // Offset, chamfered armor gives the receiver a stepped silhouette.
  plate(navy,[.175,.043,.04,.014],[.215,.071,.062,.019],
    [.495,.074,.064,.017],[.57,.06,.058,.012],[.78,.05,.056,.01]);
  plate(white,[.184,.05,.04,.014,0,.007],[.213,.073,.055,.021,0,.01],
    [.358,.075,.055,.016,0,.01],[.399,.065,.048,.015,0,.013]);
  block(black,0,.066,.36,.092,.012,.249);
  block(silver,0,.073,.36,.075,.006,.232);
  for (let i=0;i<9;i++) block(navy,0,.078,.268+i*.023,.065,.006,.012);
  for (const side of [-1,1]) {
    block(navy,side*.074,.007,.286,.009,.044,.138);
    block(neon,side*.079,.019,.287,.004,.008,.118);
    for (let i=0;i<4;i++) {
      const z=.243+i*.029;
      plate(silver,[z,.002,.011,.001,side*.08,-.003],
        [z+.009,.002,.011,.001,side*.08,-.003]);
    }
    block(gold,side*.068,.013,.38,.01,.052,.015);
  }
  // Recessed energy cell and rear vents.
  block(black,0,.01,.49,.155,.082,.166);
  block(neon,0,.019,.49,.159,.017,.137);
  for(let i=0;i<3;i++) block(navy,0,.016,.452+i*.034,.162,.042,.009);
  plate(white,[.525,.077,.047,.012,0,.006],[.55,.088,.061,.021,0,.011],
    [.638,.088,.061,.021,0,.011],[.676,.07,.053,.018,0,.005]);
  block(navy,0,.073,.594,.087,.006,.099);
  block(neon,0,.078,.595,.043,.004,.063);
  for(let i=0;i<3;i++) block(navy,0,.081,.578+i*.019,.05,.003,.004);
  for (const side of [-1,1]) {
    block(navy,.053*side,.072,.592,.011,.005,.071);
    block(gold,.053*side,.075,.568,.008,.002,.021);
  }
  block(gold,0,.013,.658,.165,.084,.016,.014);
  for(let i=0;i<3;i++) {
    const z=.556+i*.022;
    face(navy,[-.089,.038,z],[-.089,.038,z+.012],
      [-.089,-.009,z+.033],[-.089,-.009,z+.021]);
  }
  // Open reflex sight, with a lit edge on the rear bezel.
  block(black,0,.071,.471,.059,.018,.069);
  ring(navy,.44,.056,.032,.023,.097);
  ring(silver,.496,.008,.033,.023,.097);
  ring(neon,.504,.002,.027,.024,.097);
  ring(neon,.49,.002,.003,0,.097);
  block(gold,-.032,.096,.474,.009,.016,.03);
  block(gold,.032,.096,.474,.009,.016,.03);

  // Support arm, glove cuff, fingers around the foregrip and braced thumb.
  block(black,0,-.081,.324,.072,.134,.082,.012);
  limb(navy,[-.267,-.095,.65],[-.133,-.095,.375],.075,.049);
  limb(white,[-.214,-.095,.55],[-.146,-.095,.402],.072,.059);
  limb(gold,[-.151,-.095,.416],[-.145,-.095,.402],.06);
  limb(black,[-.146,-.095,.404],[-.121,-.092,.361],.055,.051);
  limb(neon,[-.138,-.094,.388],[-.134,-.094,.38],.055);
  limb(rubber,[-.127,-.095,.375],[-.062,-.091,.309],.048,.053);
  for (let i=0;i<4;i++) {
    const y=-.061-i*.022;
    limb(grip,[-.068,y,.31],[-.037,y,.278],.014);
    limb(rubber,[-.041,y,.278],[.016,y,.272],.013);
  }
  limb(grip,[-.108,-.067,.361],[-.093,-.038,.311],.022,.02);
  limb(rubber,[-.093,-.038,.311],[-.083,-.034,.268],.02,.015);
  block(navy,0,-.103,.539,.071,.136,.079);
  limb(black,[.013,-.102,.573],[.109,-.111,.675],.046,.056);
  for (let i=0;i<3;i++) {
    const y=-.075-.025*i;
    limb(grip,[-.037,y,.552],[-.025,y,.493],.014);
  }
  const lamp=new THREE.MeshBasicMaterial();
  function batch(buf,material) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(buf.positions,3));
    if (material.vertexColors) geo.setAttribute('color',new THREE.Float32BufferAttribute(buf.colors,3));
    geo.computeVertexNormals();
    rig.add(new THREE.Mesh(geo,material));
  }
  batch(shell,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.16}));
  batch(lights,lamp);

  function pose(time,recoil,reload,boost) {
    const dip=Math.sin(Math.PI*reload);
    const lift=.002*Math.sin(time*2.2);
    rig.position.set(.17+.032*dip,-.168+lift+.021*recoil-.152*dip,-1+.047*recoil+.054*dip);
    rig.rotation.set(.055-.036*recoil+.18*dip,.047-.12*dip,-.035+.64*dip);
    lamp.color.setHex(boost?0xff578d:0x48f5ff);
  }
  pose(0,0,0,false);
  return {root,muzzle,pose};
}
