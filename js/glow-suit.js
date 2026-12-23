import * as THREE from 'three';

const V=THREE.Vector3;
const bevel=[[-.66,1],[.66,1],[1,.56],[1,-.56],[.66,-1],[-.66,-1],[-1,-.56],[-1,.56]];
const round=Array.from({length:14},(_,i)=>[Math.sin(i*Math.PI/7),Math.cos(i*Math.PI/7)]);

// Batch all panels, piping and joints on a rigid body part into a single mesh.
function part(parent,material,build) {
  const positions=[],colors=[],ink=new THREE.Color();
  function tri(color,a,b,c) {
    ink.set(color);
    positions.push(...a,...b,...c);
    for(let i=0;i<3;i++) colors.push(ink.r,ink.g,ink.b);
  }
  function profile(color,sections,shape=bevel) {
    let last;
    for (const [y,w,d,x=0,z=0] of sections) {
      const ring=shape.map(([u,v])=>[x+u*w/2,y,z+v*d/2]);
      for (let i=0;i<shape.length;i++) {
        const j=(i+1)%shape.length;
        if (!last) tri(color,[x,y,z],ring[j],ring[i]);
        else {
          tri(color,last[i],last[j],ring[j]);
          tri(color,last[i],ring[j],ring[i]);
        }
      }
      last=ring;
    }
    for (let i=1;i<last.length-1;i++) tri(color,last[0],last[i],last[i+1]);
  }
  function panel(color,x,y,z,w,h,d) {
    const t=Math.min(w*.18,d*.18,h*.21);
    profile(color,[
      [y-h/2,w-t,d-t,x,z],[y-h/2+t,w,d,x,z],
      [y+h/2-t,w,d,x,z],[y+h/2,w-t,d-t,x,z]
    ]);
  }
  build(profile,panel,tri);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,material);
  parent.add(mesh);
  return mesh;
}

