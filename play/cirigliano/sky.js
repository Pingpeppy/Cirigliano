// The day passes as you climb: dawn in the valley, dusk on the summit.
import * as T from 'three';
import {clamp,mix} from './land.js';
const h=x=>new T.Color(x);
//            elev  azim  zenith    horizon   glow      sun       sunI fog      dens  env  exp  night
const K=[[ 9,208,'#4d7bb0','#e2c9b4','#ffc48c','#ffbd85',4.2,'#d6cdc6',.0021,.95,1.2,.15],
         [16,214,'#4f83bd','#e0d5c6','#ffd6a2','#ffd2a0',5.0,'#d2d2d0',.0019,.92,1.0,0],
         [27,224,'#4683c6','#d6dcdc','#ffe3bb','#ffe2bd',5.6,'#c5d2dc',.0022,1,.98,0],
         [40,242,'#3f7fca','#d2dee4','#ffeccd','#ffedd2',5.8,'#c2d3e0',.0017,1.05,.96,0],
         [44,282,'#3f7cc6','#d8dedd','#ffeac8','#ffebcd',5.8,'#c6d3dc',.0017,1.05,.96,0],
         [31,318,'#4579ba','#e6d9c0','#ffdca4','#ffdba6',5.6,'#d8d2c0',.0022,1,.98,0],
         [18,340,'#4a6fa8','#efc899','#ffc079','#ffbe7c',5.4,'#e2c29a',.0032,.9,1.0,.1],
         [12,350,'#475f97','#f0ab78','#ff9a52','#ff9d5b',4.6,'#dba583',.0034,.8,1.05,.45],
         [1.5,357,'#26375f','#d98a6e','#ff7a45','#ff8450',1.5,'#8f7f91',.0024,.62,1.5,1],
         [-5,364,'#0c1533','#3c3a60','#6a4458','#8ea2d6',.5,'#2f3454',.0016,.5,2.0,1]];
const C=K.map(k=>k.map(v=>typeof v==='string'?h(v):v));
export const day={sun:new T.Vector3(),zen:h(0),hor:h(0),glow:h(0),col:h(0),fog:h(0)};
export function setDay(t){t=clamp(t,0,9);const i=Math.min(8,Math.floor(t)),f=t-i,a=C[i],b=C[i+1],L=n=>mix(a[n],b[n],f);
  const e=L(0)*Math.PI/180,z=L(1)*Math.PI/180;day.elev=L(0);day.sun.set(Math.sin(z)*Math.cos(e),Math.sin(e),-Math.cos(z)*Math.cos(e));
  day.zen.lerpColors(a[2],b[2],f);day.hor.lerpColors(a[3],b[3],f);day.glow.lerpColors(a[4],b[4],f);day.col.lerpColors(a[5],b[5],f);day.I=L(6);day.fog.lerpColors(a[7],b[7],f);day.D=L(8);day.env=L(9);day.exp=L(10);day.night=L(11);return day}
const noise=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
`;
export const skyU={uSun:{value:day.sun},uZ:{value:day.zen},uH:{value:day.hor},uG:{value:day.glow},uT:{value:0},uN:{value:0},uI:{value:1},uEnv:{value:0},uS:{value:0}};
export const skyMat=env=>new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:!env,uniforms:env?{...skyU,uEnv:{value:1}}:skyU,
 vertexShader:env?`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`:
 `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
 fragmentShader:noise+`varying vec3 d;uniform vec3 uSun,uZ,uH,uG;uniform float uT,uN,uEnv,uI,uS;
 void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,uSun),0.);
  float flat_=pow(1.-y,3.6);vec3 c=mix(uZ,uH,flat_);float side=pow(max(dot(normalize(vec3(v.x,0.,v.z)+1e-4),normalize(vec3(uSun.x,0.,uSun.z))),0.),2.);
  c=mix(c,uG,(.55*side+.1)*pow(1.-y,7.));c+=uG*(pow(s,6.)*.16+pow(s,40.)*.45+pow(s,300.)*1.2);
  c*=mix(1.,.62,uN);
  if(uEnv<.5){
   c+=uG*smoothstep(.99985,.99996,s)*28.*(1.-uN*.6);
   if(v.y>.015){vec2 q=v.xz/(v.y+.13);float w=fb(q*.62+vec2(uT*.0035,uT*.001)),w2=fb(q*1.9-vec2(uT*.005,0.)+w*1.3);
    float k=smoothstep(.47,.78,w*.68+w2*.36)*smoothstep(.015,.14,v.y);float lit=fb(q*.62+normalize(uSun.xz+1e-4)*.16+vec2(uT*.0035,uT*.001));
    vec3 cl=mix(mix(uZ,uH,.55)*.85,uG*1.12+.06,clamp(.62+(w-lit)*3.2+pow(s,4.)*.4,0.,1.));cl*=mix(1.,.72,uN);c=mix(c,cl,k*.8);
    if(uN>.05){vec2 g=vec2(atan(v.z,v.x)*90.,v.y*130.);vec2 id=floor(g);float r=h2(id);vec2 o=vec2(h2(id+3.),h2(id+9.))-.5;float st=smoothstep(.12,.0,length(fract(g)-.5-o*.7))*step(.955,r);c+=st*(1.-k)*uN*uN*smoothstep(.12,.6,v.y)*(.6+.5*sin(uT*2.+r*90.))*vec3(1.,.95,.88)*(1.3+uS*1.5);}}
  }else if(v.y<0.)c=mix(uH*.5,vec3(.20,.19,.12)*(.35+.65*uI),smoothstep(0.,-.18,v.y));
  if(uEnv>.5){c=mix(c,dot(c,vec3(.25,.6,.15))*vec3(1.12,1.,.86),.55)*mix(2.3,2.5,uN);}
  gl_FragColor=vec4(c,1.);}`});
export {noise};
export const quick=noise.replace('i<6','i<3');
