// Two transparent layers share a single draw. The live stamens are composited
// between them by the pond renderer. Coordinates are in the original 1000 × 800 space.
const top=192,height=464,columns=8,rows=24;
// One set of five vec4s per petal supplies the gradient axis, specular
// highlights, pulse and base tint. The depth test prevents a twisted petal
// from blending over itself. Each subsequent petal is in front of its dew.
const vertex=`#version 300 es
layout(location=0) in vec2 point;
layout(location=1) in vec2 st;
layout(location=2) in float index;
layout(location=3) in vec2 detail;
uniform vec4 petals[110];
out vec2 uv, pos;
flat out vec4 axis, mid, sheen, gleam, base;
flat out vec2 effect, tile;
void main(){
  int i=int(index)*5;
  axis=petals[i]; mid=petals[i+1]; sheen=petals[i+2];
  gleam=petals[i+3]; base=petals[i+4];
  effect=detail; pos=point; uv=st;
  tile=vec2(mod(index,6.),floor(index/6.));
  float y=(point.y-${top}.)/${height}. + step(14.,index);
  gl_Position=vec4(point.x*.002-1.,1.-y,.95-index*.08-detail.x*.02,1.);
}`;
const fragment=`#version 300 es
precision highp float;
uniform sampler2D veins;
uniform sampler2D tones;
in vec2 uv, pos;
flat in vec4 axis, mid, sheen, gleam, base;
flat in vec2 effect, tile;
out vec4 color;
const vec3 honey=vec3(1.,.714,.345), moon=vec3(.337,.671,.992);
float halo(vec2 d){return pow(max(0.,1.-length(d)),2.6);}
vec4 over(vec4 layer,vec3 ink,float a){return mix(layer,vec4(ink,1.),a);}
void main(){
  if(effect.x>0.){
    float r=length(uv), light=effect.y;
    if(r>1.)discard;
    if(effect.x==1.){
      float a=light>.16 ? .86*light*halo(uv) : 0.;
      float spot=1.-smoothstep(.02,.15,r);
      color=over(vec4(honey*a,a),vec3(1.,.93,.80),(.46+.54*light)*spot);
    }else{
      float d=length(uv+vec2(.22,.38));
      vec3 ink=mix(vec3(.32,.43,.63),vec3(.89,.95,1.),smoothstep(.48,1.2,d));
      ink=mix(ink,vec3(1.,.97,.86),1.-smoothstep(.08,.22,length(uv+vec2(.43,.52))));
      ink+=honey*light*.32*max(0.,uv.y);
      ink+=vec3(.52,.45,.29)*smoothstep(.72,.98,r)*light;
      ink+=vec3(.26,.32,.4)*(1.-smoothstep(.02,.1,abs(r-.82)))*smoothstep(.2,.7,uv.y);
      float a=(.51+.43*smoothstep(.65,.97,r))*(1.-smoothstep(.91,1.,r));
      color=vec4(ink*a,a);
    }
    return;
  }
  float along=clamp(dot(pos-axis.xy,axis.zw),0.,1.);
  vec4 body=texture(tones,vec2(along,(base.z+.5)*.25));
  vec4 lit=texture(tones,vec2(along,.875));
  float a=base.w;
  vec4 paint=vec4(body.rgb*a,a);
  paint=over(paint,moon,mid.w*halo((pos-mid.xy)/vec2(46.,33.)));
  vec3 glow=vec3(.804,.545,.965)*gleam.w*halo((pos-gleam.xy)/(gleam.z*vec2(.43,.42)));
  glow+=moon*sheen.z*halo((pos-sheen.xy)/(gleam.z*vec2(.33,.29)));
  glow+=honey*(sheen.w*halo((pos-axis.xy-axis.zw/dot(axis.zw,axis.zw))/vec2(56.,61.))
      +mid.z*halo((pos-base.xy)/vec2(205.,183.)));
  paint.rgb+=glow;
  float shade=clamp((pos.y-565.)/66.,0.,1.);
  paint=over(paint,vec3(.16,.17,.29),.18*shade+.55*max(0.,shade*2.-1.));
  vec2 coord=(tile+(.015625+.96875*uv))/vec2(6.,4.);
  float lines=texture(veins,coord).a;
  float edge=min(uv.x,1.-uv.x)/max(.00001,length(vec2(dFdx(uv.x),dFdy(uv.x))));
  // The original canvas strokes a warm edge before adding the fine veins.
  float rim=1.-smoothstep(.25,1.85,edge);
  paint=over(paint,vec3(1.,.882,.773),.78*rim);
  float shine=.11*(1.-smoothstep(1.,6.,edge))+.68*rim;
  paint=over(paint,lit.rgb,lit.a*min(1.,lines+shine));
  color=paint;
}`;

