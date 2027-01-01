// Houses, castle, church, gate, bridge and walls, gathered into one mesh per material.
import * as T from 'three';
import {STOPS,} from './story.js';
import {level,patch,face,lip,VILLA,SIGHT,floors,PATH,GATE,height,pathDist,nearest,polar,rng,vn,clamp,at,natural} from './land.js';
export const nook={};
let dice=rng(77);const R=()=>dice(), M4=T.Matrix4, V=T.Vector3;
class Batch{
  constructor(tile){this.tile=tile;this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
  vert(v,n,u,w,c){this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z);this.u.push(u/this.tile,w/this.tile);this.c.push(c[0],c[1],c[2]);return this.p.length/3-1}
  // corners run counter-clockwise from bottom left; ca/cb tint bottom and top edges
  quad(m,a,b,c,d,ca,cb=ca,uo=0,vo=0){const P=[a,b,c,d].map(q=>new V(...q));const w=P[0].distanceTo(P[1]),h=P[0].distanceTo(P[3]);
    const n=P[1].clone().sub(P[0]).cross(P[3].clone().sub(P[0])).normalize().transformDirection(m);P.forEach(q=>q.applyMatrix4(m));
    const k=this.vert(P[0],n,uo,vo,ca);this.vert(P[1],n,uo+w,vo,ca);this.vert(P[2],n,uo+w,vo+h,cb);this.vert(P[3],n,uo,vo+h,cb);this.i.push(k,k+1,k+2,k,k+2,k+3)}
  box(m,x,y,z,w,h,d,c=[1,1,1]){const a=x-w/2,b=x+w/2,e=y,f=y+h,g=z-d/2,k=z+d/2,lo=c.map(q=>q*.8);
    this.quad(m,[a,e,k],[b,e,k],[b,f,k],[a,f,k],lo,c,x,y);this.quad(m,[b,e,g],[a,e,g],[a,f,g],[b,f,g],lo,c,x,y);
    this.quad(m,[b,e,k],[b,e,g],[b,f,g],[b,f,k],lo,c,z,y);this.quad(m,[a,e,g],[a,e,k],[a,f,k],[a,f,g],lo,c,z,y);
    this.quad(m,[a,f,k],[b,f,k],[b,f,g],[a,f,g],c);this.quad(m,[a,e,g],[b,e,g],[b,e,k],[a,e,k],lo)}
  geo(g,m,c=[1,1,1],su=1,sv=1,shade){const nm=new T.Matrix3().getNormalMatrix(m),p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,k=this.p.length/3,a=new V,b=new V;
    for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i);const q=shade?shade(a):1;b.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();a.applyMatrix4(m);this.vert(a,b,u.getX(i)*su,u.getY(i)*sv,c.map(x=>x*q))}
    const x=g.index;if(x)for(let i=0;i<x.count;i++)this.i.push(k+x.getX(i));else for(let i=0;i<p.count;i++)this.i.push(k+i)}
  mesh(mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}
}
export const B={slate:new Batch(2.6),gold:new Batch(2.6),rubble:new Batch(2.8),plaster:new Batch(3.2),dry:new Batch(1.9),trim:new Batch(4),roof:new Batch(2.7),wood:new Batch(2.2),paint:new Batch(2.2),glass:new Batch(1),lit:new Batch(1),cloth:new Batch(1),iron:new Batch(1),dark:new Batch(1),terra:new Batch(1),rock:new Batch(1),lime:new Batch(3.4),lichen:new Batch(1),fine:new Batch(1.7)};
export const blocks=[], lamps=[], pots=[], smokes=[], flames=[], bulbs=[];
const place=(x,y,z,a=0,s=1)=>new M4().compose(new V(x,y,z),new T.Quaternion().setFromAxisAngle(new V(0,1,0),a),new V(s,s,s));
const sub=(m,x,y,z,a=0)=>m.clone().multiply(place(x,y,z,a));
const wpos=(m,x,y,z)=>new V(x,y,z).applyMatrix4(m);
export const block=(x,z,a,hw,hd)=>blocks.push({x,z,c:Math.cos(a),s:Math.sin(a),hw,hd});
const sm01=x=>{x=clamp(x);return x*x*(3-2*x)};
const mul=(c,k)=>c.map(x=>x*k), W=[1,1,1];
const DARK=[.02,.018,.016];

function wallQuad(b,m,x0,x1,zz,top,c,uo){ // one face with darkened, damp foot
  b.quad(m,[x0,-5,zz],[x1,-5,zz],[x1,0,zz],[x0,0,zz],mul(c,.5),mul(c,.55),uo,-5);
  b.quad(m,[x0,0,zz],[x1,0,zz],[x1,1.1,zz],[x0,1.1,zz],mul(c,.55),mul(c,.93),uo,0);
  b.quad(m,[x0,1.1,zz],[x1,1.1,zz],[x1,top,zz],[x0,top,zz],mul(c,.93),c,uo,1.1)}
function shell(b,m,w,d,h,c){const f=[[0,w,d],[Math.PI/2,d,w],[Math.PI,w,d],[-Math.PI/2,d,w]];f.forEach(([a,l,o],i)=>wallQuad(b,sub(m,0,0,0,a),-l/2,l/2,o/2,h,c,i*3.7))}
function gable(b,m,w,d,h,rise,c){for(const s of[1,-1]){const q=sub(m,0,0,0,s*Math.PI/2),x=w/2,k=b.p.length/3;const n=new V(0,0,1).transformDirection(q);
  b.vert(wpos(q,-d/2,h,x),n,0,h,c);b.vert(wpos(q,d/2,h,x),n,d,h,c);b.vert(wpos(q,0,h+rise,x),n,d/2,h+rise,c);b.i.push(k,k+1,k+2)}}
function roof(m,w,d,h,rise,c,o=.38){const b=B.roof,l=Math.hypot(d/2,rise),ux=d/2/l,uy=rise/l,L=l+o,X=w/2+o*.7,t=.13;
  for(const s of[0,Math.PI]){const q=sub(m,0,0,0,s),z0=d/2+o*ux,y0=h-o*uy;
    b.quad(q,[-X,y0+t,z0],[X,y0+t,z0],[X,h+rise+t,0],[-X,h+rise+t,0],mul(c,.82),c,R()*3,0);
    B.terra.quad(q,[-X,y0,z0],[X,y0,z0],[X,y0+t,z0],[-X,y0+t,z0],[.42,.27,.18]);
    B.wood.quad(q,[X,y0,z0],[-X,y0,z0],[-X,h+rise,0],[X,h+rise,0],[.3,.26,.22]);
    for(const e of[1,-1]){const a=[e*X,y0,z0],f=[e*X,h+rise,0];e>0?B.terra.quad(q,a,f,[X,h+rise+t,0],[X,y0+t,z0],[.46,.3,.2]):B.terra.quad(q,f,a,[-X,y0+t,z0],[-X,h+rise+t,0],[.46,.3,.2])}}
  const g=new T.CylinderGeometry(.13,.13,X*2,8,1,false,0,Math.PI);g.rotateZ(Math.PI/2);g.rotateX(-Math.PI/2*0);b.geo(g,sub(m,0,h+rise+t-.02,0),mul(c,.9),.8,X*2)}
const archShape=(w,h)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);s.absarc(0,h-w/2,w/2,0,Math.PI,false);s.lineTo(-w/2,0);return s};
export function door(m,x,y,z,a,w,h,c=[.5,.38,.28],open=false){const q=sub(m,x,y,z,a);
  B.trim.box(q,-w/2-.13,0,.02,.26,h-w/2,.24,[.95,.88,.76]);B.trim.box(q,w/2+.13,0,.02,.26,h-w/2,.24,[.95,.88,.76]);
  for(let i=0;i<9;i++){const t=(i+.5)/9*Math.PI,r=w/2+.15;const g=new T.BoxGeometry(.3,(r+.15)*Math.PI/9*.97,.24);const k=1+.12*(i%2);B.trim.geo(g,q.clone().multiply(new M4().makeTranslation(Math.cos(t)*r,h-w/2+Math.sin(t)*r,.02)).multiply(new M4().makeRotationZ(t)),mul([.9,.83,.71],k),.4,.4)}
  (open?B.dark:B.wood).geo(new T.ShapeGeometry(archShape(w,h),12),sub(q,0,0,.03),open?DARK:c,1,1);
  if(!open){B.iron.box(q,0,0,.04,.02,h-.05,.015,[.03,.025,.02]);for(const s of[-1,1])B.iron.geo(new T.TorusGeometry(.055,.012,6,14),sub(q,s*.13,h*.45,.07),[.05,.04,.03])}
  B.trim.box(q,0,-.16,.3,w+.7,.16,.62,[.85,.79,.68]);B.trim.box(q,0,-1.3,.5,w+1.2,1.15,1,[.75,.7,.6])}
export function win(m,x,y,z,a,w,h,o={}){const q=sub(m,x,y,z,a),t=[.96,.89,.77];
  B.trim.box(q,0,-.13,.05,w+.42,.13,.26,t);B.trim.box(q,0,h,.02,w+.36,.2,.18,t);B.trim.box(q,-w/2-.09,0,.02,.18,h,.16,t);B.trim.box(q,w/2+.09,0,.02,.18,h,.16,t);
  if(o.shut){for(const s of[-1,1])B.paint.box(q,s*w/4,0,.03,w/2-.015,h,.05,mul(o.col||[.2,.28,.2],.8+.1*s))}
  else{(o.lit?B.lit:B.glass).quad(q,[-w/2,0,.015],[w/2,0,.015],[w/2,h,.015],[-w/2,h,.015],W);
    B.paint.box(q,0,0,.025,.05,h,.03,[.35,.27,.2]);B.paint.box(q,0,h*.55,.025,w,.04,.03,[.35,.27,.2]);
    if(o.col)for(const s of[-1,1])B.paint.box(q,s*(w/2+w/4+.2),-.02,.1,w/2,h+.04,.05,mul(o.col,.85+.12*s))}
  if(o.pot){const p=wpos(q,0,.0,.16);pots.push({x:p.x,y:p.y,z:p.z,s:.3})}}
const SHUT=[[.17,.25,.2],[.26,.17,.11],[.16,.23,.29],[.32,.3,.24]], TINT=[[1,.96,.88],[.94,.9,.84],[1.05,.98,.86],[.9,.88,.84]];
const LIME=[[1.55,1.52,1.42],[1.4,1.25,1.02],[1.25,1.2,1.12],[1.45,1.06,.9],[1.65,1.6,1.48]];
const RT=[[.92,.85,.76],[.8,.74,.68],[1,.88,.74],[.7,.68,.64]];
export const sites=[];
const HR=[[.92,.85,.76],[.66,.98,1],[1.12,1.35,1.15],[.74,.8,.78]];
// Would this house need more than a storey dug out of the hill, or stand on stilts?
const rough=(x,z,w,d,a)=>{const c=Math.cos(a),s=Math.sin(a),y=height(x+s*(d/2+.8),z+c*(d/2+.8));for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const h=height(x+c*(w/2+1)*i+s*(d/2+1)*j,z-s*(w/2+1)*i+c*(d/2+1)*j)-y;if(h>5||h<-6)return true}return false};
export function house(x,z,a,w,d,h,o={}){
  const c=Math.cos(a),s=Math.sin(a);let y=o.y??-99;if(o.y===undefined){y=height(x+s*(d/2+.8),z+c*(d/2+.8));}
  const m=place(x,y,z,a),north=x>28,key=(north?['lime','lime','lime','plaster','gold']:['slate','gold','lime','gold','plaster','lime','rubble'])[R()*(north?5:7)|0],mat=o.mat||B[key],tint=mul(!o.mat&&key==='lime'?LIME[R()*5|0]:TINT[R()*4|0],.92+R()*.14);
  shell(mat,m,w,d,h,tint);const rise=d*.23+R()*.3;gable(mat,m,w,d,h,rise,tint);if(!o.bare)roof(m,w,d,h,rise,HR[R()*4|0]);
  B.trim.box(m,0,-.02,d/2+.03,w+.06,.4,.1,[.7,.65,.56]);
  const col=SHUT[R()*4|0],fl=Math.max(1,Math.floor(h/2.85)),nc=Math.max(2,Math.floor(w/2.5)),dc=o.door??(R()*nc|0);
  for(let f=0;f<fl;f++)for(let i=0;i<nc;i++){const px=(i-(nc-1)/2)*(w/nc),py=f*2.85;
    if(!f&&i===dc)door(m,px,.05,d/2,0,1.15+R()*.25,2.4,[.42+R()*.25,.33+R()*.12,.24+R()*.08]);
    else if(R()<.86)win(m,px,py+1.05,d/2,0,.8,f?1.3:1.05,{lit:!o.dark&&R()<.62,shut:o.dark?R()<.85:R()<.16,col:col,pot:!o.dark&&R()<.4})
    if(R()<.75&&(f||height(x-s*(d/2+1),z-c*(d/2+1))-y<.8))win(m,px,py+1.15,-d/2,Math.PI,.75,1.15,{lit:!o.dark&&R()<.5,shut:o.dark||R()<.25,col});}
  for(const e of[1,-1])for(let f=0;f<fl;f++)if(R()<.6&&(f||height(x+e*c*(w/2+1),z-e*s*(w/2+1))-y<.8))win(m,e*w/2,f*2.85+1.1,(R()-.5)*d*.4,e*Math.PI/2,.7,1.1,{lit:!o.dark&&R()<.5,shut:o.dark,col});
  if(!o.bare){const cx=(R()-.5)*w*.6;mat.box(m,cx,h+rise*.3,-d*.18,.6,rise+.5,.6,tint);B.roof.box(m,cx,h+rise*1.3+.62,-d*.18,.8,.08,.8,RT[0]);if(!o.dark&&R()<.4){const p=wpos(m,cx,h+rise*1.3+.8,-d*.18);smokes.push(p)}}
  if(o.lamp||R()<.4){const p=wpos(m,w*.5-.12,2.7,d/2+.05);lamps.push({x:p.x,y:p.y,z:p.z,a,off:!!o.dark})}
  if(R()<.6&&!o.dark){for(let i=0;i<2;i++){const p=wpos(m,(dc-(nc-1)/2)*(w/nc)+(i?1:-1)*(1.05+R()*.2),0,d/2+.45);pots.push({x:p.x,y:height(p.x,p.z),z:p.z,s:.7+R()*.4,big:1})}}
  block(x,z,a,w/2,d/2);sites.push({x,z,c,s,hw:w/2,hd:d/2,y});return m}

