import * as T from 'three';
import {STOPS,SIGHTS,readMore,today,photoOf,figure} from './story.js';
import {Flight,files as FLY} from './flight.js';
import * as L from './land.js';
import {B,blocks,block,lamps,pots,smokes,flames,nook,villa,fires,ribbons,lampPost} from './build.js';
import {day,setDay,skyMat,skyU,noise as fine,quick} from './sky.js';
import {Film} from './post.js';
import {grow,maskTex,wind,eye} from './green.js';
import * as Sound from './sound.js';
import {tr,lang} from './i18n.js';let loadP=0;
const $=i=>document.getElementById(i),cv=document.getElementById('c'), {clamp,mix,sm,at,ground,height,rng}=L;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, touch=matchMedia('(pointer:coarse)').matches;
const low=touch||(navigator.hardwareConcurrency||4)<4,noise=low?quick:fine;
const root=document.documentElement;root.classList.toggle('touch',touch);
const set={look:1,pic:'auto',invert:false,open:false,tips:true};try{Object.assign(set,JSON.parse(localStorage.getItem('cirigliano')||'{}'))}catch{}
const keep=()=>{try{localStorage.setItem('cirigliano',JSON.stringify(set))}catch{}};

/* ---------- loading ---------- */
const TEX='castle_wall_slates yellow_stone_wall rustic_stone_wall_02 plaster_stone_wall_02 white_plaster_rough_01 clay_roof_tiles_02 grassy_cobblestone rocky_trail leafy_grass rock_face_03 weathered_brown_planks'.split(' ');
const GLB='oak ash namaqualand_boulder_05 rock_moss_set_01 wooden_lantern_01 street_lamp_02 vintage_suitcase painted_wooden_chair_01 wooden_table_02 wine_barrel_01 wicker_basket_01 planter_pot_clay potted_plant_02 wooden_bucket_01 concrete_cat_statue antique_ceramic_vase_01 spinning_wheel_01 painted_wooden_bench brass_goblets fern_02'.split(' ');
const A={low,fly:[]};let done=0;const total=TEX.length*2+GLB.length+6+FLY.length;
const tickLoad=()=>{done++;const p=Math.round(done/total*100);$('bar').style.width=p+'%';loadP=p;$('pct').textContent=p<100?tr('load',{p}):tr('load.done')};
const tl=new T.TextureLoader();
// soft cut-out edges: with the multisampled frame, partial alpha becomes partial coverage instead of a jagged hard cut
const A2C='#ifdef USE_ALPHATEST\ndiffuseColor.a=clamp((diffuseColor.a-alphaTest)/max(fwidth(diffuseColor.a),1e-4)+.5,0.,1.);if(diffuseColor.a<.01)discard;\n#endif';
// Each scanned object is plain geometry and its images in one JSON file
const img=(f,srgb)=>f?tl.loadAsync(f).then(t=>{t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(srgb)t.colorSpace=T.SRGBColorSpace;return t}):null;
const model=async k=>{const{parts,images}=await(await fetch(`a/${k}_model.json`)).json(),g=new T.Group(),seen={},one=(f,s)=>f?seen[f]??=img(images[f],s):null;
  for(const a of parts){const b=new T.BufferGeometry(),m=a.m;b.setAttribute('position',new T.Float32BufferAttribute(a.p,3));b.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));b.setAttribute('uv',new T.Float32BufferAttribute(a.u,2));b.setIndex(a.i);const[map,nor,arm]=await Promise.all([one(m.map,1),one(m.nor),one(m.arm)]);
    const mt=new T.MeshStandardMaterial({name:m.name,map,normalMap:nor,roughnessMap:arm,metalnessMap:arm,roughness:m.rough,metalness:m.metal,side:m.two?T.DoubleSide:T.FrontSide,transparent:m.mode==='BLEND',opacity:m.mode==='BLEND'?Math.min(m.color[3],.35):1,alphaTest:m.mode==='MASK'?m.cut:0});mt.color.setRGB(m.color[0],m.color[1],m.color[2]);if(m.mode==='BLEND')mt.depthWrite=false;if(m.mode==='MASK'){mt.alphaToCoverage=true;mt.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',A2C)}}if(!arm)mt.metalness=0;g.add(new T.Mesh(b,mt))}return g};
const loadT=(f,srgb,rep=true)=>tl.loadAsync('a/'+f).then(t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;tickLoad();return t});
const jobs=[...TEX.flatMap(k=>[loadT(k+'_d.webp',1).then(t=>A[k]=t),loadT(k+'_n.webp',0).then(t=>A[k+'_n']=t)]),
  ...GLB.map(k=>model(k).then(g=>{A[k]=g;tickLoad()})),
  ...FLY.map((f,i)=>tl.loadAsync('a/'+f).then(t=>{t.anisotropy=8;A.fly[i]=t;tickLoad()})),
  ...['oak','ash'].flatMap(k=>[loadT(k+'_leaf.webp',1,false).then(t=>A[k+'_leaf']=t),loadT(k+'_far.webp',1,false).then(t=>A[k+'_far']=t),fetch(`a/${k}.json`).then(r=>r.json()).then(j=>{A[k+'_json']=j;tickLoad()})])];

/* ---------- stage ---------- */
let R;try{R=new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'})}catch(e){loadP=-1;$('pct').dataset.t='nogl';$('pct').textContent=tr('nogl');$('bar').parentNode.hidden=true;$('words').click();throw e}
R.outputColorSpace=T.LinearSRGBColorSpace;R.toneMapping=T.NoToneMapping;R.info.autoReset=true;R.autoClear=false;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.12,2600),film=new Film(R,cam,low);if(low){film.samples=2;film.ao=false}
const sun=new T.DirectionalLight(0xffffff,5);sun.castShadow=true;const SH=95,SZ=low?2048:4096;sun.shadow.mapSize.set(SZ,SZ);Object.assign(sun.shadow.camera,{left:-SH,right:SH,top:SH,bottom:-SH,near:1,far:420});sun.shadow.bias=-.00025;sun.shadow.normalBias=.07;sun.shadow.radius=2.2;scene.add(sun,sun.target);
const hemi=new T.HemisphereLight(0xffffff,0x554433,.25);scene.add(hemi);
const sky=new T.Mesh(new T.SphereGeometry(1,40,24),skyMat(false));sky.frustumCulled=false;sky.renderOrder=-5;scene.add(sky);
const envS=new T.Scene();envS.add(new T.Mesh(new T.SphereGeometry(10,32,20),skyMat(true)));const pm=new T.PMREMGenerator(R);let envT=null,envAt=-9;
const env=()=>{const n=pm.fromScene(envS,.03);envT?.dispose();envT=n;scene.environment=n.texture;envAt=dayT};
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,255,255,.55)');r.addColorStop(.5,'rgba(255,255,255,.12)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const fog0=o=>o; // haze is added later, in post.js

/* ---------- the ground ---------- */
function terrain(){
  const mt=new T.MeshStandardMaterial({roughness:.95,envMapIntensity:.9});
  mt.onBeforeCompile=s=>{Object.assign(s.uniforms,{uM:{value:A.mask},g:{value:A.leafy_grass},gn:{value:A.leafy_grass_n},p:{value:A.rocky_trail},pn:{value:A.rocky_trail_n},c:{value:A.grassy_cobblestone},cn:{value:A.grassy_cobblestone_n},r:{value:A.rock_face_03},rn:{value:A.rock_face_03_n}});
    s.vertexShader='varying vec3 vP,vNw;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vNw=normal;');
    s.fragmentShader='uniform sampler2D uM,g,gn,p,pn,c,cn,r,rn;varying vec3 vP,vNw;vec3 nT;float rgh;\n'+noise+s.fragmentShader
     .replace('#include <map_fragment>',`vec2 w=vP.xz;vec2 q=(w-vec2(${L.X0}.,${L.Z0}.)+.5)/${L.N}.;float ins=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);vec4 k=texture2D(uM,q)*ins;
      float big=fb(w*.022),mid=fb(w*.11+4.);float dist=length(vP-cameraPosition);
      vec3 ga=texture2D(g,w*.42).rgb,gb=texture2D(g,w*.071+.3).rgb;vec3 G=mix(ga,gb,.4);float gl=dot(G,vec3(.33));
      G=mix(G*vec3(.62,.84,.34),vec3(gl)*vec3(1.42,1.16,.62),smoothstep(.36,.66,big*.6+mid*.45))*.92;
      float wood=smoothstep(.44,.56,fb(w/95.+4.))*(1.-ins);G=mix(G,vec3(.055,.075,.03)*(.7+.9*mid),wood*.75*smoothstep(200.,300.,length(w)));
      vec3 F=texture2D(p,w*.27).rgb;vec3 F2=texture2D(p,w*.083).rgb;F=mix(F,F2,.35)*vec3(1.12,1.02,.86);F=mix(F,vec3(dot(F,vec3(.33)))*vec3(1.3,1.07,.76),.62)*1.05;
      vec3 K=texture2D(c,w*.36).rgb*vec3(1.12,1.07,.98)*(.78+.5*mid);vec3 Ro=mix(texture2D(r,vP.xy*.13).rgb,texture2D(r,vP.zy*.13).rgb,step(.5,abs(vNw.x)));Ro=mix(Ro,vec3(dot(Ro,vec3(.33)))*vec3(1.02,1.04,1.),.85)*(.72+.75*fb(vec2(vP.x*.05+vP.z*.05,vP.y*.55)));
      float slope=1.-normalize(vNw).y;float sb=smoothstep(.2,.34,slope+(mid-.5)*.12);float rk=smoothstep(.34,.5,slope+(mid-.5)*.18)*(1.-k.g*(1.-sb));
      float pt=smoothstep(.32,.62,k.r+(dot(F,vec3(.33))-.2)*.7+(mid-.5)*.25),pv=smoothstep(.35,.6,k.g+(dot(K,vec3(.33))-.25)*.5+(mid-.5)*.2)*(1.-sb);
      K=mix(K,vec3(dot(K,vec3(.33)))*vec3(2.15,1.8,1.25),1.-smoothstep(3.6,5.,distance(w,vec2(${L.S6.x.toFixed(2)},${L.S6.z.toFixed(2)}))));vec3 col=mix(G,F,pt);col=mix(col,Ro,rk);col=mix(col,K,pv);float wet=smoothstep(.6,-1.3,vP.y);col=mix(col,F*vec3(.62,.58,.5),wet*.85);
      col*=1.-k.a*.5;diffuseColor.rgb=col;
      vec3 a=mix(texture2D(gn,w*.42).xyz,texture2D(pn,w*.27).xyz,pt);a=mix(a,texture2D(rn,vP.xy*.13).xyz,rk);a=mix(a,texture2D(cn,w*.36).xyz,pv);nT=(a*2.-1.);nT.xy*=mix(1.15,.25,smoothstep(15.,120.,dist));rgh=mix(mix(.97,.9,pt),.72,pv);rgh=mix(rgh,.45,wet*.7);`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=rgh;')
     .replace('#include <normal_fragment_maps>','vec3 nw=normalize(vNw);nw=normalize(nw*nT.z+vec3(1.,0.,0.)*nT.x+vec3(0.,0.,-1.)*nT.y);normal=normalize((viewMatrix*vec4(nw,0.)).xyz);')};
  const n=L.N,p=new Float32Array(n*n*3),no=new Float32Array(n*n*3),ix=new Uint32Array((n-1)*(n-1)*6);let o=0;const h=(i,j)=>L.H[clamp(j,0,n-1)*n+clamp(i,0,n-1)];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*3;p[k]=L.X0+i;p[k+1]=h(i,j);p[k+2]=L.Z0+j;const a=h(i-1,j)-h(i+1,j),b=h(i,j-1)-h(i,j+1),l=Math.hypot(a,2,b);no[k]=a/l;no[k+1]=2/l;no[k+2]=b/l;if(i<n-1&&j<n-1){const q=j*n+i;ix[o++]=q;ix[o++]=q+n;ix[o++]=q+1;ix[o++]=q+1;ix[o++]=q+n;ix[o++]=q+n+1}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(no,3));g.setIndex(new T.BufferAttribute(ix,1));const m=new T.Mesh(g,mt);m.receiveShadow=true;m.castShadow=true;scene.add(m);
  // the mountains beyond
  const A1=200,Rn=70,P=[],I=[];for(let j=0;j<=Rn;j++){const r=204*Math.pow(8.2,j/Rn);for(let i=0;i<=A1;i++){const a=i/A1*6.28318,x=Math.cos(a)*r,z=Math.sin(a)*r+6,ing=L.inGrid(x,z);P.push(x,ing?L.natural(x,z)-4:L.natural(x,z)-(j<14&&Math.abs(x)<235&&Math.abs(z-10)<235?.15:0),z);if(i<A1&&j<Rn){const k=j*(A1+1)+i;I.push(k,k+1,k+A1+1,k+1,k+A1+2,k+A1+1)}}}
  const g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(P,3));g2.setIndex(I);g2.computeVertexNormals();const f=new T.Mesh(g2,mt);mt.side=T.DoubleSide;f.frustumCulled=false;scene.add(f)}

