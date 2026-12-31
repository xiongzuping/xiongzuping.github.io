// Elliptical sections from snout to caudal peduncle, in fish coordinates.
// The two skin maps wrap continuously around the back, including during a roll.
const {sin,cos,PI,hypot,max,min,floor,ceil}=Math;
const lerp=(a,b,u)=>a+(b-a)*u;
const atlasW=384,atlasH=256,segments=28;
const smooth=n=>{n=min(1,max(0,n));return n*n*(3-2*n);};
// Both fish share the same scale and gill geometry. Compute it once, then
// write the two color maps without repeating the trigonometry.
let maps;
function makeSkins(){
  const pixels=new Uint8ClampedArray(atlasW*atlasH*3);
  const gold=new Uint8ClampedArray(pixels.length);
  const markings=[[12,-.08,9,1.02],[18,.45,7,.52],[30,-.48,9,1.07],
    [39,-.24,9,1.55],[45,.64,8,1.28],[59,.27,6,1.1],[65,.55,7,1.04],
    [76,-.66,7,.86],[83,.13,6,1.18],[97,-.45,5,.5]];
  const columns=Array.from({length:atlasW},(_,x)=>{
    const u=108*x/atlasW;
    return markings.filter(([mx,,w])=>Math.abs(u-mx)<w+2);
  });
  for(let y=0;y<atlasH;y++){
    const a=(2*y/atlasH-1)*PI,flank=Math.abs(a);
    const belly=smooth((flank-1.3)*1.18);
    const row=flank*7.8,sy2=row%1-.5;
    const gillCenter=24.6-3.5*(a*a-1.4)**2;
    const green=39+24*cos(a);
    for(let x=0;x<atlasW;x++){
      const u=108*x/atlasW;
      const k=(y*atlasW+x)*3;
      const head=smooth((25-u)/4);
      const sx=u+.93*sin(9*a+.4*u)+.36*cos(19*a+.85*u)+.23*sin(3*u+16*a);
      const sy=a+.095*sin(u*.81+3*a)+.04*sin(u*2.6-a*17);
      let cover=0;
      for(const [mx,my,w,h] of columns[x]){
        if(Math.abs(sx-mx)>w+1)continue;
        cover=max(cover,smooth((1-((sx-mx)/w)**2-((sy-my)/h)**2)*10));
      }
      const sx2=(u*.287+(floor(row)%2)*.5)%1-.5;
      const arc=sx2+sy2*sy2*.85;
      const scale=(1-head)*(1-belly)*(14*cos(6.28*arc-1.4)+36*smooth((arc-.32)*7)-16*smooth((arc-.49)*17));
      const sheen=scale+2.7*sin(11.6*u+33*a)*cos(u*1.8-37*a);
      const gill=1-smooth(Math.abs(u-gillCenter)/.95);
      const line=(gill*58*smooth(flank-.44)+16*(1-smooth(Math.abs(flank-1.56)*24))*(1-head));
      pixels[k]=lerp(233,231,cover)+sheen*.65-line*.78;
      pixels[k+1]=lerp(231,green,cover)+sheen-line;
      pixels[k+2]=lerp(218,17,cover)+sheen-line*.84;
      gold[k]=246+sheen*.65-line*.78;
      gold[k+1]=147+head*23+belly*67+sheen*1.25-line;
      gold[k+2]=32+head*14+belly*153+sheen*1.25-line*.84;
    }
  }
  return [pixels,gold];
}

const sections=[[0,1.2,1.35],[1,3.9,3],[3,6.5,5.1],[6,8.9,7.5],
  [9,10.5,9.4],[12,11.6,10.7],[17,13.2,12.8],[22,14.3,14.5],
  [28,14.9,16.9],[35,15.1,18.1],[42,14.9,18.5],[50,14,17.9],
  [58,12.5,16.1],[66,10.6,14],[74,8.5,11.3],[81,6.6,9.1],
  [87,5,7.5],[92,4.2,6.3],[97,3.6,5.5],[101,3.2,5.5],
  [105,2.15,5.3],[108,.25,2.1]];
const cross=Array.from({length:segments+1},(_,j)=>{
  const theta=PI*(2*j/segments-1);
  return [sin(theta),cos(theta),(atlasH-1)*j/segments];
});