/* ---------- castle on the summit, after the photograph from the east ---------- */
const Y=STOPS[8].y;
// a flat wall of any outline, texture laid straight across it
const flat=(b,m,pts,c0,c1=c0,top=9)=>{const n=new V(0,0,1).transformDirection(m),k=b.p.length/3;pts.forEach(q=>{const t=clamp(q[1]/top);b.vert(wpos(m,q[0],q[1],q[2]||0),n,q[0],q[1],c0.map((v,i)=>v+(c1[i]-v)*t))});for(let i=1;i<pts.length-1;i++)b.i.push(k,k+i,k+i+1)};
{ const G=B.gold,t=[.8,.74,.66],lo=mul(t,.62),ST=[.84,.77,.66],x0=-18,x1=9.3,x2=17.5,zf=1.5,zb=-11.5,wd=x1-x0,H=10.4,m=place((x0+x1)/2,Y,-5,0),p0=place(0,Y,0,0);
  shell(G,m,wd,13,H,t);gable(G,m,wd,13,H,1.8,t);roof(m,wd,13,H,1.8,RT[1],.35);block((x0+x2)/2,-5,0,(x2-x0)/2,6.5);
  // the end wing, its roof sliding down the hill
  const L=[[x1,12.2],[13.6,9.7],[x2,8.8]];
  for(const[s,z]of[[0,zf],[Math.PI,zb]]){const q=s?place(0,Y,zb,Math.PI):place(0,Y,zf,0),g=s?-1:1,P=[[x1*g,-5],[x2*g,-5],[x2*g,1.2],[x1*g,1.2]],U=[[x1*g,1.2],[x2*g,1.2],[x2*g,8.8],[13.6*g,9.7],[x1*g,12.2]];if(s){P.reverse();U.reverse()}flat(G,q,P,mul(t,.52),mul(t,.52));flat(G,q,U,lo,t,3)}
  {const q=place(x2,Y,-5,Math.PI/2);flat(G,q,[[-6.5,-5],[6.5,-5],[6.5,1.2],[-6.5,1.2]],mul(t,.52));flat(G,q,[[-6.5,1.2],[6.5,1.2],[6.5,8.8],[-6.5,8.8]],lo,t,3);for(const[a,y,l]of[[-3.4,2.2,0],[2.4,2.2,1],[-1,5.6,1],[3.6,5.8,0]])win(q,a,y,0,0,.8,1.15,{lit:l})}
  for(let i=0;i<2;i++){const[a,b]=[L[i],L[i+1]],e=i?.4:0,k=(b[1]-a[1])/(b[0]-a[0]);const A=[a[0],a[1]+.12],C=[b[0]+e,b[1]+e*k+.12],q=place(0,Y,0,Math.PI/2);
    // laid across the slope so the tiles run downhill
    B.roof.quad(q,[-zf-.35,C[1],C[0]],[-zb+.35,C[1],C[0]],[-zb+.35,A[1],A[0]],[-zf-.35,A[1],A[0]],mul(RT[1],.85),RT[1],i*2,0);
    B.wood.quad(q,[-zb+.35,C[1]-.13,C[0]],[-zf-.35,C[1]-.13,C[0]],[-zf-.35,A[1]-.13,A[0]],[-zb+.35,A[1]-.13,A[0]],[.3,.26,.22]);
    B.terra.quad(p0,[A[0],A[1]-.13,zf+.35],[C[0],C[1]-.13,zf+.35],[C[0],C[1],zf+.35],[A[0],A[1],zf+.35],[.42,.28,.2])}
  B.terra.quad(place(x2+.4,Y,-5,Math.PI/2),[-6.85,8.7,0],[6.85,8.7,0],[6.85,8.83,0],[-6.85,8.83,0],[.42,.28,.2]);
  G.box(p0,x1,0,-5,.75,12.75,13.1,t);B.trim.box(p0,x1,12.75,-5,.95,.14,13.3,ST);
  // buttresses leaning on the front
  const lean=(x,w,h,d0,d1,c)=>{const q=place(x,Y,zf,0),a=-w/2,b=w/2,e=mul(c,.6);G.quad(q,[a,-1.5,d0*1.12],[b,-1.5,d0*1.12],[b,h,d1],[a,h,d1],e,c,x,-1.5);G.quad(q,[a,h,d1],[b,h,d1],[b,h+d1*.9,0],[a,h+d1*.9,0],mul(c,1.06),c);
    for(const s of[1,-1]){const o=place(x+s*w/2,Y,zf,s*Math.PI/2),r=[[0,-1.5],[-s*d0*1.12,-1.5],[-s*d1,h],[0,h+d1*.9]];if(s<0){}else r.reverse();flat(G,o,r,e,c,6)}block(x,zf+d0/2,0,w/2,d0/2)};
  lean(x1,1.45,12.1,2.9,.55,[1.3,1.2,1.02]);lean(-4.9,1.9,8.2,2.3,.7,[1.12,1.06,.95]);
  // few, small and never quite in line
  for(const[x,y,w,h,l]of[[-9.2,2.3,.6,.8,0],[-2.4,6.2,.85,1.25,0],[-1.6,2.2,.65,.85,1],[5,7.4,.95,1.4,1],[11.6,2.3,.6,.8,0],[12.4,5.9,.8,1.1,1],[15.6,4.7,.75,1.05,0]])win(p0,x,y,zf,0,w,h,{lit:l});
  // the wing that stands forward, and the little balconies, after the night photograph
  {const q=place(-14.7,Y,3.4,Math.PI/2);shell(G,q,8.4,6.6,10.6,t);gable(G,q,8.4,6.6,10.6,1.2,t);roof(q,8.4,6.6,10.6,1.2,RT[1],.35);block(-14.7,4.5,0,3.3,3.1);door(p0,-14.7,.05,7.6,0,1.5,2.9,[.5,.4,.3]);
    for(const[z,y,l]of[[3.4,2.3,0],[5.6,6,1]])win(p0,-11.4,y,z,Math.PI/2,.8,1.15,{lit:l});win(p0,-18,6,4,-Math.PI/2,.8,1.15,{lit:1})}
  for(const[x,y,z]of[[-14.7,5.9,7.6],[-8.9,5.8,zf],[1.4,5.8,zf]]){const q=sub(p0,x,y,z);win(q,0,.02,0,0,1.05,2.15,{lit:1});B.trim.box(q,0,-.14,.42,1.9,.14,.84,ST);for(const e of[-.7,.7])B.trim.box(q,e,-.5,.2,.16,.36,.4,ST);
    for(let i=0;i<=12;i++)B.iron.box(q,-.9+i*.15,0,.8,.022,.95,.022,[.05,.045,.04]);for(const e of[-.9,.9])for(let i=0;i<5;i++)B.iron.box(q,e,0,.1+i*.16,.022,.95,.022,[.05,.045,.04]);B.iron.box(q,0,.95,.8,1.86,.05,.05,[.05,.045,.04]);for(const e of[-.9,.9])B.iron.box(q,e,.95,.42,.05,.05,.8,[.05,.045,.04])}
  for(let i=0;i<9;i++){const x=16-i*4;win(sub(p0,x,0,zb,Math.PI),0,i%2?5.8:2.2,0,0,.75,1.1,{lit:i%3==1})}
  for(const[z,y,l]of[[-8.2,2.3,0],[-7.4,6.1,0]])win(sub(p0,x0,0,z,-Math.PI/2),0,y,0,0,.75,1.1,{lit:l});
  door(p0,5,.05,zf,0,2.5,4,[.45,.33,.23]);B.trim.box(p0,5,4.15,zf+.12,1,1.1,.2,[1,.94,.83]);B.trim.geo(new T.SphereGeometry(.36,14,10),sub(p0,5,4.75,zf+.2).scale(new V(1,1.25,.35)),[.95,.88,.76],.5,.5);
  for(const x of[2.9,7.1])lamps.push({x,y:Y+3.1,z:zf+.05,a:0});
  for(const x of[-15,3.2]){G.box(p0,x,10.6,-2,1,2.4,.9,t);B.roof.box(p0,x,13,-2,1.3,.1,1.2,RT[1])}
  // oval tower, rising through the roof
  const tx=-7.4,tz=-5.2,ax=4.75,az=4.05,n=72,ring=(b,y0,y1,k0,k1,c0,c1,vo=y0)=>{for(let i=0;i<n;i++){const a=i/n*6.2832,e=(i+1)/n*6.2832,f=(q,k,y)=>[tx+Math.cos(q)*(ax+k),y,tz+Math.sin(q)*(az+k)];
      const A=f(e,k0,y0),C=f(a,k0,y0),D=f(a,k1,y1),E=f(e,k1,y1),s=b.p.length/3,nr=q=>new V(Math.cos(q)/ax,(k0-k1)/Math.max(.3,Math.abs(y1-y0))*.2,Math.sin(q)/az).normalize();
      const per=27.7/n,L=Math.hypot(y1-y0,k1-k0);[[A,e,c0,0,0],[C,a,c0,1,0],[D,a,c1,1,L],[E,e,c1,0,L]].forEach(([p,q,c,u,v])=>b.vert(new V(...p),Math.abs(y1-y0)<.05?new V(0,k1<k0?1:-1,0):nr(q),(-i-1+u)*per+0,vo+v,c));b.i.push(s,s+1,s+2,s,s+2,s+3)}};
  const q=[.86,.77,.66],T0=Y+19.3;ring(G,Y+9,T0,.5,.06,mul(q,.8),q,9);
  ring(B.dark,T0-.02,T0,.06,.5,[.1,.08,.07],[.16,.13,.11]);ring(B.trim,T0,T0+.2,.55,.55,mul(ST,.85),ST);ring(B.trim,T0+.2,T0+.22,.55,.2,ST,ST);
  ring(G,T0+.2,T0+1.75,.28,.22,mul(q,.97),mul(q,.8),19.5);ring(G,T0+1.75,T0+1.77,.22,-.35,mul(q,.75),mul(q,.75));
  {const s=new T.Shape();s.absellipse(0,0,ax,az,0,6.2832);const f=new T.ShapeGeometry(s,40);f.rotateX(-Math.PI/2);B.trim.geo(f,place(tx,T0+1.2,tz),[.6,.55,.48])}
  // stone brackets under the rim, a worn top course above it
  for(let i=0;i<38;i++){const a=i/38*6.2832,e=place(tx+Math.cos(a)*(ax+.05),T0,tz+Math.sin(a)*(az+.05),Math.atan2(Math.cos(a)/ax,Math.sin(a)/az)),c=mul(ST,.88+R()*.2);B.trim.box(e,0,-.36,.2,.3,.36,.55,c);B.trim.box(e,0,-.7,.12,.27,.36,.36,mul(c,.95));B.trim.box(e,0,-1,.05,.24,.32,.2,mul(c,.9));
    if(R()<.8)G.box(place(tx+Math.cos(a)*(ax-.05),T0+1.7,tz+Math.sin(a)*(az-.05),Math.atan2(Math.cos(a)/ax,Math.sin(a)/az)),0,0,0,.72,.08+R()*.24,.5,mul(q,.75+R()*.2))}
  const on=(d,y,k)=>{const r=d*Math.PI/180;return place(tx+Math.cos(r)*(ax+k),Y+y,tz+Math.sin(r)*(az+k),Math.atan2(Math.cos(r)/ax,Math.sin(r)/az))};
  win(on(118,13.1,.36),0,0,0,0,.75,1.25,{lit:1});for(const[d,y,h]of[[97,12.6,2.3],[40,15.5,1.1],[200,15,1.2],[285,13.5,1.6],[345,16,1]])B.dark.box(on(d,y,.2),0,0,.02,.42,h,.3,DARK);win(on(158,16.4,.2),0,0,0,0,.6,.9,{});win(on(250,16.5,.2),0,0,0,0,.6,.9,{lit:1});
  // chapel of the Addolorata
  const c=place(23.3,Y,-3,0);shell(B.slate,c,7.4,12,6.6,[1,.96,.88]);const cg=sub(c,0,0,0,Math.PI/2);gable(B.slate,cg,12,7.4,6.6,2.3,[1,.96,.88]);roof(cg,12,7.4,6.6,2.3,RT[2],.35);block(23.3,-3,0,3.7,6);
  door(c,0,.05,6,0,1.7,3.2,[.4,.3,.22]);win(c,0,4.5,6,0,.8,1.1,{lit:1});B.slate.box(c,0,8.6,5.7,1.9,2.6,.55,[1,.95,.87]);B.dark.geo(new T.ShapeGeometry(archShape(.9,1.5),10),sub(c,0,9.2,5.985),DARK);B.iron.geo(new T.LatheGeometry([[0,.6],[.12,.58],[.2,.35],[.24,.12],[.33,0]].map(p=>new T.Vector2(...p)),18),sub(c,0,9.5,6.05),[.5,.36,.16]);B.trim.box(c,0,11.2,5.7,2.3,.16,.8,[.95,.88,.76]);
  B.iron.box(c,0,11.3,5.7,.06,1.1,.06,[.05,.05,.05]);B.iron.box(c,0,12,5.7,.55,.06,.06,[.05,.05,.05]);
  {const p=wpos(c,1.6,2.9,6.05);lamps.push({x:p.x,y:p.y,z:p.z,a:0})}
}
/* ---------- Mother Church: the front after a photograph from the square, the back after the one from the east ---------- */
{ const s=STOPS[3],[x,z]=[-42,-8.5],a=Math.atan2(s.x-x,s.z-z),y=s.y+4.4,m=place(x,y,z,a),F=B.fine,t=[1,.95,.84],old=[1,.93,.8],new_=[.93,.92,.88],PL=[1.62,1.42,1.2],GR=[1.26,1.12,1],OC=[1.02,.86,.58],TILE=[1.12,1.4,1.38],kept=dice;dice=rng(5);nook.church=m;
  const flat3=(b,q,pts,c0,c1,top)=>{const n=new V(0,0,1).transformDirection(q),k=b.p.length/3;pts.forEach(p=>{const u=clamp(p[1]/top);b.vert(wpos(q,p[0],p[1],p[2]||0),n,p[0],p[1],c0.map((v,i)=>v+(c1[i]-v)*u))});for(let i=1;i<pts.length-1;i++)b.i.push(k,k+i,k+i+1)};
  const L=-3.5,Rr=5.1,cx=(L+Rr)/2,w=Rr-L,H=9,RI=2.5;
  // nave: pale plaster to the south, grey to the east, golden stone in front
  {const q=sub(m,cx,0,0);wallQuad(B.lime,sub(q,0,0,0,Math.PI/2),-9,9,w/2,H,PL,0);wallQuad(B.lime,sub(q,0,0,0,-Math.PI/2),-9,9,w/2,H,GR,0);const e=sub(q,0,0,-9,Math.PI);
   flat3(B.lime,e,[[-w/2,-6],[w/2,-6],[w/2,H],[0,H+RI],[-w/2,H]],mul(GR,.7),GR,5);win(e,-.15,5.3,0,0,.8,1.75);B.dark.box(e,0,9.5,0,.42,.55,.04,DARK);
   const X=w/2+.3,y0=H-.12,yr=H+RI+.1,zb=-9.35,zh=4.4,zf=8.8;
   B.roof.quad(q,[X,y0,zf],[X,y0,zb],[0,yr,zb],[0,yr,zh],mul(TILE,.85),TILE);B.roof.quad(q,[-X,y0,zb],[-X,y0,zf],[0,yr,zh],[0,yr,zb],mul(TILE,.85),TILE);B.roof.quad(q,[-X,y0,zf],[X,y0,zf],[.01,yr,zh],[-.01,yr,zh],mul(TILE,.85),TILE);{const v=y0-.12,r=yr-.12,U=[.3,.26,.22];B.wood.quad(q,[X,v,zb],[X,v,zf],[0,r,zh],[0,r,zb],U);B.wood.quad(q,[-X,v,zf],[-X,v,zb],[0,r,zb],[0,r,zh],U);B.wood.quad(q,[X,v,zf],[-X,v,zf],[-.01,r,zh],[.01,r,zh],U);B.terra.quad(q,[-X,v,zf],[X,v,zf],[X,y0,zf],[-X,y0,zf],[.42,.28,.19])}
   for(const d of[1,-1]){const A=[d*X,y0-.12,zb],C=[0,yr-.12,zb],P=d<0?[C,A,[d*X,y0,zb],[0,yr,zb]]:[A,C,[0,yr,zb],[d*X,y0,zb]];B.terra.quad(q,...P,[.45,.3,.2]);B.terra.quad(q,...(d>0?[[X,y0-.12,zf],[X,y0-.12,zb],[X,y0,zb],[X,y0,zf]]:[[-X,y0-.12,zb],[-X,y0-.12,zf],[-X,y0,zf],[-X,y0,zb]]),[.42,.28,.19])}
   for(const[zz,r]of[[-6.6,.05],[1.2,.05]])B.iron.box(sub(q,w/2+.05,0,zz),0,0,0,r*1.6,H,r*1.6,[.35,.28,.22]);for(const zz of[-3,3.4])win(q,w/2,6.3,zz,Math.PI/2,.8,1.3,{lit:1});for(const zz of[-5,1])win(q,-w/2,6.2,zz,-Math.PI/2,.8,1.3,{lit:1})}
  // the front wall: rough old stone below, a later, greyer lift above, and a flat top
  {const f=sub(m,0,0,9),T1=5.45,T2=9.7;F.quad(f,[L,-5,.1],[Rr,-5,.1],[Rr,0,.1],[L,0,.1],mul(old,.5),mul(old,.55),0,-5);F.quad(f,[L,0,.1],[Rr,0,.1],[Rr,1,.1],[L,1,.1],mul(old,.62),mul(old,.94));F.quad(f,[L,1,.1],[Rr,1,.1],[Rr,T1,.1],[L,T1,.1],mul(old,.94),old,0,1);F.quad(f,[L,T1,.1],[Rr,T1,.1],[Rr,T2,.1],[L,T2,.1],new_,new_,.7,T1);
   F.quad(f,[Rr,-5,.1],[Rr,-5,-.5],[Rr,T2,-.5],[Rr,T2,.1],mul(old,.8),old);F.quad(f,[L,-5,-.5],[L,-5,.1],[L,T2,.1],[L,T2,-.5],mul(old,.8),old);F.quad(f,[Rr,H-1,-.5],[L,H-1,-.5],[L,T2,-.5],[Rr,T2,-.5],new_);B.trim.box(f,cx,T2,-.18,w+.2,.13,.86,[1.05,1,.88]);
   const d=sub(f,.3,0,.1),J=[1.45,1.33,1.08];// doorway
   B.dark.quad(d,[-.73,0,.005],[.73,0,.005],[.73,2.36,.005],[-.73,2.36,.005],DARK);for(const e of[-1,1]){B.wood.box(d,e*.365,.02,.03,.71,2.32,.05,[.27,.17,.13]);for(let i=0;i<5;i++)B.dark.box(d,e*(.09+i*.14),.05,.056,.008,2.25,.004,DARK)}B.cloth.box(d,-.6,1.2,.06,.2,.26,.004,[.9,.9,.88]);
   for(const e of[-1,1]){B.trim.box(d,e*.86,0,.06,.26,2.62,.2,J);B.trim.box(d,e*.78,0,.12,.09,2.5,.14,mul(J,1.08))}B.trim.box(d,0,2.36,.06,1.98,.3,.2,J);B.trim.box(d,0,2.4,.12,1.62,.1,.14,mul(J,1.08));B.trim.box(d,0,2.84,.12,2.24,.1,.34,mul(J,.9));B.trim.box(d,0,2.94,.17,2.42,.09,.46,mul(J,.82));B.trim.box(d,0,-.28,.3,2.1,.3,.8,[.72,.68,.6]);
   // the niche of San Giacomo
   nook.saint=sub(d,0,3.04,.03);for(let i=0;i<15;i++){const u=(i+.5)/15*Math.PI,r=.8;F.box(sub(d,Math.cos(u)*r,4.03+Math.sin(u)*r,.05).multiply(new M4().makeRotationZ(u)),0,-.085,0,.24,.17,.12,[1.05,.93,.72])}for(const e of[-1,1])for(let i=0;i<3;i++)F.box(d,e*.8,3.04+i*.33,.05,.24,.32,.12,[1.05,.93,.72]);
   B.iron.box(d,.12,3.05,.42,.34,.12,.2,[.05,.05,.06]);B.dark.box(f,-1.95,3.16,.12,.32,.48,.04,[.16,.15,.14]);B.trim.box(f,-1.95,3.35,.2,.2,.16,.2,[.95,.94,.92]);B.trim.box(f,-1.95,3.28,.2,.2,.07,.21,[.9,.3,.12]);
   // sign, planters, a potted conifer
   B.iron.box(f,-1.95,0,.75,.05,2.5,.05,[.4,.4,.42]);B.paint.box(f,-1.95,1.6,.8,.55,.85,.04,[.62,.1,.09]);for(const[u,v]of[[-.12,2.25],[.12,2.1],[-.12,1.9],[.12,1.72]])B.cloth.box(f,-1.95+u,v-.02,.823,.18,.16,.004,[.82,.8,.78]);
   for(const px of[-3.75,-1.1]){const q=sub(f,px,0,.62);B.lime.box(q,0,0,0,1.25,.48,.62,[1.2,1.15,1.02]);B.terra.box(q,0,.47,0,1.1,.03,.48,[.14,.09,.06]);for(let i=0;i<240;i++){const g=new T.TetrahedronGeometry(.05+R()*.05,0),u=R()*6.283,v=Math.sqrt(R());B.cloth.geo(g,sub(q,Math.cos(u)*v*.46,.55+R()*.55*(1.15-v),Math.sin(u)*v*.24),mul([.17,.18,.035],.4+R()*1))}}
   {const q=sub(f,-2.62,0,.75);B.terra.geo(new T.CylinderGeometry(.17,.12,.26,14),sub(q,0,.13,0),[.55,.24,.12]);B.cloth.geo(new T.ConeGeometry(.14,.62,9),sub(q,0,.56,0),[.07,.2,.07])}
   // the steps along the wall and the low stone house on the right
   for(let i=0;i<8;i++)B.slate.box(f,2.55+i*.3,-.3,.75,.31,.3+.2*(i+1),1.2,[.85,.8,.7]);{flat3(F,sub(f,0,0,1.42),[[2.3,-.3],[4.9,-.3],[4.9,2.35],[2.3,.75]],mul(old,.8),old,2);flat3(F,sub(f,0,0,1.3,Math.PI),[[-4.9,-.3],[-2.3,-.3],[-2.3,.75],[-4.9,2.35]],mul(old,.8),old,2);B.trim.quad(f,[2.3,.76,1.45],[4.9,2.36,1.45],[4.9,2.36,1.26],[2.3,.76,1.26],[.6,.56,.48]);F.quad(f,[2.3,-.3,1.3],[2.3,-.3,1.42],[2.3,.76,1.42],[2.3,.76,1.3],mul(old,.8),old);F.quad(f,[4.9,-.3,1.42],[4.9,-.3,1.3],[4.9,2.36,1.3],[4.9,2.36,1.42],mul(old,.8),old);B.trim.quad(f,[2.3,.72,1.26],[4.9,2.32,1.26],[4.9,2.32,1.45],[2.3,.72,1.45],[.5,.46,.4]);B.trim.quad(f,[2.3,.72,1.45],[4.9,2.32,1.45],[4.9,2.36,1.45],[2.3,.76,1.45],[.6,.56,.48])}
   {const q=sub(m,7.1,0,9.2);shell(F,q,4.4,7.2,3.5,old);const e=sub(q,0,0,0,-Math.PI/2);gable(F,e,7.2,4.4,3.5,.9,old);roof(e,7.2,4.4,3.5,.9,TILE,.22);win(q,.2,1.3,3.6,0,.8,1.05,{shut:1,col:[.25,.2,.15]});B.iron.box(q,-2.25,0,3.5,.09,3.5,.09,[.72,.68,.6]);const p=wpos(q,0,0,0);block(p.x,p.z,a,2.2,3.6)}
   {const p=wpos(f,3.6,0,.75);block(p.x,p.z,a,1.3,.65)}}
  // bell tower, flush with the front: old stone, then two plastered storeys added in 1973
  {const c=sub(m,-5.4,0,7.1),W2=1.9,q0=sub(c,0,0,0);shell(F,c,3.8,3.8,13.4,old);const u=sub(c,0,13.4,0);for(let i=0;i<4;i++){const q=sub(u,0,0,0,i*Math.PI/2),h=1.84,C=i===0||i===1?[1.55,1.36,1.16]:[1.22,1.08,.97];B.lime.quad(q,[-h,0,h],[h,0,h],[h,2.6,h],[-h,2.6,h],mul(C,.95),C,i,0);B.lime.quad(q,[-h+.05,2.6,h-.05],[h-.05,2.6,h-.05],[h-.05,4.25,h-.05],[-h+.05,4.25,h-.05],mul(C,.9),C,i,3);
      for(let j=0;j<5;j++)B.lime.quad(q,[-1.5+j*.7,-.02+2.6*(j%2),h+.004],[-1.35+j*.7,-.02+2.6*(j%2),h+.004],[-1.37+j*.7,1.2+R()*1.2+1.4*(j%2),h+.004-.05*(j%2)],[-1.46+j*.7,1.2+R()*1.2+1.4*(j%2),h+.004-.05*(j%2)],[1.1,.84,.52],C)}
   for(const[h,o]of[[9.62,.1],[13.32,.12],[15.95,.13]])B.trim.box(c,0,h,0,3.8+o*2,.14,3.8+o*2,OC);
   const arch=(q,y,w,h)=>{B.dark.geo(new T.ShapeGeometry(archShape(w,h),14),sub(q,0,y,.012),DARK);const g=new T.Shape(archShape(w+.1,h+.05).getPoints(14));g.holes.push(new T.Path(archShape(w-.02,h-.01).getPoints(14).reverse()));B.trim.geo(new T.ExtrudeGeometry(g,{depth:.05,bevelEnabled:false}),sub(q,0,y,.0),[.95,.74,.42]);B.trim.box(q,0,y-.1,.06,w+.14,.12,.18,OC)};
   const f=sub(c,0,0,W2),sd=sub(c,W2,0,0,Math.PI/2);arch(f,9.95,.8,1.3);arch(sub(f,0,0,-.06),13.85,.8,1.35);arch(sub(sd,0,0,-.06),13.85,.7,1.6);arch(sd,10.6,.6,1.1);arch(sub(c,-W2+.06,0,0,-Math.PI/2),13.85,.8,1.35);
   // bell and its iron yoke
   {const b=sub(f,0,13.9,.03);B.iron.geo(new T.LatheGeometry([[0,.62],[.1,.61],[.17,.42],[.21,.18],[.31,.02],[.27,0]].map(p=>new T.Vector2(...p)),20).scale(1,1,.35),sub(b,0,.12,.04),[.2,.3,.22]);B.iron.box(b,0,.78,.05,.62,.16,.1,[.16,.17,.18]);for(const e of[-1,1])B.iron.box(b,e*.3,.1,.05,.06,.75,.06,[.16,.17,.18])}
   // clock
   {const q=sub(f,0,12.45,.05);B.cloth.geo(new T.CircleGeometry(.4,36),q,[.93,.94,.95]);B.iron.geo(new T.TorusGeometry(.4,.025,8,40),q,[.12,.16,.3]);for(let i=0;i<12;i++)B.dark.box(sub(q,0,0,.006).multiply(new M4().makeRotationZ(i*Math.PI/6)),0,.27,0,i%3?.025:.04,.09,.004,[.03,.05,.16]);for(const[u,l,h]of[[1.9,.2,.035],[-1.75,.29,.022]])B.dark.box(sub(q,0,0,.012).multiply(new M4().makeRotationZ(u)),0,-.04,0,h,l+.04,.004,[.02,.03,.1])}
   win(f,.08,4.15,0,0,.72,.42);{const q=sub(f,.02,0,0);B.wood.box(q,0,0,.02,.92,1.76,.05,[.42,.17,.11]);for(let i=1;i<5;i++)B.dark.box(q,-.46+i*.184,.02,.048,.008,1.72,.004,DARK);for(let i=0;i<7;i++)F.box(sub(q,(i-3)*.19,1.76,.04).multiply(new M4().makeRotationZ(-(i-3)*.06)),0,0,0,.18,.34,.06,[.95,.92,.86]);B.trim.box(q,0,-.25,.2,1.3,.25,.5,[.66,.62,.54])}
   B.iron.box(f,-1.05,.55,.03,.6,.46,.04,[.2,.12,.08]);for(const e of[-1.72,1.55])B.dark.box(f,e,.2,.07,.035,13.1,.035,[.2,.17,.14]);
   // low pyramid of pale tiles
   const top=17.65;B.roof.box(c,0,top,0,4.1,.14,4.1,[.95,.45,.35]);const py=new T.ConeGeometry(2.92,1.35,4,1);py.rotateY(Math.PI/4);B.roof.geo(py,sub(c,0,top+.8,0),[1.75,2.45,2.6],6,1.4);B.iron.box(c,0,top+1.4,0,.05,1.15,.05,[.1,.1,.1]);B.iron.box(c,0,top+2.15,0,.5,.05,.05,[.1,.1,.1]);
   const p=wpos(c,0,0,0);block(p.x,p.z,a,1.9,1.9)}
  // the stone rooms that step down behind it: two narrow gables with blind arches, then lean-tos
  {const lean=(b,x0,x1,z0,z1,hb,hf,c,rc=TILE)=>{const q=sub(m,(x0+x1)/2,0,(z0+z1)/2),w=x1-x0,d=z1-z0;// z0 is the outer, lower edge
     for(const[A,l,o]of[[Math.PI,w,d/2],[0,w,d/2]])wallQuad(b,sub(q,0,0,0,A),-l/2,l/2,o,A?hf:hb,c,0);flat3(b,sub(q,w/2,0,0,Math.PI/2),[[-d/2,-6],[d/2,-6],[d/2,hf],[-d/2,hb]],mul(c,.7),c,4);flat3(b,sub(q,-w/2,0,0,-Math.PI/2),[[-d/2,-6],[d/2,-6],[d/2,hb],[-d/2,hf]],mul(c,.7),c,4);
     const k=(hb-hf)/d;B.roof.quad(q,[w/2+.15,hf+.06-k*.25,-d/2-.25],[-w/2-.15,hf+.06-k*.25,-d/2-.25],[-w/2-.15,hb+.06,d/2],[w/2+.15,hb+.06,d/2],mul(rc,.85),rc);{const X=w/2+.15,l=hf+.06-k*.25,zl=-d/2-.25,u=hb+.06,zu=d/2;B.wood.quad(q,[-X,l-.12,zl],[X,l-.12,zl],[X,u-.12,zu],[-X,u-.12,zu],[.3,.26,.22]);B.terra.quad(q,[-X,u-.12,zu],[X,u-.12,zu],[X,u,zu],[-X,u,zu],[.42,.28,.19]);B.terra.quad(q,[X,u-.12,zu],[X,l-.12,zl],[X,l,zl],[X,u,zu],[.42,.28,.19]);B.terra.quad(q,[-X,l-.12,zl],[-X,u-.12,zu],[-X,u,zu],[-X,l,zl],[.42,.28,.19])}B.terra.quad(q,[w/2+.15,hf-.06-k*.25,-d/2-.25],[-w/2-.15,hf-.06-k*.25,-d/2-.25],[-w/2-.15,hf+.06-k*.25,-d/2-.25],[w/2+.15,hf+.06-k*.25,-d/2-.25],[.42,.28,.19]);const p=wpos(q,0,0,0);block(p.x,p.z,a,w/2,d/2);return q};
   const gb=(x0,x1,z0,z1,h,ri,c)=>{const q=sub(m,(x0+x1)/2,0,(z0+z1)/2),w=x1-x0,d=z1-z0;shell(F,q,w,d,h,c);const e=sub(q,0,0,0,Math.PI/2);gable(F,e,d,w,h,ri,c);roof(e,d,w,h,ri,TILE,.18);const k=sub(q,0,0,-d/2,Math.PI);B.dark.geo(new T.ShapeGeometry(archShape(.5,.95),12),sub(k,0,h-.95,.02),[.2,.17,.13]);B.wood.box(k,0,-1.7,.03,.75,1.7,.05,[.36,.2,.13]);const p=wpos(q,0,0,0);block(p.x,p.z,a,w/2,d/2)};
   gb(5.1,7.6,-11,-3,5.9,1,[.98,.9,.76]);gb(7.6,10.1,-10.2,-2.4,5.2,1,[1.02,.93,.78]);
   const A=lean(F,-3.6,5.1,-12.6,-9,4.5,3.3,[.86,.79,.67]);win(A,-1.8,1.2,-1.8,Math.PI,.8,1.1);const D=lean(F,.6,8.8,-15.6,-12.4,1.9,1.1,[.92,.84,.7]);win(D,2,-.3,-1.6,Math.PI,.6,.7);const E=lean(F,2.6,5,-13.6,-12.3,3,2.6,[.98,.9,.76]);B.trim.box(E,-1.45,0,-.3,.34,3.4,.34,[.9,.86,.76]);
   {const q=lean(F,-7.4,-3.5,-8,4.8,4.4,3.2,[.9,.84,.72])}
   {const q=sub(m,6.9,0,1.2);shell(F,q,3.6,8.4,4.6,[.95,.88,.75]);const e=sub(q,0,0,0,Math.PI/2);gable(F,e,8.4,3.6,4.6,.8,[.95,.88,.75]);roof(e,8.4,3.6,4.6,.8,TILE,.2);const p=wpos(q,0,0,0);block(p.x,p.z,a,1.8,4.2)}
   {const q=sub(m,8,0,-1);B.lime.box(q,0,0,0,1.1,7.9,1,[.9,.85,.74]);B.trim.box(q,0,7.9,0,1.3,.12,1.2,OC)}
   {const p=wpos(m,cx,0,0);block(p.x,p.z,a,w/2,9)}}
  for(const[lx,ly]of[[3.1,3.9],[-6.6,3.3]]){const p=wpos(m,lx,ly,9.12);lamps.push({x:p.x,y:p.y,z:p.z,a})}
  // the old font, brought out to the level part of the square: eight cut faces, each with its own stone, on a plinth set into the paving
  const f=wpos(m,-6.6,0,12.6);f.x-=3;f.z+=3;const fy=height(f.x,f.z+6),q8=place(f.x,fy,f.z,Math.PI/8),FP=[[.74,-.5],[.74,.1],[.6,.13],[.6,.24],[.4,.34],[.25,.42],[.22,.5],[.22,.76],[.3,.84],[.5,.94],[.66,1.04],[.68,1.1],[.68,1.28],[.65,1.31],[.55,1.31],[.52,1.27],[.44,1.12],[.02,1.07]];
  for(let k=0;k<FP.length-1;k++)for(let i=0;i<8;i++){const[r0,y0]=FP[k],[r1,y1]=FP[k+1],P=(r,y,j)=>[Math.sin(j*Math.PI/4)*r,y,Math.cos(j*Math.PI/4)*r],hue=.96+.07*((i*5+k*3)%4)/3,dk=k>14?.72:k<2?.8:k>3&&k<8?.9:1,C=[1.02,.96,.85].map(v=>v*hue*dk);B.trim.quad(q8,P(r0,y0,i),P(r0,y0,i+1),P(r1,y1,i+1),P(r1,y1,i),C,C,i*1.37+k*.61,k*.83)}
  block(f.x,f.z,0,.6,.6);Object.assign(SIGHT.font,{x:f.x,z:f.z,y:fy,r:3.4});dice=kept;R();R()}
