// The hill: heights, the path that winds up it, and the masks that say what grows where.
import * as T from 'three';
import {STOPS,SIGHTS} from './story.js';
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)};
export const fbm=(x,y,n=4)=>{let s=0,a=.5,t=0;for(let i=0;i<n;i++){s+=a*vn(x,y);t+=a;a*=.5;x=x*2.03+17;y=y*2.03+9}return s/t};
// World directions: +z is east, where the photograph was taken from, so -x is south (the church) and +x is north (the newer town).
export const polar=(a,r)=>[-r*Math.cos(a*Math.PI/180),-r*Math.sin(a*Math.PI/180)];
export const riverZ=x=>184+7*Math.sin(x/34)*sm(0,30,Math.abs(x))+x*x*.0009;
export const WATER=-1.5;

// The rock face under the village: two sandstone bands with scrub between them. Returns metres to add.
export const face=(x,z)=>{const f=Math.atan2(z,x)*180/Math.PI;return sm(34,50,f)*(1-sm(108,122,f))};
export const lip=(x,z)=>Math.hypot(x,z)+(fbm(x/17+20,z/17,3)-.5)*15+(vn(x/3.1,z/3.1)-.5)*2.2;
const cliff=(x,z)=>{const w=face(x,z);if(!w)return 0;const r=lip(x,z);const f=Math.atan2(z,x)*30,A=6+17*sm(.3,.68,fbm(f/9+3,1,3)),B=4+13*sm(.3,.7,fbm(f/11+40,2,3)),g1=2.4+7*vn(f/6,5),g2=2.4+8*vn(f/7,9);const C=(2.5+5*sm(.35,.62,fbm(f/7+70,4,3)))*sm(0,1,w);return w*(-C*sm(61,62.5+3*vn(f/4,30),r)+C*.8*sm(67,81,r)-A*sm(82,82+g1,r)+A*.25*sm(90,101,r)-B*sm(101,101+g2,r)+(A*.75+B)*sm(110,148,r))};
// The knoll under the Mother Church. The path keeps its first survey; the ground itself falls away in a bluff east of the church, as in the photograph.
const knoll0=(x,z)=>22*Math.exp(-(((x+46)/31)**2+((z+8)/32)**2)),knoll=(x,z)=>17*Math.exp(-(((x+50)/27)**2+((z+27)/24)**2));
const bluff=(x,z)=>{const w=sm(-74,-60,x)*(1-sm(-26,-12,x));if(!w||z<0)return 0;const c=9+(vn(x/6.5,3)-.5)*5+(vn(x/2.1,8)-.5)*1.6;return -w*(1-sm(40,76,z))*(8.5*sm(c,c+2.4+2*vn(x/5,20),z)+4.5*sm(c+7,c+10+3*vn(x/4,30),z))};
export function natural(x,z,first=false){
  const r=Math.hypot(x,z)+(fbm(x/45+5,z/45+3)-.5)*22*sm(30,80,Math.hypot(x,z));
  const t=clamp((r-25)/142), hill=45*(1-(.62*t+.38*sm(0,1,t)));
  let h=hill+(fbm(x/38,z/38)-.5)*5*sm(35,120,r);
  h+=cliff(x,z)+(first?knoll0(x,z):knoll(x,z)+bluff(x,z));
  const R=Math.hypot(x,z), dir=Math.atan2(z,x);
  const ridge=1-Math.abs(2*fbm(x/330+3,z/330+8,5)-1);
  h+=sm(225,820,R)*(35+215*ridge*ridge)*(.62+.38*Math.sin(dir*2+1.1))+sm(210,330,R)*14*fbm(x/70,z/70);
  const d=Math.abs(z-riverZ(x));
  return mix(-3.3,mix(h,.4+(h-.4)*.35,1-sm(14,45,d)),sm(3.2,10,d));
}

