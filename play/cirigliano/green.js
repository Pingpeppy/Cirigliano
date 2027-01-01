// Everything that grows: scanned trees near you, baked pictures of them far off, grass that follows your feet.
import * as T from 'three';
import {STOPS} from './story.js';
import {N,X0,Z0,H,MASK,PATH,GATE,at,height,natural,pathDist,inGrid,riverZ,rng,vn,fbm,polar,sm,face} from './land.js';
import {blocks} from './build.js';
import {floors} from './land.js';
import {day} from './sky.js';
export const wind={value:0}, eye={value:new T.Vector2()};
const R=rng(5);
const hm=new T.DataTexture(Uint16Array.from(H,v=>T.DataUtils.toHalfFloat(v)),N,N,T.RedFormat,T.HalfFloatType);hm.minFilter=hm.magFilter=T.LinearFilter;hm.needsUpdate=true;
export const maskTex=()=>{const m=new T.DataTexture(MASK,N,N);m.minFilter=m.magFilter=T.LinearFilter;m.needsUpdate=true;return m};
const free=(x,z,r)=>!floors.some(b=>Math.hypot(b.x-x,b.z-z)<b.R+r)&&!blocks.some(b=>Math.hypot(b.x-x,b.z-z)<Math.hypot(b.hw,b.hd)*.8+r);
// Detailed trees stand around the walker, painted ones further out. Crossing over takes most of a second and always finishes:
// the new version fills in over the old one, and only then does the old one go, so a tree is never see-through. aF: 0 painted, 1 detailed
const GRAIN='float grain(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}\n';
const MELT=side=>side?`if(${side>0?'grain()>=vF*2.':'grain()<vF*2.-1.'})discard;\n`:'';
const melting=(s,side)=>{if(!side)return;s.vertexShader='attribute float aF;varying float vF;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvF=aF;');s.fragmentShader='varying float vF;\n'+s.fragmentShader};
// Leaves glow when the sun is behind them. side: 1 for the detailed trees, -1 for the painted ones, 0 for plants that never change
const leafy=(mat,sway,side=0)=>{mat.alphaToCoverage=true;mat.customProgramCacheKey=()=>'leafy'+sway+'|'+side;mat.onBeforeCompile=s=>{melting(s,side);s.uniforms.uW=wind;s.uniforms.uSd={value:day.sun};s.uniforms.uSc={value:day.col};
  s.vertexShader='uniform float uW;varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;
   #ifdef USE_INSTANCING
   vec3 iw=instanceMatrix[3].xyz;transformed+=vec3(sin(uW*1.1+iw.x*.3+position.y*1.7+position.x),.4*sin(uW*1.7+position.x*2.),cos(uW*.9+iw.z*.3+position.z*1.3))*${sway.toFixed(4)}*smoothstep(0.,1.5,position.y);
   vWp=(instanceMatrix*vec4(transformed,1.)).xyz;
   #endif`);
  s.fragmentShader='uniform vec3 uSd,uSc;varying vec3 vWp;\n'+GRAIN+s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);').replace('#include <alphatest_fragment>',`vec3 fw=normalize(cross(dFdx(vWp),dFdy(vWp)));float edge=smoothstep(.06,.36,abs(dot(fw,normalize(vWp-cameraPosition)))); // leaf cards thin out gradually edge-on instead of turning into slivers\n#ifdef USE_ALPHATEST\ndiffuseColor.a=clamp((diffuseColor.a-alphaTest)/max(fwidth(diffuseColor.a),1e-4)+.5,0.,1.);if(diffuseColor.a<.01||edge<1.&&grain()>=edge)discard;\n#endif\n${MELT(side)}`).replace('#include <emissivemap_fragment>',`float bk=pow(max(dot(normalize(vWp-cameraPosition),uSd),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*uSc*(bk*1.1+.05)*vec3(1.05,1.1,.55);`)};return mat};
export async function grow(scene,A){
  /* tree species */
  const kinds=[{k:'oak',s:2.75,tint:[.74,.86,.6],card:1.02},{k:'oak',s:1.45,tint:[1.02,1.12,.98],card:1.0},{k:'ash',s:2.35,tint:[1.0,1.0,.78],card:1.18}];
  const NEAR=48,sets=[];
  for(const q of kinds){const info=A[q.k+'_json'],cards=[],g=new T.BufferGeometry(),p=[],n=[],u=[],col=[],ix=[];const C=info.C,cen=[0,0,0];C.forEach(c=>c.forEach((v,i)=>cen[i]+=v/C.length));const lo=Math.min(...C.map(c=>c[1])),hi=Math.max(...C.map(c=>c[1]));
    const r0=(q.k==='oak'?.45:.5)*q.card;const X=new T.Vector3,Y=new T.Vector3,Zv=new T.Vector3,o=new T.Vector3,w=new T.Vector3;
    for(const c of C){o.set(c[0]-cen[0],(c[1]-cen[1])*1.2,c[2]-cen[2]);const out=o.clone().normalize();Zv.copy(out).add(new T.Vector3(R()-.5,R()-.5,R()-.5).multiplyScalar(1.7)).normalize();X.set(0,1,0).cross(Zv).normalize();if(R()<.5)X.negate();Y.copy(Zv).cross(X);const t=(R()-.5)*.9,r=r0*(.85+R()*.35);const x2=X.clone().multiplyScalar(Math.cos(t)).addScaledVector(Y,Math.sin(t)),y2=Y.clone().multiplyScalar(Math.cos(t)).addScaledVector(X,-Math.sin(t));
      const k=p.length/3,cu=(R()*2|0)/2,cv=(R()*2|0)/2,depth=Math.min(1,o.length()/1.6),sh=(.42+.58*depth)*(.72+.28*(c[1]-lo)/(hi-lo))*(.88+R()*.24);
      for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){w.set(...c).addScaledVector(x2,a*r).addScaledVector(y2,b*r);p.push(w.x,w.y,w.z);const nn=w.clone().sub(new T.Vector3(...cen)).normalize().lerp(new T.Vector3(0,1,0),.25).normalize();n.push(nn.x,nn.y,nn.z);u.push(cu+(a*.5+.5)*.5,cv+(b*.5+.5)*.5);col.push(sh,sh,sh)}ix.push(k,k+1,k+2,k,k+2,k+3)}
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);
    const lm=leafy(new T.MeshStandardMaterial({map:A[q.k+'_leaf'],alphaTest:.42,side:T.DoubleSide,vertexColors:true,color:new T.Color(...q.tint).multiplyScalar(1.5),roughness:.78,envMapIntensity:.75}),.02,1);
    const G3=['getX','getY','getZ'],parts=[new T.InstancedMesh(g,lm,NEAR)];const wd=A[q.k];wd.updateMatrixWorld(true);wd.traverse(m=>{if(m.isMesh&&!(q.k==='oak'&&/branch/.test(m.material.name))){const gg=m.geometry.clone(); // stored as packed integers, so unpack before moving
      for(const k of['position','normal','uv']){const a=gg.attributes[k];if(!a)continue;const f=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)f[i*a.itemSize+j]=a[G3[j]](i);gg.setAttribute(k,new T.BufferAttribute(f,a.itemSize))}gg.applyMatrix4(m.matrixWorld);const mt=m.material.clone();mt.roughness=.95;mt.color.setRGB(1.1,1.05,.98);mt.customProgramCacheKey=()=>'bark';mt.onBeforeCompile=s=>{melting(s,1);s.fragmentShader=GRAIN+s.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n'+MELT(1))};parts.push(new T.InstancedMesh(gg,mt,NEAR))}});
    const fade=new T.InstancedBufferAttribute(new Float32Array(NEAR),1);fade.setUsage(T.DynamicDrawUsage);for(const m of parts){m.geometry.setAttribute('aF',fade);m.count=0;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m)}
    const hw=info.hw,cx=(info.box[0][0]+info.box[1][0])/2,cz=(info.box[0][2]+info.box[1][2])/2,y0=info.box[0][1],fg=new T.BufferGeometry(),fp=[],fn=[],fu=[],fi=[];
    [[1,0,0],[0,-1,.5]].forEach(([dx,dz,uo],i)=>{const k=fp.length/3;for(const[a,b]of[[-1,0],[1,0],[1,2],[-1,2]]){fp.push(cx+dx*a*hw,y0+b*hw,cz+dz*a*hw);const nn=new T.Vector3(dx*a*.7,.75,dz*a*.7+(i?0:.2)).normalize();fn.push(nn.x,nn.y,nn.z);fu.push(uo+(a*.5+.5)*.5,b/2)}fi.push(k,k+1,k+2,k,k+2,k+3)});
    fg.setAttribute('position',new T.Float32BufferAttribute(fp,3));fg.setAttribute('normal',new T.Float32BufferAttribute(fn,3));fg.setAttribute('uv',new T.Float32BufferAttribute(fu,2));fg.setIndex(fi);
    const fm=leafy(new T.MeshStandardMaterial({map:A[q.k+'_far'],alphaTest:.36,side:T.DoubleSide,color:new T.Color(...q.tint).multiplyScalar(1.12),roughness:.85,envMapIntensity:.75}),.012,-1);
    sets.push({parts,fade,fg,fm,s:q.s,list:[]})}
  /* planting */
  const put=(k,x,z,v=1)=>{const s=sets[k].s*(.75+R()*.55)*v;sets[k].list.push({x,z,y:height(x,z)-.12*s,s,a:R()*6.283})};
  const steep=(x,z)=>Math.max(Math.abs(height(x+1.5,z)-height(x-1.5,z)),Math.abs(height(x,z+1.5)-height(x,z-1.5)))>2.6;
  const ok=(x,z,g)=>!steep(x,z)&&!(face(x,z)>.2&&Math.hypot(x,z)<100)&&pathDist(x,z)>g&&free(x,z,1.6)&&Math.abs(z-riverZ(x))>7&&!STOPS.some(q=>Math.hypot(q.x-x,q.z-z)<9);
  for(let i=0;i<2600;i++){const a=R()*360,r=62+R()*150,[x,z]=polar(a,r);if(!inGrid(x,z))continue;const wood=a>146&&a<206,vine=a>88&&a<146&&r<116,slide=Math.hypot(x-polar(222,104)[0],z-polar(222,104)[1])<27;if(slide||vine||r<84&&!wood)continue;if(!wood&&fbm(x/42+9,z/42,3)<.53+(z>120?.03:0))continue;if(!ok(x,z,wood?3.6:5.5))continue;const e=sets.some(s=>s.list.some(t=>Math.hypot(t.x-x,t.z-z)<(wood?4.4:6)));if(e)continue;put(R()<.62?0:2,x,z)}
  for(let i=0;i<500;i++){const[x,z]=polar(88+R()*58,56+R()*62);if(fbm(x/20,z/20,2)<.5||!ok(x,z,4.5)||sets.some(s=>s.list.some(t=>Math.hypot(t.x-x,t.z-z)<6.5)))continue;put(1,x,z)}
  for(const[a,r,k]of[[-97,30,1],[-60,31,1],[41,51,1],[78,37,2],[196,48,1],[236,76,0],[283,40,1],[-81,152,0],[-97,150,0]]){const[x,z]=polar(a,r);if(free(x,z,1)&&pathDist(x,z)>3)put(k,x,z,k===0?1:.9)}
  put(0,27,195,1.2);put(2,-13,200,1.1);put(0,-24,172,1.1);put(0,34,176,1.05);
  let f=0;while(f<7500){const a=R()*6.283,r=215+Math.pow(R(),.75)*620,x=Math.cos(a)*r,z=Math.sin(a)*r;if(fbm(x/95+4,z/95+2,3)<.43){f+=.25;continue}if(Math.abs(z-riverZ(x))<9){f++;continue}const k=R()<.7?0:2;sets[k].list.push({x,z,y:natural(x,z)-.4,s:sets[k].s*(.62+R()*.5)*(1+r/1500),a:R()*6.283,far:1});f++}
  const m=new T.Matrix4,q=new T.Quaternion,up=new T.Vector3(0,1,0),e=new T.Vector3,sc=new T.Vector3;
  const setM=(t)=>m.compose(e.set(t.x,t.y,t.z),q.setFromAxisAngle(up,t.a),sc.set(t.s,t.s*(.93+.14*((t.a*7)%1)),t.s));
  for(const s of sets){const back=s.list.filter(t=>t.far);s.near=s.list.filter(t=>!t.far);s.fg.setAttribute('aF',new T.InstancedBufferAttribute(new Float32Array(back.length),1));const b=new T.InstancedMesh(s.fg,s.fm,back.length);back.forEach((t,i)=>{setM(t);b.setMatrixAt(i,m)});b.frustumCulled=false;b.receiveShadow=false;scene.add(b);
    const pg=s.fg.clone();s.pf=new T.InstancedBufferAttribute(new Float32Array(s.near.length),1);s.pf.setUsage(T.DynamicDrawUsage);pg.setAttribute('aF',s.pf);s.pic=new T.InstancedMesh(pg,s.fm,s.near.length);s.pic.instanceMatrix.setUsage(T.DynamicDrawUsage);s.pic.frustumCulled=false;s.pic.castShadow=true;s.pic.receiveShadow=true;scene.add(s.pic)}
  const lay=s=>{let n=0,f=0;for(const t of s.near){if(t.v>0&&n<NEAR){setM(t);for(const p of s.parts)p.setMatrixAt(n,m);s.fade.array[n++]=t.v}if(t.v<1){setM(t);s.pic.setMatrixAt(f,m);s.pf.array[f++]=t.v}}
    for(const p of s.parts){p.count=n;p.instanceMatrix.needsUpdate=true}s.fade.needsUpdate=true;s.pic.count=f;s.pic.instanceMatrix.needsUpdate=true;s.pf.needsUpdate=true};
  // which trees should be detailed: a tree must move 4 m past the line before it changes back, so none flicker on it. now: no crossing over
  const lod=(x,z,dist,now)=>{for(const s of sets){const o=s.near.map(t=>[Math.hypot(t.x-x,t.z-z),t]).sort((a,b)=>a[0]-b[0]);o.forEach(([d,t],i)=>{t.on=i<NEAR-8&&d<dist-(t.on?0:4);if(now||t.v===undefined)t.v=t.on?1:0});if(now||!s.laid){s.laid=true;lay(s)}}};
  const melt=dt=>{for(const s of sets){let any=false;for(const t of s.near){const to=t.on?1:0;if(t.v!==to){t.v=Math.min(1,Math.max(0,t.v+(t.on?dt:-dt)/.8));any=true}}if(any)lay(s)}};

  /* bushes, ivy and vines share the leaf cards */
  const tuft=(n,w,h,r)=>{const p=[],no=[],u=[],ix=[],c=[];for(let i=0;i<n;i++){const a=R()*6.283,rr=Math.sqrt(R())*w,cx=Math.cos(a)*rr,cz=Math.sin(a)*rr,cy=h*(.35+R()*.6)*(1-rr/w*.4),b=R()*6.283,t=(R()-.5)*.8,k=p.length/3,cu=(R()*2|0)/2,cv=(R()*2|0)/2;const X=new T.Vector3(Math.cos(b),0,Math.sin(b)),Y=new T.Vector3(-Math.sin(b)*Math.sin(t),Math.cos(t),Math.cos(b)*Math.sin(t));for(const[g,l]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const x=cx+(X.x*g+Y.x*l)*r,y=Math.max(cy+(X.y*g+Y.y*l)*r,-.1),z=cz+(X.z*g+Y.z*l)*r;p.push(x,y,z);const v=new T.Vector3(x,y*.8+.3,z).normalize();no.push(v.x,v.y,v.z);u.push(cu+(g*.5+.5)*.5,cv+(l*.5+.5)*.5);const s=.45+.55*Math.min(1,y/h);c.push(s,s,s)}ix.push(k,k+1,k+2,k,k+2,k+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(no,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);return g};
  const lots=(g,k,col,L)=>{const mt=leafy(new T.MeshStandardMaterial({map:A[k+'_leaf'],alphaTest:.42,side:T.DoubleSide,vertexColors:true,color:new T.Color(...col),roughness:.8,envMapIntensity:.8}),.012);const I=new T.InstancedMesh(g,mt,L.length);L.forEach((t,i)=>{setM(t);I.setMatrixAt(i,m)});I.castShadow=I.receiveShadow=true;I.frustumCulled=false;scene.add(I)};
  const bush=[],hedge=[];for(let i=0;i<1500&&bush.length<330;i++){const a=R()*360,r=30+R()*150,[x,z]=polar(a,r),d=pathDist(x,z);if(!inGrid(x,z)||d<3.7||d>26||Math.hypot(x+49,z+17.5)<11||Math.hypot(x-80,z+20)<9||!free(x,z,.1)||a>95&&a<142&&r<112||Math.abs(z-riverZ(x))<4)continue;(R()<.6?bush:hedge).push({x,z,y:height(x,z)-.1,s:.55+R()*.8,a:R()*6.283})}
  for(let i=0;i<120;i++){const x=-65+R()*130,sgn=R()<.5?-1:1,z=riverZ(x)+sgn*(5.6+R()*3.5);if(Math.abs(x)<5)continue;(R()<.5?bush:hedge).push({x,z,y:height(x,z)-.1,s:.6+R()*.9,a:R()*6.283})}
  // broom in yellow flower and grey olive scrub, all over the rocky slope
  const broom=[],scrub=[];for(let i=0;i<9000&&broom.length<330;i++){const f=(36+R()*90)*Math.PI/180,rr=52+R()*80,x=Math.cos(f)*rr,z=Math.sin(f)*rr;if(face(x,z)<.2||pathDist(x,z)<6||!free(x,z,.6)||steep(x,z)&&R()<.6)continue;const t={x,z,y:height(x,z)-.15,s:.8+R()*1.6,a:R()*6.283};fbm(x/13,z/13,2)>.56?broom.push(t):scrub.length<720&&scrub.push(t)}
  for(let i=0,n=0;i<1200&&n<190;i++){const x=-66+R()*48,z=10+R()*48;if(!free(x,z,.9)||pathDist(x,z)<6||Math.hypot(x-1,z-23)<19)continue;n++;const t={x,z,y:height(x,z)-.15,s:.7+R()*1.3,a:R()*6.283};fbm(x/11,z/11,2)>.55?broom.push(t):scrub.push(t)}
  lots(tuft(15,.8,1.0,.4),'ash',[3.4,2.7,.32],broom);lots(tuft(16,.9,1.1,.44),'oak',[1.05,1.2,1.0],scrub);
  lots(tuft(17,.75,1.05,.42),'oak',[1.0,1.2,.75],bush);lots(tuft(17,.8,1.2,.46),'ash',[1.15,1.15,.8],hedge);
  /* cypresses, the dark flames of an Italian hillside */
  const cyp=(()=>{const p=[],no=[],u=[],ix=[],c=[];for(let i=0;i<230;i++){const h=Math.pow(i/230,.85),y=.25+h*7.6,w=.72*Math.pow(Math.sin(Math.min(1,h*.86+.13)*Math.PI),.62),a=R()*6.283,rr=w*(.55+R()*.4),cx=Math.cos(a)*rr,cz=Math.sin(a)*rr,r=.34+.2*(1-h),t=(R()-.5)*.5,k=p.length/3,cu=(R()*2|0)/2,cv=(R()*2|0)/2,tx=-Math.sin(a+t),tz=Math.cos(a+t);for(const[g,l]of[[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(cx+tx*g*r*.8,Math.max(0,y+l*r*1.5),cz+tz*g*r*.8);const v=new T.Vector3(Math.cos(a),.25,Math.sin(a)).normalize();no.push(v.x,v.y,v.z);u.push(cu+(g*.5+.5)*.5,cv+(l*.5+.5)*.5);const s=.5+.5*rr/w*R()**.3;c.push(s,s,s)}ix.push(k,k+1,k+2,k,k+2,k+3)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(no,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);return g})();
  const cy=[[34,150],[32,145.5],[29,141.5],[25,138.5],[20.5,137],[5,146],[-17,167],[-18.5,177],[32,163]].map(([x,z])=>[x,z]).concat([polar(50,55),polar(104,60),polar(112,56),polar(150,60),polar(192,60),polar(276,36),polar(290,33)]).filter(([x,z])=>pathDist(x,z)>3&&!blocks.some(b=>Math.hypot(b.x-x,b.z-z)<Math.min(b.hw,b.hd)+1)).map(([x,z])=>({x,z,y:height(x,z)-.1,s:.85+R()*.4,a:R()*6.283}));
  lots(cyp,'ash',[.62,.72,.42],cy);
  const vines=[],posts=[];for(let r=70;r<108;r+=3.1)for(let a=97;a<143;a+=62/r){const[x,z]=polar(a,r+Math.sin(a*.12)*1.5);if(pathDist(x,z)<4||!free(x,z,.4)||sets.some(s=>s.near.some(t=>Math.hypot(t.x-x,t.z-z)<2.6))||fbm(x/26+3,z/26,2)>.66)continue;vines.push({x,z,y:height(x,z)+.35,s:.82+R()*.25,a:R()*6.283});if(vines.length%3===0)posts.push([x,z])}
  lots(tuft(10,.55,1.0,.36),'oak',[1.35,1.55,.75],vines);
  const pg=new T.CylinderGeometry(.045,.055,2,6).translate(0,.8,0),pm=new T.InstancedMesh(pg,new T.MeshStandardMaterial({color:'#7a6650',roughness:1}),posts.length);posts.forEach(([x,z],i)=>{m.makeTranslation(x,height(x,z),z);pm.setMatrixAt(i,m)});pm.castShadow=true;pm.frustumCulled=false;scene.add(pm);

  /* grass and flowers wrapped around the walker, placed on the GPU */
  const mask={value:A.mask},hmap={value:hm};
  const field=(g,count,size,mat,kind)=>{const ig=new T.InstancedBufferGeometry();ig.index=g.index;for(const k in g.attributes)ig.setAttribute(k,g.attributes[k]);const o=new Float32Array(count*4);for(let i=0;i<count;i++){o[i*4]=R();o[i*4+1]=R();o[i*4+2]=R();o[i*4+3]=R()}ig.setAttribute('iO',new T.InstancedBufferAttribute(o,4));ig.instanceCount=count;
    mat.onBeforeCompile=s=>{Object.assign(s.uniforms,{uW:wind,uC:eye,uM:mask,uHt:hmap,uSd:{value:day.sun},uSc:{value:day.col}});
      s.vertexShader=`uniform float uW;uniform vec2 uC;uniform sampler2D uM,uHt;attribute vec4 iO;varying float vT;varying vec3 vWp;varying vec4 vR;
       float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}\n`+s.vertexShader
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3(normal.x*.35,1.,normal.z*.35));')
      .replace('#include <begin_vertex>',`float S=${size.toFixed(1)};vec2 w=mod(iO.xy*S-uC+.5*S,S)-.5*S+uC;vec2 q=(w-vec2(${X0}.,${Z0}.)+.5)/${N}.;
        float inside=step(.01,q.x)*step(q.x,.99)*step(.01,q.y)*step(q.y,.99);vec4 mk=texture2D(uM,q);float y=texture2D(uHt,q).r;float big=n1(w*.09),fine=n1(w*.6+9.);
        float grow=inside*step(mk.b+${kind?'.03':'.0'},.2+iO.w*.55)*step(${(-1.35).toFixed(2)},y)*(1.-smoothstep(.36,.5,length(w-uC)/S));
        ${kind?`float patch_=n1(w*.055+iO.zz*0.+31.);grow*=step(${kind===3?'.62':'.5'},patch_*.7+n1(w*.23)*.42);float sc=(.75+iO.w*.6)*grow;`:'float sc=(.45+.75*big+.35*fine)*(.65+iO.z*.6)*grow*(1.-mk.b*.6);'}
        float an=iO.z*6.283;vec3 t=position*vec3(${kind?'1.,1.,1.':'1.25,1.,1.25'})*sc;t.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*t.xz;
        float b=t.y*t.y;vec2 wd=vec2(sin(uW*1.3+w.x*.35+w.y*.2)+.6*sin(uW*3.1+w.x*1.3),cos(uW*1.1+w.y*.3)+.4*sin(uW*2.7+w.y*1.7));t.xz+=(wd*.16+(iO.xy-.5)*.7)*b*${kind?'.5':'1.'};
        vec3 transformed=vec3(w.x,y,w.y)+t;vT=position.y;vWp=transformed;vR=vec4(iO.z,big,fine,iO.w);`);
      s.fragmentShader='uniform vec3 uSd,uSc;varying float vT;varying vec3 vWp;varying vec4 vR;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')
      .replace('#include <color_fragment>',kind?`#include <color_fragment>
         float hue=fract(vR.x*7.);if(vColor.r>.5)diffuseColor.rgb=${kind===1?'vec3(.72,.035,.02)*(.75+.5*hue)':kind===2?'mix(vec3(.86,.84,.76),vec3(.85,.66,.1),step(.8,hue))':'vec3(.20,.28,.72)*(.8+.5*hue)'};else diffuseColor.rgb=vec3(.10,.16,.04);`
        :`vec3 lush=mix(vec3(.13,.165,.028),vec3(.235,.265,.05),vR.x),dry=mix(vec3(.33,.27,.10),vec3(.44,.36,.165),vR.x);diffuseColor.rgb=mix(lush,dry,smoothstep(.42,.8,vR.y*.75+vR.z*.25+vR.w*.18))*mix(.5,1.55,smoothstep(0.,.5,vT));`)
      .replace('#include <emissivemap_fragment>','float bk=pow(max(dot(normalize(vWp-cameraPosition),uSd),0.),4.);totalEmissiveRadiance+=diffuseColor.rgb*uSc*bk*1.5*smoothstep(.0,.4,vT);')};
    const me=new T.Mesh(ig,mat);me.frustumCulled=false;me.receiveShadow=true;scene.add(me);return ig};
  const bl=(()=>{const p=[],n=[],ix=[];for(let i=0;i<6;i++){const a=i*2.2+R(),x=(R()-.5)*.26,z=(R()-.5)*.26,h=.17+R()*.27,l=.09+R()*.14,w=.0062+R()*.0045,c=Math.cos(a),s=Math.sin(a),k=p.length/3;for(const[e,y,f]of[[-1,0,0],[1,0,0],[-.75,.55,.35],[.75,.55,.35],[0,1,1]]){p.push(x+c*w*e+s*l*f,y*h,z-s*w*e+c*l*f);n.push(s,0,c)}ix.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);return g})();
  const grass=field(bl,A.low?15000:76000,A.low?30:44,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.85,envMapIntensity:.8}),0);
  const fl=(pet,rad,cup,h)=>{const p=[],n=[],c=[],ix=[];const v=(x,y,z,k)=>{p.push(x,y,z);n.push(0,1,0);c.push(k,k,k)};v(-.004,0,0,0);v(.004,0,0,0);v(.003,h,0,0);v(-.003,h,0,0);ix.push(0,1,2,0,2,3);for(let i=0;i<pet;i++){const a=i/pet*6.283,d=3.14/pet*1.25,k=p.length/3;v(0,h,0,1);v(Math.cos(a-d)*rad,h+cup,Math.sin(a-d)*rad,1);v(Math.cos(a)*rad*1.15,h+cup*1.1,Math.sin(a)*rad*1.15,1);v(Math.cos(a+d)*rad,h+cup,Math.sin(a+d)*rad,1);ix.push(k,k+1,k+2,k,k+2,k+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);return g};
  const fmat=()=>new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.7});
  field(fl(4,.036,.022,.42),2600,46,fmat(),1);field(fl(8,.02,.004,.3),3200,40,fmat(),2);field(fl(5,.017,.006,.46),2400,46,fmat(),3);
  return{lod,melt,grass,trees:sets.flatMap(s=>s.near)}
}