/* ---------- walls, towers and the gate ---------- */
const drum=(x,z,r,h,c)=>{const y=height(x,z);const g=new T.CylinderGeometry(r,r*1.12,h+5,30,1,true);B.slate.geo(g,place(x,y+h/2-2.5,z),c,r*6.6,h+5,p=>p.y>0?1:.75);B.trim.geo(new T.CylinderGeometry(r+.22,r+.12,.45,30,1),place(x,y+h-1,z),[.88,.81,.69],r*6,.4);const f=new T.CylinderGeometry(r+.05,r+.05,1.4,30,1);B.slate.geo(f,place(x,y+h+.2,z),c,r*6.6,1.4);block(x,z,0,r*.95,r*.95)};
{ const p=PATH[GATE],nx=-p.tz,nz=p.tx,a=Math.atan2(-p.tx,-p.tz),y=p.y,m=place(p.x,y,p.z,a),t=[1,.95,.86];
  const s=new T.Shape();s.moveTo(-5,-4);s.lineTo(5,-4);s.lineTo(5,8);s.lineTo(-5,8);s.lineTo(-5,-4);const h=new T.Path();h.moveTo(-1.8,-3.5);h.lineTo(-1.8,3);h.absarc(0,3,1.8,Math.PI,0,true);h.lineTo(1.8,-3.5);h.lineTo(-1.8,-3.5);s.holes.push(h);
  const g=new T.ExtrudeGeometry(s,{depth:2.4,bevelEnabled:false,curveSegments:16});B.gold.geo(g,sub(m,0,0,-1.2),t,1,1,p=>p.y<.8?.65:1);
  for(const f of[0,Math.PI]){const q=sub(m,0,0,0,f);for(let i=0;i<13;i++){const e=(i+.5)/13*Math.PI;const bx=new T.BoxGeometry(.55,.5,.22);B.trim.geo(bx,q.clone().multiply(new M4().makeTranslation(Math.cos(e)*2.06,3+Math.sin(e)*2.06,1.24)).multiply(new M4().makeRotationZ(e)),mul([.95,.88,.75],.94+.1*(i%2)),.5,.5)}
    B.trim.box(q,0,5.8,1.25,1,1.2,.12,[1,.94,.82]);B.trim.box(q,0,7.7,1.2,10.2,.3,.3,[.92,.85,.73])}
  for(let i=0;i<7;i++)B.gold.box(m,(i-3)*1.45,8,0,.8,.85,2.4,t);
  for(const e of[-1,1]){block(p.x+nx*e*3.45,p.z+nz*e*3.45,a,1.6,1.2);drum(p.x+nx*e*6.7,p.z+nz*e*6.7,2.7,9.4,t);const w=wpos(m,e*2.7,3,1.35);lamps.push({x:w.x,y:w.y,z:w.z,a});const v=wpos(m,e*2.7,3,-1.35);lamps.push({x:v.x,y:v.y,z:v.z,a:a+Math.PI})}
  // curtain walls curling away around the hill
  const g0=Math.atan2(-p.z,-p.x)*180/Math.PI;
  for(const dir of[-1,1]){const e=[1,-1].map(k=>({k,x:p.x+nx*k*8.6,z:p.z+nz*k*8.6})).sort((A,Bb)=>dir*(Math.atan2(-Bb.z,-Bb.x)-Math.atan2(-A.z,-A.x)))[0];
    let X=e.x,Z=e.z;const end=dir<0?-52:80;for(let d=g0+dir*8;dir*(end-d)>0;d+=dir*2.7){const[xx,zz]=polar(d,80+(d>40?(d-40)*.0:0));if(pathDist(xx,zz)<4){X=xx;Z=zz;continue}
      const l=Math.hypot(xx-X,zz-Z);if(l>9){X=xx;Z=zz;continue}const mx=(X+xx)/2,mz=(Z+zz)/2,an=Math.atan2(-(zz-Z),xx-X),ruin=Math.min(1,Math.abs(end-d)/22),hh=(3.9+vn(d*.5,3)*1.5)*(.35+.65*ruin),yy=Math.min(height(X,Z),height(xx,zz));
      B.slate.box(place(mx,yy-3,mz,an),0,0,0,l+.25,hh+3,1.5,mul(t,.88+vn(d,9)*.2));B.trim.box(place(mx,yy+hh,mz,an),0,0,0,l+.25,.14,1.75,[.8,.75,.64]);block(mx,mz,an,l/2,.75);X=xx;Z=zz}}
  for(const d of[-38,52])drum(...polar(d,80),2.9,8.5+R(),mul(t,.94)) }