// One small ripple picture that repeats without a seam: slopes in red and green, height in blue.
function ripples(){const n=256,h=new Float32Array(n*n),d=new Uint8Array(n*n*4),r=L.rng(41),W=[];
  for(let k=0;k<34;k++){const f=2+Math.floor(Math.pow(r(),1.6)*22),a=(r()-.5)*2.5;W.push([Math.round(Math.cos(a)*f),Math.round(Math.sin(a)*f),r()*6.283,1/Math.pow(f,1.05)])}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0;for(const[a,b,p,m]of W)v+=m*Math.sin((a*x+b*y)/n*6.28318+p);h[y*n+x]=v}
  const at=(x,y)=>h[(y&255)*n+(x&255)],c=v=>clamp(128+v*127,0,255);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=(y*n+x)*4;d[k]=c((at(x-1,y)-at(x+1,y))*2.6);d[k+1]=c((at(x,y-1)-at(x,y+1))*2.6);d[k+2]=c(at(x,y)*.45);d[k+3]=255}
  const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=low?2:8;t.needsUpdate=true;return t}
function water(){const P=[],I=[],D=[],X=[],M=20;for(let x=-420;x<420;x+=Math.abs(x)<100?1:8)X.push(x);X.push(420);
  // how deep the river is under each point, and how far that point is from the middle
  X.forEach((x,i)=>{const c=L.riverZ(x);for(let j=0;j<=M;j++){const v=(j/M*2-1)*9.5,z=c+v;P.push(x,L.WATER,z);D.push(L.WATER-(L.inGrid(x,z)?height(x,z):L.natural(x,z)),v);if(i<X.length-1&&j<M){const k=i*(M+1)+j;I.push(k,k+1,k+M+1,k+1,k+M+2,k+M+1)}}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aD',new T.Float32BufferAttribute(D,2));g.setIndex(I);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({color:'#ffffff',roughness:.07,metalness:0,transparent:true,envMapIntensity:.85});m.onBeforeCompile=s=>{s.uniforms.uT=wind;s.uniforms.uR={value:ripples()};
    s.vertexShader='attribute vec2 aD;varying vec2 vD;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vD=aD;');
    s.fragmentShader='uniform float uT;uniform sampler2D uR;varying vec2 vD;varying vec3 vP;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`vec3 eye=normalize(cameraPosition-vP);vec2 rv=vec2(vP.x,vD.y);
      vec3 r1=texture2D(uR,rv*vec2(.085,.13)+vec2(-uT*.045,uT*.006)).xyz-.5,r2=texture2D(uR,rv*vec2(.23,.31)+vec2(-uT*.085,-uT*.021)).xyz-.5,r3=texture2D(uR,rv*.017+vec2(-uT*.006,.3)).xyz-.5;
      float dp=vD.x+r2.z*.07,far=smoothstep(8.,90.,length(vP-cameraPosition));
      float calm=.45+.55*smoothstep(-.22,.25,r3.z);vec3 wn=normalize(vec3((r1.x*.17+r2.x*.13)*calm*mix(1.,.5,far),1.,(r1.y*.17+r2.y*.13)*calm*mix(1.,.5,far)));
      float fr=pow(1.-max(dot(wn,eye),0.),4.);
      // clear over the shallows, green where it is deep, and it thins away to nothing at the bank
      diffuseColor.rgb=mix(vec3(.105,.1,.055),vec3(.018,.043,.036),smoothstep(.1,1.5,dp));
      float lip=smoothstep(.16,.04,dp)*smoothstep(.0,.04,dp)*smoothstep(-.12,.2,r1.z+r2.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.43,.38),lip*.5);
      diffuseColor.a=smoothstep(0.,.1,dp)*clamp(mix(.34,.93,smoothstep(.05,1.25,dp))+fr*.6,0.,1.);`)
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(wn,0.)).xyz);')
      .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
      {// the banks mirrored in the water: where a reflected line of sight meets the bank before it clears the bushes
      vec3 rr=reflect(-eye,normalize(vec3(wn.x*.6,1.,wn.z*.6)));float run=(8.6-sign(rr.z)*vD.y)/max(abs(rr.z),.03),hit=rr.y*run,hx=vP.x+rr.x*run;
      float top=1.5+3.6*smoothstep(-.18,.3,texture2D(uR,vec2(hx*.011,.2+step(0.,rr.z)*.4)).z-.5)+1.3*(texture2D(uR,vec2(hx*.06,.7)).z-.5);
      float bank=smoothstep(top+.5,top-.5,hit)*smoothstep(150.,40.,run);radiance*=mix(vec3(1.),mix(vec3(.5,.43,.27),vec3(.2,.23,.12),smoothstep(.5,1.6,hit)),bank*.88);}`)};
  const w=new T.Mesh(g,m);w.receiveShadow=true;scene.add(w)}

/* ---------- materials for the buildings ---------- */
const glow={lit:null};
function village(){const S=(k,o={})=>new T.MeshStandardMaterial({map:A[k],normalMap:A[k+'_n'],vertexColors:true,roughness:.92,...o});
  const mats={slate:S('castle_wall_slates'),gold:S('yellow_stone_wall'),rubble:S('rustic_stone_wall_02'),dry:S('rustic_stone_wall_02'),plaster:S('plaster_stone_wall_02',{color:'#ffe9cf'}),trim:S('white_plaster_rough_01',{color:new T.Color(1.55,1.6,1.85)}),roof:S('clay_roof_tiles_02',{color:'#d9b79f',roughness:.88}),wood:S('weathered_brown_planks'),paint:S('weathered_brown_planks',{color:'#fff',roughness:.75}),
   glass:new T.MeshStandardMaterial({color:'#0d1214',roughness:.08,envMapIntensity:1.6}),lit:glow.lit=new T.MeshStandardMaterial({color:'#14120e',roughness:.12,emissive:'#ff9a45',emissiveIntensity:0,envMapIntensity:1.4}),
   iron:new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.7}),dark:new T.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.2}),terra:new T.MeshStandardMaterial({vertexColors:true,roughness:.8}),rock:S('rock_face_03',{color:'#c2cfdd'}),lime:S('white_plaster_rough_01',{color:new T.Color(1.95,2.05,2.4)}),cloth:new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}),fine:S('yellow_stone_wall',{color:'#efe4cf'}),lichen:S('white_plaster_rough_01',{normalMap:A.rock_face_03_n,color:new T.Color(1.6,1.62,1.68),roughness:1})};
  // the church stone: pale gold rubble with grey and rusty blocks through it
  mats.fine.normalScale.set(1.5,1.5);mats.fine.onBeforeCompile=s=>{s.fragmentShader=noise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec2 a=vMapUv*1.7;vec3 b=diffuseColor.rgb;float l=dot(b,vec3(.3,.5,.2));b=mix(b,l*vec3(1.2,1.03,.76),.62)*1.62;float h=fb(a*2.3+4.),k=fb(a*5.+20.);b=mix(b,dot(b,vec3(.33))*vec3(1.02,1.01,.98),smoothstep(.5,.68,h)*.62);b=mix(b,b*vec3(1.15,.86,.62),smoothstep(.56,.7,k)*.5);b*=.78+.44*fb(a*.6+9.);diffuseColor.rgb=b;}`)};
  // crusts of white, black and ochre lichen on the grey boulder
  mats.lichen.normalScale.set(1.6,1.6);mats.lichen.onBeforeCompile=s=>{s.vertexShader='varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;');s.fragmentShader='varying vec3 vL;\n'+noise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec2 a=vMapUv*2.4;float n1=fb(a*1.7),n2=fb(a*5.5+7.),n3=fb(a*19.+3.),n4=fb(a*3.6+31.),n5=fb(a*9.+50.);vec3 b=diffuseColor.rgb;b=mix(b,dot(b,vec3(.33))*vec3(1.13,1.04,.88),.72)*2.05;
    b*=.62+.8*n3;b=mix(b,vec3(.12,.115,.105)*(.7+.7*n3),smoothstep(.5,.62,n5*.55+n1*.5)*.62);b=mix(b,vec3(.74,.725,.65)*(.62+.6*n3),smoothstep(.485,.56,n4*.35+n2*.4+n3*.25)*.8);
    b=mix(b,vec3(.46,.33,.18)*(.7+.6*n3),smoothstep(.54,.66,fb(a*2.6+60.))*.4);b=mix(b,vec3(.05,.048,.045),smoothstep(.56,.64,n3*.55+n5*.45)*.7);diffuseColor.rgb=b;}`)};
  for(const k of['slate','gold','rubble','dry','plaster'])mats[k].normalScale.set(1.35,1.35);mats.roof.normalScale.set(1.5,1.5);
  // limewash: the wall's own colour, with only the shading of the plaster
  mats.lime.onBeforeCompile=s=>{s.fragmentShader=noise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 t=diffuseColor.rgb/max(vColor,vec3(.01));float l=dot(t,vec3(.333));diffuseColor.rgb=vColor*mix(vec3(l),t,.12)*vec3(1.12,1.01,.87)*(.86+.3*fb(vMapUv*.9+3.));}`)};
  // old tiles weather to brown and straw; the greener the tint of a roof, the older it is
  mats.roof.onBeforeCompile=s=>{s.fragmentShader=noise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 b=diffuseColor.rgb;float o=clamp((vColor.g/max(vColor.r,.01)-1.)*2.6,0.,1.),l=dot(b,vec3(.45,.4,.15)),n=fb(vMapUv*3.1),q=fb(vMapUv*9.+7.);b=mix(b,l*mix(vec3(1.75,1.3,.86),vec3(1.45,1.32,1.12),n),o*.9)*(1.+.25*o);b*=.68+.62*q;diffuseColor.rgb=mix(b,b*vec3(.75,.8,.7),smoothstep(.55,.75,n)*.6);}`)};
  for(const k in B)if(B[k].i.length)scene.add(B[k].mesh(mats[k]))}

