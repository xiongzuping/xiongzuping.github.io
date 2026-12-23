// Two schematic trans amide links. R denotes a chain continuation. Only the
// displayed donor is methylated. No distance or spectrum is calculated.
const donor = {
  O1:['O',70,100], C1:['C',133,87], R1:['R',155,23],
  N1:['N',182,137], H:['H',238,125], R2:['R',161,207]
};
const acceptor = {
  O2:['O',345,102], C2:['C',408,119], R3:['R',427,189],
  N2:['N',462,79], R4:['R',441,23], H2:['H',514,95]
};
const bonds = [
  ['R1','C1'],['C1','O1',2],['C1','N1'],['N1','H'],['N1','R2'],
  ['O2','C2',2],['C2','R3'],['C2','N2'],['N2','H2'],['N2','R4']
];
const sizes = {C:22,N:24,H:17,O:23,R:18,'CH₃':30};
const colors = {
  C:['#dfecff','#799ac9','#263865','#96bcf6'],
  N:['#d5feff','#337ddb','#142e91','#58deff'],
  H:['#ffffff','#e1eeff','#8aaed9','#ecfeff'],
  O:['#fff1da','#ee766a','#941e44','#ffac7b'],
  R:['#9db8ee','#465a92','#182440','#6a9ee3'],
  'CH₃':['#fff6d5','#ffbc64','#9f4918','#ffdfa8']
};

function geometry(state) {
  // At the alignment pose N–H points towards the carbonyl oxygen.
  const {methylated,tilt} = state;
  const theta = methylated ? -1.02 : (tilt-62)*.014;
  const points = {};
  for (const [id,[label,x,y]] of Object.entries(donor)) {
    const changed = id==='H' && methylated;
    points[id] = {label:changed ? 'CH₃' : label,
      x:(changed ? 256 : x) - (methylated ? 20 : 0), y:changed ? 121 : y};
  }
  for (const [id,[label,x,y]] of Object.entries(acceptor)) {
    points[id] = {label,
      x:450+(x-450)*Math.cos(theta)-(y-120)*Math.sin(theta)+(methylated ? 23 : 0),
      y:120+(x-450)*Math.sin(theta)+(y-120)*Math.cos(theta)};
  }
  return points;
}

function sprite(paint) {
  const image = document.createElement('canvas');
  image.width = image.height = 144;
  const ctx = image.getContext('2d');
  ctx.translate(72,72);
  ctx.scale(72,72);
  paint(ctx);
  return image;
}