/* ---------- the little chapel of 1060 ---------- */
{ const s=STOPS[1],x=s.x+10.5,z=s.z-7,a=Math.atan2(s.x-x,s.z-z),y=height(s.x+6.5,s.z-4.4)+.35,m=place(x,y,z,a),t=[.96,.93,.86];
  shell(B.rubble,m,5.4,7.6,4,t);const g=sub(m,0,0,0,Math.PI/2);gable(B.rubble,g,7.6,5.4,4,1.6,t);roof(g,7.6,5.4,4,1.6,RT[1],.3);door(m,0,.05,3.8,0,1.2,2.4,0,true);win(m,0,3.3,3.8,0,.4,.7,{lit:1});
  B.rubble.box(m,0,5.4,3.5,1.3,1.5,.5,t);B.dark.geo(new T.ShapeGeometry(archShape(.6,.95),10),sub(m,0,5.7,3.76),DARK);B.iron.box(m,0,6.9,3.5,.05,.8,.05,[.04,.04,.04]);B.iron.box(m,0,7.35,3.5,.4,.05,.05,[.04,.04,.04]);
  const ap=new T.CylinderGeometry(2,2,6.5,18,1,true,Math.PI/2,Math.PI);B.rubble.geo(ap,sub(m,0,.1,-3.8),t,6.3,6.5);const co=new T.ConeGeometry(2.3,1.1,18,1,true,Math.PI/2,Math.PI);B.roof.geo(co,sub(m,0,3.8,-3.8),RT[1],6,1.2);block(x,z,a,2.7,4.4);
  const f=wpos(m,0,.7,3.9);flames.push({x:f.x,y:f.y,z:f.z,s:1.5});nook.chapel=m }
/* ---------- the bridge over the Sauro ---------- */
{ const s=new T.Shape(),q=14,y=v=>1.15+1.5*(1-(v/13)**2);s.moveTo(-q,-5);s.lineTo(-q,.9);for(let i=0;i<=26;i++){const v=-13+i;s.lineTo(v,y(v))}s.lineTo(q,.9);s.lineTo(q,-5);s.lineTo(4.6,-5);s.lineTo(4.6,-2);s.absellipse(0,-2,4.6,3.6,0,Math.PI,false);s.lineTo(-4.6,-5);s.lineTo(-q,-5);
  const g=new T.ExtrudeGeometry(s,{depth:4.4,bevelEnabled:false,curveSegments:24});const m=place(2.2,0,184,-Math.PI/2);B.gold.geo(g,m.clone().multiply(new M4().makeTranslation(0,0,0)),[.92,.88,.8],1,1,p=>p.y<-1?.55:.95);
  for(const e of[-1,1])for(let i=0;i<13;i++){const v=-12+i*2,m2=new M4().makeTranslation(e*2.32,y(v)-.25,184+v).multiply(new M4().makeRotationX(Math.atan(3*v/169)));B.rubble.box(m2,0,0,0,.42,1,2.03,mul([.98,.94,.86],.93+R()*.12));B.trim.box(m2,0,1,0,.52,.13,2.03,[.88,.82,.72])}
  block(2.5,184,0,.3,13);block(-2.5,184,0,.3,13)}