const pts=[[0,214],[0,199],[0,184],[0,174],...STOPS.map(s=>polar(s.a,s.r)),[-1,14]];
const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],0,p[1])),false,'centripetal');
export const LEN=curve.getLength(); const NP=Math.round(LEN);
curve.arcLengthDivisions=2000;curve.updateArcLengths();
export const PATH=[];for(let i=0;i<=NP;i++){const p=curve.getPointAt(i/NP);PATH.push({x:p.x,z:p.z,s:i})}
const raw=PATH.map(p=>Math.abs(p.z-184)<13&&Math.abs(p.x)<6?1.15:Math.max(natural(p.x,p.z,true),.6));
// No stretch steeper than about one in four: spread each climb along the path, then round it off
const yy=raw.map((_,i)=>{let a=0,w=0;for(let k=-14;k<=14;k++){const j=clamp(i+k,0,NP),q=15-Math.abs(k);a+=raw[j]*q;w+=q}return a/w});
for(let n=0;n<2500;n++){let worst=0;for(let i=46;i<NP;i++){const d=yy[i+1]-yy[i],o=Math.abs(d)-.25;if(o>0){const c=o*.5*Math.sign(d);yy[i]+=c;yy[i+1]-=c;worst=Math.max(worst,o)}}if(worst<.004)break}
PATH.forEach((p,i)=>{let a=0,w=0;for(let k=-9;k<=9;k++){const j=clamp(i+k,0,NP),q=10-Math.abs(k);a+=yy[j]*q;w+=q}p.y=a/w;
  const A=PATH[Math.max(0,i-1)],B=PATH[Math.min(NP,i+1)],l=Math.hypot(B.x-A.x,B.z-A.z);p.tx=(B.x-A.x)/l;p.tz=(B.z-A.z)/l});
export const at=s=>{s=clamp(s,0,NP-.001);const i=Math.floor(s),f=s-i,a=PATH[i],b=PATH[i+1];return{x:mix(a.x,b.x,f),z:mix(a.z,b.z,f),y:mix(a.y,b.y,f),tx:a.tx,tz:a.tz}};
export const nearest=(x,z)=>{let b=1e9,k=0;for(let i=0;i<=NP;i++){const p=PATH[i],d=(p.x-x)**2+(p.z-z)**2;if(d<b){b=d;k=i}}return{s:k,d:Math.sqrt(b)}};
STOPS.forEach((s,i)=>{const[x,z]=polar(s.a,s.r);s.x=x;s.z=z;s.s=nearest(x,z).s;s.y=PATH[s.s].y});

// Sights beside the path: side +1 is to the left as you climb
const beside={tavern:[104,-8.6],cross:[192,-4.4],quarry:[362,-9],aia:[432,8.5],camp:[505,-8],slide:[533,4.6]};
export const SIGHT=Object.fromEntries(SIGHTS.map(q=>[q.id,q]));
for(const k in beside){const[s,o]=beside[k],p=PATH[s],e=natural(p.x-p.tz*6,p.z+p.tx*6)<natural(p.x+p.tz*6,p.z-p.tx*6)?1:-1,d=o*e;Object.assign(SIGHT[k],{s,x:p.x-p.tz*d,z:p.z+p.tx*d,r:Math.abs(o)+3,a:Math.atan2(p.tz*Math.sign(d),-p.tx*Math.sign(d)),px:p.x,pz:p.z,y:p.y})}
// Level ground for buildings: x, z, height, flat radius, blend radius
export const VILLA={x:20,z:152,a:-.92,y:.95};
export const S6=(k=>({x:STOPS[6].x*k,z:STOPS[6].z*k}))(1-6.6/Math.hypot(STOPS[6].x,STOPS[6].z));
const PADS=[[15,155.5,.95,14.5,20],[-13.5,172,.9,4.5,8],...['tavern','quarry','aia','camp'].map(k=>[SIGHT[k].x,SIGHT[k].z,SIGHT[k].y,k==='quarry'?4.5:5.5,10]),
  // the forecourt of the boulder chapel
  [S6.x,S6.z,STOPS[6].y,4.6,8.5],
  // a level terrace cut for the chapel of 1060, so the hill does not swallow its back wall
  [STOPS[1].x+10.5,STOPS[1].z-7,STOPS[1].y,7.5,17],
  // small terraces, so nothing that can roll stands on a slope
  ...[[-21.7,-36.6,2,4],[-14.2,-40.4,3.1,5.4],[39.8,-75.7,5.4,7.6]].map(([x,z,a,b])=>[x,z,PATH[nearest(x,z).s].y,a,b])];
