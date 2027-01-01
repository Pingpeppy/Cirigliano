// The arrival: real satellite pictures and real elevations, nested like maps in maps, falling from orbit to the hill.
import * as T from 'three';
import {noise} from './sky.js';
import {lang,FLY_IT} from './i18n.js';
const SIZE=[5200,1100,260,62,15], LAT=40.3935, LON=16.1735, K=Math.cos(LAT*Math.PI/180), KM=40075/360;
const merc=l=>Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*180/Math.PI;
const km=(lat,lon)=>[(lon-LON)*KM*K,-(merc(lat)-merc(LAT))*KM*K];
// name, lat, lon, seen from (km) down to (km), kind
const PLACES=[['Italy',43.2,11.9,2600,620,'big'],['Mediterranean Sea',37.6,5.4,2600,900,'sea'],['Rome',41.9,12.5,1500,300,''],['Naples',40.85,14.27,1100,120,''],['Adriatic Sea',42.4,16.2,1500,330,'sea'],['Ionian Sea',39.3,17.6,800,150,'sea'],['Tyrrhenian Sea',39.6,14.2,900,190,'sea'],['Basilicata',40.62,15.95,560,265,'big'],['Matera',40.666,16.604,250,42,''],['Potenza',40.64,15.805,250,42,''],['Heraclea, now Policoro',40.213,16.678,180,30,''],['Tricarico',40.616,16.146,130,18,''],['Stigliano',40.404,16.229,15,5,''],['Gorgoglione',40.394,16.145,20,4,''],['Accettura',40.491,16.158,60,13,''],['Cirigliano',LAT,LON,75,0,'here']];
const SAY=[[.02,.25,'South, past Rome and Naples, to the instep of the Italian boot.'],[.28,.52,'This is Basilicata. The Romans called it Lucania.'],[.55,.77,'Rivers run down from the Apennines to the Ionian Sea, and old roads climbed beside them.'],[.8,.98,'Above the valley of the Sauro, 656 metres up, sits Cirigliano.']];
export const files=SIZE.flatMap((s,i)=>[`fly${i}.webp`,`fly${i}h.png`]);
export class Flight{
  constructor(R,tex){this.R=R;this.s=new T.Scene();this.c=new T.PerspectiveCamera(42,1,.1,9000);this.dur=21;this.t=this.f=this.i=0;
    // with narration on, the clip lengths set the pace: each line stays up while it is read, and the camera stretches to fit
    this.need=window.__cirVoice?.lengths()||null;this.at=.9;this.lg=lang();
    const g=new T.PlaneGeometry(1,1,255,255);g.rotateX(-Math.PI/2);this.p=SIZE.map((S,i)=>{const h=tex[i*2+1];h.minFilter=h.magFilter=T.NearestFilter;h.generateMipmaps=false;h.needsUpdate=true;
      const m=new T.ShaderMaterial({transparent:true,uniforms:{m:{value:tex[i*2]},h:{value:h},S:{value:S},d:{value:2000},a:{value:1},t:{value:0},first:{value:i?0:1}},
       vertexShader:`uniform sampler2D h;uniform float S;varying vec2 v;varying float L,Y;varying vec3 W;float H(vec2 u){vec4 c=texture2D(h,(floor(clamp(u,0.,.9999)*256.)+.5)/256.);return (c.r*65280.+c.g*255.)/8000.;}
        void main(){v=uv;vec2 u=(uv*255.+.5)/256.;float e=1./256.,y=H(u);float ex=S<20.?1.35:S<100.?1.7:S<400.?2.6:S<2000.?5.:9.;vec3 n=normalize(vec3((H(u-vec2(e,0.))-H(u+vec2(e,0.)))*ex,S/128.,-(H(u-vec2(0.,e))-H(u+vec2(0.,e)))*ex));L=dot(n,normalize(vec3(.62,.62,.32)));
        vec3 p=vec3(position.x*S,0.,position.z*S);p.y=(y-.58)*(S<20.?1.35:S<100.?1.4:1.6)-dot(p.xz,p.xz)/12742.;W=p;Y=y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
       fragmentShader:noise+`uniform sampler2D m;uniform float S,d,a,t,first;varying vec2 v;varying float L,Y;varying vec3 W;void main(){vec3 c=texture2D(m,v).rgb;float sea=smoothstep(1.5,2.1,c.b/(c.r+.02))*step(Y,.02);
        c=pow(c,vec3(.72))*1.16;float g=dot(c,vec3(.3,.55,.15));c=mix(vec3(g),c,1.08)*vec3(1.05,1.,.93);c*=.52+.72*smoothstep(.25,1.,L);
        vec3 deep=mix(vec3(.10,.24,.36),vec3(.22,.45,.52),fb(W.xz*.004+3.)*.6);deep+=.035*fb(W.xz*(20./d)*1.4+t*.05);c=mix(c,deep,sea);
        float r=length(W-cameraPosition);c=mix(c,vec3(.86,.80,.74),(1.-exp(-pow(r/(d*2.1),2.2)))*.72);
        vec2 q=abs(v-.5)*2.;float e=1.-smoothstep(.72,.98,max(q.x,q.y));gl_FragColor=vec4(c,mix(e,1.,first*step(max(q.x,q.y),.97))*a);}`});
      const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=i;o.onBeforeRender=r=>r.clearDepth();this.s.add(o);return m});
    const cm=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{t:{value:0},d:{value:1},k:{value:0},asp:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=vec4(position.xy*2.,0.,1.);}',
      fragmentShader:noise+`varying vec2 v;uniform float t,d,k,asp;float lay(float z){float s=exp2(z);vec2 p=v*vec2(asp,1.)*s*1.2;float f=fb(p+z*7.+t*.02);return smoothstep(.5,.78,f)*smoothstep(0.,.35,1.-abs(z-.9)/.9);}
       void main(){float o=0.;for(int i=0;i<3;i++){float z=mod(float(i)*.6-k+60.,1.8);o=1.-(1.-o)*(1.-lay(z)*.62);}float r=length(v*vec2(asp,1.));float vg=smoothstep(.95,2.1,r);vec3 c=mix(vec3(1.,.965,.92),vec3(.93,.85,.80),fb(v*2.));gl_FragColor=vec4(mix(c,vec3(.10,.12,.20),vg*.75*(1.-o)),max(o*d,vg*.6));}`});
    this.cl=new T.Mesh(new T.PlaneGeometry(1,1),cm);this.cl.frustumCulled=false;this.cl.renderOrder=20;this.s.add(this.cl);
    this.el=document.getElementById('names');this.lab=PLACES.map(p=>{const e=document.createElement('span');e.className=p[5];e.textContent=lang()==='it'&&FLY_IT.names[p[0]]||p[0];if(p[5]==='here'){const s=document.createElement('small');s.textContent='656 m';e.append(s)}this.el.append(e);const[x,z]=km(p[1],p[2]);return{e,v:new T.Vector3(x,p[5]==='here'?.05:0,z),p}});this.say=document.getElementById('say');this.line=-1}
  size(w,h){this.w=w;this.hh=h;this.c.aspect=w/h;this.c.fov=w<h?62:42;this.c.updateProjectionMatrix();this.cl.material.uniforms.asp.value=w/h}
  // spoken flight: .6 s beyond each clip, .7 s of breath between lines; a clip that starts late holds the line and slows the camera
  spoken(dt){const N=this.need,t=this.t,end=()=>this.at+N[this.i]+.6;if(this.i<N.length&&t>=end()&&!(window.__cirVoice?.busy()&&t<end()+6)){this.i++;this.at=t+.7}
    let stop=this.at+.1;if(this.i<N.length){stop=Math.max(t,end())+.8;for(let j=this.i+1;j<N.length;j++)stop+=N[j]+1.3}this.f=Math.min(1,this.f+(1-this.f)*dt/Math.max(dt,stop-t+dt));return this.i<N.length&&t>=this.at?this.i:-1}
  // returns true once the ground is near
  frame(dt){this.t+=dt;if(this.lg!==lang()){   // language switched on the way: same line again in the new one
      this.lg=lang();this.need=this.need&&(window.__cirVoice?.lengths()||null);if(this.i<4)this.at=this.t;this.line=-2;for(const l of this.lab)l.e.firstChild.nodeValue=this.lg==='it'&&FLY_IT.names[l.p[0]]||l.p[0]}
    const said=this.need?this.spoken(dt):-1,f=this.need?this.f:Math.min(1,this.t/this.dur),e=f*f*(3-2*f)*.55+f*.45,d=2450*Math.pow(5.2/2450,e),ti=T.MathUtils.smoothstep(e,.3,1)*1.02+.06,yaw=.12+1.3*T.MathUtils.smoothstep(e,.35,1),c=this.c;
    c.position.set(Math.sin(yaw)*Math.sin(ti)*d,Math.cos(ti)*d,Math.cos(yaw)*Math.sin(ti)*d);c.up.set(0,1,0);c.lookAt(0,0,0);c.near=d*.03;c.far=d*8+400;c.updateProjectionMatrix();c.updateMatrixWorld();
    this.p.forEach((m,i)=>{m.uniforms.d.value=d;m.uniforms.t.value=this.t;m.uniforms.a.value=i?1-T.MathUtils.smoothstep(d,SIZE[i]*1.3,SIZE[i]*2.6):1});
    const k=this.cl.material.uniforms;k.t.value=this.t;k.k.value=-Math.log2(d)*.42;k.d.value=.22+.75*Math.pow(Math.max(0,1-f*9),1.5)+.75*T.MathUtils.smoothstep(f,.93,1);
    for(const l of this.lab){const v=l.v.clone();v.y-=(v.x*v.x+v.z*v.z)/12742;v.project(c);const on=d<l.p[3]&&d>l.p[4]&&Math.abs(v.x)<.93&&Math.abs(v.y)<.86&&v.z<1&&f>.05&&f<.97;l.e.style.opacity=on?1:0;l.e.style.transform=`translate(${(v.x*.5+.5)*this.w}px,${(.5-v.y*.5)*this.hh}px) translate(-50%,-50%)`}
    const n=this.need?said:SAY.findIndex(s=>f>=s[0]&&f<s[1]);if(n!==this.line){this.line=n;this.say.classList.toggle('on',n>=0);if(n>=0)this.say.textContent=lang()==='it'?FLY_IT.say[n]:SAY[n][2]}
    const R=this.R;R.setRenderTarget(null);R.setClearColor(0x1b2436,1);R.clear();R.render(this.s,c);return f>=1}
  dispose(){this.say.classList.remove('on');this.say.textContent='';this.s.traverse(o=>{o.geometry?.dispose();if(o.material){for(const u of Object.values(o.material.uniforms))u.value?.isTexture&&u.value.dispose();o.material.dispose()}});this.el.textContent=''}
}