/* ---------- houses ---------- */
const spots=[];const near=(x,z,r)=>spots.some(s=>Math.hypot(s[0]-x,s[1]-z)<r+s[2]);
const keep=[[SIGHT.slide.x,SIGHT.slide.z,8],...['quarry','aia','camp','tavern'].map(k=>[SIGHT[k].x,SIGHT[k].z,7]),[5,-5,17],[-13,-3,8],[23,-3,9],[-42,-8.5,11],[-39,-1,6],[-50,-19,8],[-14,-26,7],[1,23,20]];keep.forEach(k=>spots.push(k));
const tooNear=(x,z,w,d,a,g)=>{const c=Math.cos(a),s=Math.sin(a);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(pathDist(x+c*w/2*i+s*d/2*j,z-s*w/2*i+c*d/2*j)<g)return true;return false};
/* ---------- the houses on the cliff edge, one by one after the photograph from the east ---------- */
{ const kept=dice;dice=rng(9);
  const WH=[1.75,1.72,1.62],PALE=[1.32,1.24,1.1],GREY=[1.06,1,.93],PINK=[1.5,.86,.78],BLU=[.98,1.02,1.04],TAN=[1,.92,.78],BRN=[.74,.66,.55],STN=[.88,.82,.72];
  const RED=[1,.78,.7],TER=[1.12,1.35,1.15],OLD=[.66,.98,1],DUL=[.72,.72,.72];
  const poly=(b,q,pts,c,top)=>{const n=new V(0,0,1).transformDirection(q),k=b.p.length/3;pts.forEach(p=>{const u=clamp((p[1]+.3)/1.3);b.vert(wpos(q,p[0],p[1],0),n,p[0]+top,p[1],mul(c,.6+.4*u))});for(let i=1;i<pts.length-1;i++)b.i.push(k,k+i,k+i+1)};
  const dish=(m,x,y,z)=>{B.cloth.geo(new T.SphereGeometry(.42,14,6,0,6.283,0,.75).rotateX(Math.PI/2+.5),sub(m,x,y,z-.28,.5),[.95,.95,.93]);B.iron.box(m,x,y-.35,z+.02,.05,.4,.05,[.4,.4,.4])};
  const rail=(m,x,y,z,w,dp=.75)=>{B.trim.box(m,x,y-.14,z+dp/2,w,.14,dp,[1.1,1.05,.95]);const c=[.07,.065,.06],n=Math.round(w/.16);for(let i=0;i<=n;i++)B.iron.box(m,x-w/2+.03+i*(w-.06)/n,y,z+dp-.04,.02,.92,.02,c);for(const e of[-1,1])for(let i=0;i<4;i++)B.iron.box(m,x+e*(w/2-.03),y,z+.08+i*.17,.02,.92,.02,c);B.iron.box(m,x,y+.92,z+dp-.04,w,.04,.04,c);for(const e of[-1,1])B.iron.box(m,x+e*(w/2-.03),y+.92,z+dp/2,.04,.04,dp-.06,c)};
  // faces run front, right, back, left; windows are [face, across, up, width, height, kind]
  const cot=(o)=>{const{x,z,y,w,d,h,a=0,rise=1.1,rt=RED,f}=o,m=place(x,y,z,a),F=f.length===1?[f[0],f[0],f[0],f[0]]:f,L=[w,d,w,d],D=[d,w,d,w],q=[0,1,2,3].map(i=>sub(m,0,0,0,i*Math.PI/2));
    for(let i=0;i<4;i++){const[b,c]=F[i],l=L[i]/2,s=sub(q[i],0,0,D[i]/2),k=o.roof||'e';let p=[[-l,-6],[l,-6],[l,h],[-l,h]];
      if(k==='e'&&i%2)p=[[-l,-6],[l,-6],[l,h],[0,h+rise],[-l,h]];if(k==='g'&&!(i%2))p=[[-l,-6],[l,-6],[l,h],[0,h+rise],[-l,h]];
      if(k==='m')p=i===2?[[-l,-6],[l,-6],[l,h+rise],[-l,h+rise]]:i===1?[[-l,-6],[l,-6],[l,h+rise],[-l,h]]:i===3?[[-l,-6],[l,-6],[l,h],[-l,h+rise]]:p;poly(b,s,p,c,i*5.3)}
    if(!o.roof||o.roof==='e')roof(m,w,d,h,rise,rt,.22);else if(o.roof==='g')roof(q[1],d,w,h,rise,rt,.22);
    else if(o.roof==='m'){const X=w/2+.18,k=rise/d,Z=d/2;B.roof.quad(m,[-X,h-.3*k+.12,Z+.3],[X,h-.3*k+.12,Z+.3],[X,h+rise+.12,-Z],[-X,h+rise+.12,-Z],mul(rt,.82),rt,R()*3);B.terra.quad(m,[-X,h-.3*k,Z+.3],[X,h-.3*k,Z+.3],[X,h-.3*k+.12,Z+.3],[-X,h-.3*k+.12,Z+.3],[.4,.26,.18]);B.wood.quad(m,[X,h-.3*k,Z+.3],[-X,h-.3*k,Z+.3],[-X,h+rise,-Z],[X,h+rise,-Z],[.3,.26,.22]);
      B.terra.quad(m,[X,h-.3*k,Z+.3],[X,h+rise,-Z],[X,h+rise+.12,-Z],[X,h-.3*k+.12,Z+.3],[.44,.29,.2]);B.terra.quad(m,[-X,h+rise,-Z],[-X,h-.3*k,Z+.3],[-X,h-.3*k+.12,Z+.3],[-X,h+rise+.12,-Z],[.44,.29,.2])}
    else B.roof.box(m,0,h,0,w+.24,.14,d+.24,rt);
    for(const[i,u,v,ww,hh,k]of o.win||[]){const s=sub(q[i],0,0,D[i]/2);win(s,u,v,0,0,ww,hh,k==='s'?{shut:1,col:o.col||[.2,.17,.14]}:{lit:R()<.6});if(k==='b')rail(s,u,v,.02,ww+.9);if(k==='a')B.trim.geo(new T.TorusGeometry(ww/2+.08,.09,6,16,Math.PI),sub(s,u,v+hh,.03),[1.1,1,.85])}
    for(const[i,u,ww,hh,c]of o.doors||[])door(q[i],u,.05,D[i]/2,0,ww,hh,c||[.36,.24,.16]);
    for(const[u,v,s=.55]of o.chim||[]){const t=h+(o.roof==='f'?.1:rise*(o.roof==='m'?.5-v/d:1-Math.abs(o.roof==='g'?u/w:v/d)*2));(o.cm||B.lime).box(m,u,t-.7,v,s,1.5,s,o.cc||PALE);B.roof.box(m,u,t+.85,v,s+.18,.08,s+.18,OLD)}
    for(const[u,v,t]of o.dish||[])dish(m,u,v,d/2+t);for(const[u,v]of o.mast||[]){B.iron.box(m,u,h,v,.035,rise+1.9,.035,[.3,.3,.3]);for(let i=0;i<4;i++)B.iron.box(m,u,h+rise+1.2+i*.2,v,.7-i*.12,.02,.02,[.4,.4,.4])}
    block(x,z,a,w/2,d/2);sites.push({x,z,c:Math.cos(a),s:Math.sin(a),hw:w/2,hd:d/2,y:y-.02});spots.push([x,z,Math.max(w,d)*.52]);return m};
  const wall=(x0,x1,z,y,h,b=B.rubble,c=STN,t=.5,a=0)=>{const m=place((x0+x1)/2,y-h,z,a),w=x1-x0;b.quad(m,[-w/2,-4,t/2],[w/2,-4,t/2],[w/2,h,t/2],[-w/2,h,t/2],mul(c,.65),c);b.quad(m,[w/2,-4,-t/2],[-w/2,-4,-t/2],[-w/2,h,-t/2],[w/2,h,-t/2],mul(c,.7),c);for(const e of[-1,1])b.box(m,e*(w/2-.02),-4,0,.06,h+4,t,c);b.box(m,0,h,0,w,.12,t+.08,mul(c,1.1));block((x0+x1)/2,z,a,w/2,t/2);sites.push({x:(x0+x1)/2,z:z-t/2-2.3,c:1,s:0,hw:Math.max(.3,w/2-.2),hd:.8,y:y-.25})};
  const L=B.lime,S=B.slate,F=B.fine,U=B.rubble,H=B.plaster;

  // beside the church: a weathered front with its boxed-out room, and the plain tan house behind it
  {const y=44.9,m=cot({x:-26.9,z:4.6,y,w:6.8,d:5.2,h:4.3,roof:'m',rise:1.3,rt:OLD,f:[[L,PALE],[L,GREY],[H,STN],[L,WH]],win:[[0,-2.2,1.7,.7,1.2,'o'],[0,2.6,1.4,.75,1.9,'s'],[3,0,1.8,.8,1.2,'o']],chim:[[-.6,-1.2,.7]],cc:[.3,.29,.28]});
   L.box(m,.7,1.15,3.15,2.3,2.1,1.1,[1.6,1.22,1.08]);B.roof.box(m,.7,3.25,3.15,2.5,.1,1.25,TER);for(const e of[.25,1.15])win(m,e,1.95,3.7,0,.5,.6,{});for(const e of[-3,-1,1,3])B.wood.box(m,e,-1.9,3.35,.12,2.1,.12,[.3,.24,.2]);B.wood.box(m,0,.12,3.05,6.7,.12,1,[.36,.28,.22]);B.dark.box(m,0,-1.8,2.62,6.4,1.8,.03,DARK);wall(-31,-23,8.2,43.2,2.2);
   cot({x:-25.8,z:-2.2,y,w:8,d:5,h:6.6,roof:'f',rt:DUL,f:[[F,TAN]],win:[[0,1.5,5.2,.7,.9,'s'],[2,-2,1.2,.8,1.2,'o'],[2,1.5,4,.8,1.2,'o']],doors:[[2,.3,1.1,2.2]]})}
  // the terrace row, left to right
  const z=46.6;
  cot({x:-14.2,z:z-.2,y:41.2,w:5.6,d:6.2,h:4.1,roof:'m',rise:1.7,rt:RED,f:[[H,[.82,.76,.7]],[H,STN],[F,TAN],[F,TAN]],win:[[0,-1.1,1.6,.95,1,'s'],[0,1.4,1.5,.95,1,'s'],[2,0,1.2,.8,1.2,'o']],doors:[[2,1.6,1,2.1]],mast:[[1.4,-1]],cc:[.5,.46,.42],cm:B.slate});
  wall(-16.6,-11.8,z+5.6,41,2.9,U,[.8,.74,.62]);wall(-11.95,-11.35,z+4.4,41,3,U,[.95,.86,.7],2.6);
  {const w=4.4,m=cot({x:-9.2,z,y:38.6,w,d:6.4,h:6.5,roof:'m',rise:1.9,rt:[1.12,.68,.6],f:[[F,[.72,.68,.62]],[S,BRN],[F,TAN],[F,TAN]],win:[[0,.55,1.6,1.05,1.05,'s'],[2,0,3.6,.8,1.2,'o']],col:[.85,.84,.8],doors:[[2,1.2,1,2.1]],chim:[[.7,-2,.9]],cm:B.slate,cc:[.4,.38,.36],mast:[[1.7,-2.6]],dish:[[0,8.2,-3.4]]});
   L.box(m,0,3.55,3.2,w+.02,2.85,.12,WH);for(const e of[-1.1,.75])win(m,e,3.75,3.28,0,.75,2.05,{lit:1});rail(m,-.1,3.62,3.24,4,.95);B.lime.box(m,-w/2-.05,3.2,3.35,.1,3.3,.1,[1.5,1.5,1.45])}
  cot({x:-5.4,z:z-.1,y:38.4,w:3.2,d:6.4,h:7.9,roof:'m',rise:.9,rt:OLD,f:[[S,BRN],[S,BRN],[S,STN],[F,TAN]],win:[[0,.1,6,.6,1.35,'s'],[0,.2,3.9,.6,1.1,'o'],[2,0,4,.8,1.2,'o']],doors:[[0,.1,.95,2.1,[.2,.15,.12]],[2,.6,1,2.1]],chim:[[-.5,-2,1.1]],cm:B.slate,cc:[.3,.29,.28],dish:[[-1.1,4.4,.25]]});
  wall(-11.3,-3.9,z+5.9,38.5,2.4,U,[.7,.66,.58]);
  cot({x:-1.6,z:z-1.2,y:40.2,w:4.3,d:6.6,h:7.7,roof:'e',rise:1.25,rt:[1.12,.68,.6],f:[[L,[1.5,1.32,1.24]],[L,GREY],[L,PALE],[L,WH]],win:[[0,.7,5.4,.65,1.45,'s'],[0,-1,2.5,.45,1,'o'],[0,.75,2.2,.55,1.5,'s'],[2,-.9,5,.8,1.3,'o'],[2,.9,2.4,.8,1.3,'o']],doors:[[2,-1,1.05,2.2]]});
  {const m=cot({x:2.1,z:z+4.4,y:36.9,w:4.4,d:5,h:3.7,roof:'g',rise:1.15,rt:RED,f:[[S,STN],[S,STN],[S,STN],[L,WH]],win:[[0,-1.2,1.9,.6,.85,'s'],[0,1.15,.7,.7,2,'s'],[3,.3,1.3,1,1.3,'o']],chim:[[-1.1,.8,.4]],cc:WH});B.lime.box(m,-2.35,3.35,0,.12,.2,5.1,[1.6,1.6,1.55])}
  cot({x:2,z:z-1.8,y:39.8,w:2.9,d:5.8,h:5.2,roof:'m',rise:1,rt:[.9,.72,.68],f:[[L,BLU],[L,GREY],[H,STN],[L,PALE]],win:[[0,-.6,2.3,.5,1.3,'o'],[0,.7,2.2,.5,.9,'s'],[2,0,2.6,.8,1.2,'o']]});
  cot({x:6.3,z:z-3.6,y:41.2,w:5.6,d:5.2,h:4.9,roof:'g',rise:1.5,rt:TER,f:[[S,BRN],[S,STN],[F,TAN],[S,BRN]],win:[[0,1.2,3.1,.55,.8,'s'],[2,-1.3,1.2,.8,1.2,'o'],[2,1.4,3.2,.8,1.2,'o']],doors:[[2,.2,1.05,2.2]],chim:[[-1.9,1,.4],[1.9,-1,.4]],mast:[[2,-1.4]]});
  cot({x:8.4,z:z+2.6,y:37.6,w:6.6,d:5.4,h:3.1,roof:'m',rise:1.5,rt:OLD,f:[[S,[.8,.74,.65]],[S,STN],[S,STN],[L,PALE]],win:[[0,-1.9,1.2,.5,.8,'s']],doors:[[0,.9,.95,2.1,[.16,.12,.1]]]});
  cot({x:12.9,z:z-1.8,y:39.8,w:4.8,d:5.8,h:4.6,roof:'m',rise:1.4,rt:[1.12,.68,.6],f:[[L,[1.1,1.03,1]],[H,STN],[F,TAN],[F,TAN]],win:[[0,.5,2,.9,1.2,'s'],[0,-1.5,2.2,.5,1,'o'],[2,1,2.3,.8,1.2,'o']],doors:[[2,-1,1.05,2.2]],dish:[[-.6,3,.2]],mast:[[-1.7,-1.6]]});
  {const m=cot({x:16.8,z:z-.9,y:38.8,w:2.9,d:5,h:4.5,roof:'m',rise:.8,rt:RED,f:[[F,[.94,.88,.76]],[F,TAN],[F,TAN],[F,TAN]],chim:[[.7,-1.2,.42]],cc:PALE});B.dark.geo(new T.ShapeGeometry(archShape(1.6,2.6),14),sub(m,.1,-1.2,2.53),DARK)}
  // the roofless vaults at the end of the row
  {const m=place(21,38,z-.6,0),c=[.72,.67,.57];for(const[u,w,h]of[[-2,.7,4.4],[.1,.8,4.9],[2.3,.7,3.6]])S.box(m,u,-5,1.9,w,h+5,.8,c);S.box(m,-1,3.1,1.9,1.6,1.5,.8,c);S.box(m,1.2,2.9,1.9,1.6,1.2,.8,c);for(const u of[-.95,1.2])S.geo(new T.TorusGeometry(.72,.22,5,12,Math.PI),sub(m,u,2.45,2.25),mul(c,1.1));S.box(m,-2.1,-5,-.6,.6,8.6,4.6,c);S.box(m,2.3,-5,-.6,.6,8,4.2,c);S.box(m,0,-5,-2.7,4.6,9.4,.6,c);B.dark.box(m,0,-.5,-2.3,4,3.4,.03,DARK);block(21,z-1,0,2.7,2.8);spots.push([21,z-1,3])}
  // south of the church, stepping down: white, white, pink, brown
  cot({x:-55.6,z:3.6,y:38.7,w:4.6,d:4.8,h:4,roof:'g',rise:1,rt:OLD,a:.06,f:[[F,TAN],[F,TAN],[H,STN],[L,WH]],win:[[0,-.4,2.4,.55,.9,'s'],[3,.4,1.7,.8,1.3,'s'],[2,0,1.6,.8,1.2,'o']]});
  cot({x:-61.2,z:4.4,y:38.5,w:4.4,d:6.8,h:7.4,roof:'e',rise:1.35,rt:OLD,f:[[L,[1.3,1.24,1.18]],[L,GREY],[L,PALE],[L,[1.85,1.72,1.56]]],win:[[0,-.2,4,.75,2.1,'b'],[0,-.4,1.1,.5,1.3,'s'],[0,.9,.9,.5,1.4,'s'],[2,.4,4.4,.8,1.3,'o']],doors:[[2,-.9,1.05,2.2]]});
  cot({x:-67.6,z:6.6,y:37.2,w:4.6,d:5.6,h:5.2,roof:'e',rise:1.1,rt:TER,f:[[L,[1.45,1.4,1.34]],[L,GREY],[L,PALE],[L,WH]],win:[[0,.9,1.6,.7,1,'s'],[3,.4,2.5,.8,2.1,'b'],[3,-1.4,3,.5,.8,'o']],chim:[[-1,1.6,.45]],cc:[.4,.36,.33]});
  cot({x:-61,z:12.2,y:33.4,w:4,d:5,h:5.2,roof:'e',rise:1.1,rt:OLD,f:[[S,BRN],[S,BRN],[S,STN],[F,TAN]],win:[[0,.8,2.6,.6,1,'s']]});
  cot({x:-66.6,z:13.6,y:31.6,w:4.6,d:7.6,h:5.6,roof:'g',rise:1.25,rt:OLD,f:[[L,[1.15,.68,.62]],[L,PINK],[L,PINK],[L,[1.62,.94,.86]]],win:[[0,-1.1,2.6,.55,1,'s'],[0,.9,1.6,.65,2,'s'],[3,-1.6,3.2,.65,.9,'s'],[3,.6,3,.65,.9,'s']],chim:[[-1.7,2.2,.45]],cc:PALE});
  cot({x:-67.4,z:21,y:28.4,w:6.2,d:5.6,h:4.4,roof:'g',rise:1.2,rt:OLD,f:[[S,[.68,.62,.52]],[S,STN],[S,STN],[F,TAN]],win:[[0,.9,1.5,.7,1.6,'s'],[3,-1.3,1.9,.65,1.2,'a'],[3,1.2,1.9,.65,1.2,'a']]});
  // garden walls holding the slope below the church
  wall(-58,-50.6,9.4,38.5,3.2,F,[.96,.92,.82],.7);wall(-58.4,-50.8,14.6,33.8,3.4,F,[.92,.88,.78],.7);B.dark.box(place(-53.6,31.9,14.97,0),0,0,0,.6,.7,.05,DARK);wall(-56.2,-51.6,18.4,29.6,2.6,U,[.62,.58,.5],.7);
  dice=kept }
// first the lanes, shoulder to shoulder along the path
const lane=(s0,s1,sides,o={})=>{for(const e of sides){let s=s0;while(s<s1){const w=5.5+R()*3.2,d=5.5+R()*1.6,p=at(s+w/2),nx=-p.tz*e,nz=p.tx*e,off=(o.gap||3.5)+d/2+R()*.5,x=p.x+nx*off,z=p.z+nz*off,a=Math.atan2(-nx,-nz);
  if(!near(x,z,d*.42)&&!tooNear(x,z,w,d,a,2.9)&&!rough(x,z,w,d,a)&&!STOPS.some(q=>q!==STOPS[7]&&Math.hypot(q.x-x,q.z-z)<(q===STOPS[3]||q===STOPS[4]?15:9.5))){house(x,z,a,w,d,5.6+R()*3,o);spots.push([x,z,Math.min(w,d)*.5]);s+=w+.05+(R()<.25?1.8:0)}else s+=1.6}}};
lane(GATE+10,STOPS[4].s-7,[1,-1]);lane(STOPS[7].s-24,STOPS[7].s+15,[1,-1],{dark:true,lamp:false,gap:3.7});lane(STOPS[7].s+15,STOPS[8].s-16,[1,-1]);
// then the rings below the castle
for(const r of[37,46,55,64,72])for(let a=-94;a<270;a+=430/r*(.9+R()*.25)){if(a>78&&a<186)continue;const j=r+(R()-.5)*3,[x,z]=polar(a+R()*2,j),w=6+R()*3.4,d=5.6+R()*1.8,f=Math.atan2(x,z)+(R()-.5)*.25;
  if(x<-20&&x>-68&&z>-2&&z<60||z>47&&x>-62&&x<62)continue;// below the row there is only rock and scrub
  if((a>246&&r<60)||(a<-78&&r<60)||(a>-88&&a<86&&r>71)||(a>195&&a<236&&r>69))continue;if(near(x,z,d*.62)||tooNear(x,z,w,d,f,3.4)||rough(x,z,w,d,f)||STOPS.some(q=>Math.hypot(q.x-x,q.z-z)<16)||a>40&&r<46)continue;house(x,z,f,w,d,5.4+R()*3.2,{y:height(x+Math.sin(f)*2.5,z+Math.cos(f)*2.5)});spots.push([x,z,d*.5])}
{const q=nook.church,e=q.elements,P=(X,Z)=>({x:X*e[0]+Z*e[8]+e[12],z:X*e[2]+Z*e[10]+e[14],c:e[0],s:e[8],y:e[13]-.02});sites.push({...P(1.2,-1.5),hw:8.8,hd:11.5})}
level(sites);patch(SIGHT.font.x,SIGHT.font.z,SIGHT.font.y,3.2,6);for(const p of pots)if(p.big&&!p.bare&&p.y<900&&pathDist(p.x,p.z)<60)p.y=height(p.x,p.z);
// the house the landslide left leaning
{ const[x,z]=polar(219,96),m=place(x,height(x,z)-.8,z,.7).multiply(new M4().makeRotationZ(.13)).multiply(new M4().makeRotationX(-.08));const t=[.95,.92,.86];B.rubble.box(m,0,-2,-3,7,6.5,.55,t);B.rubble.box(m,-3.3,-2,0,.55,5.2,6,t);B.rubble.box(m,3.3,-2,-1.4,.55,4,3.2,t);win(m,0,2,-2.7,0,.9,1.2,{});B.wood.box(m.clone().multiply(new M4().makeRotationZ(-.5)),1,1,0,.25,.25,6,[.5,.45,.4]);block(x,z,.7,3.5,3.2)}
/* ---------- sandstone buttresses on the cliff ---------- */
{ const tint=[[.92,1.0,1.0],[.78,.86,.88],[1.1,1.14,1.06],[.66,.73,.76]];
  for(const[r0,hh,step]of[[83.6,15,2.3],[103.4,10,2.7]])for(let f=38;f<120;f+=step/r0*57.3*(.8+R()*.5)){const A=f*Math.PI/180;let r=r0;for(let i=0;i<6;i++)r+=r0-lip(Math.cos(A)*r,Math.sin(A)*r);const x=Math.cos(A)*r,z=Math.sin(A)*r,w=face(x,z);if(w<.35||vn(f*.16+r0,3)<.36||pathDist(x,z)<8||blocks.some(b=>Math.hypot(b.x-x,b.z-z)<Math.hypot(b.hw,b.hd)+1))continue;
    const top=height(x-Math.cos(A)*3,z-Math.sin(A)*3),bot=height(x+Math.cos(A)*3.4,z+Math.sin(A)*3.4),h=Math.max(2,(top-bot)*(.5+R()*.5));const g=new T.BoxGeometry(2.4+R()*R()*7,h+2,2.4+R()*2,6,Math.ceil(h*1.4),4),p=g.attributes.position,u=g.attributes.uv,k=R()*50,c=tint[R()*4|0];
    for(let i=0;i<p.count;i++){const X=p.getX(i),Yy=p.getY(i),Z=p.getZ(i),bed=(vn(k,Yy*1.15+k)-.5)*1.1,cr=(vn(X*1.1+k,Yy*.45)-.5)*1.5,t=sm01((Yy/(h+2)+.5-.8)/.2);u.setXY(i,(X+Z)*.2+k,Yy*.2);p.setXYZ(i,X*(1+bed*.16-t*.25)+(vn(Yy*.8,k+3)-.5),Yy+(vn(X+k,Z)-.5)*t*1.4,Z*(1-t*.3)+bed*.7+cr*.7)}g.computeVertexNormals();
    B.rock.geo(g,place(x,(top+bot)/2-.7,z,Math.atan2(Math.cos(A),Math.sin(A))+(R()-.5)*.5),c,1,1,q=>.7+.35*vn(q.y*.9+k,q.x*.3))}}
/* ---------- dry-stone walls on the outer edge of the path ---------- */
for(let s=62;s<590;s+=1.9){if((s>GATE-16&&s<STOPS[4].s+12)||s>STOPS[7].s-22||STOPS.some(q=>Math.abs(q.s-s)<8)||vn(s/17,4)<.36)continue;const p=at(s),o=nearest(p.x+p.tz*4,p.z-p.tx*4);const e=natural(p.x+p.tz*6,p.z-p.tx*6)<natural(p.x-p.tz*6,p.z+p.tx*6)?1:-1,x=p.x+p.tz*3.5*e,z=p.z-p.tx*3.5*e,y=height(x,z);
  if(blocks.some(b=>Math.hypot(b.x-x,b.z-z)<Math.min(b.hw,b.hd)+1))continue;const q=at(s+1),a=Math.atan2(-p.tz,p.tx),m=place(x,y-.5,z,a).multiply(new M4().makeRotationZ(Math.atan2(q.y-p.y,1)));const h=.75+vn(s/3,8)*.35;B.dry.box(m,0,0,0,2.05,h+.5,.55,mul([1,.96,.88],.9+R()*.2));B.dry.box(m,(R()-.5),h+.5,0,1.1,.12+R()*.1,.6,mul([1,.96,.88],.95+R()*.1));block(x,z,a,1,.3)}
