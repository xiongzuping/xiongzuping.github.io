// Night scenery in the lotus renderer's 1000 × 800 coordinate system.
// The entire landscape is baked into the still sky, behind both moving layers.
export function paintMoonrise(c) {
  let seed=4093;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tau=2*Math.PI;
  function glow(x,y,w,h,ink) {
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function disk(x,y,r,ink) {
    c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  c.save();
  const mx=320,my=134,r=41;
  glow(mx,my,247,210,'#95cfff34');
  glow(mx,my,132,132,'#ffc58c31');
  glow(mx,my,72,72,'#ffdca763');
  glow(mx,my,50,50,'#fff1bfc9');
  const ivory=c.createRadialGradient(mx-12,my-19,4,mx,my,r);
  ivory.addColorStop(0,'#fffcea');ivory.addColorStop(.84,'#ffe4b3');
  ivory.addColorStop(.98,'#ffefca');ivory.addColorStop(1,'#fffce5');
  disk(mx,my,r,ivory);
  c.save();c.clip();
  // Soft lunar maria, broken up at two scales, with a pale sunward rim.
  for(const [x,y,size] of [[-24,-6,14],[-10,-21,13],[10,-12,9],[24,-6,7],
    [17,5,12],[-32,12,9],[-14,16,8],[-4,11,5],[29,18,4]]){
    glow(mx+x,my+y,size*1.4,size*1.25,'#ae734739');
    for(let i=0;i<36;i++){
      const a=tau*rand(),d=size*rand();
      disk(mx+x+d*Math.cos(a),my+y+d*Math.sin(a),.45+rand()*size*.38,'#925c370c');
    }
  }
  for(let i=0;i<220;i++)
    disk(mx-r+2*r*rand(),my-r+2*r*rand(),.2+rand()*1.35,rand()>.5?'#fffde977':'#b58f601f');
  c.restore();
  for(const [x,y,w] of [[263,152,77],[364,162,69],[414,165,50],[247,114,52]]){
    glow(x,y,w,2.6,'#ffe2b840');glow(x,y+2,w*.93,8,'#f8dab927');
  }

  // Displace the mountain profiles at successively finer scales. The same
  // seed keeps the silhouette and the folds in place during a resize.
  function ridge(profile,peak,base,ink,foot,edge) {
    const points=[profile[0]];
    function split([x,y],[u,v]) {
      if(u-x<=1.4){points.push([u,v]);return;}
      const mid=[(x+u)/2,(y+v)/2+(rand()-.5)*Math.min(19,(u-x)**.78*1.37)];
      split([x,y],mid);split(mid,[u,v]);
    }
    for(let i=1;i<profile.length;i++)split(profile[i-1],profile[i]);
    c.save();
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    c.lineWidth=1.25;c.strokeStyle=edge;c.stroke();
    c.lineTo(1000,610);c.lineTo(0,610);c.closePath();
    const slope=c.createLinearGradient(0,peak,0,base);
    slope.addColorStop(0,ink);slope.addColorStop(.72,foot);slope.addColorStop(1,foot+'00');
    c.fillStyle=slope;c.fill();c.clip();
    // Crags are lit from the moon side. Group short brush strokes into folds.
    const wash=c.createLinearGradient(0,peak,0,base);
    wash.addColorStop(0,edge);wash.addColorStop(.85,'#b7dcff00');
    c.fillStyle=wash;
    for(let i=6;i<points.length-6;i++){
      const [x,y]=points[i],side=x<mx?1:-1;
      const face=(points[i+5][1]-points[i-5][1])*side;
      const h=6+rand()*(base-y)*.34,drift=h*side*(.55+.27*Math.cos(x*.13));
      c.globalAlpha=face>0 ? .12+rand()*.27 : .04;
      c.beginPath();c.moveTo(x,y-1);
      c.quadraticCurveTo(x+drift*.16,y+h*.49,x+drift,y+h);
      c.lineTo(x+drift*.34+side*(2+4*rand()),y+h*.56);c.fill();
    }
    c.restore();
  }
  function mist(y,height,ink) {
    for(let i=0;i<15;i++){
      const x=i*74,dy=height*(rand()-.5),w=85+rand()*126;
      glow(x,y+dy,w,height*(.32+rand()*.65),ink);
    }
  }
  glow(326,405,351,168,'#8acff960');
  glow(856,383,296,226,'#a49bde54');
  ridge([[0,411],[109,395],[159,356],[181,363],[216,308],[244,354],[272,374],
    [325,357],[370,375],[441,419],[659,406],[786,362],[804,370],[864,293],
    [878,322],[891,315],[936,372],[955,364],[1000,397]],
    288,523,'#263f5b','#496587','#ffe5b657');
  mist(409,54,'#add5fd39');
  ridge([[0,461],[62,409],[102,374],[128,393],[151,391],[212,423],[248,386],
    [268,364],[294,392],[362,426],[487,475],[665,488],[724,415],[805,368],
    [865,418],[928,388],[962,371],[1000,404]],
    355,560,'#142e4b','#344e71','#91c6ed49');
  mist(463,46,'#aacde240');
  mist(434,12,'#b3d0ef23');
  ridge([[0,436],[70,471],[140,443],[170,466],[194,433],[216,446],[295,494],
    [468,555],[633,554],[725,506],[802,484],[859,469],[930,424],[967,445],[1000,412]],
    406,580,'#0c213b','#213d5f','#9fb8d52e');
  mist(529,43,'#8cb5e125');
  glow(30,410,196,271,'#030d22b0');
  glow(515,385,322,176,'#19243d54');
  c.restore();
}

// The caustics sit under the fish. Cache broken strokes in separate bands,
// then drift them at different speeds on the existing pond clock.
export function lanternLight() {
  const bands=[];
  for(let i=0;i<3;i++){
    const strip=document.createElement('canvas');
    strip.width=320;strip.height=224;
    const g=strip.getContext('2d');
    g.scale(2,2);
    function flare(x,y,w,h,ink){
      g.save();g.translate(x,y);g.scale(w,h);
      const glow=g.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,ink);glow.addColorStop(1,ink.slice(0,7)+'00');
      g.fillStyle=glow;g.fillRect(-1,-1,2,2);g.restore();
    }
    if(!i){
      flare(80,42,65,44,'#ff3b2075');
      flare(80,52,26,53,'#ff512e95');
      flare(80,45,10,41,'#ffb1488a');
      flare(80,21,68,2,'#ff8d5366');
    }
    for(let n=0;n<14;n++){
      const a=(n+.36*i)/14,y=19+78*a**1.65;
      const x=80+Math.sin(137*n+31*i)*(4+a*18);
      const w=4+(10+5*Math.sin(n*29+i))*(.7+1.8*a);
      g.globalAlpha=(1-a*a)*(.85+.15*Math.sin(n*11+3*i));
      flare(x,y,w*1.6,2.4,'#ff583985');
      flare(x,y,w,.85+1.55*a,'#ffbc67');
      flare(x,y,w*.47,.64+a,'#fff6ce');
    }
    bands.push(strip);
  }
  return (c,t,x,lane)=>{
    const p=t*.9+lane*5;
    for(let i=0;i<bands.length;i++){
      const wave=Math.sin(p*(1+i*.27)+i*4);
      c.globalAlpha=(i ? .52 : .73)+.19*wave;
      const dx=5*Math.sin(t*.55+lane*3)+wave*(2+3*i);
      c.drawImage(bands[i],x-80+dx,606+wave*1.4,160,112+wave*5);
    }
  };
}