export function createSuit(boss=false,lane=0) {
  const root=new THREE.Group(), body=new THREE.Group(), head=new THREE.Group(), hand=new THREE.Group();
  root.add(body);
  body.add(head,hand);
  head.position.y=1.55;
  const ceramic=boss?0xffbd51:0xe8f5ff;
  const edge=boss?0xffe5a0:0xffffff;
  const trim=boss?0xb17131:0x839bbe;
  const accent=boss?0xff2478:0xff531f;
  const deep=boss?0x991049:0xb62514;
  const dark=0x101b31,gunmetal=0x324561,black=0x070d1a;
  const armor=new THREE.MeshPhongMaterial({vertexColors:true,specular:0x606d82,shininess:43});
  const lit=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});

  // Segmented breastplate, flexible waist and utility belt.
  part(body,armor,(shell,plate)=>{
    plate(dark,0,.94,0,.38,.20,.25);
    plate(gunmetal,0,1.045,0,.35,.23,.235);
    for(let i=0;i<3;i++) plate(i===2?trim:dark,0,1.05+i*.06,.10,.26+i*.018,.052,.075);
    plate(black,0,1.015,0,.403,.073,.29);
    plate(trim,0,1.012,.146,.13,.054,.032);
    plate(dark,0,1.012,.16,.066,.032,.02);
    plate(accent,0,1.012,.175,.039,.015,.008);
    plate(gunmetal,0,1.34,-.15,.37,.414,.165);
    shell(black,[[1.12,.30,.225],[1.33,.46,.295],[1.445,.51,.243],[1.52,.18,.17]]);
    shell(ceramic,[[1.154,.268,.22,0,.035],[1.21,.364,.282,0,.025],
      [1.367,.46,.321,0,.019],[1.453,.43,.255,0,.006],[1.49,.237,.22]]);
    shell(dark,[[1.46,.18,.185],[1.492,.256,.234],[1.533,.23,.215],[1.605,.15,.158]],round);
    for(const s of [-1,1]) {
      plate(gunmetal,s*.155,.988,.117,.09,.121,.089);
      plate(trim,s*.155,1.025,.16,.075,.032,.019);
      plate(accent,s*.188,1.361,.131,.036,.13,.059);
      plate(dark,s*.143,1.442,.111,.043,.086,.063);
      plate(trim,s*.143,1.459,.135,.049,.034,.026);
      plate(dark,s*.176,1.4,-.15,.098,.343,.155);
      plate(accent,s*.176,1.532,-.15,.074,.064,.13);
      if (boss) {
        shell(ceramic,[[1.318,.064,.09,s*.18,-.16],[1.48,.093,.136,s*.243,-.15],
          [1.686,.044,.077,s*.31,-.14]]);
        plate(accent,s*.31,1.68,-.14,.056,.057,.086);
      }
    }
  });

  if (!boss) {
    // Open faces and compact sports goggles for the three adult competitors.
    const index=lane+1;
    const skin=[0xc6784d,0xffbd8c,0xe99463][index];
    const hair=[0x241822,0x281b25,0x8b4021][index];
    const highlight=[0x38252f,0x573139,0xca7034][index];
    const lip=[0x742f21,0x963d38,0x8f3e2e][index];
    part(head,armor,(shell,plate)=>{
      shell(skin,[[-.055,.139,.132],[.091,.144,.153]],round);
      shell(skin,[[.009,.077,.078,0,.078],[.026,.121,.122,0,.069],
        [.065,.173,.168,0,.048],[.115,.204,.21,0,.028],[.177,.207,.233,0,.012],
        [.223,.191,.21,0,.005],[.267,.148,.15,0,-.002]],round);
      // Faceted bridge, lips and chin below the lens rims.
      shell(skin,[[.078,.027,.036,0,.127],[.09,.038,.042,0,.134],
        [.131,.018,.027,0,.121]]);
      plate(lip,0,.054,.132,.055,.008,.008);
      if (lane<0) {
        shell(highlight,[[.002,.072,.064,0,.083],[.02,.127,.109,0,.078],
          [.037,.144,.115,0,.072],[.044,.107,.067,0,.09]]);
      }
      for(const s of [-1,1]) {
        plate(skin,s*.101,.113,.012,.024,.066,.045);
        plate(hair,s*.098,.173,.014,.027,.096,.101);
        plate(dark,s*.115,.132,.004,.042,.107,.088);
        plate(trim,s*.136,.134,.01,.019,.08,.069);
        plate(accent,s*.137,.118,.045,.018,.042,.021);
        plate(black,s*.091,.145,.09,.033,.026,.116);
        plate(black,s*.052,.136,.126,.096,.062,.044);
      }
      plate(dark,0,.145,.14,.047,.021,.025);
      // Boom microphone along the jaw, leaving the mouth visible.
      shell(gunmetal,[[.061,.013,.017,.065,.133],[.069,.014,.016,.09,.102],
        [.112,.014,.018,.116,.038]]);
      plate(black,.064,.062,.137,.041,.022,.023);
      shell(hair,[[.106,.182,.111,0,-.059],[.211,.222,.222,0,-.021],
        [.242,.202,.232,0,-.008],[.271,.146,.169]],round);
      if (lane<0) {
        // Short coiled crop with a clean high fade.
        shell(hair,[[.203,.221,.239],[.221,.231,.263],[.265,.218,.247],
          [.289,.161,.201],[.296,.1,.11]],round);
        for(let i=-2;i<=2;i++) plate(highlight,.038*i,.267-.006*i*i,.098-.006*i*i,.055,.039,.055);
      } else if (!lane) {
        // High knot and swept bangs.
        shell(hair,[[.211,.215,.247],[.237,.218,.25],[.276,.154,.165]],round);
        shell(hair,[[.242,.097,.079,0,-.059],[.284,.142,.155,0,-.061],
          [.315,.109,.129,0,-.077],[.329,.059,.067,0,-.073]],round);
        plate(accent,0,.275,-.009,.101,.015,.041);
        shell(highlight,[[.168,.012,.017,-.09,.106],[.212,.055,.042,-.061,.109],
          [.245,.088,.054,-.018,.094],[.266,.052,.04,.019,.063]]);
      } else {
        // Side-swept copper quiff.
        shell(hair,[[.20,.204,.24,0,0],[.234,.23,.27,.001,.004],
          [.278,.198,.21,.014,.018],[.309,.114,.127,.041,.031]],round);
        shell(highlight,[[.184,.013,.013,-.089,.079],[.216,.068,.058,-.061,.109],
          [.258,.134,.064,-.003,.104],[.301,.096,.037,.055,.049]]);
      }
    });
    part(head,lit,(shell,plate)=>{
      for(const s of [-1,1]) {
        shell(0xff5416,[[.113,.054,.014,s*.049,.145],[.128,.081,.017,s*.052,.148],
          [.157,.081,.017,s*.053,.148]]);
        plate(0xffad27,s*.053,.145,.157,.077,.014,.004);
        plate(0xfff0a4,s*.053-.014,.148,.16,.024,.007,.003);
      }
    });
  } else {
    // A curved, mirrored face shield with a separate brow and chin guard.
    part(head,armor,(shell,plate)=>{
      shell(dark,[[0,.127,.152,0,.03],[.06,.207,.225,0,.022],[.18,.248,.268],
        [.244,.217,.232],[.278,.153,.19]],round);
      shell(ceramic,[[.191,.256,.297,0,.007],[.213,.267,.295],[.266,.219,.263],
        [.307,.153,.19],[.32,.08,.11]],round);
      plate(accent,0,.253,.124,.056,.089,.036);
      plate(trim,0,.31,.027,.054,.017,.123);
      shell(black,[[.1,.2,.197,0,.038],[.19,.262,.274,0,.024],[.218,.252,.276,0,.02]],round);
      shell(ceramic,[[.008,.122,.12,0,.071],[.034,.165,.126,0,.084],
        [.095,.195,.095,0,.07],[.113,.186,.093,0,.065]]);
      plate(dark,0,.062,.138,.10,.039,.029);
      for(const s of [-1,1]) {
        plate(gunmetal,s*.123,.144,-.012,.051,.139,.115);
        plate(ceramic,s*.143,.147,-.012,.029,.109,.096);
        plate(accent,s*.115,.121,.045,.04,.083,.038);
        shell(trim,[[.032,.028,.044,s*.064,.105],[.12,.041,.044,s*.1,.074]]);
      }
    });
    part(head,lit,(shell,plate,tri)=>{
      const stripe=boss?[0x8e0344,0xff207b,0xff90c0,0xffe1f3,0xf3136c]:
        [0xb62614,0xff5913,0xffc333,0xfff8cb,0xff9224];
      const row=[.092,.113,.154,.17,.178,.201];
      function point(i,y) {
        const a=i*.22;
        return [.127*Math.sin(a),y+.025*Math.sin(a)**2*(.2-y)/.11,.026+.145*Math.cos(a)];
      }
      for(let k=0;k<stripe.length;k++) for(let i=-5;i<5;i++) {
        const a=point(i,row[k]),b=point(i+1,row[k]),c=point(i+1,row[k+1]),d=point(i,row[k+1]);
        const color=Math.abs(i+.5)>3.5?stripe[1]:stripe[k];
        tri(color,a,b,c);tri(color,a,c,d);
      }
      plate(accent,0,.064,.154,.055,.009,.004);
    });
  }

  const limbs=[];
  for (const s of [-1,1]) {
    const thigh=part(root,armor,(shell,plate)=>{
      shell(dark,[[-.458,.13,.13],[-.12,.188,.193],[.045,.145,.156]]);
      shell(ceramic,[[-.342,.126,.131,0,.013],[-.31,.16,.174,0,.012],
        [-.131,.188,.218,0,.006],[-.09,.147,.181]]);
      plate(gunmetal,s*.083,-.206,-.009,.061,.165,.132);
      plate(accent,s*.03,-.257,.097,.048,.092,.027);
      plate(dark,0,-.381,0,.154,.086,.167);
    });
    const shin=part(root,armor,(shell,plate)=>{
      shell(black,[[-.454,.119,.125],[-.18,.153,.168],[.041,.123,.136]]);
      shell(ceramic,[[-.372,.113,.137,0,.012],[-.333,.135,.16,0,.011],
        [-.132,.158,.191,0,.013],[-.109,.131,.157,0,.013]]);
      plate(trim,0,-.228,.104,.039,.18,.018);
      plate(gunmetal,0,-.006,.046,.164,.16,.155);
      plate(ceramic,0,-.015,.115,.151,.129,.063);
      plate(accent,0,-.014,.143,.083,.032,.019);
    });
    const boot=part(root,armor,(shell,plate)=>{
      plate(black,0,-.091,.068,.16,.048,.297);
      plate(gunmetal,0,-.044,.069,.159,.086,.286);
      plate(dark,0,.005,0,.145,.15,.157);
      plate(trim,0,-.047,.15,.161,.072,.145);
      plate(accent,0,.035,0,.147,.025,.163);
    });
    const upper=part(body,armor,(shell,plate)=>{
      plate(dark,0,-.158,0,.137,.36,.147);
      plate(ceramic,0,-.174,0,.15,.15,.158);
      plate(gunmetal,0,-.28,0,.143,.088,.161);
      plate(deep,0,-.095,0,.178,.092,.192);
    });
    const lower=part(body,armor,(shell,plate)=>{
      plate(dark,0,-.15,0,.105,.345,.118);
      shell(ceramic,[[-.238,.102,.124],[-.19,.128,.14],[-.07,.145,.158],[-.046,.134,.135]]);
      plate(accent,0,-.078,0,.148,.046,.158);
      plate(gunmetal,0,-.25,0,.122,.06,.135);
      if (s>0) plate(black,0,-.316,0,.127,.13,.117);
    });
    // The pauldrons float over the armature rather than rotate through the helmet.
    part(body,armor,(shell,plate)=>{
      shell(ceramic,[[1.323,.146,.181,s*.299,0],[1.385,.214,.234,s*.28,0],
        [1.47,.176,.216,s*.244,0],[1.496,.128,.16,s*.228,0]]);
      plate(accent,s*.294,1.395,.096,.099,.06,.039);
      if (boss) {
        shell(trim,[[1.356,.083,.184,s*.362,0],[1.484,.112,.245,s*.342,-.01],
          [1.55,.128,.138,s*.334,-.021]]);
        plate(accent,s*.363,1.488,.089,.085,.05,.074);
      }
    });
    limbs.push({s,thigh,shin,boot,upper,lower,hip:new V(),ankle:new V(),knee:new V(),
      shoulder:new V(s*.259,1.405,0),elbow:new V(),wrist:new V()});
  }

  // A compact tag pistol. The muzzle and light share one transform for accurate rays.
  part(hand,armor,(shell,plate)=>{
    plate(dark,0,.015,0,.085,.205,.085);
    plate(black,0,0,.006,.118,.121,.12);
    for(let i=0;i<3;i++) plate(gunmetal,0,.035-i*.032,.061,.102,.027,.027);
    plate(dark,0,.098,.065,.113,.107,.276);
    plate(ceramic,0,.107,.065,.125,.075,.218);
    plate(accent,0,.108,.16,.131,.078,.038);
    plate(gunmetal,0,.155,.011,.074,.041,.06);
  });
  const muzzle=new THREE.Object3D();
  muzzle.position.set(0,.098,.208);
  hand.add(muzzle);
  const lens=new THREE.Mesh(new THREE.CircleGeometry(.043,12),
    new THREE.MeshBasicMaterial({color:accent,toneMapped:false}));
  muzzle.add(lens);
  const hot=new THREE.Mesh(new THREE.CircleGeometry(.029,12),
    new THREE.MeshBasicMaterial({color:0xfff5ce,toneMapped:false}));
  hot.position.z=.002;
  muzzle.add(hot);

  const axis=new V(),across=new V(),out=new V(),m=new THREE.Matrix4();
  function connect(mesh,top,end,length) {
    axis.subVectors(top,end);
    mesh.scale.y=axis.length()/length;
    axis.normalize();
    across.set(1,0,0);
    out.crossVectors(across,axis).normalize();
    across.crossVectors(axis,out);
    mesh.quaternion.setFromRotationMatrix(m.makeBasis(across,axis,out));
    mesh.position.copy(top);
  }
  function pose(time,walk,charge,hit) {
    const cycle=time*9.6,stride=Math.cos(cycle)*walk;
    const bob=.004*Math.sin(time*3)-.025*Math.abs(stride);
    armor.emissive.setRGB(.74*hit,.32*hit,.14*hit);
    body.position.set(0,bob,-.057*hit);
    body.rotation.y=.07*stride;
    head.rotation.x=.025*Math.sin(time*2.9)-.13*hit+.05*charge;
    head.rotation.y=-body.rotation.y;
    hand.position.set(-.39+.022*stride,1.19-.035*Math.abs(stride)+.018*charge,.44+.036*charge);
    hand.rotation.x=.055*Math.abs(stride)-.21*hit;
    hand.rotation.y=.077;
    hot.scale.setScalar(.4+charge*.98);
    lens.scale.setScalar(1+charge*.42);
    for(const {s,thigh,shin,boot,upper,lower,hip,ankle,knee,shoulder,elbow,wrist} of limbs) {
      hip.set(s*.102,.935+bob,-.017*hit);
      ankle.set(s*(.246-.068*walk),.115+.085*Math.max(0,s*Math.sin(cycle))*walk,
        s*(.142*(1-walk)+.203*stride));
      // Two equal segments, knee projected forward from the hip-ankle midpoint.
      axis.subVectors(ankle,hip);
      const h=Math.sqrt(Math.max(.001,.44**2-.25*axis.lengthSq()));
      axis.normalize();
      out.set(0,0,1).addScaledVector(axis,-axis.z).normalize();
      knee.lerpVectors(hip,ankle,.5).addScaledVector(out,h);
      connect(thigh,hip,knee,.44);
      connect(shin,knee,ankle,.44);
      boot.position.copy(ankle);boot.rotation.y=s*.16;
      if (s<0) {
        elbow.set(-.391,1.173+.018*charge,.155+.04*charge);
        wrist.copy(hand.position);
      } else {
        elbow.set(.363,1.098+.035*stride,.068-.092*stride);
        wrist.set(.163,1.105+.073*stride,.272-.062*stride);
      }
      connect(upper,shoulder,elbow,.316);
      connect(lower,elbow,wrist,.30);
    }
  }
  pose(0,0,0,0);
  return {root,pose,muzzle};
}