// Rasterize just the bounding box of the two small fish. Keeping a depth
// buffer here lets the near flank occlude the tail on a foreshortened turn,
// without requiring a second WebGL context on mobile.
export function koiSurface(gold,side){
  if(!maps)maps=makeSkins();
  const map=maps[gold?1:0];
  const tile=document.createElement('canvas');
  tile.width=tile.height=side;
  const pen=tile.getContext('2d',{willReadFrequently:true}),image=pen.createImageData(side,side);
  const rgba=image.data,depth=new Float32Array(side*side);
  const verts=sections.map(()=>cross.map(()=>({})));
  function tri(p,q,r){
    const x0=p.x,y0=p.y,ax=q.x-x0,ay=q.y-y0,bx=r.x-x0,by=r.y-y0;
    const det=ax*by-bx*ay;
    if(Math.abs(det)<.005)return;
    const x1=max(0,ceil(min(x0,q.x,r.x))),x2=min(side-1,floor(max(x0,q.x,r.x)));
    const y1=max(0,ceil(min(y0,q.y,r.y))),y2=min(side-1,floor(max(y0,q.y,r.y)));
    const du=by/det,dv=-ay/det;
    for(let y=y1;y<=y2;y++){
      let u=((x1-x0)*by-(y-y0)*bx)/det,v=((y-y0)*ax-(x1-x0)*ay)/det;
      for(let x=x1;x<=x2;x++,u+=du,v+=dv){
        const w=1-u-v;
        if(u<-.0001||v<-.0001||w<-.0001)continue;
        const z=p.z*w+q.z*u+r.z*v,k=y*side+x;
        if(z<=depth[k])continue;
        depth[k]=z;
        const ix=floor(p.u*w+q.u*u+r.u*v+.5),iy=floor(p.v*w+q.v*u+r.v*v+.5);
        const index=(iy*atlasW+ix)*3;
        const a=p.shade*w+q.shade*u+r.shade*v,b=p.lustre*w+q.lustre*u+r.lustre*v;
        const j=k*4;
        rgba[j]=map[index]*a+b;
        rgba[j+1]=map[index+1]*a+b+5;
        rgba[j+2]=map[index+2]*a+b+13;
        rgba[j+3]=255;
      }
    }
  }
  return function render(c,rig,t,scale,sampling=2.35){
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(let i=0;i<sections.length;i++){
      const [s,w,h]=sections[i],ring=rig(s);
      const left=sections[max(0,i-1)],right=sections[min(i+1,sections.length-1)];
      const dw=(right[1]-left[1])/(right[0]-left[0]),dh=(right[2]-left[2])/(right[0]-left[0]);
      for(let j=0;j<=segments;j++){
        const [sn,cs,v]=cross[j],p=verts[i][j];
        const {lateral:L,dorsal:D,forward:F}=ring;
        const a=w*sn*scale,b=h*cs*scale;
        p.x=ring.x+a*L.x+b*D.x;p.y=ring.y+a*L.y+b*D.y;p.z=ring.z+a*L.z+b*D.z;
        x0=min(x0,p.x);y0=min(y0,p.y);x1=max(x1,p.x);y1=max(y1,p.y);
        const f=dw*sn*sn+dh*cs*cs,inv=1/hypot(1,f);
        const nx=(sn*L.x+cs*D.x+f*F.x)*inv,ny=(sn*L.y+cs*D.y+f*F.y)*inv;
        const nz=(sn*L.z+cs*D.z+f*F.z)*inv;
        const lambert=max(0,-nx*.34-ny*.72+nz*.59);
        const gloss=max(0,-nx*.18-ny*.4+nz*.898);
        const light=.5+.5*cos(s*.19+t*2.18+sn*4.6);
        p.shade=.37+.6*lambert+.11*cs;
        p.lustre=gloss**26*(29+light*28)+max(0,1-Math.abs(nz))**4*31+light**8*lambert*12;
        p.u=(atlasW-1)*s/108;p.v=v;
      }
    }
    // Keep the sampling grid stable as the body turns. A transparent border
    // stops the image filter from sampling a previous, wider silhouette.
    const px=min(sampling,(side-6)/max(x1-x0,y1-y0));
    x0=(floor(x0*px)-2)/px;y0=(floor(y0*px)-2)/px;
    const W=ceil((x1-x0)*px)+3,H=ceil((y1-y0)*px)+3;
    depth.fill(-Infinity);rgba.fill(0);
    for(let i=0;i<verts.length;i++)for(let j=0;j<=segments;j++){
      const p=verts[i][j];p.x=(p.x-x0)*px;p.y=(p.y-y0)*px;
      if(!i||!j)continue;
      const a=verts[i-1][j-1],b=verts[i-1][j],d=verts[i][j-1];
      tri(a,b,p);tri(a,p,d);
    }
    pen.putImageData(image,0,0,0,0,W,H);
    c.drawImage(tile,0,0,W,H,x0,y0,W/px,H/px);
  };
}