/* ---------- scanned objects ---------- */
const placed=[];
const put=(k,x,z,a=0,s=1,y,tilt=0)=>{placed.push([k,x,z,y]);const o=A[k].clone();o.position.set(x,y??ground(x,z),z);o.rotation.set(tilt,a,0);o.scale.setScalar(s);o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.material.envMapIntensity=1}});o.updateMatrixWorld(true);o.traverse(m=>m.matrixAutoUpdate=false);scene.add(o);return o};
const many=(k,list)=>{A[k].updateMatrixWorld(true);A[k].traverse(m=>{if(!m.isMesh)return;const I=new T.InstancedMesh(m.geometry,m.material,list.length),t=new T.Matrix4;list.forEach((q,i)=>{I.setMatrixAt(i,t.compose(new T.Vector3(q.x,q.y,q.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),q.a||0),new T.Vector3(q.s||1,q.s||1,q.s||1)).multiply(m.matrixWorld))});I.castShadow=!m.material.transparent;I.receiveShadow=true;I.frustumCulled=false;scene.add(I)})};
const lights=[],cats=[],marks=[];
// which stop's time a spot on the path belongs to: halfway between two stops the era changes
const eraAt=s=>{let i=0;while(i<8&&s>(STOPS[i].s+STOPS[i+1].s)/2)i++;return i},FIRE='#ff7a2e',BULB='#ffd9a6';
function props(){const r=rng(21);
  A.dims=Object.fromEntries(GLB.map(k=>{const b=new T.Box3().setFromObject(A[k]);return[k,[b.min.toArray().map(v=>+v.toFixed(2)),b.max.toArray().map(v=>+v.toFixed(2))]]}));
  // path lanterns on posts
  const pl=[],post=new T.CylinderGeometry(.035,.045,2.1,7),arm=new T.BoxGeometry(.6,.04,.04),pm=new T.MeshStandardMaterial({color:'#c9b49a',roughness:.95,map:A.weathered_brown_planks});const ps=[],tp=[],ep=[];let side=1;
  for(let s=20;s<L.PATH.length-14;s+=15){if(s<58||SIGHTS.some(q=>q.on&&Math.abs(q.s-s)<4.5))continue;side=-side;const p=at(s),x=p.x-p.tz*2.55*side,z=p.z+p.tx*2.55*side;if(blocks.some(b=>{const dx=x-b.x,dz=z-b.z;return Math.abs(dx*b.c-dz*b.s)<b.hw+.3&&Math.abs(dx*b.s+dz*b.c)<b.hd+.3}))continue;const y=height(x,z),a=Math.atan2(-p.tz*-side,p.tx*-side)*1;
    const e=eraAt(s),ra=r()*6,dx=p.tz*side,dz=-p.tx*side;
    if(e<3){tp.push([x,y,z]);fires.push([new T.Vector3(x,y+2.06,z),.55,.3]);lights.push({x,y:y+2.3,z,k:1,c:FIRE})}
    else if(e<7){ps.push([x,y,z,dx,dz]);const lx=x+dx*.42,lz=z+dz*.42;pl.push({x:lx,y:y+1.42,z:lz,a:ra});lights.push({x:lx,y:y+1.56,z:lz,k:1})}
    else{ep.push([x,y,z,dx,dz]);lights.push({x:x+dx*.62,y:y+2.85,z:z+dz*.62,k:1.1,c:BULB})}}
  const t=new T.Matrix4,inst=(g,m,list,f)=>{if(!list.length)return;const I=new T.InstancedMesh(g,m,list.length);list.forEach((q,i)=>I.setMatrixAt(i,f(q)));I.castShadow=I.receiveShadow=true;I.frustumCulled=false;scene.add(I)},ang=(dx,dz)=>new T.Matrix4().makeRotationY(Math.atan2(-dz,dx));
  // candle lanterns on wooden posts, from the 1500s to 1861
  inst(post,pm,ps,([x,y,z])=>t.makeTranslation(x,y+.95,z));inst(arm,pm,ps,([x,y,z,dx,dz])=>ang(dx,dz).setPosition(x+dx*.22,y+1.92,z+dz*.22));
  const ld=A.dims.wooden_lantern_01,lh=ld[1][1]-ld[0][1];many('wooden_lantern_01',pl.map(q=>({...q,s:.48/lh})));
  {// Roman and medieval: pitch torches in iron cups on rough poles
  const iron=new T.MeshStandardMaterial({color:'#2b2723',roughness:.55,metalness:.65}),tw=new T.MeshStandardMaterial({color:'#8a715a',roughness:.95,map:A.weathered_brown_planks}),cup=new T.CylinderGeometry(.12,.065,.2,10,1,true),band=new T.TorusGeometry(.1,.016,5,12).rotateX(Math.PI/2),pitch=new T.CylinderGeometry(.085,.06,.12,8),pole=new T.CylinderGeometry(.04,.055,2.1,7);
  inst(pole,tw,tp,([x,y,z])=>t.makeTranslation(x,y+.95,z));inst(cup,iron,tp,([x,y,z])=>t.makeTranslation(x,y+2.03,z));inst(band,iron,tp,([x,y,z])=>t.makeTranslation(x,y+1.9,z));inst(pitch,new T.MeshStandardMaterial({color:'#1a120c',roughness:1}),tp,([x,y,z])=>t.makeTranslation(x,y+2.04,z));
  // the 1900s and today: electric lamps on iron posts
  const ip=new T.CylinderGeometry(.04,.065,3.15,8),ia=new T.BoxGeometry(.7,.045,.045),sh=new T.CylinderGeometry(.045,.2,.14,14),bulb=new T.SphereGeometry(.06,10,8);
  inst(ip,iron,ep,([x,y,z])=>t.makeTranslation(x,y+1.5,z));inst(ia,iron,ep,([x,y,z,dx,dz])=>ang(dx,dz).setPosition(x+dx*.32,y+3.06,z+dz*.32));inst(sh,iron,ep,([x,y,z,dx,dz])=>t.makeTranslation(x+dx*.62,y+2.99,z+dz*.62));inst(bulb,glow.lit,ep,([x,y,z,dx,dz])=>t.makeTranslation(x+dx*.62,y+2.9,z+dz*.62));
  // lamps on house walls: torches on brackets before the 1500s, iron lanterns after
  const wl=lamps.filter(q=>eraAt(L.nearest(q.x,q.z).s)>=3),wt=lamps.filter(q=>!wl.includes(q));
  many('street_lamp_02',wl.map(q=>({x:q.x,y:q.y,z:q.z,a:q.a,s:.62})));wl.forEach(q=>{if(!q.off)lights.push({x:q.x+Math.sin(q.a)*.3,y:q.y+.42,z:q.z+Math.cos(q.a)*.3,k:.9})});
  const br=new T.BoxGeometry(.05,.05,.34),stick=new T.CylinderGeometry(.03,.022,.55,6);
  inst(br,iron,wt,q=>new T.Matrix4().makeRotationY(q.a).setPosition(q.x+Math.sin(q.a)*.17,q.y+.15,q.z+Math.cos(q.a)*.17));inst(cup,iron,wt,q=>t.makeScale(.75,.75,.75).setPosition(q.x+Math.sin(q.a)*.32,q.y+.15,q.z+Math.cos(q.a)*.32));inst(stick,tw,wt,q=>new T.Matrix4().makeRotationFromEuler(new T.Euler(.32*Math.cos(q.a),0,-.32*Math.sin(q.a))).setPosition(q.x+Math.sin(q.a)*.36,q.y+.3,q.z+Math.cos(q.a)*.36));
  wt.forEach(q=>{if(q.off)return;const x=q.x+Math.sin(q.a)*.41,z=q.z+Math.cos(q.a)*.41;fires.push([new T.Vector3(x,q.y+.56,z),.42,.24]);lights.push({x,y:q.y+.78,z,k:.9,c:FIRE})});}
  flames.forEach(f=>lights.push({...f,k:f.s}));
  many('planter_pot_clay',pots.filter(q=>!q.bare).map(q=>({...q,s:(q.big?.36*q.s:.2)/(A.dims.planter_pot_clay[1][1]),a:r()*6})));
  // geraniums
  {const g=new T.BufferGeometry(),p=[],n=[],c=[];for(let i=0;i<90;i++){const a=r()*6.28,b=r()*1.3,q=.13+r()*.1,x=Math.cos(a)*Math.sin(b)*q,y=Math.cos(b)*q*.9+.02,z=Math.sin(a)*Math.sin(b)*q,w=.018+r()*.018,f=i<34,k=f?[.75,.05+r()*.05,.06]:[.09,.17+r()*.06,.04],e=r()*6;const N=new T.Vector3(x,y+.05,z).normalize();for(const[d,l]of[[0,0],[2.1,1],[4.2,1]]){p.push(x+Math.cos(e+d)*w,y+Math.sin(e+d)*w*.7+(f?.035:0),z+Math.sin(e+d+1)*w);n.push(N.x,N.y,N.z);c.push(...k)}}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
   const I=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.7}),pots.length);pots.forEach((q,i)=>{const s=q.big?q.s*1.9:.95;I.setMatrixAt(i,t.makeRotationY(i).scale(new T.Vector3(s,s,s)).setPosition(q.x,q.y+(q.big?.33*q.s:.17),q.z))});I.castShadow=true;I.frustumCulled=false;scene.add(I)}
  const near=(i,f,o)=>{o=-o;const s=STOPS[i],p=at(s.s+f);return[p.x-p.tz*o,p.z+p.tx*o]}, face=(x,z,i)=>Math.atan2(STOPS[i].x-x,STOPS[i].z-z);
  const by=(k,i,f,o,s=1,a,y)=>{const[x,z]=near(i,f,o);return put(k,x,z,a??face(x,z,i),s,y===undefined?undefined:ground(x,z)+y)};
  by('painted_wooden_bench',0,7,3.6);by('painted_wooden_bench',1,-6,3.3);for(const[k,x,z]of[['wine_barrel_01',4.4,11.1],['wine_barrel_01',4.4,11.95],['wooden_bucket_01',3.65,11.6]]){const q=new T.Vector3(x,0,z).applyMatrix4(nook.church);put(k,q.x,q.z,x*2);block(q.x,q.z,0,.3,.3)}
  for(const[f,o]of[[-4,-4.6],[-3,-4.9],[-3.5,-5.6]])by('wine_barrel_01',4,f,o);by('wooden_table_02',4,2.5,-4.6);const th=A.dims.wooden_table_02[1][1];by('brass_goblets',4,2.5,-4.6,1,1,th);by('painted_wooden_bench',4,6,-4.4);
  by('spinning_wheel_01',5,1.5,4.6,1);by('painted_wooden_chair_01',5,3,4.9);by('wicker_basket_01',5,0,4.9,2);by('wicker_basket_01',5,-.9,4.3,1.6);by('wine_barrel_01',5,-4,4.7);by('wooden_bucket_01',5,-3.2,4.5);
  by('vintage_suitcase',7,-.6,3.3,1);by('painted_wooden_chair_01',7,.6,3.3);by('painted_wooden_chair_01',7,-1.1,-3,1,2);
  // carved words
  const carve=(text,W,H,size,bg='#cdbb9b',ink='#4a3724',box=true)=>{const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*H/W);const h=c.height,g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,1024,h);for(let i=0;i<9000;i++){g.fillStyle=`rgba(${r()<.5?'70,55,35':'255,245,220'},${r()*.13})`;g.fillRect(r()*1024,r()*h,1+r()*4,1+r()*3)}if(box){g.strokeStyle='rgba(70,52,34,.6)';g.lineWidth=5;g.strokeRect(18,18,988,h-36)}
    g.font=`${size}px Marcellus, Palatino, serif`;g.textAlign='center';g.textBaseline='middle';if('letterSpacing' in g)g.letterSpacing=size*.12+'px';text.split('\n').forEach((q,i,A2)=>{const y=h/2+(i-(A2.length-1)/2)*size*1.25;g.fillStyle='rgba(255,246,224,.75)';g.fillText(q,515,y+9);g.fillStyle=ink;g.fillText(q,512,y+5)});const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
  const plaque=(text,W,H,size,x,y,z,a,bg,ink)=>{const s=new T.MeshStandardMaterial({color:bg||'#bfae90',roughness:.95}),o=new T.Mesh(new T.BoxGeometry(W,H,.12),[s,s,s,s,new T.MeshStandardMaterial({map:carve(text,W,H,size,bg,ink),roughness:.92}),s]);o.position.set(x,y,z);o.rotation.y=a;o.castShadow=o.receiveShadow=true;scene.add(o)};
  // one house in the quiet lane keeps its name and its lamp
  {const s=STOPS[7],h=blocks.filter(b=>b.hw>2&&b.hd>2).sort((a,b)=>Math.hypot(a.x-s.x+3,a.z-s.z-8.6)-Math.hypot(b.x-s.x+3,b.z-s.z-8.6))[0],fx=h.s,fz=h.c,x=h.x+fx*(h.hd+.09),z=h.z+fz*(h.hd+.09),y=height(h.x+fx*(h.hd+.8),h.z+fz*(h.hd+.8))+2.98,a=Math.atan2(fx,fz);plaque('CIRIGLIANO',2.5,.49,112,x,y,z,a);
   const lx=x+fz*1.65,lz=z-fx*1.65,k=A.street_lamp_02.clone();k.position.set(lx-fx*.09,y-.15,lz-fz*.09);k.rotation.y=a;k.scale.setScalar(.62);scene.add(k);lights.push({x:lx+fx*.22,y:y+.27,z:lz+fz*.22,k:1.5});nook.name={x,y,z,fx,fz};Object.assign(L.SIGHT.name,{x:x+fx*2.2,z:z+fz*2.2,r:3.2});const c=placed.find(q=>q[0]==='vintage_suitcase');Object.assign(L.SIGHT.romeo,{x:c[1],z:c[2],r:2.4});const n=villa.board;for(const[t,W,H,sz,u,v]of[['CASTELLO\nBARONALE\n22 FEBBRAIO 2026',.95,.62,84,-.55,2.05],['CARNEVALE\nDODICI MESI\nQUATTRO STAGIONI',.95,.62,84,.55,2.02],['SAN GIACOMO\n25 LUGLIO',.8,.42,104,-.5,1.45],['BORGO DEL\nBENESSERE',.85,.44,104,.5,1.4]])plaque(t,W,H,sz,n.x+Math.cos(n.a)*u+Math.sin(n.a)*.02,n.y+v,n.z-Math.sin(n.a)*u+Math.cos(n.a)*.02,n.a,'#efe6d2','#5a2f22')}
  // San Giacomo over the church door: a pilgrim with staff and gourd, drawn fresh in the colours of the real panel
  {const c=document.createElement('canvas');c.width=416;c.height=512;const g=c.getContext('2d'),k=g.createLinearGradient(0,0,0,512);k.addColorStop(0,'#dfe6ee');k.addColorStop(.62,'#e9e8e4');k.addColorStop(1,'#c9c3b4');g.fillStyle=k;g.fillRect(0,0,416,512);
   g.fillStyle='#aab3b6';g.beginPath();g.moveTo(0,372);g.bezierCurveTo(70,320,120,350,170,360);g.bezierCurveTo(250,330,330,320,416,356);g.lineTo(416,512);g.lineTo(0,512);g.fill();g.fillStyle='#bdb59d';g.beginPath();g.moveTo(0,430);g.quadraticCurveTo(210,395,416,436);g.lineTo(416,512);g.lineTo(0,512);g.fill();
   const el=(x,y,a,b,f,r=0)=>{g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,r,0,7);g.fill()},po=(f,...p)=>{g.fillStyle=f;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.fill()};
   g.strokeStyle='#6d5236';g.lineWidth=6;g.beginPath();g.moveTo(272,120);g.lineTo(286,452);g.stroke();el(276,176,9,12,'#a97f45');el(277,194,12,15,'#a97f45');
   po('#7f6a8a',[168,176],[246,176],[262,440],[150,440]);po('#8d3f3a',[160,178],[206,170],[212,330],[176,430],[142,424]);po('#a14b43',[206,170],[254,180],[272,300],[250,424],[226,430],[214,330]);po('#8d3f3a',[238,186],[268,196],[288,262],[270,270],[240,236]);po('#a14b43',[170,184],[150,196],[132,262],[166,276],[182,232]);
   el(278,266,9,9,'#c99a78');el(168,276,9,9,'#c99a78');po('#e8dcc0',[156,262],[184,258],[188,292],[160,296]);el(207,140,20,25,'#c99a78');el(207,156,17,20,'#5a4030');el(207,128,23,16,'#5a4030');el(207,142,13,15,'#cda07e');el(207,161,11,11,'#5a4030');g.strokeStyle='rgba(214,172,84,.9)';g.lineWidth=4;g.beginPath();g.arc(207,136,38,0,7);g.stroke();el(190,448,13,6,'#4c3a2a');el(226,448,13,6,'#4c3a2a');
   for(let i=0;i<2600;i++){g.fillStyle=`rgba(${r()<.5?'90,80,70':'255,252,244'},${r()*.14})`;g.fillRect(r()*416,r()*512,1+r()*3,1+r()*2)}
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const sh=new T.Shape(),w=.68;sh.moveTo(-w,0);sh.lineTo(w,0);sh.lineTo(w,.99);sh.absarc(0,.99,w,0,Math.PI,false);sh.lineTo(-w,0);const ge=new T.ShapeGeometry(sh,24),P=ge.attributes.position,U=ge.attributes.uv;for(let i=0;i<P.count;i++)U.setXY(i,(P.getX(i)+w)/(2*w),P.getY(i)/1.67);
   const o=new T.Mesh(ge,new T.MeshStandardMaterial({map:t,roughness:.6}));o.applyMatrix4(nook.saint);o.receiveShadow=true;scene.add(o)}
  // Roman lettering, the milestone and the mosaic
  {const V=L.VILLA;plaque('PRAEDIVM CERELLIANVM',6.4,.4,52,villa.sign.x,villa.sign.y,villa.sign.z,V.a,'#e9dcc2','#8c1f14');const q=villa.shrine.elements;plaque('HERCVLI',2.4,.34,88,villa.herc.x,villa.herc.y,villa.herc.z,Math.atan2(q[8],q[10]),'#e9dcc2','#8c1f14');
   const m=new T.Mesh(new T.CylinderGeometry(.318,.33,1.15,30,1,true,-1.15,2.3),new T.MeshStandardMaterial({map:carve('VIA\nHERCVLIA',1.3,1.15,150,'#d3c5a8','#8c1f14',false),roughness:.9}));m.position.set(villa.mile.x,villa.mile.y,villa.mile.z);m.rotation.y=Math.atan2(1,.4);scene.add(m);
   const I=villa.innM.elements;plaque('TAVERNA',1.9,.42,130,villa.inn.x,villa.inn.y,villa.inn.z,villa.innA,'#7a5c3c','#f0dcb0');
   const nx=132,nz=96,c=document.createElement('canvas');c.width=nx*8;c.height=nz*8;const g=c.getContext('2d');g.fillStyle='#8d8371';g.fillRect(0,0,c.width,c.height);const P={w:[232,222,200],k:[58,52,50],r:[150,58,40],o:[200,146,72],b:[92,116,122]};
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const u=i-(nx-1)/2,v=j-(nz-1)/2,e=Math.min(i,j,nx-1-i,nz-1-j),t=(i<nx-1-i?j:nz-1-j)+(j<nz-1-j?i:nx-1-i),rr=Math.hypot(u,v),an=Math.atan2(v,u);let k='w';
    if(e<3)k='k';else if(e<5)k='w';else if(e<14){const s=(Math.min(j,nz-1-j)<=Math.min(i,nx-1-i)?i:j)*.42,q=e-9.5,A1=Math.sin(s)*3.2,B1=-A1;k=Math.abs(q-A1)<1.25?(Math.cos(s)>0?'r':'o'):Math.abs(q-B1)<1.25?'b':Math.abs(Math.abs(q)-4)<.6?'k':'w'}else if(e<16)k='k';else if(rr<31){k='w';if(rr>29)k='k';else if(rr>24)k=Math.sin(an*20+(rr-24)*.9)>0?'k':'w';else if(rr>22)k='r';else{const pet=Math.abs(Math.cos(an*4)),R1=20*(.42+.58*pet);k=rr<4?'o':rr<5.5?'k':rr<R1?(rr>R1-2?'k':Math.floor(an/Math.PI*4+.5)%2?'r':'o'):'w';if(k==='w'&&rr<20&&Math.abs(Math.cos(an*4))<.12)k='b'}}
    else{const p=Math.abs(((u+300)%14)-7)+Math.abs(((v+280)%14)-7);k=p<1.6?'r':Math.abs(p-7)<.9?'k':p<3?'k':'w'}
    const n=.82+r()*.3,z=P[k];if(r()<.012)continue;g.fillStyle=`rgb(${z.map(q=>Math.min(255,q*n)|0)})`;g.fillRect(i*8+.6+r()*.6,j*8+.6+r()*.6,6.6,6.6)}
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;const o=new T.Mesh(new T.PlaneGeometry(8.4,6.02),new T.MeshStandardMaterial({map:t,roughness:.42,envMapIntensity:.8}));o.rotation.set(-Math.PI/2,0,V.a,'YXZ');o.rotation.order='YXZ';o.rotation.set(-Math.PI/2,V.a,0,'YXZ');o.position.copy(villa.mosaic);o.receiveShadow=true;scene.add(o);
   // bread, straight from the oven
   const by_=villa.bread,yy=ground(by_.x,by_.z);put('wooden_table_02',by_.x,by_.z,V.a,1.25,yy);const lg=new T.LatheGeometry([[0,.11],[.05,.115],[.1,.1],[.14,.07],[.145,.03],[.12,0],[0,0]].map(p=>new T.Vector2(...p)),32),lp=lg.attributes.position;for(let i=0;i<lp.count;i++){const w=Math.abs(Math.sin(Math.atan2(lp.getZ(i),lp.getX(i))*4));if(w<.35)lp.setY(i,lp.getY(i)*(.72+w*.8))}lg.computeVertexNormals();const lm=new T.MeshStandardMaterial({color:'#b0702f',roughness:.75}),lv=new T.InstancedMesh(lg,lm,9),tm=new T.Matrix4;for(let i=0;i<9;i++)lv.setMatrixAt(i,tm.makeRotationY(i).setPosition(by_.x+Math.cos(V.a)*(-.5+(i%4)*.33)+Math.sin(V.a)*((i/4|0)-.6)*.28,yy+1.0+(i===8?.1:0),by_.z-Math.sin(V.a)*(-.5+(i%4)*.33)+Math.cos(V.a)*((i/4|0)-.6)*.28));lv.castShadow=lv.receiveShadow=true;lv.frustumCulled=false;scene.add(lv);block(by_.x,by_.z,V.a,.75,.5);
   put('wicker_basket_01',by_.x+1.2,by_.z+.6,1,2);put('wooden_bucket_01',villa.oven.x+1.7,villa.oven.z+.3);
   // the tavern's tables
   const W=(x,z)=>new T.Vector3(x,0,z).applyMatrix4(villa.innM);let q1=W(-1.8,4.1);put('wooden_table_02',q1.x,q1.z,villa.innA);put('brass_goblets',q1.x,q1.z,1,1,ground(q1.x,q1.z)+A.dims.wooden_table_02[1][1]);block(q1.x,q1.z,villa.innA,.6,.4);q1=W(-1.8,5.2);put('painted_wooden_bench',q1.x,q1.z,villa.innA+Math.PI);for(const[x,z]of[[3.2,3.6],[3.3,4.5]]){q1=W(x,z);put('wine_barrel_01',q1.x,q1.z);block(q1.x,q1.z,0,.35,.35)}q1=W(1,5.6);lights.push({x:W(0,4.7).x,y:q1.y+2.2,z:W(0,4.7).z,k:.8});
   const S=L.SIGHT;put('wooden_bucket_01',S.quarry.x+1,S.quarry.z+2.4);put('wine_barrel_01',S.camp.x+2.2,S.camp.z-2);put('wicker_basket_01',S.aia.x+2.6,S.aia.z+1.6,.6,2.2);
   // Grosso's school: a blackboard on its easel, a desk with books and a bench facing it
   {const G=nook.grotta,w=(x,z)=>new T.Vector3(x,0,z).applyMatrix4(G);const p=w(-4.4,2.7),a=Math.atan2(G.elements[8],G.elements[10])+.3,gy=ground(p.x,p.z),to=d=>[p.x+Math.sin(a)*d,p.z+Math.cos(a)*d];
    const tx=carve('',1.7,1.15,100,'#26332d','#eeeade',false),g=tx.image.getContext('2d'),chalk=(s,size,y)=>{g.font=`${size}px Marcellus, Palatino, serif`;g.fillText(s,512,y)};if('letterSpacing' in g)g.letterSpacing='4px';g.fillStyle='#f3efe2';chalk('La scuola di Donato',94,120);g.fillRect(150,190,724,5);chalk('A B C D E F',136,315);chalk('a b c d e f',120,450);chalk('2 + 2 = 4',112,592);
    const e=new T.Group(),bit=(W,H,D,x,y,z,mt=pm,rz=0,rx=0)=>{const o=new T.Mesh(new T.BoxGeometry(W,H,D),mt);o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.castShadow=o.receiveShadow=true;e.add(o)};
    bit(1.7,1.15,.04,0,1.65,0,new T.MeshStandardMaterial({map:tx,roughness:.95}));for(const s of[-1,1]){bit(.09,1.33,.09,s*.89,1.65,0);bit(1.87,.09,.09,0,1.65+s*.62,0);bit(.07,2.6,.07,s*.72,1.2,-.09,pm,s*.09)}bit(.07,2.5,.07,0,1.15,-.42,pm,0,.25);bit(1.5,.04,.14,0,1.01,.1);
    e.position.set(p.x,gy,p.z);e.rotation.y=a;scene.add(e);
    const[dx,dz]=to(1.05),dy=ground(dx,dz);put('wooden_table_02',dx,dz,a,.8,dy);[['#7c3328',.3,.05,.2],['#3d5146',.27,.045,-.15],['#b08a4e',.24,.04,.35]].reduce((y,[c,W,H,t])=>{const o=new T.Mesh(new T.BoxGeometry(W,H,W*.72),new T.MeshStandardMaterial({color:c,roughness:.85}));o.position.set(dx-Math.cos(a)*.25,y+H/2,dz+Math.sin(a)*.25);o.rotation.y=a+t;o.castShadow=o.receiveShadow=true;scene.add(o);return y+H},dy+A.dims.wooden_table_02[1][1]*.8);
    const[bx,bz]=to(1.85);put('painted_wooden_bench',bx,bz,a+Math.PI,.8)}
   for(const k in S)if(S[k].x!==undefined)marks.push(S[k])}
  const rocks=[],fern=[];
  // seat each rock group on its lowest corner, so on a slope the downhill side touches the ground instead of hanging in the air; skip slopes so steep it would be swallowed
  const seat=(x,z,s,h0)=>{const R=3.6*s;let mn=h0,mx=h0;for(let i=0;i<8;i++){const a=i*.785,h=height(x+Math.cos(a)*R,z+Math.sin(a)*R);mn=Math.min(mn,h);mx=Math.max(mx,h)}return mx-mn>2*s?null:Math.min(h0-.12,mn+.656*s-.08)};
  for(let i=0;i<3000&&rocks.length<44;i++){const[x,z]=L.polar(r()*360,30+r()*150);const d=L.pathDist(x,z);if(!L.inGrid(x,z)||d<5||d>28||L.floors.some(b=>Math.hypot(b.x-x,b.z-z)<b.R+4)||blocks.some(b=>Math.hypot(b.x-x,b.z-z)<Math.hypot(b.hw,b.hd)+1.6))continue;const a=r()*6,s=.28+r()*.3,y=seat(x,z,s,height(x,z));if(y!==null)rocks.push({x,z,y,a,s})}
  for(let i=0;i<26;i++){const x=-60+r()*120,s=r()<.5?-1:1,z=L.riverZ(x)+s*(3.6+r()*2.4);if(Math.abs(x)<5)continue;const a=r()*6,sz=.25+r()*.25,y=seat(x,z,sz,height(x,z)+.02);if(y!==null)rocks.push({x,z,y,a,s:sz})}many('rock_moss_set_01',rocks);
  for(let i=0;i<900&&fern.length<70;i++){const[x,z]=L.polar(142+r()*66,68+r()*60),d=L.pathDist(x,z);if(d<3.4||d>18||L.floors.some(b=>Math.hypot(b.x-x,b.z-z)<b.R+1.5)||blocks.some(b=>Math.hypot(b.x-x,b.z-z)<Math.max(b.hw,b.hd)))continue;fern.push({x,z,y:height(x,z)-.05,a:r()*6,s:.9+r()*.9})}many('fern_02',fern);
  // piazza supper
  const Y=STOPS[8].y,d=A.dims.wooden_table_02,tw=d[1][0]-d[0][0],td=d[1][2]-d[0][2],rot=tw>td?0:Math.PI/2,ln=Math.max(tw,td);for(let i=0;i<4;i++){const x=-9.2,z=15+i*(ln+.02);put('wooden_table_02',x,z,rot+Math.PI/2,1,Y);block(x,z,0,Math.min(tw,td)/2+.1,ln/2);for(const e of[-1,1])put('painted_wooden_chair_01',x+e*(Math.min(tw,td)/2+.42),z+(r()-.5)*.3,e>0?-Math.PI/2+(r()-.5)*.3:Math.PI/2+(r()-.5)*.3,1,Y);if(i%2)put('brass_goblets',x,z,r()*6,1,Y+d[1][1]);else put('potted_plant_02',x,z,r()*6,.55,Y+d[1][1]);lights.push({x:x+.1,y:Y+d[1][1]+.16,z:z+.45,k:.55})}
  put('potted_plant_02',2.1,2.6,1,1.6,Y);put('potted_plant_02',7.9,2.6,3,1.6,Y);put('antique_ceramic_vase_01',21.4,3.8,0,1.5,Y);put('painted_wooden_bench',12.3,21,-Math.PI/2-.5,1,Y);
  // nine stone cats, one hiding near every stop
  const cp=[near(0,-4,-4.4),near(1,5,3.5),near(2,6,-3),near(3,4.5,3.6),near(4,-7,3.6),near(5,-6,3.5),near(6,5,-3.8),near(7,7,2.6),[nook.well.x+1.1,nook.well.z+1.9]];
  cp.forEach(([x,z],i)=>{const o=put('concrete_cat_statue',x,z,Math.atan2(STOPS[i].x-x,STOPS[i].z-z)+.4,.42/(A.dims.concrete_cat_statue[1][1]));cats.push({x,z,y:o.position.y,found:false})});
  // ribbons for the twelve months
  for(const q of ribbons){const g=new T.PlaneGeometry(.95,3.5,8,26);g.translate(0,-1.78,0);const m=new T.MeshStandardMaterial({color:new T.Color(...q.c),side:T.DoubleSide,roughness:.8});m.onBeforeCompile=s=>{s.uniforms.uT=wind;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;float f=-position.y/3.5;transformed.z+=(sin(uT*1.6+f*5.+modelMatrix[3].x)*.28+.36)*f;transformed.x+=sin(uT*1.1+f*3.+modelMatrix[3].z)*.16*f;`).replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3(.0,.15,1.)+vec3(0.,cos(uT*1.6-position.y*1.43+modelMatrix[3].x)*.45,0.));')};const o=new T.Mesh(g,m);o.position.set(q.x+Math.sin(q.a)*.16,q.y,q.z+Math.cos(q.a)*.16);o.rotation.y=q.a;o.castShadow=true;scene.add(o)}
  // strings of bulbs
  const seg=[],W=nook.well,hub=[5,Y+9.7,1.4];const ends=lampPost.map(p=>[p[0],p[1]+.2,p[2]]);
  for(const e of ends){let q=null;for(let i=0;i<=16;i++){const f=i/16,p=new T.Vector3(mix(e[0],hub[0],f),mix(e[1],hub[1],f)-Math.sin(f*Math.PI)*1.0,mix(e[2],hub[2],f));if(q)seg.push(q,p);q=p;if(i%2&&i>0)lights.push({x:p.x,y:p.y-.08,z:p.z,k:.38,b:1})}}
  scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(seg),new T.LineBasicMaterial({color:'#15110d'})))}

/* ---------- flames, drifting light, birds, smoke ---------- */
let glowP,motes,guide,birds,smoke,glints;const pls=[];
const dots=(n,fs,vs,extra)=>{const g=new T.BufferGeometry();for(const[k,a,s]of n)g.setAttribute(k,new T.BufferAttribute(a,s));const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:wind,map:{value:glowTex},uN:{value:0},px:{value:500},uC:{value:cam.position},col:{value:new T.Color(1,.7,.35)},...extra},vertexShader:vs,fragmentShader:fs});const p=new T.Points(g,m);p.frustumCulled=false;scene.add(p);return p};
function air(){
  const n=lights.length,p=new Float32Array(n*3),k=new Float32Array(n);lights.forEach((l,i)=>{p.set([l.x,l.y,l.z],i*3);k[i]=l.k});
  glowP=dots([['position',p,3],['k',k,1]],`uniform sampler2D map;uniform vec3 col;varying float a;void main(){float m=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(col*(m*m*3.2+m*.35)*a,1.);}`,`attribute float k;uniform float t,uN,px;varying float a;void main(){vec4 v=modelViewMatrix*vec4(position,1.);v.z+=.18;float fl=.86+.14*sin(t*9.+position.x*7.)*sin(t*5.3+position.z*5.);a=(.30+.9*uN)*fl*k;gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*(.34+.5*uN)*sqrt(k)/-v.z,1.5,260.);a*=smoothstep(.4,1.6,-v.z);}`);
  for(let i=0;i<(low?1:4);i++){const l=new T.PointLight('#ff9a4d',0,17,1.7);scene.add(l);pls.push(l)}
  const m=700,q=new Float32Array(m*3);for(let i=0;i<m*3;i++)q[i]=Math.random();
  motes=dots([['position',q,3]],`uniform sampler2D map;uniform vec3 col;varying float a;void main(){gl_FragColor=vec4(col*texture2D(map,gl_PointCoord).a*a,1.);}`,`uniform float t,uN,px;uniform vec3 uC;varying float a;void main(){vec3 S=vec3(30.,11.,30.);vec3 p=position*S+vec3(t*.16+sin(t*.3+position.y*40.)*.6,sin(t*.22+position.x*50.)*.7,cos(t*.26+position.z*30.)*.6);p=mod(p-uC+S*.5,S)-S*.5+uC;vec4 v=modelViewMatrix*vec4(p,1.);float ff=pow(max(sin(t*1.4+position.x*200.),0.),3.);a=mix(.34,ff*2.2,uN)*smoothstep(15.,6.,length(p-uC))*smoothstep(.5,2.,-v.z);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*mix(.018,.05,uN)/-v.z,1.2,14.);}`);
  const mp=new Float32Array(marks.length*3);marks.forEach((q,i)=>mp.set([q.x,ground(q.x,q.z)+2.5,q.z],i*3));glints=dots([['position',mp,3]],`uniform sampler2D map;uniform vec3 col;varying float a;void main(){vec2 p=gl_PointCoord-.5;float s=exp(-abs(p.x)*46.)*exp(-abs(p.y)*7.)+exp(-abs(p.y)*46.)*exp(-abs(p.x)*7.);gl_FragColor=vec4(col*(texture2D(map,gl_PointCoord).a*.8+s*1.6)*a,1.);}`,`uniform float t,px;varying float a;void main(){vec3 p=position;p.y+=sin(t*.9+p.x)*.12;vec4 v=modelViewMatrix*vec4(p,1.);a=(.62+.38*sin(t*1.7+p.z))*smoothstep(1.5,3.5,-v.z)*smoothstep(75.,35.,-v.z);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*.5/-v.z,3.,70.);}`,{col:{value:new T.Color(1.6,1.25,.7)}});
  const fg=new T.PlaneGeometry(1,1,1,1).translate(0,.5,0),fm=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:wind},vertexShader:'varying vec2 v;varying float s;void main(){v=uv;s=modelMatrix[3].x;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float h=length(modelMatrix[1].xyz),w=length(modelMatrix[0].xyz);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);gl_Position=projectionMatrix*vec4(c.xyz+vec3(position.x*w,0.,0.)+up*position.y*h,1.);}',
   fragmentShader:noise+'varying vec2 v;varying float s;uniform float t;void main(){vec2 p=vec2((v.x-.5)*2.,v.y);float n=fb(vec2(p.x*1.7+s,p.y*1.9-t*1.5))-.5;p.x+=n*1.1*p.y;float w=.62*(1.-pow(p.y,.8))*(1.-exp(-p.y*16.-1.2));float f=smoothstep(w,w*.15,abs(p.x))*smoothstep(1.,.55,p.y+n*.7);vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.72,.26),f*f);gl_FragColor=vec4(c*f*3.2,1.);}'});for(const[p,h,w]of fires){const o=new T.Mesh(fg,fm);o.position.copy(p);o.scale.set(w,h,1);o.frustumCulled=false;scene.add(o)}
  const gn=90,gp=new Float32Array(gn*3);guide=dots([['position',gp,3]],`uniform sampler2D map;uniform vec3 col;varying float a;void main(){gl_FragColor=vec4(col*texture2D(map,gl_PointCoord).a*a,1.);}`,`uniform float t,px,uN;varying float a;void main(){vec4 v=modelViewMatrix*vec4(position,1.);a=(1.5-uN*.5)*(.6+.4*sin(t*3.+position.x*3.))*smoothstep(1.,3.,-v.z);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*.11/-v.z,1.5,34.);}`);guide.r=Array.from({length:gn},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute([0,0,.16,0,0,-.2,.52,0,-.1,0,0,.16,-.52,0,-.1,0,0,-.2],3));bg.computeVertexNormals();const bm=new T.MeshBasicMaterial({color:'#17191f',side:T.DoubleSide});bm.onBeforeCompile=s=>{s.uniforms.t=wind;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;transformed.y+=abs(position.x)*sin(t*11.+instanceMatrix[3].x*.4)*.8;')};birds=new T.InstancedMesh(bg,bm,22);birds.frustumCulled=false;scene.add(birds);birds.q=Array.from({length:22},()=>[Math.random()*6.28,14+Math.random()*30,20+Math.random()*16,.22+Math.random()*.14,Math.random()*6]);
  const sn=smokes.length*14,sp=new Float32Array(sn*3),sk=new Float32Array(sn);for(let i=0;i<sn;i++){const s=smokes[i/14|0];sp.set([s.x,s.y,s.z],i*3);sk[i]=(i%14)/14+Math.random()*.04}
  if(sn){smoke=dots([['position',sp,3],['k',sk,1]],`uniform sampler2D map;uniform vec3 col;varying float a;void main(){float m=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(col,m*a);}`,`attribute float k;uniform float t,px;varying float a;void main(){float f=fract(k+t*.045);vec3 p=position+vec3(f*f*4.+sin(t*.5+f*6.)*.3*f,f*6.5,sin(f*5.+t*.4)*.4*f);vec4 v=modelViewMatrix*vec4(p,1.);a=.2*smoothstep(0.,.12,f)*(1.-f);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*(.5+f*2.6)/-v.z,1.,240.);}`,{col:{value:new T.Color(.6,.6,.62)}});smoke.material.blending=T.NormalBlending}
}

/* ---------- walking ---------- */
const me={x:0,z:206,y:0,yaw:0,pitch:.06,vx:0,vz:0,bob:0,goal:null,stroll:-1};let begun=false,dayT=0,cur=-1,seen=new Set,found=new Set,phase='title',fall=0,flight=null,world,px=1,t0=0,time=0,ready=false;
let roll=0;const keys={},joy={x:0,y:0,id:null};
const pathS=()=>L.nearest(me.x,me.z);
const stopAt=s=>{let i=0;while(i<8&&s>STOPS[i+1].s)i++;if(s<STOPS[0].s)return 0;if(i===8)return 8;return i+clamp((s-STOPS[i].s)/(STOPS[i+1].s-STOPS[i].s))};
function solve(x,z){const r=.38;for(let n=0;n<2;n++)for(const b of blocks){const dx=x-b.x,dz=z-b.z;if(Math.abs(dx)>b.hw+b.hd+1||Math.abs(dz)>b.hw+b.hd+1)continue;const u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c,px=b.hw+r-Math.abs(u),pz=b.hd+r-Math.abs(v);if(px>0&&pz>0){let a=0,c=0;if(px<pz)a=Math.sign(u)*px;else c=Math.sign(v)*pz;x+=a*b.c+c*b.s;z+=-a*b.s+c*b.c}}
  const R=Math.hypot(x,z);if(R>206){x*=206/R;z*=206/R}return[x,z]}
const wet=(x,z)=>Math.abs(z-L.riverZ(x))<4.6&&Math.abs(x)>2.3;
function step(dt){let f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-joy.y,r=(keys.d?1:0)-(keys.a?1:0)+joy.x;const turn=(keys.arrowright||keys.e?1:0)-(keys.arrowleft||keys.q?1:0);me.yaw-=turn*dt*1.5;
  if(Math.abs(f)+Math.abs(r)>.08){me.goal=null;me.look=null;stopStroll()}
  if(me.look){const k=Math.min(1,dt*1.3);me.yaw+=Math.atan2(Math.sin(me.look.yaw-me.yaw),Math.cos(me.look.yaw-me.yaw))*k;me.pitch+=(me.look.pitch-me.pitch)*k}
  const sp=keys.shift||joy.run?7.2:3.7;if(roll>0){roll=Math.max(0,roll-dt*2.2);if(!f&&!r){f=Math.min(1,roll);me.goal=null;me.look=null;stopStroll()}}let tx=0,tz=0;const sy=Math.sin(me.yaw),cy=Math.cos(me.yaw);
  if(me.stroll>=0){const s=pathS(),g=POINTS[me.stroll].s,dir=Math.sign(g-s.s),q=at(s.s+dir*3.2),d=Math.hypot(q.x-me.x,q.z-me.z)||1;if(Math.abs(g-s.s)<1.5&&s.d<4)arrive();else{tx=(q.x-me.x)/d*4.3;tz=(q.z-me.z)/d*4.3;const a=at(s.s+dir*11),ty=Math.atan2(-(a.x-me.x),-(a.z-me.z));me.yaw+=Math.atan2(Math.sin(ty-me.yaw),Math.cos(ty-me.yaw))*Math.min(1,dt*.95);const up=Math.atan2(a.y+1.9-(me.y+1.7),11);me.pitch+=(clamp(up*.7+.05,-.35,.4)-me.pitch)*Math.min(1,dt*.8)}}
  else if(me.goal){const d=Math.hypot(me.goal.x-me.x,me.goal.z-me.z);if(d<.5)me.goal=null;else{tx=(me.goal.x-me.x)/d*3.9;tz=(me.goal.z-me.z)/d*3.9}}
  else{const l=Math.max(1,Math.hypot(f,r));tx=(-sy*f+cy*r)/l*sp;tz=(-cy*f-sy*r)/l*sp}
  const k=1-Math.exp(-dt*5.5);me.vx+=(tx-me.vx)*k;me.vz+=(tz-me.vz)*k;const ox=me.x,oz=me.z;let[x,z]=solve(me.x+me.vx*dt,me.z+me.vz*dt);
  if(wet(x,z)){if(!wet(x,oz))z=oz;else if(!wet(ox,z))x=ox;else{x=ox;z=oz}}
  const rise=ground(x,z)-ground(ox,oz),run=Math.hypot(x-ox,z-oz);if(run>1e-4&&rise/run>1.5&&me.stroll<0){x=ox;z=oz}
  if(me.goal&&run<.004*60*dt&&Math.hypot(me.vx,me.vz)>1)me.goal=null;
  me.x=x;me.z=z;const v=Math.hypot(x-ox,z-oz)/Math.max(dt,1e-3);me.bob+=v*dt*1.75;me.y+=(ground(x,z)-me.y)*(1-Math.exp(-dt*11));
  const b=calm?0:Math.min(1,v/3.5);cam.position.set(me.x+Math.cos(me.yaw)*Math.sin(me.bob)*.022*b,me.y+1.68+Math.sin(me.bob*2)*.03*b,me.z-Math.sin(me.yaw)*Math.sin(me.bob)*.022*b);cam.rotation.set(me.pitch,me.yaw,0,'YXZ')}
const POINTS=[...STOPS.map((q,i)=>({s:q.s,stop:i})),...SIGHTS.filter(q=>q.on).map(q=>({s:q.s,sight:q}))].sort((a,b)=>a.s-b.s);
// the end of the day: rise over the roofs while the stars come out
let fin=-1;const from=new T.Vector3,fromQ=new T.Quaternion,toP=new T.Vector3,toQ=new T.Quaternion,lookM=new T.Matrix4,MID=new T.Vector3(2,STOPS[8].y+16,-2);
const dusk=()=>{if(fin>=0||!begun)return;stopStroll();me.goal=me.look=null;for(const k in keys)keys[k]=false;fin=0;from.copy(cam.position);fromQ.copy(cam.quaternion);$('card').classList.remove('on');cur=-1;document.body.classList.add('evening');Sound.bell();setTimeout(Sound.bell,2600);setTimeout(Sound.bell,5200);
  const n=found.size,c=cats.filter(q=>q.found).length;tally();if(calm){dayT=9;fresh=true}setTimeout(()=>{if(fin>=0){$('end').className='on';$('stay').focus({preventScroll:true})}},calm?300:8500)};
const evening=dt=>{fin+=dt;const e=calm?1:sm(0,13,fin),up=calm?1:sm(0,9,fin),a=.10+(calm?0:fin*.011),R1=64;toP.set(MID.x+Math.sin(a)*R1,STOPS[8].y+25,MID.z+Math.cos(a)*R1);cam.position.set(mix(from.x,toP.x,e),mix(from.y,toP.y,up),mix(from.z,toP.z,e));lookM.lookAt(cam.position,MID,cam.up.set(0,1,0));toQ.setFromRotationMatrix(lookM);cam.quaternion.copy(fromQ).slerp(toQ,calm?1:sm(0,7,fin))};
const wake=again=>{if(fin<0)return;$('end').className='';$('veil').className='on';setTimeout(()=>{fin=-1;document.body.classList.remove('evening');dayT=8;fresh=true;if(again)jump(0,true);setTimeout(()=>$('veil').className='',250)},650);cv.focus({preventScroll:true})};
const arrive=()=>{const p=POINTS[me.stroll];stopStroll();if(p.sight){const q=p.sight;me.look={yaw:Math.atan2(-(q.x-me.x),-(q.z-me.z)),pitch:-.03}}else{const V=aim(p.stop)[1];me.look={yaw:Math.atan2(-V[0],-V[1]),pitch:clamp(V[2]/Math.hypot(V[0],V[1])*.6,-.3,.3)}}};
const stopStroll=()=>{if(me.stroll<0)return;me.stroll=-1;$('go').textContent=tr('go')};
const stroll=()=>{if(me.stroll>=0)return stopStroll();const s=pathS().s;let i=POINTS.findIndex(q=>q.s>s+4);if(i<0){dusk();return}me.goal=null;me.look=null;me.stroll=i;$('go').textContent=tr('pause')};
const aim=i=>{const s=STOPS[i],q=at(Math.max(4,s.s-7)),V={0:[12,-7.5,1.6],1:[9,-10,2.5],2:[6,-18,4],3:[13,16,7],4:[24,35,9],5:[20,-6,-3],6:[-9,7,2],7:[-9,9,2],8:[2,-32,6]}[i];return[q,V]};
function jump(i,quick){const go=()=>{const s=STOPS[i],q=at(Math.max(6,s.s-(i===0?0:i===8?1:i===7?2:5)));me.x=q.x;me.z=q.z;[me.x,me.z]=solve(me.x,me.z);me.y=ground(me.x,me.z);me.vx=me.vz=0;me.goal=null;me.look=null;stopStroll();const V=aim(i)[1];me.yaw=Math.atan2(-V[0],-V[1]);me.pitch=clamp(V[2]/Math.hypot(V[0],V[1])*.6,-.3,.3);dayT=i;fresh=true;nextLod=0};if(quick)return go();$('veil').className='on';setTimeout(()=>{go();setTimeout(()=>$('veil').className='',250)},650)}

/* ---------- interface ---------- */
const dotsEl=$('dots');dotsHTML();
dotsEl.onclick=e=>{const b=e.target.closest('button');if(b)jump(+b.dataset.i)};
const unfold=v=>{$('card').classList.toggle('open',v);$('more').textContent=tr(v?'less':'read');$('more').setAttribute('aria-expanded',v);$('tell').scrollTop=0};
$('more').onclick=()=>unfold(!$('card').classList.contains('open'));$('done').onclick=()=>{$('card').classList.remove('on');cv.focus({preventScroll:true})};
function near_(){const p=pathS();let i=-1,b=11;STOPS.forEach((s,k)=>{const d=Math.hypot(s.x-me.x,s.z-me.z)-(k===8?5:0);if(d<b){b=d;i=k}});
  const q=SIGHTS.filter(q=>q.x!==undefined&&Math.hypot(q.x-me.x,q.z-me.z)<(q.on&&Math.hypot(q.px-me.x,q.pz-me.z)<3.6?99:Math.min(q.r,5.5))).sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z))[0];if(q)i=100+SIGHTS.indexOf(q);
  if(i!==cur){cur=i;const c=$('card');if(i<0)c.classList.remove('on');else{const s=i>99?SIGHTS[i-100]:STOPS[i];if(i>99&&!found.has(s.id)){found.add(s.id);Sound.chime()}fillCard(s,i,found.size);unfold(set.open);c.classList.add('on');if(i<99&&!seen.has(i)){seen.add(i);Sound.bell()}}}
  if(me.stroll<0)$('go').textContent=tr(p.s>STOPS[8].s-6?'end.day':'go');const at_=stopAt(p.s);[...dotsEl.children].forEach((b,k)=>{b.className=(k===Math.round(at_)?'now ':'')+(seen.has(k)?'been':'')});$('trail').style.width=at_/8*100+'%';
  for(const c of cats)if(!c.found&&Math.hypot(c.x-me.x,c.z-me.z)<2.1){c.found=true;const n=cats.filter(q=>q.found).length;Sound.chime();$('toast').textContent=n===9?tr('cats.all'):tr('cat',{n});$('toast').className='on';clearTimeout(near_.t);near_.t=setTimeout(()=>$('toast').className='',4200)}
  return p}
// first steps: each tip moves on by itself once you have done what it says
const TIPS=[{t:'tip1',pc:'tip1.pc',ph:'tip1.ph'},
  {t:'tip2',pc:'tip2.pc',ph:'tip2.ph',mark:'stick'},
  {t:'tip3',pc:'tip3.pc'},
  {t:'tip4',pc:'tip4.pc',mark:'go'}];
let tip=-1,tipAt=null;
const showTip=i=>{for(const k of['stick','go'])$(k).classList.remove('call');tip=i<TIPS.length?i:-1;$('tip').classList.toggle('on',tip>=0);if(tip<0){set.tips=false;keep();return}const q=TIPS[tip];fillTip();$('skiptip').hidden=tip===TIPS.length-1;if(q.mark)$(q.mark).classList.add('call');tipAt={x:me.x,z:me.z,yaw:me.yaw,pitch:me.pitch,t:time,ok:0,cur}};
const watchTip=()=>{if(tip<0)return;if(cur>=0&&cur!==tipAt.cur||me.stroll>=0&&tip<3&&time-tipAt.t>1){showTip(9);return}if(me.stroll>=0&&tip===3){showTip(9);return}
  const did=tip===0?Math.abs(me.yaw-tipAt.yaw)+Math.abs(me.pitch-tipAt.pitch)>.35:tip===1?Math.hypot(me.x-tipAt.x,me.z-tipAt.z)>2.5:false;if(did&&!tipAt.ok)tipAt.ok=time;if(tipAt.ok&&time-tipAt.ok>.7)showTip(tip+1)};
const PATHIN=new T.CatmullRomCurve3([[165,128,330],[120,98,285],[62,58,262],[18,20,236],[3,6.5,219],[0,0,206]].map(p=>new T.Vector3(...p)),false,'centripetal'),AIM=new T.CatmullRomCurve3([[0,42,10],[0,40,20],[0,30,60],[0,14,110],[0,5,160],[0,0,176]].map(p=>new T.Vector3(...p)));
const depart=()=>{if(!ready)return;Sound.start();$('snd').setAttribute('aria-pressed','true');if(calm||!A.fly.length){begin();return}phase='fly';document.body.className='flying';flight=new Flight(R,A.fly);A.fly=[];flight.size(innerWidth,innerHeight)};
const land=()=>{phase='turn';$('veil').className='on';setTimeout(()=>{flight?.dispose();flight=null;phase='fall';fall=0;fresh=true;dayT=0;Object.assign(me,{x:0,z:206,y:ground(0,206),yaw:0,pitch:.03});setTimeout(()=>$('veil').className='',200)},650)};
const skip=()=>{if(phase!=='fly'&&phase!=='fall')return;$('veil').className='on';setTimeout(()=>{flight?.dispose();flight=null;begin();setTimeout(()=>$('veil').className='',150)},500);phase='turn'};
const begin=()=>{if(!ready)return;begun=true;phase='walk';me.x=0;me.z=206;me.y=ground(0,206);me.yaw=0;me.pitch=.06;fresh=true;if(set.tips)setTimeout(()=>{if(begun&&cur<0&&fin<0)showTip(0)},900);document.body.className='walking';Sound.start();$('snd').setAttribute('aria-pressed','true');$('c').focus()};
$('next').onclick=()=>{showTip(tip+1);cv.focus({preventScroll:true})};$('skiptip').onclick=()=>{showTip(9);cv.focus({preventScroll:true})};$('retip').onclick=()=>{$('ctl').close();$('card').classList.remove('on');setTimeout(()=>showTip(0),50)};$('stay').onclick=()=>wake(false);$('seen').onclick=()=>$('real').showModal();$('again').onclick=()=>wake(true);$('start').onclick=depart;$('skip').onclick=skip;$('go').onclick=stroll;
$('snd').onclick=()=>{const v=$('snd').getAttribute('aria-pressed')!=='true';v?Sound.start():Sound.toggle(false);$('snd').setAttribute('aria-pressed',v);$('snd').textContent=tr(v?'snd.on':'snd.off')};
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return;if(fin>=0){if(e.key==='Escape'&&!$('real').open)wake(false);return}if(e.key==='Escape'){if(begun&&tip>=0)showTip(9);else if(begun)$('card').classList.remove('on');else skip()}const k=e.key.toLowerCase();if(e.target.closest?.('button')&&(k===' '||k==='enter'))return;if(begun){if(k==='r'&&$('card').classList.contains('on'))$('more').click();if(k==='m')$('places').click();if(k==='c')$('help').click();if(/^[1-9]$/.test(k))jump(+k-1)}keys[k]=true;keys.shift=e.shiftKey;if(['arrowup','arrowdown',' '].includes(k))e.preventDefault();if(k===' '&&begun)stroll();if(k==='h'&&begun)document.body.classList.toggle('bare')});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;keys.shift=e.shiftKey});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
let drag=null;
const stick=$('stick'),nub=stick.firstElementChild,rest=()=>{joy.id=null;joy.x=joy.y=0;joy.run=false;stick.style.left=stick.style.top='';stick.className='';nub.style.transform=''};
const walkTo=e=>{const b=cv.getBoundingClientRect(),d=new T.Vector3((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2,.5).unproject(cam).sub(cam.position).normalize(),p=cam.position.clone();for(let i=0;i<200;i++){p.addScaledVector(d,.35);if(p.y<ground(p.x,p.z)){stopStroll();me.look=null;me.goal={x:p.x,z:p.z};break}}};
cv.addEventListener('pointerdown',e=>{if(!begun||fin>=0)return;cv.setPointerCapture?.(e.pointerId);const t=e.pointerType==='touch';if(t!==root.classList.contains('touch'))root.classList.toggle('touch',t);
  // the left thumb owns the lower left corner; the circle comes to wherever it lands
  if(t&&joy.id===null&&e.clientX<innerWidth*.46&&e.clientY>innerHeight*.52){joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.at=performance.now();joy.m=0;stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px';stick.className='held';return}
  if(!drag)drag={id:e.pointerId,x:e.clientX,y:e.clientY,m:0,t}});
cv.addEventListener('pointermove',e=>{if(e.pointerId===joy.id){const x=(e.clientX-joy.ox)/44,y=(e.clientY-joy.oy)/44,l=Math.hypot(x,y),k=Math.max(1,l);joy.m=Math.max(joy.m,l);const g=l<.14?0:1;joy.x=x/k*g;joy.y=y/k*g;joy.run=l>1.75;stick.className=joy.run?'held run':'held';nub.style.transform=`translate(${x/k*34}px,${y/k*34}px)`;return}
  if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.abs(dx)+Math.abs(dy);if(drag.m>(drag.t?10:6)){me.look=null;const q=(drag.t?.0062:.0038)*set.look;me.yaw+=dx*q;me.pitch=clamp(me.pitch+dy*q*.8*(set.invert?-1:1),-1.1,1.1)}});
const up=e=>{if(e.pointerId===joy.id){const tap=joy.m<.2&&performance.now()-joy.at<300;rest();if(tap&&e.type==='pointerup')walkTo(e);return}if(drag&&drag.id===e.pointerId){if(drag.m<(drag.t?10:6)&&e.type==='pointerup')walkTo(e);drag=null}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{if(!begun)return;e.preventDefault();if(e.deltaY<0)roll=Math.min(2.4,roll-e.deltaY*.006);else roll=0},{passive:false});cv.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- places and settings ---------- */
listHTML();
$('places').onclick=()=>{[...$('list').children].forEach((b,i)=>b.setAttribute('aria-current',i===Math.round(stopAt(pathS().s))));$('map').showModal()};$('list').onclick=e=>{const b=e.target.closest('button');if(b){$('map').close();jump(+b.dataset.i)}};
$('help').onclick=()=>$('ctl').showModal();for(const d of[$('map'),$('ctl'),$('real'),$('photo')]){d.onclick=e=>{if(e.target===d||e.target.closest('.shut'))d.close()};d.addEventListener('close',()=>{for(const k in keys)keys[k]=false;cv.focus({preventScroll:true})})}
$('look').value=set.look;$('pic').value=set.pic;$('inv').checked=set.invert;$('auto').checked=set.open;
$('look').oninput=e=>{set.look=+e.target.value;keep()};$('inv').onchange=e=>{set.invert=e.target.checked;keep()};$('auto').onchange=e=>{set.open=e.target.checked;keep();unfold(set.open)};
$('pic').onchange=e=>{set.pic=e.target.value;keep();slow=0;scale=full();if(ready)resize()};
$('full').onclick=()=>{const p=document.fullscreenElement?document.exitFullscreen():root.requestFullscreen?.();p?.catch?.(()=>{})};$('full').hidden=!document.fullscreenEnabled;

/* ---------- each frame ---------- */
let fresh=true,nextLod=0,shX=1e9,shZ=0,shT=-9,acc=0,cnt=0,slow=0,full=()=>Math.min(devicePixelRatio||1,set.pic==='sharp'?3:set.pic==='smooth'?1.25:low?1.5:2),scale=full(),uiN=0,pInfo;
function resize(){const w=innerWidth,h=innerHeight;flight?.size(w,h);const s=Math.min(scale,(low?1700:2560)/Math.max(w,h,1));R.setPixelRatio(s);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?76:h<520?50:56;cam.updateProjectionMatrix();const W=Math.max(2,Math.floor(w*s)),H=Math.max(2,Math.floor(h*s));film.size(W,H);px=H*cam.projectionMatrix.elements[5]*.5;for(const p of[glowP,motes,guide,smoke,glints])if(p)p.material.uniforms.px.value=px}
addEventListener('resize',()=>ready&&resize());
function light(force){setDay(dayT);skyU.uN.value=day.night;skyU.uI.value=clamp(day.I/5.5);sun.color.copy(day.col);sun.intensity=day.I*.92;hemi.color.copy(day.zen).lerp(day.hor,.5);hemi.groundColor.set('#6b5a41');hemi.intensity=.28*day.env;scene.traverse&&0;glow.lit.emissiveIntensity=Math.max(0,day.night-.05)*3.4;for(const p of[glowP,motes,guide])p.material.uniforms.uN.value=day.night;motes.material.uniforms.col.value.set(day.night>.5?'#ffd27a':'#fff0cf');
  if(force||Math.abs(dayT-envAt)>(low?.3:.16))env();
  if(force||Math.hypot(me.x-shX,me.z-shZ)>(low?10:7)||Math.abs(dayT-shT)>(low?.07:.03)){const fx=me.x-Math.sin(me.yaw)*34,fz=me.z-Math.cos(me.yaw)*34,g=2*SH/SZ*8,x=Math.round(fx/g)*g,z=Math.round(fz/g)*g;const el=Math.max(day.sun.y,.075),d=day.sun.clone().setY(el).normalize();sun.target.position.set(x,me.y,z);sun.position.copy(sun.target.position).addScaledVector(d,210);sun.target.updateMatrixWorld();sun.updateMatrixWorld();R.shadowMap.needsUpdate=true;shX=me.x;shZ=me.z;shT=dayT}}
const plaza=new T.PointLight('#ffb56e',0,46,1.3);plaza.position.set(3,STOPS[8].y+7,14);scene.add(plaza);
const M=new T.Matrix4,Q=new T.Quaternion,E=new T.Euler,V1=new T.Vector3,V2=new T.Vector3(1,1,1);
function frame(now){requestAnimationFrame(frame);if(document.hidden)return;const raw=(now-t0)/1000;t0=now;tickFrame(clamp(raw,.001,.07),raw)}
function tickFrame(dt,raw){if(phase==='fly'||phase==='turn'&&flight){if(flight.frame(dt)&&phase==='fly')land();Sound.tick(60,.2,.8);return}time+=dt;wind.value=time*(calm?.25:1);skyU.uT.value=time;
  if(fin>=0)evening(dt);else if(begun)step(dt);else if(phase==='fall'||phase==='turn'){fall+=dt;const f=Math.min(1,fall/10.5),e=1-Math.pow(1-f,2.1),h=ground(0,206),p=PATHIN.getPoint(e),q=AIM.getPoint(e);if(e>.8){const k=sm(.8,1,e);p.y=mix(Math.max(p.y,h+1.68),h+1.68,k);q.y=mix(q.y,h+1.68+Math.tan(.06)*30,k)}cam.position.copy(p);cam.up.set(0,1,0);cam.lookAt(q);if(f>=1&&phase==='fall')begin()}else{const a=calm?0:Math.sin(time*.07);me.x=0;me.z=206;me.y=ground(0,206);cam.position.set(1.4+a*1.2,me.y+2.5,205);cam.rotation.set(.105,-.02-a*.05,0,'YXZ');me.yaw=0;me.pitch=.09}
  if(fin<0)eye.value.set(cam.position.x-Math.sin(me.yaw)*15,cam.position.z-Math.cos(me.yaw)*15);
  if(begun&&fin<0&&uiN--<0){uiN=5;pInfo=near_();watchTip()}pInfo=pInfo||pathS();
  const target=fin>=0?9:begun?stopAt(pInfo.s):0;if(!fresh){const v=dt*(fin>=0?.13:.35);dayT+=clamp(target-dayT,-v,v)}skyU.uS.value=clamp(dayT-8);
  light(fresh);world.melt(dt);if(time>nextLod||fresh){world.lod(me.x,me.z,low?34:60,fresh);nextLod=time+.45;R.shadowMap.needsUpdate=R.shadowMap.needsUpdate||fresh;const o=lights.filter(l=>!l.b).map(l=>[(l.x-me.x+Math.sin(me.yaw)*4)**2+(l.y-me.y-1.5)**2+(l.z-me.z+Math.cos(me.yaw)*4)**2,l]).sort((a,b)=>a[0]-b[0]);pls.forEach((p,i)=>{const l=o[i][1];p.position.set(l.x,l.y,l.z);p.k=l.k;p.color.set(l.c||'#ff9a4d')});if(low&&o[1])plaza.l=o[1][1]}
  pls.forEach((p,i)=>p.intensity=p.k*(1.2+day.night*8)*(.92+.08*Math.sin(time*8+i*2)));
  if(phase==='fall')day.D*=.5;
  if(low&&plaza.l&&day.night<.4){const l=plaza.l;plaza.position.set(l.x,l.y,l.z);plaza.distance=17;plaza.decay=1.7;plaza.intensity=l.k*(1.2+day.night*8)*(.92+.08*Math.sin(time*8+2))*clamp((.4-day.night)/.06)}else{plaza.position.set(3,STOPS[8].y+7,14);plaza.distance=46;plaza.decay=1.3;plaza.intensity=Math.max(0,day.night-.4)*38}
  // motes run ahead of you along the path to the next stop
  const s0=pInfo.s,nx=STOPS.find(s=>s.s>s0+5),to=nx?nx.s:STOPS[8].s,arr=guide.geometry.attributes.position;guide.r.forEach((r,i)=>{if(i<54&&nx){const f=(r[0]+time*.035*(.6+r[1]*.6))%1,s=s0+4+f*Math.min(46,to-s0-2),p=at(s),o=(r[2]-.5)*2.2+Math.sin(time*.8+r[3]*9)*.3;arr.setXYZ(i,p.x-p.tz*o,p.y+.5+r[1]*1.4+Math.sin(time+r[0]*20)*.2,p.z+p.tx*o)}else{const q=nx||STOPS[8],a=r[0]*6.28+time*(.25+r[1]*.3),h=(r[2]+time*.05)%1;arr.setXYZ(i,q.x+Math.cos(a)*(.5+r[3]*1.4)*(1-h*.4),q.y+h*4.5+.2,q.z+Math.sin(a)*(.5+r[3]*1.4)*(1-h*.4))}});arr.needsUpdate=true;
  birds.q.forEach((b,i)=>{const a=b[0]+time*b[3];const x=-6+Math.cos(a)*b[1],z=-4+Math.sin(a)*b[1]*.8,y=STOPS[8].y+b[2]+Math.sin(time*.4+b[4])*3;M.compose(V1.set(x,y,z),Q.setFromEuler(E.set(0,-a,.35)),V2);birds.setMatrixAt(i,M)});birds.instanceMatrix.needsUpdate=true;
  Sound.tick(Math.abs(me.z-L.riverZ(me.x)),day.night,.5+.5*Math.sin(time*.17));
  fresh=false;film.render(scene,time,dt);
  // keep it smooth: trade sharpness for speed when a device struggles
  if(raw&&raw<.5&&set.pic!=='sharp'){acc+=raw;if(++cnt===60){const a=acc/60;acc=cnt=0; // 30 frames a second is fine; only act well below that
    if(a>.036){slow++;const G=world.grass;if(film.ao)film.ao=false;else if(G.instanceCount>(low?11000:30000))G.instanceCount=low?11000:30000;else{const floor=low?1:.85;if(scale>floor){scale=Math.max(floor,scale*.85);resize()}}}}}
}
const hot=window.claude?.hot;hot?.snapshot?.(()=>({x:me.x,z:me.z,yaw:me.yaw,pitch:me.pitch,begun,cats:cats.map(c=>c.found),seen:[...seen],found:[...found]}));
const restore=d=>{if(!d?.begun)return;begin();Object.assign(me,{x:+d.x||0,z:+d.z||206,yaw:+d.yaw||0,pitch:+d.pitch||0});me.y=ground(me.x,me.z);d.cats?.forEach((f,i)=>cats[i]&&(cats[i].found=!!f));d.seen?.forEach(i=>seen.add(i));d.found?.forEach(i=>found.add(i));dayT=stopAt(pathS().s);fresh=true};
jobs.push(document.fonts?.load('112px Marcellus','CIRIGLIANO').catch(()=>{}));
Promise.all(jobs).then(async()=>{await new Promise(r=>setTimeout(r,30));L.buildMask(blocks);A.mask=maskTex();terrain();water();village();props();world=await grow(scene,A);air();resize();setDay(0);tickFrame(.016,0);ready=true;document.body.className='ready';$('start').disabled=false;$('start').textContent=tr('start.go');t0=performance.now();requestAnimationFrame(frame);
  hot?.ready?hot.ready(restore):restore(hot?.data);window.__walk={pathAt:at,cam,placed,height,tip:()=>tip,showTip,dusk,wake,scene,get fin(){return fin},drop:v=>{phase='fall';fall=v*10.5;flight=null;fresh=true},nook,depart,POINTS,SIGHT:L.SIGHT,get phase(){return phase},get scale(){return scale},joy,set,cur:()=>cur,get flight(){return flight},me,cats,stroll,pathS,STOPS,jump,begin,tickFrame,A,film,R,set:v=>{fresh=true;Object.assign(me,v)},day:v=>{dayT=v;fresh=true}}}).catch(e=>{console.error(e);loadP=-2;$('pct').dataset.t='fail';$('pct').textContent=tr('fail')});
/* ---------- language: everything the script writes, drawn again in the chosen language ---------- */
function tally(){const n=found.size,c=cats.filter(q=>q.found).length;$('tally').textContent=tr('tally',{n,N:SIGHTS.length,c,C:cats.length})+(n===SIGHTS.length&&c===cats.length?' '+tr('tally.all'):'')}
function dotsHTML(){dotsEl.innerHTML=STOPS.map((s,i)=>`<button type="button" data-i="${i}" aria-label="${tr('goto',{d:s.date,t:s.title})}"><i></i><span>${s.short}</span></button>`).join('')}
function listHTML(){$('list').innerHTML=STOPS.map((s,i)=>`<button type="button" data-i="${i}"><b>${s.date}</b><span>${s.title}</span></button>`).join('')}
function fillCard(s,i,n){$('card').dataset.n=n;$('when').textContent=i>99?tr('sight',{n,N:SIGHTS.length}):s.date;$('what').textContent=s.title;$('tell').innerHTML=s.text.map(t=>`<p>${t}</p>`).join('')+today(s)+readMore(s);const see=$('tell').querySelector('.see');if(see)see.onclick=()=>{$('pt').textContent=photoOf(s).title;$('shot').innerHTML=figure(photoOf(s));$('photo').showModal()}}
function fillTip(){const q=TIPS[tip];$('tt').textContent=tr(q.t);$('tx').textContent=tr(root.classList.contains('touch')&&q.ph||q.pc);$('tn').textContent=tr('of',{i:tip+1,n:TIPS.length});$('next').textContent=tr(tip===TIPS.length-1?'tips.start':'next')}
document.addEventListener('langchange',()=>{
  $('pct').textContent=loadP===-1?tr('nogl'):loadP===-2?tr('fail'):loadP>=100?tr('load.done'):loadP>0?tr('load',{p:loadP}):tr('load0');$('start').textContent=tr(ready?'start.go':'start.wait');
  $('snd').textContent=tr($('snd').getAttribute('aria-pressed')==='true'?'snd.on':'snd.off');$('go').textContent=tr(me.stroll>=0?'pause':'go');$('more').textContent=tr($('card').classList.contains('open')?'less':'read');
  dotsHTML();listHTML();if(cur>=0)fillCard(cur>99?SIGHTS[cur-100]:STOPS[cur],cur,+$('card').dataset.n||found.size);if(tip>=0)fillTip();if($('end').className==='on')tally()});