// The relative vein positions and strengths never change. Paint them once
// in petal coordinates. The animated cross sections reshape them on every frame.
function makeAtlas(count,pattern){
  const atlas=document.createElement('canvas');
  atlas.width=256*6;atlas.height=512*4;
  const c=atlas.getContext('2d');
  c.strokeStyle='white';c.lineCap=c.lineJoin='round';
  for(let i=0;i<count;i++){
    c.setTransform(1,0,0,1,256*(i%6)+128,512*Math.floor(i/6)+8);
    for(const {weights,start,end,width,alpha} of pattern[i].veins){
      c.globalAlpha=alpha;c.lineWidth=width*1.87;c.beginPath();
      for(let j=start;j<=end;j++)c.lineTo(weights[j]*124,j*496/24);
      c.stroke();
    }
    c.globalAlpha=.18;c.lineWidth=.97;c.beginPath();
    for(let j=0;j<20;j++){
      const f=Math.sin(j*1.26+i),k=4+(j*7+i)%16;
      const g=f*.81+.14*pattern[i].sign;
      c.moveTo(f*124,k*496/24);
      c.quadraticCurveTo(g*124,k*496/24,g*124,(k+3)*496/24);
    }
    c.stroke();
  }
  return atlas;
}

function program(gl){
  const p=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    gl.attachShader(p,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  return p;
}

export function petalSurface(shades,pattern){
  const layer=document.createElement('canvas');
  const gl=layer.getContext('webgl2',{alpha:true,antialias:true,depth:true,failIfMajorPerformanceCaveat:true});
  if(!gl)return null;
  const shader=program(gl);
  const tone=document.createElement('canvas');
  tone.width=256;tone.height=4;
  const pen=tone.getContext('2d');
  [...shades,['#ffe0a9','#ffecddab','#d1daff6b','#ffcda993','#fff4cb']].forEach((colors,i)=>{
    const g=pen.createLinearGradient(0,0,256,0);
    colors.forEach((s,j)=>g.addColorStop(j/4,s));
    pen.fillStyle=g;pen.fillRect(0,i,256,1);
  });
  function upload(name,unit,img){
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1i(gl.getUniformLocation(shader,name),unit);
  }
  const count=pattern.length;
  upload('veins',0,makeAtlas(count,pattern));upload('tones',1,tone);
  const uniforms=gl.getUniformLocation(shader,'petals[0]');
  const data=new Float32Array(count*20);
  const stride=7,perPetal=(columns+1)*(rows+1)+6*4;
  const vertices=new Float32Array(count*perPetal*stride);
  const indices=[];
  // Each grid has five edge glints and a slot for an optional water drop.
  // Only positions and light levels need to change between frames.
  for(let i=0;i<count;i++){
    let n=i*perPetal;
    for(let j=0;j<=rows;j++){
      for(let k=0;k<=columns;k++,n++){
        if(j&&k)indices.push(n-columns-2,n-columns-1,n,n,n-1,n-columns-2);
        vertices.set([k/columns,j/rows,i],n*stride+2);
      }
    }
    for(let j=0;j<6;j++,n+=4){
      indices.push(n,n+1,n+2,n+2,n+1,n+3);
      for(let k=0;k<4;k++)vertices.set([k%2?1:-1,k>1?1:-1,i,j===5?2:1],(n+k)*stride+2);
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  for(const [slot,length,offset] of [[0,2,0],[1,2,2],[2,1,4],[3,2,5]]){
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot,length,gl.FLOAT,false,stride*4,offset*4);
  }
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  let lost=false;
  layer.addEventListener('webglcontextlost',()=>{lost=true;});
  let n=0;
  function petal(i,ribs,x,y,tip,ring,front,L,pulse,flutter,sway,light,bx,by){
    n=i*perPetal*stride;
    for(const p of ribs){
      for(let k=0;k<=columns;k++){
        const w=k*2/columns-1;
        vertices[n]=p.x+p.wx*w+p.cx*w*w;
        vertices[n+1]=p.y+p.wy*w+p.cy*w*w;
        n+=stride;
      }
    }
    const m=ribs[14],h=ribs[18],dx=tip[0]-x,dy=tip[1]-y,len=dx*dx+dy*dy;
    data.set([x,y,dx/len,dy/len,m.x+m.wx*sway,m.y+m.wy*sway,front?.13:.34,.2*(1+sway),
      h.x+.44*h.wx,h.y+.44*h.wy,.21+.11*light,.29+.09*flutter,
      m.x,m.y,L,.14+.08*pulse,bx,by-95,ring,front?.91:.83],i*20);
  }
  function point(x,y,r,light){
    for(let k=0;k<4;k++,n+=stride){
      vertices[n]=x+vertices[n+2]*r;vertices[n+1]=y+vertices[n+3]*r;
      vertices[n+6]=light;
    }
  }
  function draw(c,width,crown){
    const half=Math.round(height*width/1000);
    if(layer.width!==width || layer.height!==half*2){
      layer.width=width;layer.height=half*2;gl.viewport(0,0,width,half*2);
    }
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4fv(uniforms,data);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    c.drawImage(layer,0,0,width,half,0,top,1000,height);
    crown();
    c.globalAlpha=1;
    c.drawImage(layer,0,half,width,half,0,top,1000,height);
  }
  return {petal,point,draw,get lost(){return lost||gl.isContextLost();}};
}