/* ---------- the Roman estate ---------- */
const vec=a=>a.map(p=>new T.Vector2(...p)), STUC=[1,.95,.85], RED=[.60,.13,.085], OCH=[.86,.58,.24];
const column=(m,x,y,z,h,r=.24,red=true)=>{B.trim.box(m,x,y,z,r*3,.14,r*3,[.9,.85,.75]);B.trim.geo(new T.TorusGeometry(r*1.18,r*.24,8,22).rotateX(Math.PI/2),sub(m,x,y+.2,z),STUC);
  const k=red?h*.36:0,sh=(y0,y1,r0,r1,c)=>{const g=new T.CylinderGeometry(r1,r0,y1-y0,20,1,true);B.trim.geo(g,sub(m,x,y+(y0+y1)/2,z),c,1.4,(y1-y0)/3)};if(k)sh(.2,k,r,r*.97,RED);sh(k||.2,h-.3,r*.97,r*.84,STUC);
  B.trim.geo(new T.TorusGeometry(r*.9,.035,6,20).rotateX(Math.PI/2),sub(m,x,y+h-.42,z),STUC);B.trim.geo(new T.CylinderGeometry(r*1.35,r*.86,.17,20),sub(m,x,y+h-.22,z),STUC,1,.2);B.trim.box(m,x,y+h-.14,z,r*2.9,.14,r*2.9,STUC)};
const stucco=(m,w,d,h)=>{for(const[a,l,o]of[[0,w,d],[Math.PI/2,d,w],[Math.PI,w,d],[-Math.PI/2,d,w]]){const q=sub(m,0,0,0,a),A=-l/2,E=l/2,Z=o/2;B.trim.quad(q,[A,-2,Z],[E,-2,Z],[E,.25,Z],[A,.25,Z],[.32,.27,.22],[.4,.33,.26]);B.trim.quad(q,[A,.25,Z],[E,.25,Z],[E,1.45,Z],[A,1.45,Z],mul(RED,.78),RED,0,.25);B.trim.quad(q,[A,1.45,Z],[E,1.45,Z],[E,1.55,Z],[A,1.55,Z],OCH,OCH,0,1.45);B.trim.quad(q,[A,1.55,Z],[E,1.55,Z],[E,h,Z],[A,h,Z],STUC,mul(STUC,.95),0,1.55)}};
const lean=(m,w,z0,z1,y0,y1)=>{const X=w/2+.3;B.roof.quad(m,[-X,y1+.12,z1],[X,y1+.12,z1],[X,y0+.12,z0],[-X,y0+.12,z0],mul(RT[2],.85),RT[2]);B.terra.quad(m,[-X,y1,z1],[X,y1,z1],[X,y1+.12,z1],[-X,y1+.12,z1],[.5,.31,.2]);B.wood.quad(m,[X,y1,z1],[-X,y1,z1],[-X,y0,z0],[X,y0,z0],[.42,.34,.27]);for(const e of[-1,1]){const p=[[e*X,y1,z1],[e*X,y0,z0],[e*X,y0+.12,z0],[e*X,y1+.12,z1]];B.terra.quad(m,...(e>0?p:[p[1],p[0],p[3],p[2]]),[.46,.3,.2])}};
export const villa={}, fires=[];
{ const V0=VILLA,m=place(V0.x,V0.y,V0.z,V0.a);villa.m=m;const W=17,Dp=6.4,Hh=4.7;floors.push({...(p=>({x:p.x,z:p.z}))(wpos(m,0,0,9)),R:9.5},{...(p=>({x:p.x,z:p.z}))(wpos(m,9,0,5)),R:5});
  stucco(m,W,Dp,Hh);gable(B.trim,m,W,Dp,Hh,1.5,STUC);roof(m,W,Dp,Hh,1.5,RT[2],.45);block(V0.x,V0.z,V0.a,W/2,Dp/2);
  B.trim.box(m,0,-.5,5,W+.4,.58,3.7,[.86,.8,.7]);B.trim.box(m,0,-.5,7.1,W*.6,.3,.7,[.8,.74,.64]);lean(m,W,3.2,6.9,4.35,3.45);B.trim.box(m,0,3.1,6.55,W+.1,.34,.4,[1,.93,.8]);
  for(let i=0;i<7;i++){const x=(i-3)*2.68+(i-3?0:0);if(i===3)continue;column(m,x,.08,6.55,3.02);const p=wpos(m,x,0,6.55);block(p.x,p.z,V0.a,.32,.32)}for(const x of[-1.35,1.35]){column(m,x,.08,6.55,3.02);const p=wpos(m,x,0,6.55);block(p.x,p.z,V0.a,.32,.32)}
  // painted doorway and small high windows
  B.trim.box(m,0,.08,3.24,2.1,3,.16,OCH);B.wood.box(m,-.42,.08,3.34,.8,2.75,.06,[.5,.33,.22]);B.wood.box(m,.42,.08,3.34,.8,2.75,.06,[.46,.3,.2]);for(const e of[-1,1])for(let i=0;i<4;i++)B.iron.geo(new T.SphereGeometry(.045,8,6),sub(m,e*.42,.5+i*.65,3.39),[.75,.55,.25]);
  for(const x of[-6,-3.4,3.4,6]){B.trim.box(m,x,2.15,3.2,1,.9,.1,OCH);B.dark.quad(m,[x-.36,2.28,3.26],[x+.36,2.28,3.26],[x+.36,2.92,3.26],[x-.36,2.92,3.26],[.05,.04,.03]);for(let i=0;i<3;i++)B.iron.box(m,x-.2+i*.2,2.28,3.27,.03,.64,.03,[.08,.06,.05])}
  villa.sign=wpos(m,0,3.28,6.77);villa.mosaic=wpos(m,0,.05,11.2);
  // courtyard paving frame and two bowls of flowers
  for(const[x,z,w,d]of[[0,7.95,9.4,.5],[0,14.45,9.4,.5],[-4.45,11.2,.5,6],[4.45,11.2,.5,6]])B.trim.box(m,x,-.35,z,w,.42,d,[.93,.87,.76]);
  for(const e of[-1,1]){B.trim.geo(new T.LatheGeometry(vec([[0,0],[.34,0],[.34,.1],[.13,.2],[.11,.62],[.2,.72],[.56,.92],[.6,1],[.5,.98],[0,.8]]),24),sub(m,e*5.7,0,8.6),[1,.95,.86],3.2,2.6);const p=wpos(m,e*5.7,.6,8.6);pots.push({x:p.x,y:p.y,z:p.z,s:.62,bare:1,big:1});block(p.x,p.z,0,.4,.4)}
  // bakery: lean-to, domed oven, two hourglass mills, bread
  const k=sub(m,12.2,0,.6);stucco(k,5.4,4.6,3.2);{// a lean-to roof with real thickness: tiles on top, a terracotta edge all round, boards underneath, and the side and back walls carried up to meet it
   const X=3,z1=2.7,z0=-2.6,y1=3.02,y0=4.07,t=.16,yu=z=>y1+(z1-z)/(z1-z0)*(y0-y1),E=[.46,.3,.2];B.roof.quad(k,[-X,y1+t,z1],[X,y1+t,z1],[X,y0+t,z0],[-X,y0+t,z0],RT[1]);B.terra.quad(k,[-X,y1,z1],[X,y1,z1],[X,y1+t,z1],[-X,y1+t,z1],[.5,.31,.2]);B.terra.quad(k,[X,y0,z0],[-X,y0,z0],[-X,y0+t,z0],[X,y0+t,z0],E);for(const e of[-1,1]){const p=[[e*X,y1,z1],[e*X,y0,z0],[e*X,y0+t,z0],[e*X,y1+t,z1]];B.terra.quad(k,...(e>0?p:[p[1],p[0],p[3],p[2]]),E)}B.wood.quad(k,[X,y1,z1],[-X,y1,z1],[-X,y0,z0],[X,y0,z0],[.42,.34,.27]);const w=2.7,d=2.3,top=3.2,yb=yu(-d)+.05,zc=z1-(top-.05-y1)/(y0-y1)*(z1-z0),b=B.trim,tri=(P)=>{const Q=P.map(p=>new V(...p)),n=Q[1].clone().sub(Q[0]).cross(Q[2].clone().sub(Q[0])).normalize().transformDirection(k),i=b.p.length/3;Q.forEach(q=>b.vert(q.clone().applyMatrix4(k),n,q.x+q.z,q.y,STUC));b.i.push(i,i+1,i+2)};b.quad(k,[w,top,-d],[-w,top,-d],[-w,yb,-d],[w,yb,-d],STUC);tri([[w,top,zc],[w,top,-d],[w,yb,-d]]);tri([[-w,top,-d],[-w,top,zc],[-w,yb,-d]])}{const p=wpos(k,0,0,0);block(p.x,p.z,V0.a,2.7,2.3)}
  B.trim.box(k,0,.05,2.3,2.5,2.35,.1,OCH);B.dark.box(k,0,.1,2.33,2.1,2.15,.06,DARK);
  const ov=sub(m,8.8,0,3.6);{const g=new T.SphereGeometry(1.25,24,12,0,6.2832,0,Math.PI/2);B.terra.geo(g,sub(ov,3.4,.75,3.1),[.42,.22,.13]);B.rubble.geo(new T.CylinderGeometry(1.32,1.36,1.2,24,1),sub(ov,3.4,.2,3.1),[.9,.84,.74],3,.5);B.dark.geo(new T.ShapeGeometry(archShape(.72,.62),10),sub(ov,3.4,.84,4.42),DARK);B.terra.geo(new T.TorusGeometry(.44,.1,8,18,Math.PI),sub(ov,3.4,1.12,4.38),[.5,.3,.2]);const f=wpos(ov,3.4,1.02,4.4);fires.push([wpos(ov,3.4,.86,4.36),.34,.4]);flames.push({x:f.x,y:f.y,z:f.z,s:1.5});const c=wpos(ov,3.4,2.1,3.1);smokes.push(c);const p=wpos(ov,3.4,0,3.1);block(p.x,p.z,0,1.25,1.25);villa.oven=p}
  for(const[x,z]of[[8.4,5.4],[8.1,8]]){const y=sub(m,x,0,z);B.dark.geo(new T.LatheGeometry(vec([[0,0],[.8,0],[.8,.3],[.62,.34],[.5,.42],[0,.42]]),26),y,[.34,.32,.3]);B.dark.geo(new T.LatheGeometry(vec([[.44,.42],[.5,.55],[.27,1.02],[.25,1.1],[.3,1.2],[.52,1.68],[.46,1.7],[.2,1.2]]),26),y,[.27,.255,.24]);B.wood.box(y,0,1.02,0,2.2,.09,.1,[.6,.48,.36]);const p=wpos(y,0,0,0);block(p.x,p.z,0,.7,.7)}
  villa.bread=wpos(m,10.9,0,8.6);
  // cellar yard: sunken jars and an olive crusher
  const jar=new T.LatheGeometry(vec([[.1,-.6],[.5,-.3],[.62,.05],[.56,.36],[.36,.55],[.33,.6],[.43,.66],[.43,.74],[.31,.74],[.27,.55],[0,.45]]),26);for(let i=0;i<8;i++){const x=-10.1-(i/4|0)*1.5,z=1.9+(i%4)*1.45;B.terra.geo(jar,sub(m,x,0,z),mul([.40,.165,.08],.9+R()*.2));if(i%3===0)B.wood.geo(new T.CylinderGeometry(.42,.42,.06,20),sub(m,x,.77,z),[.6,.47,.35],1,1)}{const p=wpos(m,-10.85,0,4.08);block(p.x,p.z,V0.a,1.4,2.85);floors.push({x:p.x,z:p.z,R:3.6});villa.dolia=p}
  {const y=sub(m,-9.4,0,10);B.trim.geo(new T.LatheGeometry(vec([[0,0],[1.1,0],[1.25,.75],[1.1,.8],[.95,.42],[.3,.36],[.26,.95],[0,.95]]),30),y,[.8,.74,.64],7.5,4.2);for(const e of[-1,1]){const g=new T.CylinderGeometry(.42,.5,.34,24);g.rotateZ(Math.PI/2);B.trim.geo(g,sub(y,e*.62,.82,0),[.72,.67,.58],2.8,.9)}B.wood.box(y,0,.8,0,2.9,.1,.1,[.6,.48,.36]);const p=wpos(y,0,0,0);block(p.x,p.z,0,1.1,1.1);floors.push({x:p.x,z:p.z,R:1.8})}
  const am=new T.LatheGeometry(vec([[0,0],[.07,.02],[.09,.12],[.2,.42],[.25,.68],[.21,.88],[.09,1.0],[.075,1.18],[.11,1.24],[.09,1.25],[.05,1.1]]),22);for(let i=0;i<6;i++)B.terra.geo(am,sub(m,-7.6+i*.42,.08,3.62).multiply(new M4().makeRotationX(-.16)),mul([.46,.19,.085],.9+R()*.2));
  Object.assign(SIGHT.gate,{x:wpos(m,0,0,6).x,z:wpos(m,0,0,6).z,r:2.9});Object.assign(SIGHT.mosaic,{x:villa.mosaic.x,z:villa.mosaic.z,r:3});Object.assign(SIGHT.bakery,{x:wpos(m,10.2,0,7).x,z:wpos(m,10.2,0,7).z,r:3.4});Object.assign(SIGHT.dolia,{x:wpos(m,-9.5,0,7.8).x,z:wpos(m,-9.5,0,7.8).z,r:3.2})}
/* the wayside shrine and the milestone */
{ const x=-13.5,z=172,a=Math.atan2(-x,STOPS[0].z-z),y=height(x,z),m=place(x,y,z,a);villa.shrine=m;for(let i=0;i<4;i++)B.trim.box(m,0,-.6,.0+(i?0:0),5.2-i*.34,.6+i*.2+.2,6.4-i*.34,mul([.9,.85,.75],.92+i*.03));const Yb=.8;
  const c=sub(m,0,Yb,-.95);for(const[q,l,o]of[[0,3.3,3],[Math.PI/2,3,3.3],[Math.PI,3.3,3],[-Math.PI/2,3,3.3]])B.trim.quad(sub(c,0,0,0,q),[-l/2,0,o/2],[l/2,0,o/2],[l/2,3.4,o/2],[-l/2,3.4,o/2],mul(STUC,.85),STUC);
  for(const e of[-1.55,-.55,.55,1.55])column(m,e,Yb,1.75,3.4,.2,false);B.dark.box(m,0,Yb,.6,1.2,2.5,.06,DARK);B.trim.box(m,0,Yb+2.5,.55,1.6,.18,.14,STUC);
  B.trim.box(m,0,Yb+3.4,-.2,4.2,.5,4.7,[1,.95,.85]);B.trim.box(m,0,Yb+3.9,-.2,4.5,.14,5,[.95,.9,.8]);const g=sub(m,0,Yb+4,-.2,Math.PI/2);gable(B.trim,g,4.6,4.2,0,1.05,STUC);roof(g,4.7,4.2,0,1.05,RT[2],.2);block(x,z,a,2.6,2.6);villa.herc=wpos(m,0,Yb+3.66,2.17);
  const al=sub(m,0,0,4.6);B.trim.box(al,0,-.2,0,.95,.35,.95,[.88,.83,.73]);B.trim.box(al,0,.15,0,.7,.75,.7,STUC);B.trim.box(al,0,.9,0,.9,.14,.9,[.95,.9,.8]);const f=wpos(al,0,1.14,0);fires.push([wpos(al,0,1.03,0),.5,.34]);flames.push({x:f.x,y:f.y,z:f.z,s:1.2});block(f.x,f.z,a,.45,.45);floors.push({x,z,R:4});Object.assign(SIGHT.shrine,{x:f.x,z:f.z,r:3});
  const mx=STOPS[0].x-4.4,mz=STOPS[0].z+2.6,my=height(mx,mz);B.trim.box(place(mx,my-.2,mz),0,0,0,.95,.5,.95,[.88,.83,.74]);B.trim.geo(new T.CylinderGeometry(.3,.34,1.9,22),place(mx,my+1.2,mz),[1,.96,.88],2,1.9);block(mx,mz,0,.5,.5);villa.mile={x:mx,y:my+1.35,z:mz}}
