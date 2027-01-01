// Film look: contact shadow, valley haze with sun scattering, light shafts, bloom, soft focus, grade.
import * as T from 'three';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {day} from './sky.js';
const vs=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);qs.add(quad);quad.frustumCulled=false;
const pass=(fs,u)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
const V=v=>({value:v});
export class Film{
  constructor(R,cam,low){this.R=R;this.low=low;this.cam=cam;this.ao=true;this.samples=4;
    const D=V(null),iP=V(new T.Matrix4()),iV=V(new T.Matrix4()),px=V(new T.Vector2());this.D=D;this.iP=iP;this.iV=iV;this.px=px;
    this.mAO=pass(`varying vec2 v;uniform sampler2D D;uniform mat4 iP;uniform vec2 px;uniform float asp,fy;
      vec3 P(vec2 u){float d=texture2D(D,u).r;vec4 p=iP*vec4(u*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec3 p=P(v);if(-p.z>150.){gl_FragColor=vec4(1.);return;}
       vec3 r=P(v+vec2(px.x,0.))-p,l=p-P(v-vec2(px.x,0.)),t=P(v+vec2(0.,px.y))-p,b=p-P(v-vec2(0.,px.y));
       vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
       float a=0.,ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
       for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,an=ph+float(i)*2.4;float R=1.15*sqrt(f)*f+.05;vec2 o=vec2(cos(an),sin(an))*R*fy/max(-p.z,1.);o.x/=asp;vec3 q=P(v+o)-p;float L=length(q);a+=max(dot(n,q/ (L+1e-4))-.12,0.)*smoothstep(1.8,.3,L);}
       float o=clamp(1.-a/12.*2.5,0.,1.);gl_FragColor=vec4(mix(o,1.,smoothstep(70.,150.,-p.z)));}`,{D,iP,px,asp:V(1),fy:V(1)});
    this.mFog=pass(`varying vec2 v;uniform sampler2D C,D,A;uniform mat4 iP,iV;uniform vec3 cp,sun,fog,glow,hor;uniform float den,uA;uniform vec2 px;
      void main(){vec3 c=texture2D(C,v).rgb;float d=texture2D(D,v).r;vec4 q=iP*vec4(v*2.-1.,d*2.-1.,1.);vec3 vp=q.xyz/q.w;vec3 w=(iV*vec4(vp,1.)).xyz-cp;float L=length(w);vec3 dir=w/L;
       if(uA>.5&&d<1.){float a=0.;for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++)a+=texture2D(A,v+(vec2(float(i),float(j))-.5)*px*2.).r;a/=16.;c*=mix(vec3(a),vec3(1.),vec3(.12,.06,.0)*(1.-a));}
       float s=max(dot(dir,sun),0.);vec3 f=mix(fog,glow,pow(s,5.)*.7);f=mix(f,hor,.25);
       if(d<1.){float y0=cp.y/20.,y1=(cp.y+w.y)/20.;float k=abs(y1-y0)<.01?exp(-y0):(exp(-y0)-exp(-y1))/(y1-y0);float am=1.-exp(-L*den*(.42+2.3*k));am=min(am,.965);c=mix(c,f*.93,am);}
       else c=mix(c,f*.95,exp(-max(dir.y,0.)*15.)*.72);
       gl_FragColor=vec4(max(c,0.),1.);}`,{C:V(null),D,A:V(null),iP,iV,cp:V(cam.position),sun:V(day.sun),fog:V(day.fog),glow:V(day.glow),hor:V(day.hor),den:V(.003),uA:V(1),px});
    this.mRay=pass(`varying vec2 v;uniform sampler2D C,D;uniform vec2 sp;uniform float on;void main(){vec3 a=vec3(0.);if(on>.001){vec2 st=(sp-v)/30.;vec2 u=v+st*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));float w=1.;for(int i=0;i<30;i++){vec2 q=clamp(u,.001,.999);float d=step(.99999,texture2D(D,q).r);float e=smoothstep(.42,.0,length(q-sp));a+=min(texture2D(C,q).rgb,vec3(3.))*d*e*w;w*=.965;u+=st;}a*=on/30.;}gl_FragColor=vec4(a,1.);}`,{C:V(null),D,sp:V(new T.Vector2()),on:V(0)});
    this.mOut=pass(`varying vec2 v;uniform sampler2D C,D,Y;uniform vec2 px;uniform float ex,t,ni,asp,fade,foc,sharp;uniform mat4 iP;
      vec3 aces(vec3 x){x*=.72;const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(b*x,0.,1.);}
      float Z(vec2 u){float d=texture2D(D,u).r;vec4 p=iP*vec4(u*2.-1.,d*2.-1.,1.);return -p.z/p.w;}
      void main(){float co=0.;vec2 e=(v-.5);
       #ifndef LOW
       float z=Z(v);co=clamp((z-70.)/500.,0.,1.)*1.6+clamp((2.4-z)/2.,0.,1.)*4.;co+=dot(e,e)*.7;
       #endif
       vec3 c=texture2D(C,v).rgb;float w=1.;
       #ifndef LOW
       if(co>.25)for(int i=0;i<14;i++){float f=float(i)*2.39996,r=sqrt(float(i)+.5)/3.8*co;vec2 o=vec2(cos(f),sin(f))*r*foc;o.x/=asp;float zz=Z(v+o);float k=zz<z-2.&&zz>2.4?.15:1.;c+=min(texture2D(C,v+o).rgb,vec3(6.))*k;w+=k;}c/=w;
       #endif
       {vec3 a=min(texture2D(C,v+vec2(px.x,0.)).rgb,vec3(4.)),b=min(texture2D(C,v-vec2(px.x,0.)).rgb,vec3(4.)),d=min(texture2D(C,v+vec2(0.,px.y)).rgb,vec3(4.)),g=min(texture2D(C,v-vec2(0.,px.y)).rgb,vec3(4.));vec3 lo=min(min(a,b),min(d,g)),hi=max(max(a,b),max(d,g));c=clamp(c+(c-(a+b+d+g)*.25)*sharp,min(lo,c)*.85,max(hi,c)*1.12);}
       c+=texture2D(Y,v).rgb*.85;c*=ex*1.62;
       float vg=smoothstep(1.15,.25,length(e*vec2(1.05,1.)));c*=mix(.74,1.,vg);
       c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.07);c=mix(c*vec3(.985,.995,1.03),c*vec3(1.035,1.,.945),smoothstep(.05,.75,l));c=c*.965+vec3(.021,.019,.022);
       c=pow(c,vec3(1./2.2));float g=fract(sin(dot(gl_FragCoord.xy+t*61.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.022*(1.-l*.6);gl_FragColor=vec4(c*fade,1.);}`,{C:V(null),D,Y:V(null),px,ex:V(1),t:V(0),ni:V(0),asp:V(1),fade:V(1),foc:V(.0024),sharp:V(low?.55:.3),iP});if(low)this.mOut.defines={LOW:1};
    this.bloom=new UnrealBloomPass(new T.Vector2(256,256),.42,.9,.8)}
  size(w,h){for(const k of['s','h','a','y'])this[k]?.dispose();this.s?.depthTexture?.dispose();const o={type:T.HalfFloatType,magFilter:T.LinearFilter,minFilter:T.LinearFilter};
    const dt=new T.DepthTexture(w,h,T.UnsignedIntType);dt.minFilter=dt.magFilter=T.NearestFilter;
    this.s=new T.WebGLRenderTarget(w,h,{...o,samples:this.samples,depthTexture:dt});this.h=new T.WebGLRenderTarget(w,h,{...o,depthBuffer:false});this.a=new T.WebGLRenderTarget(w>>1,h>>1,{depthBuffer:false});this.y=new T.WebGLRenderTarget(w>>2,h>>2,{...o,depthBuffer:false});
    this.bloom.setSize(this.low?w>>1:w,this.low?h>>1:h);this.px.value.set(1/w,1/h);this.D.value=dt;this.mAO.uniforms.asp.value=this.mOut.uniforms.asp.value=w/h}
  run(m,t){quad.material=m;this.R.setRenderTarget(t);this.R.render(qs,qc)}
  render(scene,time,dt){const R=this.R,c=this.cam;R.setRenderTarget(this.s);R.clear();R.render(scene,c);const sa=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;
    this.iP.value.copy(c.projectionMatrixInverse);this.iV.value.copy(c.matrixWorld);
    if(this.ao){this.mAO.uniforms.fy.value=.5*c.projectionMatrix.elements[5];this.run(this.mAO,this.a)}
    const f=this.mFog.uniforms;f.C.value=this.s.texture;f.A.value=this.a.texture;f.uA.value=this.ao?1:0;f.den.value=day.D;this.run(this.mFog,this.h);
    const p=day.sun.clone().multiplyScalar(500).add(c.position).project(c),front=new T.Vector3(0,0,-1).applyQuaternion(c.quaternion).dot(day.sun);
    const r=this.mRay.uniforms;r.C.value=this.h.texture;r.sp.value.set(p.x*.5+.5,p.y*.5+.5);r.on.value=front>.05?Math.min(1,(front-.05)*2.2)*.75:0;this.run(this.mRay,this.y);
    this.bloom.render(R,null,this.h,dt,false);
    const o=this.mOut.uniforms;o.C.value=this.h.texture;o.Y.value=this.y.texture;o.ex.value=day.exp;o.t.value=time%10;this.run(this.mOut,null);R.shadowMap.autoUpdate=sa}
}