// Baked grid, one metre per cell
export const N=441, X0=-220, Z0=-210;
export const H=new Float32Array(N*N), D=new Float32Array(N*N), S=new Uint16Array(N*N);
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i,z=Z0+j,k=j*N+i;let b=1e9,q=0;
  for(let n=0;n<=NP;n+=2){const p=PATH[n],d=(p.x-x)**2+(p.z-z)**2;if(d<b){b=d;q=n}}
  // height of the path exactly beside this spot, not at the nearest marker: markers alone make a sawtooth
  for(const n of[q-1,q+1])if(n>=0&&n<=NP){const p=PATH[n],d=(p.x-x)**2+(p.z-z)**2;if(d<b){b=d;q=n}}
  const P=PATH[q],py=at(q+clamp((x-P.x)*P.tx+(z-P.z)*P.tz,-1.5,1.5)).y;
  b=Math.sqrt(b);let wide=0;for(const s of STOPS){wide=Math.max(wide,1-sm(5,13,Math.hypot(s.x-x,s.z-z)))}
  const last=STOPS[8],pz=1-sm(13,19,Math.hypot(x-1,z-23));
  let h=natural(x,z); const bridge=Math.abs(z-riverZ(x))<10&&Math.abs(x)<12;
  // in the lanes the street shelf is wide enough to carry a row of houses on each side
  const lane=Math.max(sm(STOPS[2].s+12,STOPS[2].s+26,q)*(1-sm(STOPS[4].s-12,STOPS[4].s,q)),sm(STOPS[7].s-34,STOPS[7].s-22,q)),w0=Math.max(wide*5,lane*8.2);
  if(!bridge)h=mix(py,h,sm(2.6+w0,8.5+Math.max(wide*9,lane*11.5),b));
  h=mix(h,last.y,Math.max(pz,1-sm(24,30,Math.hypot(x*.85,z+4))));
  {const e=Math.hypot(x+44,z+11.5);h=mix(h,STOPS[3].y+4.35,(1-sm(13,21,e))*sm(2.4,11.5,b)*(1-sm(4,9,z)))}
  for(const q of PADS){const e=Math.hypot(x-q[0],z-q[1]);if(e<q[4])h=mix(h,q[2],(1-sm(q[3],q[4],e))*sm(1.6,3.4,b))}
  // the 1973 slide: a raw hollow below the quiet lane
  const sl=polar(222,104),e=Math.hypot((x-sl[0]),(z-sl[1]));h-=7*(1-sm(6,24,e))*sm(9,22,b);
  H[k]=h;D[k]=b;S[k]=q}
export const inGrid=(x,z)=>x>X0+1&&z>Z0+1&&x<X0+N-2&&z<Z0+N-2;
export const height=(x,z)=>{if(!inGrid(x,z))return natural(x,z);const u=x-X0,v=z-Z0,i=u|0,j=v|0,a=u-i,b=v-j,k=j*N+i;return mix(mix(H[k],H[k+1],a),mix(H[k+N],H[k+N+1],a),b)};
// Cut and fill level ground under buildings once they are placed, leaving the path alone
export function level(list){const W=new Float32Array(N*N),V=new Float32Array(N*N),M=new Float32Array(N*N);
  for(const b of list){const R=Math.hypot(b.hw,b.hd)+6;for(let z=Math.floor(b.z-R);z<=b.z+R;z++)for(let x=Math.floor(b.x-R);x<=b.x+R;x++){if(!inGrid(x,z))continue;const dx=x-b.x,dz=z-b.z,u=Math.max(0,Math.abs(dx*b.c-dz*b.s)-b.hw),v=Math.max(0,Math.abs(dx*b.s+dz*b.c)-b.hd),q=Math.hypot(u,v);if(q>=5.5)continue;
    const k=(z-Z0)*N+x-X0,w=1-sm(1.1,5.5,q),e=w*w*w+1e-6;W[k]+=e;V[k]+=e*b.y;M[k]=Math.max(M[k],w)}}
  for(let k=0;k<W.length;k++)if(W[k])H[k]=mix(H[k],V[k]/W[k],M[k]*sm(1.9,3.7,D[k]))}