// raised kerbs along the Roman road
for(let s=31;s<80;s+=1.15)for(const e of[-1,1]){const p=at(s),x=p.x-p.tz*2.25*e,z=p.z+p.tx*2.25*e;if(R()<.12||s>41&&s<54&&e<0&&0)continue;B.trim.box(place(x,height(x,z)-.22,z,Math.atan2(-p.tz,p.tx)+(R()-.5)*.08),0,0,0,1.02+R()*.12,.36+R()*.08,.34,mul([.82,.77,.68],.85+R()*.25))}
/* ---------- the tavern ---------- */
{ const q=SIGHT.tavern,m=house(q.x+Math.sin(q.a)*-1,q.z-Math.cos(q.a),q.a,8,5.6,3.4,{y:q.y,mat:B.rubble,door:1});villa.inn=wpos(m,0,2.88,5.02);villa.innA=q.a;for(const e of[-3.9,3.9])B.wood.box(m,e,0,4.9,.14,2.5,.14,[.55,.43,.32]);B.wood.box(m,0,2.45,4.9,8.1,.12,.14,[.55,.43,.32]);for(let i=0;i<11;i++)B.wood.box(m,-3.9+i*.78,2.55,3.9,.07,.07,2.4,[.5,.4,.3]);villa.innM=m;floors.push({x:q.x+Math.sin(q.a)*3,z:q.z+Math.cos(q.a)*3,R:3.2})}
/* a stone cross where the bishop's land met the abbey's */
{ const q=SIGHT.cross,m=place(q.x,height(q.x,q.z),q.z,q.a);for(let i=0;i<3;i++)B.trim.box(m,0,-.3+i*.24,0,1.9-i*.45,.54,1.9-i*.45,mul([.85,.8,.7],.95+i*.03));B.trim.geo(new T.CylinderGeometry(.13,.17,2.3,8),sub(m,0,1.85,0),[.93,.88,.78],1,1);B.trim.box(m,0,3,0,.2,1.05,.18,[.95,.9,.8]);B.trim.box(m,0,3.45,0,.85,.2,.18,[.95,.9,.8]);block(q.x,q.z,q.a,.9,.9)}
/* ---------- the quarry ---------- */
{ const q=SIGHT.quarry,m=place(q.x,q.y,q.z,q.a);villa.quarry=m;// benches cut into living rock: smooth sawn faces, broken edges, rough shoulders
  const hew=(x,y,z,w,h,d,k,c)=>{const g=new T.BoxGeometry(w,h,d,Math.ceil(w*4),Math.ceil(h*5),Math.ceil(d*4)),p=g.attributes.position,u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<p.count;i++){const X=p.getX(i),Yy=p.getY(i),Z=p.getZ(i),wx=X+x,wy=Yy+y,wz=Z+z,top=sm01((Yy/h+.5-.72)/.28),front=sm01((Z/d+.5-.7)/.3),side=sm01((Math.abs(X)/w*2-.82)/.18),a=vn(wx*1.3+7,wy*1.7+wz*1.1),b=vn(wx*4.1,wy*4.3+wz*3.7);
     const chip=top*front*Math.max(0,vn(wx*.9+k*9,k)-.35)*1.5;u.setXY(i,Math.abs(n.getX(i))>.5?wz*.3:wx*.3,Math.abs(n.getY(i))>.5?wz*.3:wy*.3);p.setXYZ(i,X+(a-.5)*.5*side,Yy-chip*.6+(b-.5)*.1-side*top*a*.5,Z-chip*.7+(a-.5)*.22*front+(b-.5)*.07-side*a*.5)}g.computeVertexNormals();B.rock.geo(g,sub(m,x,y,z),c,1,1,q=>.62+.38*sm01((q.y/h+.5)*1.6))};
  const warm=[1.55,1.62,1.55];hew(-.4,.1,-2.7,11.4,1.9,2.8,1,warm);hew(.7,1.35,-4,9.6,1.7,2.8,2,mul(warm,.96));hew(-.9,2.5,-5.3,8.4,1.6,3,3,mul(warm,1.03));hew(.4,3.5,-6.6,6.6,1.5,3,4,mul(warm,.95));
  for(const[x,y,z,r]of[[-6.4,.4,-3.4,1.9],[6.3,.5,-3.6,2],[-5.6,1.7,-5,1.8],[6,2,-5.2,1.7],[-4.6,3,-6.6,1.7],[4.6,3.3,-6.9,1.7]]){const g=new T.IcosahedronGeometry(r,5),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const X=p.getX(i),Yy=p.getY(i),Z=p.getZ(i),k=.78+.4*vn(X*.9+x,Yy*.9+Z*.8)+.12*vn(X*3+x,Yy*3+Z*3);p.setXYZ(i,X*k*1.1,Yy*k*.85,Z*k);u.setXY(i,(X+x)*.3,(Yy+Z*.6)*.3)}g.computeVertexNormals();B.rock.geo(g,sub(m,x,y,z),[1.3,1.36,1.3])}
  // wedge holes, where the next block will split
  for(let i=0;i<9;i++)B.dark.box(m,-3.4+i*.34,.72,-1.29,.07,.13,.05,[.05,.04,.03]);
  block(wpos(m,0,0,-4).x,wpos(m,0,0,-4).z,q.a,6.4,2.2);
  for(const[x,z,a,h]of[[-3.4,1,.3,.7],[-2,.2,-.2,.55],[3.6,.6,.5,.8],[4.6,-.6,.1,.6],[-4.4,-.3,.9,.6]]){const n=sub(m,x,0,z,a);B.rock.box(n,0,-.1,0,1.25,h+.1,.8,mul([1.65,1.7,1.6],.95+R()*.1));const p=wpos(m,x,0,z);block(p.x,p.z,q.a+a,.65,.45)}
  for(const[x,z]of[[-.9,-.9],[1.1,-.9],[.1,1]]){const A=new V(x*1.5,0,z*1.5),C=new V(.1,4.3,-.1),d=C.clone().sub(A),g=new T.CylinderGeometry(.07,.09,d.length(),7),n=m.clone().multiply(new M4().compose(A.clone().add(C).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new V(0,1,0),d.clone().normalize()),new V(1,1,1)));B.wood.geo(g,n,[.62,.5,.38],1,3)}B.iron.box(m,.1,1.65,-.1,.025,2.6,.025,[.35,.28,.18]);B.rock.box(m,.1,1,-.1,.95,.62,.65,[1.7,1.75,1.65]);floors.push({x:q.x,z:q.z,R:5})}
/* ---------- the threshing floor ---------- */
const sheaf=(m,s=1,c=[.78,.6,.27])=>{for(let i=0;i<54;i++){const a=R()*6.283,r=Math.sqrt(R())*.17,t=.2+R()*.22,g=new T.CylinderGeometry(.007,.01,.95,3);const n=m.clone().multiply(new M4().makeRotationY(a)).multiply(new M4().makeTranslation(r*.4*s,.46*s,0)).multiply(new M4().makeRotationZ(-t*(r/.17+.3))).multiply(new M4().makeScale(s*1.6,s,s*1.6));B.terra.geo(g,n,mul(c,.75+R()*.5))}B.terra.geo(new T.TorusGeometry(.1*s,.022*s,5,12).rotateX(Math.PI/2),sub(m,0,.36*s,0),[.5,.36,.15])};
{ const q=SIGHT.aia,m=place(q.x,q.y,q.z,q.a);B.trim.geo(new T.CylinderGeometry(4.2,4.3,.5,40),sub(m,0,-.2,0),[.86,.8,.69],7,.3);for(let i=0;i<34;i++){const a=i/34*6.283;if(Math.abs(Math.sin(a)-1)<.12)continue;B.dry.box(sub(m,Math.cos(a)*4.25,0,Math.sin(a)*4.25,-a+Math.PI/2),0,-.1,0,.8,.48+R()*.12,.34,[1,.95,.86])}
  for(const[x,z,s]of[[-1.7,-1.5,1.25],[-1,-2.1,1.15],[-2.3,-.7,1.2],[-1.5,-.7,1.05]])sheaf(sub(m,x,.05,z,R()*6),s);for(const[x,z]of[[1.9,-1.6],[2.5,-.9],[1.4,-2.3]])sheaf(sub(m,x,.05,z,R()*6),1.05,[.62,.56,.4]);
  const st=new T.ConeGeometry(1.15,.7,26,3);{const p=st.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*(1+R()*.12),p.getY(i),p.getZ(i)*(1+R()*.12))}B.terra.geo(st,sub(m,.5,.34,.7),[.76,.59,.28]);const fk=m.clone().multiply(new M4().makeTranslation(1.7,.05,.9)).multiply(new M4().makeRotationZ(.42));B.wood.box(fk,0,0,0,.045,1.9,.045,[.6,.48,.36]);for(const e of[-1,0,1])B.wood.box(fk,e*.09,1.88,0,.028,.42,.028,[.6,.48,.36]);floors.push({x:q.x,z:q.z,R:4.6})}
/* ---------- brigands' fire ---------- */
{ const q=SIGHT.camp,m=place(q.x,q.y,q.z,q.a);for(let i=0;i<10;i++){const a=i/10*6.283;B.dry.box(sub(m,Math.cos(a)*.62,0,Math.sin(a)*.62,-a),0,-.05,0,.26,.25+R()*.08,.34,[.6,.56,.5])}for(let i=0;i<5;i++){const g=new T.CylinderGeometry(.06,.075,1,7);B.wood.geo(g,m.clone().multiply(new M4().makeRotationY(i*1.26)).multiply(new M4().makeTranslation(.2,.3,0)).multiply(new M4().makeRotationZ(.75)),[.22,.16,.12],1,1)}
  for(const[x,y,s]of[[0,.4,2.6],[.12,.62,1.7],[-.1,.7,1.4]]){const f=wpos(m,x,y,0);flames.push({x:f.x,y:f.y,z:f.z,s})}smokes.push(wpos(m,0,.9,0));fires.push([wpos(m,0,.12,0),1.25,.95]);
  for(const[a,d]of[[.5,2.1],[2.4,2.2],[3.9,2]]){const g=new T.CylinderGeometry(.2,.23,1.7,12);g.rotateZ(Math.PI/2);const n=sub(m,Math.cos(a)*d,.18,Math.sin(a)*d,-a+Math.PI/2);B.wood.geo(g,n,[.5,.4,.32],1,1.5);const p=wpos(m,Math.cos(a)*d,0,Math.sin(a)*d);block(p.x,p.z,q.a-a+Math.PI/2,.8,.2)}
  const t=sub(m,-.4,0,-4.5),c=[.27,.215,.14];B.cloth.quad(t,[-1.7,0,1.3],[1.7,0,1.3],[1.7,1.9,0],[-1.7,1.9,0],mul(c,.8),c);B.cloth.quad(t,[1.7,0,-1.3],[-1.7,0,-1.3],[-1.7,1.9,0],[1.7,1.9,0],mul(c,.8),c);for(const e of[-1.7,1.7])B.wood.box(t,e,0,0,.07,2.1,.07,[.5,.4,.3]);block(wpos(t,0,0,0).x,wpos(t,0,0,0).z,q.a,1.8,1.2);floors.push({x:q.x,z:q.z,R:2.6},{...(p=>({x:p.x,z:p.z}))(wpos(t,0,0,0)),R:3})}
/* a rail where the ground fell away */
{ const q=SIGHT.slide,m=place(q.x,height(q.x,q.z),q.z,q.a);for(let i=-3;i<=3;i++)B.wood.box(sub(m,i*1.3,0,0,(R()-.5)*.2),0,-.5,0,.11,1.5,.11,[.6,.5,.4]);for(const y of[.45,.85])B.wood.box(m,0,y,0,8,.09,.06,[.62,.52,.42]);block(q.x,q.z,q.a,4,.15)}
Object.assign(SIGHT.castle,{x:5,z:3,r:4});Object.assign(SIGHT.chapel,{x:23.3,z:4.4,r:4});Object.assign(SIGHT.supper,{x:-9.2,z:17,r:3.6});
/* straw Carnival on his bonfire */
{ const x=-7.6,z=28.6,m=place(x,Y,z,Math.atan2(1-x,17-z));for(let i=0;i<16;i++){const a=i*.7,g=new T.CylinderGeometry(.05,.07,1.5,6);B.wood.geo(g,m.clone().multiply(new M4().makeRotationY(a)).multiply(new M4().makeTranslation(.42,.42,0)).multiply(new M4().makeRotationZ(.55+R()*.2)),mul([.55,.43,.32],.8+R()*.4),1,1)}
  // old clothes stuffed with straw: a wool coat, patched trousers, a sack for a head
  B.wood.box(m,0,.3,-.14,.09,2.3,.09,[.5,.4,.3]);B.wood.box(m,0,1.98,-.14,1.7,.07,.07,[.5,.4,.3]);
  const rag=(g,mt,c,amt=.05,f=5)=>{const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){const X=p.getX(i),Yy=p.getY(i),Z=p.getZ(i),q=(vn(X*f+Yy*2+9,Z*f+Yy*f*.8)-.5)*2*amt;p.setXYZ(i,X+n.getX(i)*q,Yy,Z+n.getZ(i)*q)}g.computeVertexNormals();B.cloth.geo(g,mt,c,1,1,v=>.7+.5*vn(v.x*7+3,v.y*6+v.z*5))};
  const coat=[.11,.028,.022],trou=[.045,.055,.075],sack=[.36,.26,.14];
  rag(new T.LatheGeometry(vec([[.37,1.12],[.33,1.3],[.27,1.52],[.29,1.75],[.31,1.93],[.24,2.05],[.11,2.11]]),36),m.clone().multiply(new M4().makeScale(1,1,.68)),coat,.045);
  B.cloth.geo(new T.TorusGeometry(.285,.03,8,30).rotateX(Math.PI/2),sub(m,0,1.53,0).multiply(new M4().makeScale(1,1,.7)),[.30,.22,.10]);for(let i=0;i<4;i++)B.iron.geo(new T.SphereGeometry(.022,10,8),sub(m,.01,1.36+i*.16,.215-(i===3?.02:0)),[.6,.45,.2]);
  for(const e of[-1,1]){const arm=sub(m,e*.27,1.97,0).multiply(new M4().makeRotationZ(e*(Math.PI/2+.03)*-1)),g=new T.CylinderGeometry(.075,.115,.66,18,10,true).translate(0,.33,0);rag(g,arm,coat,.03,8);villa.cuffs=(villa.cuffs||[]).concat([arm]);
    const leg=sub(m,e*.13,1.2,.02).multiply(new M4().makeRotationZ(e*.1)),l=new T.CylinderGeometry(.15,.105,.78,18,12,true).translate(0,-.36,0);rag(l,leg,trou,.035,7);villa.legs=(villa.legs||[]).concat([leg]);B.cloth.box(leg,e*.02,-.42,.118,.11,.12,.02,[.22,.16,.08])}
  rag(new T.SphereGeometry(.19,28,20).scale(1,1.16,.96),sub(m,0,2.33,.015).multiply(new M4().makeRotationZ(.1)),sack,.022,9);B.cloth.geo(new T.TorusGeometry(.105,.02,8,20).rotateX(Math.PI/2),sub(m,0,2.13,.01),[.24,.17,.08]);
  for(const e of[-1,1])B.dark.geo(new T.SphereGeometry(.021,10,8),sub(m,e*.068,2.36,.19),[.02,.018,.015]);B.dark.geo(new T.TorusGeometry(.07,.007,5,14,Math.PI*.8).rotateZ(Math.PI*1.1),sub(m,.01,2.3,.193),[.05,.03,.02]);
  const hat=sub(m,.015,2.46,0).multiply(new M4().makeRotationZ(.16));rag(new T.LatheGeometry(vec([[.36,-.03],[.34,.0],[.2,.02],[.19,.06],[.165,.2],[.12,.29],[0,.31]]),32),hat,[.055,.04,.028],.02,6);B.cloth.geo(new T.TorusGeometry(.193,.018,6,26).rotateX(Math.PI/2),sub(hat,0,.055,0),coat);
  // straw bursting from every opening
  const poke=(mt,y,dir,r,n,len)=>{for(let i=0;i<n;i++){const a=R()*6.283,l=len*(.6+R()*.7),g=new T.CylinderGeometry(.0022,.0042,l,3).translate(0,l/2,0);if(dir<0)g.rotateX(Math.PI);B.terra.geo(g,mt.clone().multiply(new M4().makeRotationY(a)).multiply(new M4().makeTranslation(r*Math.sqrt(R()),y,0)).multiply(new M4().makeRotationZ(-dir*(.12+R()*.42))),mul([.62,.44,.17],.55+R()*.7))}};
  for(const c of villa.cuffs)poke(c,.6,1,.06,85,.24);for(const l of villa.legs)poke(l,-.7,-1,.09,80,.26);poke(m,1.16,-1,.26,90,.16);poke(m,2.08,1,.09,40,.12);block(x,z,0,.8,.8);Object.assign(SIGHT.straw,{x,z,r:3})}
