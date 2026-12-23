import * as THREE from 'three';

// Static geometry is shared by the scenery instances. Keep lamps separate so
// the mountain fog still affects them, even on the shaded side of a roof.
const V=THREE.Vector3, tau=Math.PI*2;
const timber=0x492529,red=0x913e2f,gold=0xdb9f4a,slate=0x193646,stone=0x74888c;
function build(temple) {
  const root=new THREE.Group(),ink=new THREE.Color();
  const lit={xyz:[],rgb:[]},lamps={xyz:[],rgb:[]};
  function tri(color,a,b,c) {
    const out=color<0?lamps:lit;
    ink.setHex(Math.abs(color));
    out.xyz.push(...a,...b,...c);
    for(let i=0;i<3;i++) out.rgb.push(ink.r,ink.g,ink.b);
  }
  function quad(color,a,b,c,d) {
    tri(color,a,b,c);tri(color,a,c,d);
  }
  function box(color,x,y,z,w,h,d) {
    const a=x-w/2,b=x+w/2,p=z-d/2,q=z+d/2;
    const ring=t=>[[a,t,q],[b,t,q],[b,t,p],[a,t,p]];
    const lo=ring(y-h/2),hi=ring(y+h/2);
    quad(color,...hi);quad(color,lo[3],lo[2],lo[1],lo[0]);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      quad(color,lo[i],lo[j],hi[j],hi[i]);
    }
  }
  function limb(color,a,b,r,s=r,n=5) {
    const axis=new V().subVectors(new V(...b),new V(...a)).normalize();
    const u=axis.clone().cross(Math.abs(axis.y)>.8?new V(1,0,0):new V(0,1,0)).normalize();
    const v=axis.clone().cross(u);
    let last;
    for(let i=0;i<=n;i++) {
      const t=i*tau/n;
      const d=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t));
      const p=new V(...a).addScaledVector(d,r).toArray(),q=new V(...b).addScaledVector(d,s).toArray();
      if(last) quad(color,last[0],p,q,last[1]);
      last=[p,q];
    }
  }
  function pine(x,y,z,k,direction) {
    const local=(a,b,c)=>[x+direction*a*k,y+b*k,z+c*k];
    const bark=0x4f4034;
    // Irregular overlapping umbrellas of needles on a bent trunk.
    function crown(cx,cy,cz,w,seed) {
      const point=(a,h,r)=>local(cx+w*Math.cos(a)*r,cy+h*w,cz+w*Math.sin(a)*r*.82);
      const top=point(0,.41,0),base=point(0,-.21,0);
      let prev;
      for(let i=0;i<=8;i++) {
        const a=i*tau/8,flute=Math.cos(a*3+seed);
        const rim=point(a,-.055+.075*flute,1+.135*flute);
        const rise=point(a,.19+.065*flute,.78);
        if(prev) {
          tri(i%3?0x2e6352:0x497660,prev[1],top,rise);
          quad(i%2?0x1c4d46:0x19433f,prev[0],prev[1],rise,rim);
          tri(0x143739,base,prev[0],rim);
        }
        prev=[rim,rise];
      }
    }
    const trunk=[[0,0,0],[-.07,.34,0],[.065,.61,.03],[.015,.86,.055],[.24,1.12,0],[.21,1.31,-.04],[.4,1.48,-.02]];
    for(let i=1;i<trunk.length;i++) {
      limb(bark,local(...trunk[i-1]),local(...trunk[i]),.077-i*.01,.067-i*.01);
    }
    for(const [idx,b,h,c,w] of [[2,.53,.8,.15,.31],[3,-.31,.95,.18,.29],[3,.07,1,-.31,.33],[4,.68,1.21,-.11,.26],[5,.035,1.32,.16,.22],[6,.43,1.48,-.02,.34]]) {
      const mid=local((b+trunk[idx][0])*.5,h-.14,c*.8);
      limb(bark,local(...trunk[idx]),mid,.029,.02);
      limb(bark,mid,local(b,h,c),.021,.011);
      crown(b,h,c,w,idx);
      crown(b+.59*w,h+.085*w,c-.14*w,.66*w,idx+.7);
    }
  }

  // Four swept tile planes meet at raised hip ridges. The eaves flare
  // upwards at the corners, independently of the central roof pitch.
  function roof(x,y,z,w,h) {
    for(let face=0;face<4;face++) {
      const a=face*tau/4,cs=Math.cos(a),sn=Math.sin(a);
      function tile(u,r,dy=0) {
        const corner=u**4;
        const d=r*w*(1+.085*corner);
        return [x+(u*cs+sn)*d,y+h*((1-r)**2+.49*corner*r**4)+dy,z+(cs-u*sn)*d];
      }
      for(let i=-4;i<4;i++) {
        const u=i/4,v=u+.25;
        for(const [r,s] of [[0,.3],[.3,.61],[.61,.85],[.85,1]]) {
          const c=i%2?0x204458:slate;
          if (r===0) tri(c,tile(u,r),tile(u,s),tile(v,s));
          else quad(c,tile(u,r),tile(u,s),tile(v,s),tile(v,r));
        }
        quad(0x385962,tile(u,1),tile(u,1,-.038),tile(v,1,-.038),tile(v,1));
        quad(gold,tile(u,1,-.038),tile(u,1,-.061),tile(v,1,-.061),tile(v,1,-.038));
        quad(timber,tile(u,1,-.061),tile(v,1,-.061),tile(v,.51,-.103),tile(u,.51,-.103));
      }
      for(let i=0;i<5;i++) limb(0x66857d,tile(1,i/5),tile(1,(i+1)/5),.028,.028,4);
      limb(gold,tile(1,1,-.014),tile(1,1.025,.103),.035,.006);
    }
  }
  function tower(x,z,base,k,count) {
    const first=base+.64*k;
    for(let i=0;i<count;i++) {
      const cap=first+i*.553*k;
      const span=(1.19-.107*i)*k;
      const size=span*1.11;
      const bottom=i===0?base:cap-.42*k;
      const height=cap-bottom,mid=(cap+bottom)/2;
      box(0xd1c4a8,x,mid,z,size,height,size);
      box(timber,x,bottom,z,size*1.23,.078*k,size*1.23);
      box(red,x,cap-.088*k,z,size*1.25,.092*k,size*1.25);
      box(timber,x,cap,z,size*1.4,.069*k,size*1.4);
      for(const s of [-1,1]) {
        for(const t of [-1,1]) {
          const leg=size*.528;
          box(red,x+s*leg,mid,z+t*leg,.091*k,height,.091*k);
          box(gold,x+s*leg,cap-.152*k,z+t*leg,.1*k,.034*k,.1*k);
        }
        // Recessed windows and red lattices on both axes.
        for(let j=-1;j<=1;j++) {
          const offset=size*j*.28;
          for(const swap of [true,false]) {
            function face(color,d,w,h) {
              const point=(u,v)=>[x+(swap?offset+u:s*d),mid-.035*k+v,z+(swap?s*d:offset+u)];
              quad(color,point(-w,-h),point(w,-h),point(w,h),point(-w,h));
            }
            face(timber,size*.5+.006,size*.108,height*.275);
            face(-0xffba5b,size*.5+.012,size*.081,height*.205);
            face(red,size*.5+.018,.011*k,height*.215);
          }
        }
      }
      roof(x,cap,z,span,(i===count-1 ? .492 : .412)*k);
    }
    const tip=first+(count-1)*.553*k+.472*k;
    const post=y=>[x,tip+y*k,z];
    limb(gold,post(0),post(.465),.068*k,.006*k,8);
    for(const [dy,r] of [[.05,.126],[.158,.083],[.246,.054]]) {
      limb(gold,post(dy-.032),post(dy),r*.55*k,r*k,8);
      limb(gold,post(dy),post(dy+.037),r*k,.015*k,8);
    }
  }
  if (temple) {
    box(stone,0,.032,0,5.18,.166,2.71);
    box(0xa8af9f,0,.127,0,5.25,.071,2.78);
    box(stone,-.56,.212,-.4,1.93,.135,1.89);
    box(0xcac5aa,-.56,.292,-.4,2.03,.064,1.96);
    tower(-.56,-.4,.324,1,5);
    tower(1.59,.19,.169,.666,2);
    for(let i=0;i<8;i++) {
      const h=.326-.04*i;
      box(0xc1c3b2,-.56,h/2,.72+i*.171,.96,h,.174);
    }
    for(const s of [-1,1]) {
      const x=-.56+s*.531;
      limb(0x9baea8,[x,.433,.59],[x,.12,1.91],.07,.07,5);
      for(const z of [.605,1.91]) box(stone,x,z<1 ? .38 : .143,z,.131,.325,.136);
    }
    for(let i=0;i<6;i++) {
      const x=.173+.438*i;
      box(stone,x,.295,1.26,.067,.335,.067);
      box(0xcdc6aa,x,.48,1.26,.105,.061,.105);
    }
    box(0xadb5a3,1.268,.374,1.26,2.226,.047,.044);
    pine(-2.27,.135,.61,1.23,-1);
    pine(-2.08,.145,-1.11,.79,1);
    pine(2.35,.141,-.72,.92,1);
  } else pine(0,0,0,1,1);

  for(const batch of [lit,lamps]) {
    if(!batch.xyz.length) continue;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(batch.xyz,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(batch.rgb,3));
    geo.computeVertexNormals();
    const options={side:THREE.DoubleSide,vertexColors:true};
    const mat=batch===lamps?new THREE.MeshBasicMaterial(options):new THREE.MeshLambertMaterial(options);
    root.add(new THREE.Mesh(geo,mat));
  }
  return root;
}

let temple,pine;
export function createTemple() {return (temple??=build(true)).clone();}
export function createPine() {return (pine??=build(false)).clone();}
