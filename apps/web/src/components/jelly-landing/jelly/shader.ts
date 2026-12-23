// The picture is one ray-traced scene: up to eight bodies of jelly floating in the air, the goo and the loose
// drops between them, and far behind them a wall of plain colour with a word on it. No floor, no horizon.
// Two passes: the scene, then smoothing.
//
// Windows browsers compile this through Direct3D, which copies every function into every place it is
// used. So the rays share a single loop, and the jelly is measured in two places only. Even so the first
// visit has to wait for it, and that is what the small version is for: one round body on a plain wall,
// ready at once. He is born in that one, and by the time he bursts the other has arrived.
import { DEEP, H, RES, SOFT } from './bake';

export const MAX = 8;                    // bodies
export const ATLAS = [4, 4, 2] as const; // casts across, down and deep in the 3D texture
export const STRIDE = 18;                // vec4s per body, packed by engine.ts in the order below
export const BUBBLES = 8;
export const BRIDGES = 14;             // strands of goo and loose drops
export const WALL = 3.3;                 // how far back the wall is

export const VS = `#version 300 es
layout(location=0) in vec2 p; out vec2 vN;
void main(){ vN=p; gl_Position=vec4(p,0.,1.); }`;

const scene = (small: boolean) => { const full = (text: string, otherwise = '') => (small ? otherwise : text); return `#version 300 es
precision highp float; precision highp int; precision highp sampler3D;
in vec2 vN; out vec4 o;

layout(std140) uniform Jelly { vec4 J[${MAX * STRIDE + MAX * BUBBLES}]; };
#define B(i,k) J[(i)*${STRIDE}+(k)]
// 0-2  world to body, undoing place, size, stretch and shear
// 3-5  undoing its turn;  .w: cast it was, cast it will be, how far along
// 6-8  bend for xx yy zz; .w: true size of a step, how balled up, spare
// 9-11 bend for xy yz zx; .w: happy, blink, glow
// 12   bounding sphere
// 13   what the jelly soaks up;  .w: how readily it runs into its neighbours
// 14   what it glows with;       .w: spare
// 15-16 eyes and their radius
// 17   where he is against the wall, seen from here: x, y;  how far his colour spreads there;  how strong
#define BOUND(i) B(i,12)
#define SIG(i) B(i,13)
#define SCA(i) B(i,14)
#define BUB(i,k) J[${MAX * STRIDE}+(i)*${BUBBLES}+(k)]

${full(`uniform int uN, uBN, uRN;
uniform vec4 uBr[${BRIDGES * 3}];
uniform vec4 uTouch;
uniform vec4 uRip[4];
uniform float uRipA[4];
uniform sampler3D uVol;`, 'const int uN=1;')}
uniform vec3 uL;
uniform float uWave;

int gM, gB; vec2 gR;                     // bodies and bridges the current ray can meet, and between where
int gWho; float gLo;                     // who was nearest the last time anything was measured, and how near
bool gDye; vec3 gSig, gSca; float gW;    // while this is set, measuring also takes a little of everybody's colour

float smin(float a,float b,float k){ k=max(k,1e-3); float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }

// What he is when he is nothing else: a soft round slab, like a bar of soap, whose rim is never quite still.
// The same sums are in bake.ts for the pointer to feel.
float slab(vec3 x){
  float r=length(x.xy), a=r>1e-4?atan(x.y,x.x):0., w=1.+smoothstep(.1,.8,r)*(.011*sin(3.*a+uWave)+.003*sin(5.*a-uWave*.8+1.3)+.013*sin(2.*a-uWave*.5));
  float u=max(r/w,1e-3), v=max(abs(x.z)/${DEEP},1e-3), k=pow(pow(u,${SOFT})+pow(v,${SOFT}),1./${SOFT});
  float g=pow(k,1.-${SOFT})*length(vec2(pow(u,${SOFT}-1.)/w,pow(v,${SOFT}-1.)/${DEEP})), s=1./g;
  return (k-1.)*(k<1.?mix(s,min(s,.56),smoothstep(.1,.3,1.-k)):s*.95);
}
${full(`float mould(float slot, vec3 x){
  vec3 c=clamp(x,vec3(-${H}),vec3(${H}));
  int s=int(slot+.5);
  vec3 u=((c/${H}*.5+.5)*${RES - 1}.+.5)/${RES}.;
  float d=textureLod(uVol,(vec3(s&3,(s>>2)&3,s>>4)+u)/vec3(${ATLAS.join('.,')}.),0.).r, out_=length(x-c);
  return out_>0.?length(vec2(max(d,0.),out_)):d;
}`)}
vec3 unplace(int i, vec3 p){ vec4 a=B(i,0),b=B(i,1),c=B(i,2); return vec3(dot(a.xyz,p)+a.w,dot(b.xyz,p)+b.w,dot(c.xyz,p)+c.w); }
float body(int i, vec3 p){
  vec3 r=unplace(i,p), c=r/max(1.,length(r)/${H});
  vec4 q0=B(i,6), q1=B(i,7), r0=B(i,3), r1=B(i,4), r2=B(i,5);
  r-=q0.xyz*c.x*c.x+q1.xyz*c.y*c.y+B(i,8).xyz*c.z*c.z+B(i,9).xyz*c.x*c.y+B(i,10).xyz*c.y*c.z+B(i,11).xyz*c.z*c.x;
  vec3 x=vec3(dot(r0.xyz,r),dot(r1.xyz,r),dot(r2.xyz,r));
${full(`  bool set=abs(r2.w-1.)<=.001; float ball=0., d;
  if(r1.w<-.5||q1.w>.001||(!set&&r0.w<-.5)) ball=slab(x);
  if(r1.w<-.5) d=ball; else d=mould(r1.w,x);
  if(!set){ float was=ball; if(r0.w>-.5) was=mould(r0.w,x); d=mix(was,d,r2.w); }
  return mix(d,ball+.09,q1.w)*q0.w;`, '  return slab(x)*q0.w;')}
}
float rod(vec3 p, vec4 a, vec4 b){
  vec3 ba=b.xyz-a.xyz, pa=p-a.xyz; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-5),0.,1.);
  return length(pa-ba*h)-mix(a.w,b.w,h);
}
float map(vec3 p){
  float d=50.; gLo=50.; gWho=0;
  for(int i=0;i<uN;i++) if((gM>>i&1)==1){
    float b=body(i,p); if(b<gLo){ gLo=b; gWho=i; }
    if(gDye){ float w=exp(-max(b,0.)/(.22*SIG(i).w+.012)); gSig+=w*SIG(i).rgb; gSca+=w*SCA(i).rgb; gW+=w; }
    d=smin(d,b,SIG(i).w);
  }
${full(`  for(int j=0;j<uBN;j++) if((gB>>j&1)==1) d=smin(d,rod(p,uBr[j*3],uBr[j*3+1]),uBr[j*3+2].x);
  if(uTouch.w>0.) d=-smin(-d,length(p-uTouch.xyz)-uTouch.w,.16);
  for(int j=0;j<uRN;j++){ float r=length(p-uRip[j].xyz), t=uRip[j].w; d+=uRipA[j]*exp(-4.*t-r*1.3)*sin(15.*r-19.*t)*smoothstep(0.,.35,r+.2); }`)}
  return d;
}
void meet(vec4 s, vec3 ro, vec3 rd, int bit, inout int mask){
  vec3 q=ro-s.xyz; float b=dot(q,rd), h=b*b-dot(q,q)+s.w*s.w;
  if(h>0.){ h=sqrt(h); if(h>b){ mask|=1<<bit; gR=vec2(min(gR.x,max(-b-h,0.)),max(gR.y,-b+h)); } }
}
bool aim(vec3 ro, vec3 rd){
  gM=0; gB=0; gR=vec2(1e3,-1.);
  for(int i=0;i<uN;i++) meet(BOUND(i),ro,rd,i,gM);
${full('  for(int j=0;j<uBN;j++){ vec4 a=uBr[j*3], b=uBr[j*3+1]; vec3 c=(a.xyz+b.xyz)*.5; meet(vec4(c,length(a.xyz-c)+max(a.w,b.w)+.12),ro,rd,j,gB); }')}
  return (gM|gB)!=0;
}
// Two worlds: the one that was, and the one spreading over it from behind him. Each has its colour, its ink and its word.
${full(`uniform sampler2D uW0, uW1;
uniform vec4 uR0, uR1;         // each print: centre, half width, half height, on the wall
uniform vec2 uD;               // and its texels per unit
uniform vec3 uM0, uI0, uM1, uI1;
uniform vec4 uWipe;            // where the new one starts, how far it has got, how hard its edge still bends what it passes
uniform float uShock, uTime;`, 'uniform vec3 uM1;')}
uniform vec3 uEye, uRt, uUp, uFw;
uniform vec4 uLens;            // half-angles and lens shift
uniform float uPix;            // size of a pixel at distance 1
uniform vec3 uMilk;            // the light he stands in

float hash(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float box(vec2 p, vec2 b, float s){ vec2 d=smoothstep(b+s,b-s,abs(p)); return d.x*d.y; }
// The studio: milky walls, a dim ceiling, one big soft lamp, a strip and a back light. Crisp where his skin mirrors it,
// and blurred (1) where it is seen through him, or the lamp would look like a tile stuck to his belly.
vec3 studio(vec3 r, float blur){
  vec3 c=mix(uMilk*.92,uMilk*.46+.02,smoothstep(-.05,.8,r.y));
  c=mix(c,uMilk*.8,smoothstep(0.,-.5,r.y));
  if(r.y>.03){
    vec2 p=r.xz/r.y-vec2(-.62,.36);
    p=vec2(p.x*.96+p.y*.27,-p.x*.27+p.y*.96);
    c+=vec3(30.,29.,28.)*mix(1.,.13,blur)*box(p,vec2(.50,.34)*(1.-.4*blur),.05+1.05*blur);
  }
  vec2 s=vec2(atan(r.x,r.z),r.y);
  c+=vec3(9.,9.2,9.6)*mix(1.,.12,blur)*box(s-vec2(1.22,.22),vec2(.07,.46),.05+.5*blur);
  c+=vec3(4.2,4.,4.)*mix(1.,.3,blur)*box(s-vec2(-2.35,.42),vec2(.5,.22),.16+.5*blur);
  return c;
}
${full(`float letters(sampler2D w, vec4 R, float density, vec2 p, float px){
  vec2 u=(p-R.xy)/R.zw;
  return abs(u.x)>1.||abs(u.y)>1.?0.:textureLod(w,vec2(u.x*.5+.5,.5-u.y*.5),log2(max(px*density,1.))).r;
}`)}
// Where a ray that has missed every body lands.
// px is how far apart neighbouring rays are by now: where the jelly bends them hard, the set blurs.
vec3 backdrop(vec3 ro, vec3 rd, float px, float ink){
  float t=rd.z<-1e-4?(-${WALL}-ro.z)/rd.z:1e3;
  if(t>50.) return studio(rd,1.);
  vec2 q=(ro+rd*t).xy, far=(q-vec2(-.6,.8))*vec2(.72,.86);
  float deep=.5*smoothstep(1.2,8.5,length(far));
  // his colour hangs in the air behind him
  vec3 tint=vec3(1.);
  for(int i=0;i<uN;i++){ vec4 h=B(i,17); vec2 e=(q-h.xy)/h.z; tint*=mix(vec3(1.),.5+.5*SCA(i).rgb,h.w*exp(-dot(e,e))); }
${full(`  px*=max(t,1.);
  // the edge of the new world: a wobbling ring that swells the letters as it goes over them
  vec2 d=q-uWipe.xy; float l=length(d), a=atan(d.y,d.x);
  float x=l-uWipe.z*(1.+.045*sin(3.*a+uWipe.z*.9)+.03*sin(5.*a-uWipe.z*1.3+1.)+.016*sin(9.*a+uWipe.z*2.));
  float k=smoothstep(px*1.2,-px*1.2,x), ring=exp(-x*x*5.)*uWipe.w;
  vec2 p=q-d/max(l,.01)*ring*.34;
  p.y+=uShock*sin(p.x*3.1+uTime*21.)*.05*exp(-abs(p.x)*.12)+.014*sin(p.x*1.1+uTime*1.1);
  vec3 c0=uM0*mix(vec3(1.),uM0,deep), c1=uM1*mix(vec3(1.),uM1,deep);
  c0*=tint; c1*=tint;
  if(k<1.) c0=mix(c0,uI0,ink*letters(uW0,uR0,uD.x,p,px));
  if(k>0.) c1=mix(c1,uI1,ink*letters(uW1,uR1,uD.y,p,px));
  vec3 c=mix(c0,c1,k)*(1.+.10*ring*sign(-x));`, '  vec3 c=uM1*mix(vec3(1.),uM1,deep)*tint;')}
  // seen through jelly the wall is half as colourful, or cola on mint would turn to mud
  return mix(c,vec3(dot(c,vec3(.3,.6,.1))),(1.-ink)*1.9);
}

void main(){
  vec2 n=vN+uLens.zw;
  vec3 first=normalize(uFw+uRt*n.x*uLens.x+uUp*n.y*uLens.y), ro=uEye, rd=first;
  vec3 col=vec3(0.), thr=vec3(1.), sig=vec3(0.), sca=vec3(0.);
  float cover=1., way=1., size=1.; int who=0, turns=0, layers=0;
  bool live=aim(ro,rd); gDye=false;

  // Each turn follows the ray to the next skin: from outside in (way 1) or from inside out (way -1).
  for(int leg=0;leg<9;leg++){
    if(!live) break;
    bool in_=way<0.;
    float u=in_?.02:max(gR.x,.004), end=in_?8.:gR.y, best=1e3, at=u, lo=50.; bool hit=in_; int near=0;
    for(int k=0;k<76;k++){
      float d=way*map(ro+rd*u);
      if(d<(in_?.003:.0012+u*.00025)){ hit=true; near=gWho; lo=gLo; break; }
      if(leg==0){ float r=d/(u*uPix); if(r<best){ best=r; at=u; near=gWho; lo=gLo; } }
      u+=d*.94+(in_?.0015:0.);
      if(u>end) break;
    }
    if(!hit){ if(leg>0||best>=1.) break; u=at; cover=1.-smoothstep(0.,1.,best); }  // a near miss softens the outline
    vec3 P=ro+rd*u;
    bool loose=false;
    if(!in_){
      turns=0; who=near; size=max(B(who,6).w,.08);
${full(`      // too far from anybody to be part of them: a strand or a loose drop, with the colour of whoever it came from
      loose=lo>6.9*(.22*SIG(who).w+.012);
      if(loose){ sig=SIG(who).rgb; sca=SCA(who).rgb; for(int j=0;j<uBN;j++) if((gB>>j&1)==1){
        vec4 a=uBr[j*3], b=uBr[j*3+1], k=uBr[j*3+2]; int ia=int(k.y+.5), ib=int(k.z+.5);
        float h=clamp(length(P-a.xyz)/max(length(b.xyz-a.xyz),.01),0.,1.);
        sig=mix(SIG(ia).rgb,SIG(ib).rgb,h)*k.w; sca=mix(SCA(ia).rgb,SCA(ib).rgb,h); who=h<.5?ia:ib; size=max(a.w,.03);
      } }`)}
    }

    float stopAt=u, hide=0.; vec3 bead=vec3(0.), pick=vec3(0.), dim=vec3(1.);
    if(in_){
      // eyes and bubbles hung in this stretch
      for(int i=0;i<uN;i++) if((gM>>i&1)==1){
        vec3 q=unplace(i,ro), w=vec3(dot(B(i,0).xyz,rd),dot(B(i,1).xyz,rd),dot(B(i,2).xyz,rd));
        float happy=B(i,9).w; vec3 sq=vec3(1.,mix(.76,9.,B(i,10).w),1.);
        for(int k=0;k<2;k++){
          vec4 E=B(i,15+k); vec3 c=(q-E.xyz)*sq, d=w*sq;
          float a=dot(d,d), b=dot(c,d)/a, m=sqrt(max(dot(c,c)-b*b*a,0.));
          if(m<E.w&&b<0.&&-b<u+E.w*2.){
            float h=-b-sqrt((E.w*E.w-m*m)/a), v=smoothstep(E.w,E.w*.86,m); vec3 e=(c+d*h)/E.w;
            v*=mix(1.,smoothstep(.2,.1,abs(length(e.xy-vec2(0.,-.42))-.86))*smoothstep(-.12,.02,e.y),happy);
            vec3 ink=vec3(.006,.001,.003)+sca*.008+(smoothstep(.90,.945,dot(e,normalize(vec3(-.42,.5,.76))))+.55*smoothstep(.972,.985,dot(e,normalize(vec3(.42,-.36,.83)))))*(1.-happy);
            if(v>hide){ bead=ink; stopAt=max(h,0.); hide=v; }
          }
        }
        for(int k=0;k<${BUBBLES};k++){
          vec4 b4=BUB(i,k); if(b4.w<=0.) continue; vec3 c=q-b4.xyz;
          float a=dot(w,w), b=dot(c,w)/a, m=sqrt(max(dot(c,c)-b*b*a,0.))/b4.w;
          if(m<1.&&b<0.&&-b<u){ float ring=smoothstep(.45,.86,m)*smoothstep(1.,.9,m); vec3 e=(c-w*b)/b4.w; dim*=1.-.42*ring; pick+=(.55*smoothstep(.5,.1,length(e.xy-vec2(-.3,.36)))+.28*ring*smoothstep(.1,-.9,e.y))*exp(sig*b*.8); }
        }
      }
    }

    // Everything that still has to be measured here. On the way through him, the light gathered along the way: three
    // places, each looking back towards the lamp through whatever jelly there is. Then which way the skin faces,
    // and while we are there, what colour it is.
    float e=clamp(size*.04,.006,.04), l=0., deep=0.; vec3 N=vec3(0.);
    gDye=!in_&&!loose; gSig=gSca=vec3(0.); gW=0.;
    for(int s=in_?0:12;s<16;s++){
      int k=s>>2, j=s&3; float f=(k==0?.12:k==1?.44:.80)*u; vec3 c=vec3(((j+3)>>1)&1,(j>>1)&1,j&1)*2.-1.;
      float d=map(k<3?ro+rd*f+uL*(size*.44*float(j)):P+c*e);
      if(k>2){ N+=c*d; continue; }
      if(j==0){ deep=max(-d,0.); l=0.; } else l+=clamp(.5-d/(size*.3),0.,1.)*size*.44;
      if(j<3) continue;
      vec3 lit=.36*exp(-sig*l*.45)*(1.+8.*pow(clamp(l/(size*1.32),0.,1.),2.))+.14*uMilk*exp(-sig*deep*1.1);
      pick+=lit*sca*exp(-sig*f*.55)*(f<stopAt?1.:1.-hide)*(1.-exp(-u*1.25))*(k==1?.21:.15)*(1.+3.*B(who,11).w);
    }
    if(gDye){ sig=gSig/max(gW,1e-3); sca=gSca/max(gW,1e-3); gDye=false; }
    N=normalize(N);

    if(in_){
      col+=thr*pick;
      if(hide>0.){ col+=thr*dim*exp(-sig*stopAt*.5)*bead*hide; dim*=1.-hide; }
      thr*=dim*exp(-sig*u);
    }

    if(!in_){
      N=normalize(N+(sin(P.yzx*vec3(5.1,6.3,4.7)/size+vec3(0.,2.,4.))+.5*sin(P.zxy*vec3(11.,9.,13.)/size))*.011);
      float nv=-dot(N,rd); if(nv<.02){ N=normalize(N-rd*(.02-nv)); nv=.02; }
      float F=.036+.964*pow(1.-nv,5.);
      col+=thr*min(studio(reflect(rd,N),0.)*F,vec3(1.5));
      thr*=1.-F; rd=refract(rd,N,1./1.35); ro=P; way=-1.;
    } else {
      vec3 D=refract(rd,-N,1.35); bool leaves=dot(D,D)>.2;
      col+=thr*.05*min(studio(reflect(rd,-N),.35),vec3(14.))*exp(-sig*size*.7);
      if(!leaves&&turns<1){ rd=reflect(rd,-N); ro=P+rd*.02; turns++; }
      else {
        if(leaves) rd=normalize(D);
        ro=P; way=1.; layers++;
        live=layers<3&&max(thr.r,max(thr.g,thr.b))>.015&&aim(ro,rd);
        if(live) ro+=rd*.004;
      }
    }
  }
  float spread=min(length(fwidth(rd))*.8,.5);
  // what is behind it all, and where the outline is soft once more, with nothing in the way
  int looks=cover<1.?2:1;
  for(int k=0;k<looks;k++){
    bool thru=k==0&&layers>0; vec3 b=backdrop(k==0?ro:uEye,k==0?rd:first,thru?max(uPix,spread):uPix,thru?.72:1.);
    if(k==0) col+=thr*b; else col=mix(b,col,cover);
  }
  // keep the backdrop's own colour exact, and only round off the brightest light
  col=mix(col,.9+.1*tanh((col-.9)*10.),step(vec3(.9),col));
  col=pow(max(col,0.),vec3(1./2.2))+(hash(gl_FragCoord.xy)-.5)/255.;
  o=vec4(col,dot(col,vec3(.299,.587,.114)));
}`; };