function sphere([light,base,shade,rim]) {
  return sprite(ctx => {
    const g = ctx.createRadialGradient(-.36,-.53,.05,0,0,1);
    const colors = ['#ffffff',light,base,shade,shade,base,rim];
    [0,.1,.33,.61,.77,.94,1].forEach((p,i) => g.addColorStop(p,colors[i]));
    ctx.fillStyle = g;
    ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
    ctx.fillStyle = '#ffffffce';
    ctx.beginPath();ctx.ellipse(-.37,-.58,.21,.09,-.44,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = .06;
    ctx.beginPath();ctx.arc(.03,.03,.84,.33,1.34);ctx.stroke();
  });
}
function haze(rgb) {
  return sprite(ctx => {
    const g = ctx.createRadialGradient(0,0,0,0,0,1);
    for (const [r,a] of [[0,.92],[.19,.66],[.43,.29],[.71,.09],[1,0]]) {
      g.addColorStop(r,'rgba('+rgb+','+a+')');
    }
    ctx.fillStyle = g;
    ctx.fillRect(-1,-1,2,2);
  });
}

export function createView(canvas,sites) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const balls = Object.fromEntries(Object.entries(colors).map(([atom,palette])=>[atom,sphere(palette)]));
  const blue = haze('28,107,255'), ice = haze('109,220,255');
  const amber = haze('255,158,66'), red = haze('255,44,90');
  const tau = Math.PI*2;
  let width = 0, height = 0, scale = 1, x0 = 0, y0 = 0, points, fade;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(2.5,window.devicePixelRatio || 1);
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    scale = Math.min(width/592,height/242);
    x0 = width/2-300*scale;
    y0 = height/2-120*scale;
    fade=ctx.createLinearGradient(0,0,0,height);
    fade.addColorStop(0,'transparent');fade.addColorStop(.25,'white');
    fade.addColorStop(.74,'white');fade.addColorStop(1,'transparent');
  }

  function layout(state) {
    points = geometry(state);
    for (const el of sites.children) {
      const p = points[el.dataset.atom];
      el.style.left = (x0+p.x*scale)+'px';
      el.style.top = (y0+p.y*scale)+'px';
    }
  }

  function stamp(img, x, y, r, alpha=1) {
    ctx.globalAlpha = Math.max(0,Math.min(1,alpha));
    ctx.drawImage(img,x-r,y-r,2*r,2*r);
  }
  function drawBond(a,b,order=1) {
    ctx.save();
    ctx.translate(a.x,a.y);
    ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    const length = Math.hypot(b.x-a.x,b.y-a.y);
    const radius = order===2 ? 3.1 : 4.1;
    for (const offset of order===2 ? [-6,6] : [0]) {
      const shade = ctx.createLinearGradient(0,offset-radius,0,offset+radius);
      shade.addColorStop(0,'#5178b9');shade.addColorStop(.27,'#f1fbff');
      shade.addColorStop(.52,'#aacbf5');shade.addColorStop(1,'#325186');
      ctx.fillStyle=shade;
      ctx.fillRect(0,offset-radius,length,radius*2);
    }
    ctx.restore();
  }

  function draw(state,t,elapsed) {
    if (!width || !height || !points) return;
    const win = state.stage===2 && state.solved;
    const pulse = Math.max(0,1-elapsed/1.25);
    const {H,O2} = points;
    ctx.clearRect(0,0,width,height);
    ctx.save();
    ctx.translate(x0,y0);
    ctx.scale(scale,scale);
    ctx.globalCompositeOperation='lighter';
    const aurora = win ? red : blue;
    const power = win ? .83 : .46;
    for (const p of [points.N1, points.C2]) stamp(aurora,p.x,p.y,151,power);
    if (state.methylated) {
      // Soft shading suggests the cluster environment, never a new covalent bond.
      stamp(aurora,298,133,166,.45+.12*Math.cos(2*t)+pulse*.3);
      stamp(win?amber:ice,302,137,91,win ? .47 : .17);
    }
    for (let i=0;i<145;i++) {
      const u = (i*.61803398875)%1;
      const a = i*17.17+t*(.24+(i%9)/23);
      const x = u*578+11+Math.cos(a)*12, y=119+(13+(i%15)*6.9)*Math.sin(a);
      const size = (.45+(i%6)*.23)*(1+pulse);
      const shine = (.42+.34*Math.sin(i*13+t*1.2))*Math.sin(Math.PI*u);
      stamp(win || i%9===0 ? amber:ice,x,y,size*3,shine*.6);
      ctx.globalAlpha=shine;
      ctx.fillStyle=win || i%9===0 ? '#ffe2a9':'#c7ecff';
      ctx.beginPath();ctx.arc(x,y,size*.69,0,tau);ctx.fill();
    }
    if (pulse>0) {
      const r=(1-pulse);
      stamp(win?amber:ice,300,125,90+120*r,pulse*.6);
      for (let i=0;i<30;i++) {
        const a=i*2.4;
        stamp(i%2 && !win?ice:amber,300+230*Math.cos(a)*r,120+104*Math.sin(a)*r,6,pulse*.8);
      }
    }
    // Feather only the light. Keep atom labels and bond orders crisp.
    ctx.globalAlpha=1;
    ctx.save();
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    ctx.globalCompositeOperation='destination-in';
    ctx.fillStyle=fade;
    ctx.fillRect(0,0,width,height);
    ctx.restore();
    ctx.globalCompositeOperation='source-over';
    for (const [from,to,order] of bonds) drawBond(points[from],points[to],order);
    if (state.bonded) {
      ctx.save();
      ctx.strokeStyle='#8cf9ff';ctx.lineWidth=3.4;ctx.setLineDash([5,7]);
      ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(H.x,H.y);ctx.lineTo(O2.x,O2.y);ctx.stroke();
      ctx.restore();
    }
    if (state.stage===0 && !state.solved) {
      const x=345,y=102;
      ctx.save();
      ctx.setLineDash([4,6]);ctx.strokeStyle=state.aligned ? '#94ffeb' : '#ddfaffc9';ctx.lineWidth=state.aligned ? 4:2;
      ctx.beginPath();ctx.arc(x,y,28,0,tau);ctx.stroke();
      ctx.restore();
    }
    if (state.stage===1 && !state.solved) {
      ctx.strokeStyle='#ffe6b6';ctx.lineWidth=1.8;
      ctx.beginPath();ctx.arc(H.x,H.y,25+2*Math.sin(3*t),0,tau);ctx.stroke();
    }
    for (const {label,x,y} of Object.values(points)) {
      const r=sizes[label];
      stamp(label==='O'||label==='CH₃'?amber:blue,x,y,r*2.3,label==='R' ? .14 : .32);
      stamp(balls[label],x,y,r);
      ctx.fillStyle=label==='H' ? '#101f40':'#fff';
      ctx.textBaseline='middle';ctx.textAlign='center';
      ctx.font='bold '+(label==='R'?16:label==='CH₃'?18:20)+'px Arial, sans-serif';
      ctx.fillText(label,x,y+1.5);
    }
    ctx.restore();
  }
  return {draw,resize,layout};
}