/* ---------- the boulder church, after a photograph of the real one ---------- */
{ const s=STOPS[6];let nx=-s.x,nz=-s.z,l=Math.hypot(nx,nz);nx/=l;nz/=l;const x=s.x+nx*12.6,z=s.z+nz*12.6,a=Math.atan2(-nx,-nz),y=s.y;nook.rock={x,y,z,a};
  const m=place(s.x+nx*8.4,y,s.z+nz*8.4,a);nook.grotta=m;
  // one great grey boulder: high on the left, sliding away to the right, its foot nearly upright
  const n3=(x,y,z,q)=>vn((x+z*.7)/q+11,y/q+3)*.5+vn((z-x*.4)/q+5,(y+x*.5)/q+40)*.5-.5,ss=(a,b,v)=>sm01((v-a)/(b-a));
  const top=x=>8.4-5.1*ss(.4,5.4,x)-1.5*ss(-4,-8,x),NA=300,NE=112,k0=B.lichen.p.length/3,P=[],door6=(x,y,z)=>z>-2.6?1-ss(0,1.5,Math.hypot(Math.max(0,Math.abs(x)-1),Math.max(0,y-2.9))):0;
  for(let j=0;j<=NE;j++)for(let i=0;i<=NA;i++){const u=i/NA*2-1,ph=Math.PI/2+Math.PI*(u*.34+u**3*.66),th=(j/NE)**1.15*Math.PI/2,ce=Math.max(0,Math.cos(th))**.42,se=Math.sin(th)**.82,cs=Math.cos(ph),sn=Math.sin(ph);
    let px=-1.1+Math.sign(cs)*Math.abs(cs)**.8*ce*7.4,pz=-5.6+Math.sign(sn)*Math.abs(sn)**.8*ce*5.7,py=-.7+se*(top(px)+.7);
    const d=door6(px,py,pz),k=1-d*.97,b=n3(px,py,pz,3.4)*1.7+n3(px,py,pz,1.25)*.62+n3(px,py,pz,.48)*.2+n3(px,py,pz,.2)*.07,cr=Math.max(0,1-Math.abs(n3(px,py*2.2,pz,2.6))*22)*.16,q=(b-cr)*k,L=Math.hypot(cs,.35,sn);
    px+=cs/L*q;pz+=sn/L*q;py+=q*.35*Math.sin(th);
    if(d>0)pz+=(-.05-pz)*d*d*(3-2*d);if(Math.abs(px)<.7&&py<2.68&&pz>-1)pz=-.42;P.push([px,py,pz])}
  const at6=(i,j)=>P[j*(NA+1)+Math.min(NA,Math.max(0,i))],W1=NA+1;
  for(let j=0;j<=NE;j++)for(let i=0;i<=NA;i++){const p=at6(i,j),A1=at6(i-1,j),A2=at6(i+1,j),B1=at6(i,Math.max(0,j-1)),B2=at6(i,Math.min(NE,j+1)),n=new V(A1[0]-A2[0],A1[1]-A2[1],A1[2]-A2[2]).cross(new V(B2[0]-B1[0],B2[1]-B1[1],B2[2]-B1[2])).multiplyScalar(-1);if(n.lengthSq()<1e-9)n.set(0,1,0);n.normalize();if(n.x*(p[0]+1.1)+n.y*(p[1]+1)+n.z*(p[2]+5.6)<0)n.negate();
    // bare grey stone, pale and black lichens, rust where the rain runs, moss on the ledges
    const[X1,Y1,Z1]=p;let c=[.5,.49,.455],to=(q,t)=>{t=clamp(t);c=c.map((v,i)=>v+(q[i]-v)*t)},f=n3(X1,Y1,Z1,.34),g=n3(X1,Y1,Z1,.9),h=n3(X1+9,Y1,Z1,.16);
    to([.34,.33,.31],ss(.02,.24,g+f*.6)*.8);to([.5,.42,.31],ss(.1,.28,n3(X1,Y1*.35,Z1+20,1.1))*.5);
    to([.3,.32,.07],ss(.5,.85,n.y)*ss(-.02,.16,g)*.75);to([.17,.17,.07],(1-ss(.02,.4,Y1+f))*.75);
    B.lichen.vert(new V(X1,Y1,Z1).applyMatrix4(m),n.clone().transformDirection(m),(X1-Z1*.8)*.42,(Y1-Z1*.55)*.42,c)}
  for(let j=0;j<NE;j++)for(let i=0;i<NA;i++){const k=k0+j*W1+i;B.lichen.i.push(k,k+W1,k+1,k+1,k+W1,k+W1+1)}
  // where the rock face stands at a given place, for the things fixed to it
  const face6=(X,Y)=>{let b=9,o=0;for(const p of P)if(p[2]>-5){const d=(p[0]-X)**2+(p[1]-Y)**2;if(d<b){b=d;o=p[2]}}return o};
  const tan=[.98,.86,.68],w=1.15,hh=2.45,sp=hh-w/2;
  {const g=new T.Shape();g.moveTo(-.8,0);g.lineTo(-w/2,0);g.lineTo(-w/2,sp);g.absarc(0,sp,w/2,Math.PI,0,true);g.lineTo(w/2,0);g.lineTo(.8,0);g.lineTo(.8,2.82);g.lineTo(-.8,2.82);g.lineTo(-.8,0);
   B.trim.geo(new T.ExtrudeGeometry(g,{depth:.46,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1,curveSegments:22}),sub(m,0,0,-.42),tan,1,1,p=>.72+.3*vn(p.x*6+9,p.y*5)+(p.y<.4?-.12:0))}
  for(let i=0;i<13;i++){const t=(i+.5)/13*Math.PI,r=w/2+.075,q=sub(m,Math.cos(t)*r,sp+Math.sin(t)*r,.06).multiply(new M4().makeRotationZ(t)),c=.2+R()*.07;B.trim.box(q,0,-.068,0,.16,.136,.1,[c,c*1.02,c*1.1]);
    // the carved vine: a small cluster on every other stone
    if(i%2===0)for(let e=0;e<7;e++)B.trim.geo(new T.IcosahedronGeometry(.026+R()*.01,1),sub(q,(R()-.3)*.13,(R()-.5)*.1,.06),[c*.8,c*.82,c*.95])}
  B.trim.box(m,0,2.82,-.1,1.78,.12,.42,[.27,.22,.18]);B.trim.box(m,0,-.3,.12,1.5,.41,.5,[.85,.82,.72]);
  B.dark.box(m,0,0,-.41,w+.1,hh+.1,.02,DARK);
  // the wrought-iron gate
  {const c=[.13,.135,.15],q=sub(m,0,.12,-.17),rod=(x0,y0,x1,y1,t=.014,d=.014)=>{const L=Math.hypot(x1-x0,y1-y0);B.iron.box(q.clone().multiply(new M4().makeTranslation((x0+x1)/2,(y0+y1)/2,0)).multiply(new M4().makeRotationZ(Math.atan2(y1-y0,x1-x0)-Math.PI/2)),0,-L/2,0,t,L,d,c)},ring=(x,y,r,t=.009,f=6.283,o=0)=>B.iron.geo(new T.TorusGeometry(r,t,5,18,f),q.clone().multiply(new M4().makeTranslation(x,y,0)).multiply(new M4().makeRotationZ(o)),c),e=w/2-.02,S=sp-.12;
   for(const X of[-e,-.02,.02,e])rod(X,0,X,X===-e||X===e?S:S+e-.02,.035,.035);for(const Y of[.03,.98,1.1,S])rod(-e,Y,e,Y,.035,.03);
   for(const[y0,y1,n]of[[.05,.96,3],[1.12,S-.02,2]])for(const sd of[-1,1]){const cw=(e-.05)/2,ch=(y1-y0)/n;for(let i=0;i<2;i++)for(let j=0;j<n;j++){const X=sd*(.035+cw*(i+.5)),Y=y0+ch*(j+.5),u=cw/2,v=ch/2;rod(X-u,Y,X,Y+v);rod(X,Y+v,X+u,Y);rod(X+u,Y,X,Y-v);rod(X,Y-v,X-u,Y);ring(X,Y,Math.min(u,v)*.52);ring(X-u,Y+v,.028);ring(X+u,Y-v,.028)}rod(sd*(.035+cw),y0,sd*(.035+cw),y1,.012)}
   ring(0,S,e-.012,.018,Math.PI);for(let i=1;i<8;i++){const t=i/8*Math.PI;rod(Math.cos(t)*.17,S+Math.sin(t)*.17,Math.cos(t)*(e-.03),S+Math.sin(t)*(e-.03),.012);const u=t-Math.PI/16;ring(Math.cos(u)*.4,S+Math.sin(u)*.4,.045,.007)}ring(0,S,.17,.01,Math.PI);
   B.iron.box(q,.05,.99,.03,.12,.13,.02,[.3,.31,.34]);B.cloth.box(q,-.4,1.0,.03,.17,.12,.006,[.93,.93,.9]);
   // three white lilies tucked into the bars
   for(const[X,Y,r]of[[-.27,1.5,.5],[-.2,1.62,.1],[-.33,1.36,.8]]){B.cloth.geo(new T.ConeGeometry(.035,.12,7,1,true).rotateX(Math.PI),q.clone().multiply(new M4().makeTranslation(X,Y,.05)).multiply(new M4().makeRotationZ(r*.5)),[.96,.95,.88]);B.cloth.geo(new T.CylinderGeometry(.005,.005,.42,4),q.clone().multiply(new M4().makeTranslation(X+.09,Y-.23,.045)).multiply(new M4().makeRotationZ(.4)),[.2,.32,.13])}}
  // flower holders fixed beside the door
  const petal=(q,X,Y,Z,r,c)=>{const t=q.clone().multiply(new M4().makeTranslation(X,Y,Z)).multiply(new M4().makeRotationFromEuler(new T.Euler(-.25+(R()-.5)*.9,(R()-.5)*1.1,R()*6)));for(let i=0;i<6;i++){const u=t.clone().multiply(new M4().makeRotationZ(i*1.047)).multiply(new M4().makeRotationX(.45));const g=new T.SphereGeometry(1,6,5);g.scale(r*.3,r*.55,r*.09).translate(0,r*.55,0);B.cloth.geo(g,u,mul(c,.82+R()*.3))}B.cloth.geo(new T.SphereGeometry(r*.17,6,5),t,[.35,.14,.02])},OR=[.86,.2,.02],PK=[.82,.36,.36],RD=[.3,.03,.03];
  for(const[X,cs]of[[-1.2,[RD,RD,RD]],[-.95,[OR,OR,PK]],[.98,[OR,OR,OR]],[1.18,[OR,PK,OR]]]){const f=Math.max(face6(X,.7),face6(X,1))+.1,q=sub(m,X,.5,f);B.iron.geo(new T.CylinderGeometry(.085,.05,.32,14),sub(q,0,.16,0),[.05,.12,.07]);
    for(let i=0;i<46;i++){const t=R()*6.283,L=.18+R()*.28;const g=new T.SphereGeometry(1,5,4);g.scale(.022,L/2,.006).translate(0,L/2,0);B.cloth.geo(g,q.clone().multiply(new M4().makeTranslation(0,.27,0)).multiply(new M4().makeRotationY(t)).multiply(new M4().makeRotationZ(.15+R()*.65)),X<-1.1&&i%2?mul(RD,.6+R()*.6):[.05+R()*.06,.13+R()*.1,.03])}
    for(let i=0;i<17;i++)petal(q,(R()-.5)*.36,.38+R()*.36,.02+R()*.17,.04+R()*.024,cs[i%3])}
  // the notice in its black frame
  {const X=1.08,q=sub(m,X,1.42,face6(X,1.6)+.05),c=[.04,.04,.045];B.iron.box(q,0,0,0,.31,.46,.05,c);B.cloth.box(q,0,.045,.028,.23,.37,.004,[.93,.94,.95]);for(let i=0;i<9;i++)B.iron.box(q,(i%3-1)*.006,.09+i*.032,.032,.16-(i%4)*.025,.007,.002,[.3,.3,.33]);B.iron.box(q,0,.46,0,.24,.035,.04,c);for(const e of[-.09,0,.09])B.iron.geo(new T.ConeGeometry(.022,e?.07:.13,5),sub(q,e,.53,0),c);B.iron.box(q,0,.57,0,.07,.015,.015,c)}
  // the cable that climbs the rock
  {const pts=[[-.2,2.98],[-.32,3.2],[-.5,3.75],[-.78,4.5],[-1.05,5.3],[-1.2,6.2]].map(([X,Y])=>new V(X,Y,face6(X,Y)+.06));B.cloth.geo(new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,.011,5),m,[.78,.78,.74]);B.iron.box(m,-.2,2.92,.1,.12,.12,.08,[.35,.35,.36])}
  // log rail and bench on the right
  {const q=sub(m,3.25,0,1.0,-.35),Y=[.55,.33,.08],lg=(x,y,z,L,r,ax,c)=>{const g=new T.CylinderGeometry(r,r*1.06,L,9);if(ax)g.rotateZ(Math.PI/2);B.terra.geo(g,sub(q,x,y,z),c)};for(const e of[-.8,.9])lg(e,.42,-.3,.9,.055,0,Y);lg(.05,.86,-.3,1.9,.05,1,Y);lg(.05,.5,-.3,1.8,.04,1,Y);
    B.wood.box(q,.1,.43,.12,1.6,.07,.36,[.42,.2,.14]);for(const e of[-.5,.7])B.wood.box(q,e,0,.12,.09,.43,.3,[.38,.18,.13]);const p=wpos(q,.1,0,0);block(p.x,p.z,a-.35,.95,.4)}
  {const p=wpos(m,-1.1,0,-5.9);block(p.x,p.z,a,7.2,5.5)}
  {const p=wpos(m,0,0,1.6);Object.assign(SIGHT.grotta,{x:p.x,z:p.z,r:3.2});const f=wpos(m,0,0,1.6);floors.push({x:f.x,z:f.z,R:2.6})}for(const e of[-.3,.28]){const f=wpos(m,e,.62,-.32);flames.push({x:f.x,y:f.y,z:f.z,s:.35})}}
/* ---------- piazza: well, ribbons, lights ---------- */
export const ribbons=[], strings=[], lampPost=[];
{ const x=13.6,z=10.6,A=Math.atan2(4-x,24-z),m=place(x,Y,z,A);villa.board={x,y:Y,z,a:A};for(const e of[-1.25,1.25])B.wood.box(m,e,-.3,-.03,.13,2.95,.13,[.55,.42,.3]);B.wood.box(m,0,1.1,-.05,2.4,1.35,.08,[.62,.48,.34]);B.wood.box(m,0,2.55,.02,2.9,.09,.5,[.5,.36,.26]);block(x,z,A,1.4,.2);Object.assign(SIGHT.now,{x:x+Math.sin(A)*1.4,z:z+Math.cos(A)*1.4,r:3})}
{ const y=Y;const wx=9.5,wz=17;B.trim.geo(new T.CylinderGeometry(2.1,2.25,.22,8),place(wx,y+.08,wz),[.85,.8,.7],12,.3);B.slate.geo(new T.CylinderGeometry(1.35,1.4,1,8,1,true),place(wx,y+.65,wz),[1,.96,.88],8.6,1);B.trim.geo(new T.TorusGeometry(1.36,.13,8,8).rotateX(Math.PI/2),place(wx,y+1.15,wz,Math.PI/8),[.95,.88,.77]);B.trim.geo(new T.CylinderGeometry(.24,.34,1.9,8),place(wx,y+1.1,wz),[.95,.9,.8]);B.trim.geo(new T.LatheGeometry([[0,0],[.2,0],[.7,.26],[.76,.38],[.66,.36],[0,.18]].map(p=>new T.Vector2(...p)),24),place(wx,y+1.95,wz),[.98,.92,.82]);nook.well={x:wx,y,z:wz};block(wx,wz,0,1.5,1.5);
  const col=[[.72,.82,.9],[.55,.62,.75],[.62,.75,.45],[.85,.6,.68],[.5,.68,.36],[.9,.72,.25],[.85,.45,.15],[.78,.2,.14],[.45,.2,.32],[.6,.34,.16],[.42,.4,.36],[.8,.82,.86]];
  for(let q=0,i=0,X=99,Z=99;q<120&&i<12;q++){const a=(190+q*3)*Math.PI/180;let x=1+Math.cos(a)*13.2,z=23-Math.sin(a)*13.2;if(z<8.4||pathDist(x,z)<2.6||Math.hypot(x-X,z-Z)<4.9||blocks.some(b=>Math.hypot(b.x-x,b.z-z)<Math.min(b.hw,b.hd)+.7))continue;X=x;Z=z;const m=place(x,y,z,Math.atan2(1-x,23-z));B.wood.box(m,0,-.4,0,.12,5.6,.12,[.62,.5,.4]);B.wood.box(m,0,4.75,0,1.1,.08,.08,[.42,.33,.25]);B.iron.geo(new T.SphereGeometry(.12,12,8),sub(m,0,5.3,0),[.7,.5,.18]);block(x,z,0,.12,.12);ribbons.push({x,y:y+4.72,z,a:Math.atan2(1-x,23-z),c:col[i++]});lampPost.push([x,y+4.9,z])}
}