// Level a round patch for something standing in the open and smooth the slope around it. Runs after level(), which can leave ripples where two sites meet.
export function patch(x0,z0,y,a,b){const keep=(k,e)=>(1-sm(b*.9,b*1.5,e))*sm(1.9,3.7,D[k]),each=f=>{for(let z=Math.floor(z0-b*1.5);z<=z0+b*1.5;z++)for(let x=Math.floor(x0-b*1.5);x<=x0+b*1.5;x++)if(inGrid(x,z))f((z-Z0)*N+x-X0,Math.hypot(x-x0,z-z0))};
  for(let n=0;n<4;n++){const G=H.slice();each((k,e)=>{H[k]=mix(G[k],(G[k]*2+G[k-1]+G[k+1]+G[k-N]+G[k+N])/6,keep(k,e))})}
  each((k,e)=>{H[k]=mix(H[k],y,(1-sm(a,b,e))*sm(1.9,3.7,D[k]))})}
export const pathDist=(x,z)=>inGrid(x,z)?D[Math.round(z-Z0)*N+Math.round(x-X0)]:999;
// Height underfoot, bridge deck included
export const deck=z=>{const q=Math.abs(z-184);return q<13?1.15+1.5*(1-(q/13)**2):-99};
// The deck's ends are 1.15 m up and the bank below them lower, so each end gets a short ramp, as the stone does; a step there was too steep to walk up.
export const ground=(x,z)=>{const h=height(x,z),q=Math.abs(z-184),ax=Math.abs(x);if(q<13)return ax<2.4?Math.max(deck(z),h):h;if(q<14.6&&ax<2.9)return Math.max(h,mix(h,1.15,(14.6-q)/1.6*(1-sm(2.2,2.9,ax))));return h};

export const MASK=new Uint8Array(N*N*4);
export const GATE=PATH.findIndex((p,i)=>i>STOPS[2].s+4&&Math.hypot(p.x,p.z)<81);
export const floors=[];
export function buildMask(blocks){
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=X0+i,z=Z0+j,k=j*N+i,s=S[k],d=D[k];let st=0;for(const q of STOPS)st=Math.max(st,1-sm(3,7.5,Math.hypot(q.x-x,q.z-z)));
    let p=Math.max(1-sm(1.3,2.9,d+(vn(x/2.3,z/2.3)-.5)*1.4),st*.85);
    const town=(s>GATE-8&&s<STOPS[4].s+14)||s>STOPS[7].s-26;
    let pave=town?1-sm(2.2,4.6,d):0;if(s<88)pave=Math.max(pave,(1-sm(2.05,2.5,d))*(1-sm(76,88,s)));pave=Math.max(pave,1-sm(14,18,Math.hypot(x-1,z-23)),town?st:0,1-sm(3.1,4.4,Math.hypot(x-S6.x,z-S6.z)),1-sm(12.5,14.5,Math.hypot(x+51.5,z+20)),1-sm(25,30,Math.hypot(x*.85,z+4)));
    const sl=polar(222,104),e=Math.hypot(x-sl[0],z-sl[1]),raw=(1-sm(8,25,e+(vn(x/4,z/4)-.5)*9))*sm(8,16,d);
    let no=Math.max(p*.97,pave,raw);
    MASK[k*4]=255*Math.max(p,raw);MASK[k*4+1]=255*pave;MASK[k*4+2]=255*no;MASK[k*4+3]=0}
  for(const b of floors)for(let z=Math.floor(b.z-b.R);z<=b.z+b.R;z++)for(let x=Math.floor(b.x-b.R);x<=b.x+b.R;x++)if(inGrid(x,z)&&Math.hypot(x-b.x,z-b.z)<b.R)MASK[((z-Z0)*N+x-X0)*4+2]=255;
  for(const b of blocks){const R=Math.hypot(b.hw,b.hd)+1.5;for(let z=Math.floor(b.z-R);z<=b.z+R;z++)for(let x=Math.floor(b.x-R);x<=b.x+R;x++){if(!inGrid(x,z))continue;
    const dx=x-b.x,dz=z-b.z,u=Math.abs(dx*b.c-dz*b.s),v=Math.abs(dx*b.s+dz*b.c);const q=Math.max(u-b.hw,v-b.hd),k=((z-Z0)*N+x-X0)*4;
    if(q<.3)MASK[k+2]=255;if(q<1.6)MASK[k+3]=Math.max(MASK[k+3],255*(1-clamp(q/1.6)))}}
}