export const FS = scene(false), FS_SMALL = scene(true);

/** Smooths the last jagged edges and puts the picture on screen. */
export const FS_POST = `#version 300 es
precision highp float; in vec2 vN; out vec4 o; uniform sampler2D uT; uniform vec2 uS;
void main(){
  vec2 u=vN*.5+.5; vec4 m=textureLod(uT,u,0.);
  float nw=textureLodOffset(uT,u,0.,ivec2(-1,1)).a, ne=textureLodOffset(uT,u,0.,ivec2(1,1)).a, sw=textureLodOffset(uT,u,0.,ivec2(-1,-1)).a, se=textureLodOffset(uT,u,0.,ivec2(1,-1)).a;
  float lo=min(m.a,min(min(nw,ne),min(sw,se))), hi=max(m.a,max(max(nw,ne),max(sw,se)));
  if(hi-lo>max(.035,hi*.09)){
    vec2 d=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se)); float r=max((nw+ne+sw+se)*.03125,.0078);
    d=clamp(d/(min(abs(d.x),abs(d.y))+r),-8.,8.)/uS;
    vec3 a=.5*(textureLod(uT,u-d/6.,0.).rgb+textureLod(uT,u+d/6.,0.).rgb), b=a*.5+.25*(textureLod(uT,u-d*.5,0.).rgb+textureLod(uT,u+d*.5,0.).rgb);
    float l=dot(b,vec3(.299,.587,.114)); m.rgb=l<lo||l>hi?a:b;
  }
  o=vec4(m.rgb,1.);
}`;
