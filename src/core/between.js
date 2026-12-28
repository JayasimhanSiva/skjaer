// The picture between two frames of a move. The page has 64 pictures of a way of the camera; this one calculates what the camera sees anywhere between two of them, so that a slow scroll moves the picture
// by parts of a pixel and not by 70. A rough shape of the world (rock, speaker, sea, sky; one mesh for all moves) says how far away every point of the window is. That point is looked up in both neighbouring
// frames with their cameras, the frame in which something stands in front of it is left out, and the two are mixed by nearness. On a real frame the sum is exactly that frame, whatever the mesh is like.
// Rules that were found by comparing with rendered frames: ONE pass straight into the window with bilinear lookups (cubic is too sharp, a second pass too soft); hidden is only what
// something in front shifts against by more than a few px between the camera of the frame and the one that is drawn (so a real frame is itself); what stands in front is widened by 2 px, so that its soft edge travels
// with it; what both frames hide is taken from beside it, in the frames and not in the finished window, and only from what is as far away; outside of both frames the rim of the one that is less far off goes on.
// The outline of the speaker is out of focus in the close pictures (Move 4: up to 30 px on each side), and that blur lies on the sea beside the mesh. So, beside the outline, two answers are mixed: close to it the blur
// moves with the outline, farther out the sea moves as the sea does, and it is never taken from where a neighbouring frame has the blur (24 December: dark specks and a torn strip in the sea when the scroll stopped there).
// Where the renderer has given the sea and the rock without the speaker, with a mask of how much of every point is speaker (Move 4, frames 16 to 46), nothing has to be guessed there (SPLIT, 24 December): the speaker with its blur and its
// drops is cut out of both frames, F - (1 - mask) * backdrop, and goes with its own outline; behind it lies the backdrop, which goes with the sea and the rock. On a real frame the two add up to that frame again.
// Cameras: { o: place, r: turn (3 rows, row by row), l: lens / sensor, x, y: shift }. A camera looks along -z of its own axes. All of it in metres of the world.

import { FINE } from './fine.js'
import { env, tried } from './env.js'

const NEAR = 0.08                                      // metres; the camera comes as near as 0.113 (end of Move 4), and what is nearer than this is not drawn. Depth is kept as 1 - NEAR / z: even in 1 / z, and that is what a shift in the picture is made of
const TOP = 0.165                                      // metres: the body of the speaker without the crown (its outline when seen from the side)
const ROCK = '-1.9'                                    // metres from the foot of the speaker: what is higher, and not farther than 8 m, is rock; the sea lies at -2.23
const BIG = 1920                                       // the thresholds in px were found in frames of this width
/** fill: how many of the seven steps are searched for what stands behind something (for the measurements: 0 none). */
// wide: by how many points of the half-size map something in front is widened there, so that its soft edge does not stay behind on what it covers
// band: within how many px of something in front a point of the window still belongs to it. Both 1 (24 December): with 2 a light line ran along the second edge of the rock (Move 3, frame 47)
// soft: how many times as wide as the blur of the lens that strip is. 1 and 1.6 inside were the best of 0, 1, 1.25, 1.7 against rendered frames (Move 4: 42 out of 40 and 44, strip along the outline 51 of 255 without, 5 with)
export const tune = { fill: 7, wide: 1, band: 1, soft: 1, split: 1, shore: 1, deep: 0, strap: 1 }

const MESH = `#version 300 es
layout(location=0) in vec3 p;uniform vec3 lo,size,o,lens;uniform mat3 inv;uniform vec4 at;uniform float ar;
void main(){vec3 c=inv*(lo+p*size-o);vec2 f=vec2(.5-lens.y,.5-lens.z);
// place in the frame (0 to 1, from the top left) times depth, then the place in the target
vec2 q=(at.xy+at.zw*f)*-c.z+at.zw*vec2(lens.x*c.x,-lens.x*c.y*ar);gl_Position=vec4(2.*q.x+c.z,-c.z-2.*q.y,-c.z-2.*${NEAR.toFixed(2)},-c.z);}`
const NONE = '#version 300 es\nprecision highp float;void main(){}'
const QUAD = `#version 300 es
layout(location=0) in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}`
// How near the nearest thing is, seen from a frame, at half its size. x: a little widened, y: as it is
const FRONT = `#version 300 es
precision highp float;uniform highp sampler2D z;uniform int wide;out vec4 o;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(z,0)-1;float d=1.,e=texelFetch(z,p,0).r;for(int y=-2;y<3;y++)for(int x=-2;x<3;x++)if(x*x+y*y<=wide*wide)d=min(d,texelFetch(z,clamp(p+ivec2(x,y),ivec2(0),m),0).r);o=1.-vec4(d,e,d,e);}`
// The edge of the rock, seen against the sea, without the speaker. r: how much rock lies there, g: that times how near it is; then blurred as the lens blurs that edge. So r says how much rock is mixed into a point, and g / r how near that
// rock is. It reaches a quarter of the window beyond every side: a blur of 100 px and more at the side of the picture has its rock out there
const SHORE = `#version 300 es
precision highp float;precision highp sampler2D;in vec2 v;out vec4 o;uniform highp sampler2D z;uniform vec4 at;uniform vec3 eye,lt,spot;uniform vec2 px;uniform mat3 turn;uniform float ar;
void main(){o=vec4(0);for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec2 p=v+(vec2(i,j)-.5)*.5*px,u=(vec2(p.x,1.-p.y)-at.xy)/at.zw;float a=1.-textureLod(z,p,0.).r;
vec3 w=eye+turn*vec3((u.x-.5+lt.y)/lt.x,(.5-u.y-lt.z)/(lt.x*ar),-1.)*${NEAR.toFixed(2)}/max(a,2e-5)-spot;float r=float(w.z>${ROCK}&&a>.01);o+=vec4(r,r*a,0,1)*.25;}}`
const BLUR = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D n;uniform vec2 way;uniform float wide;
void main(){vec4 s=vec4(0);float t=0.;for(int i=-16;i<17;i++){float x=float(i),g=exp(-.5*x*x/(wide*wide));s+=textureLod(n,v+way*x,0.)*g;t+=g;}o=s/t;}`
const ROOM = 0.25, MW = 240, MH = 140                  // that quarter, and the size of these small maps
// ?try=rim counts the upper rim of the plain cylinder as an outline again: a level cut through the drops below the shoulder (Move 4, 22 to 24), for comparing
const RIM = tried('rim')
/** How much a point ON the speaker goes with its outline: only the outline at its sides, running out towards the shoulder. iz: how near the outline is (past, y). No lookup */
const FLANK = `float flank(vec3 e,vec3 r,float l,float iz){vec2 h=spot.xy-e.xy;float D=length(h),k=min(body.x*body.x/(D*D),.9),m=l*frame.x*iz;h/=D;vec3 P=e+r/iz-spot;float x=(abs(P.x*h.y-P.y*h.x)-body.x*sqrt(1.-k))*m;return x<3.?(1.-st(.3,1.,max(-x,0.)/(1.6*rim.z)))*(1.-st(-1.6*rim.z,0.,(P.z-body.y)*m)):0.;}`
// The sun goes round while the camera moves, so between two frames the shadow of the speaker stands somewhere else than in either of them. On the rock round it each point says how much sun reaches it (LIT: the rings of the body and of the strap, thrown away from the sun), in both
// frames and in the picture that is drawn: the light of the frame is taken out of its colour and the right one is put in. Half the sun is more than half the brightness of a picture, so it is mixed squared. compared with rendered frames
const RINGS_ = [[0.00000, 0.05400, 0.00000, 0.16620], [0.00000, 0.05312, 0.00000, 0.16950], [0.00000, 0.05070, 0.00000, 0.17192], [0.00000, 0.04740, 0.00000, 0.17280], [0.00000, 0.03590, 0.00000, 0.18200], [0.05600, 0.00800, 0.12100, 0.15300], [0.06400, 0.00850, 0.15600, 0.17600], [0.06900, 0.00800, 0.16600, 0.18100]]
const SUN = `uniform vec4 sun[3];uniform vec3 open_[2],shade_[2],curve_[2],thin;
const vec4 ring[${RINGS_.length}]=vec4[](${RINGS_.map((r) => `vec4(${r.map((v) => v.toFixed(5)).join()})`).join()});const vec2 LOOP=vec2(0.68200,0.73135);
/** p: metres from the foot of the speaker. s: where the shadow goes for each metre of height (x y), the same as a length on level ground, how soft it is for each metre of height. less: so much thinner than drawn (the edge in the frames lies there). */
float thrown(vec3 p,vec4 s,int a,int b,float less){float d=9.,far=0.,al=0.;vec2 dir=normalize(s.xy);for(int i=a;i<b;i++){vec4 r=ring[i];vec2 q=p.xy-LOOP*r.x;float t=clamp(dot(q,s.xy)/dot(s.xy,s.xy),r.z>0.?max(0.,r.z-p.z):0.,max(0.,r.w-p.z));q-=s.xy*t;float n=max(length(q),1e-5),e=n-r.y;if(e<d){d=e;far=t;al=dot(q,dir)/n;}}
float w=max(.0006,far*s.w*sqrt(1.+al*al*s.z*s.z));return smoothstep(-w,w,d+less);}
/** Can a point have anything to do with the shadow? One long round shape round all three, a little too large (reach.py): only there the rings are gone through. */
bool reach(vec3 p,vec4 s){float t=clamp(dot(p.xy,s.xy)/dot(s.xy,s.xy),0.,.25),r=.08+(t+.05)*s.w*sqrt(1.+s.z*s.z);vec2 q=p.xy-s.xy*t;return dot(q,q)<r*r;}
/** The body, and the strap: a band bent to a loop, so a little light comes through. */
float lit(vec3 p,vec4 s,float less){return thrown(p,s,0,5,less)*(1.-0.62*(1.-thrown(p,s,5,8,0.)));}
vec3 toRgb(vec3 h){h.yz-=128./255.;return vec3(h.x+1.5748*h.z,h.x-.187324*h.y-.468124*h.z,h.x+1.8556*h.y);}
vec3 toYcc(vec3 c){float y=dot(c,vec3(.2126,.7152,.0722));return vec3(y,(c.b-y)/1.8556+128./255.,(c.r-y)/1.5748+128./255.);}
/** The light on a stone in frame i, squared, as a share of its sunny colour u. Inside the soft edge red comes back a little sooner than blue, as in the renders (ramp.py). */
vec3 level(int i,float l,vec3 u){vec3 g=shade_[i]*pow(max(u,vec3(.05)),curve_[i]-1.);g*=g;return g+(1.-g)*(l+vec3(.14,.04,-.12)*l*(1.-l));}
/** The colour c of a point in frame i (l: its sun there) under the sun of the picture (m); a: how alike the two are. */
vec3 relit(int i,vec3 c,float l,float m,float f,out float a){c=max(toRgb(c),vec3(0));vec3 u=c;for(int k=0;k<3;k++)u=c/sqrt(level(i,l,clamp(u,.05,1.)));u=min(u,vec3(1.2));
vec3 to=mix(open_[0],open_[1],f),g=sqrt(mix(level(0,m,u/open_[i]*open_[0]),level(1,m,u/open_[i]*open_[1]),f)/level(i,l,u))*to/open_[i];a=1./(1.+12.*abs(log(g.g)));return toYcc(c*g);}`
const PLAIN = env.phone || tried('plainsun')
const LIGHT_ = PLAIN ? 'vec3 h=(crisp(ya,ca,A.xy)*wa+crisp(yb,cb,B.xy)*wb)/(wa+wb);' : `vec3 ha=crisp(ya,ca,A.xy),hb=crisp(yb,cb,B.xy);float r2=dot(w3.xy,w3.xy);
if(sun[0].z>0.&&abs(w3.z)<.06&&r2>.00292&&r2<.3&&on<.5&&reach(w3,sun[2])){float l0=lit(w3,sun[0],thin.x),l1=lit(w3,sun[1],thin.y),l2=lit(w3,sun[2],thin.z),p0,p1;if(min(l0,min(l1,l2))<.999&&max(l0,max(l1,l2))>.001){ha=relit(0,ha,l0,l2,f,p0);hb=relit(1,hb,l1,l2,f,p1);wa*=p0;wb*=p1;}}
vec3 h=(ha*wa+hb*wb)/(wa+wb);`
/** tail: what the picture does in the window, the same lines as for a whole frame (reel.js). */
const mixer = (tail) => `#version 300 es
precision highp float;precision highp sampler2D;in vec2 v;out vec4 o;
uniform sampler2D ya,ca,yb,cb,na,nb;uniform highp sampler2D z;uniform vec4 at;uniform vec2 side,px,frame;uniform float k,edge,lid,nook;
uniform sampler2D ys,cs,ns;uniform mat3 ms;uniform vec3 ts,ls;uniform vec2 read,still;
uniform mat3 turn,ma,mb,ra,rb;uniform vec3 eye,ta,tb,lt,la,lb,spot,oa,ob,rim;uniform vec2 body;uniform float f,mid,baseA,baseB,ar,scale,band;uniform int fill;
${FINE}${PLAIN ? '' : '\n' + SUN}
float s(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
float st(float a,float b,float x){return s((x-a)/(b-a));}
/** Where a point stands in a frame: place (0 to 1, from the top left), and how near it is there. */
vec3 into(vec3 c,vec3 l,float iz){float d=max(-c.z,1e-6);return vec3(.5+l.x*c.x/d-l.y,.5-l.x*ar*c.y/d-l.z,iz/d);}
/** How near the nearest thing is at a place of a frame (1 / metres). */
vec2 front(sampler2D n,vec2 p){return textureLod(n,vec2(p.x,1.-p.y),0.).rg/${NEAR.toFixed(2)};}
/** x: how much a frame counts at a point, y: is the point seen there. base: px by which something 1 / m nearer shifts on the way from the camera of the frame to the one that is drawn: nothing on a real frame, so that one is itself. */
// on: the point lies on the speaker. Then the frame has to show the speaker there, too, or a light edge of what lies behind it runs along its outline
vec2 seen(sampler2D n,vec3 p,float base,float on){vec2 s=(front(n,p.xy)-p.z)*base,e=min(p.xy,1.-p.xy)*frame;float i=min(e.x,e.y),free=(1.-st(2.,6.,s.x))*(1.-on*st(2.,6.,-s.y));
return vec2(free*(st(-1.,rim.z>.5?40.:8.,i)+.002*exp(min(i,0.)/8.))+1e-5*exp(min(i,0.)/8.)+1e-7,free*(1.-st(0.,3.,-i)));}
/** x: how many px of a frame beside the outline of the speaker a point lies (less than 0: on it), y: how near that outline is. e: where the camera is, r: the line of sight (its -z is 1), l: its lens. */
vec2 past(vec3 e,vec3 r,float l){vec2 h=spot.xy-e.xy;float D=length(h),k=min(body.x*body.x/(D*D),.9);h/=D;float t=D*(1.-k)/max(dot(r.xy,h),1e-4);vec3 P=e+r*t-spot;
vec2 q=vec2(abs(P.x*h.y-P.y*h.x)-body.x*sqrt(1.-k),P.z-body.y);return vec2((length(max(q,0.))+min(max(q.x,q.y),0.))*l*frame.x/t,1./t);}
${FLANK}
/** Inside the frame, falling off at its rim. */
float edges(vec2 p){vec2 e=min(p,1.-p)*frame;return st(-1.,8.,min(e.x,e.y))+1e-6;}
// Over 12 px, and at the rim of a frame over 40: beside an outline that is out of focus the background is soft, too, and a place where one of the frames stops counting would be seen in it as a fine upright step
/** 1 where a frame has the blur of the outline: nothing that lies behind it is to be taken from there, as long as the frame is not the one that is drawn. */
float haze(vec3 p,float iz,vec3 e,mat3 m,vec3 l,float r,float base){if(r<.5)return 0.;vec2 g=past(e,m*vec3((p.x-.5+l.y)/l.x,(.5-p.y-l.z)/(l.x*ar),-1.),l.x);return iz<g.y*.8?(1.-st(.8*r,.8*r+12.*scale,g.x))*st(2.,6.,(g.y-p.z)*base):0.;}
vec3 tone(sampler2D y,sampler2D c,vec2 p){return vec3(textureLod(y,p,0.).r,textureLod(c,p,0.).rg);}
vec3 crisp(sampler2D y,sampler2D c,vec2 p){return vec3(grain(y,p,read),textureLod(c,p,0.).rg);}
/** What stands beside a hidden point, sideways away from the speaker and upwards (over the shore), in one of the two real frames: they show more of it than this window does. Only what is as far away as the point. */
const float K[7]=float[7](3.,7.,13.,21.,31.,43.,57.);
void beside(sampler2D n,sampler2D y,sampler2D c,vec3 p,float base,float w,float way,float r_,inout vec4 sum){
float out_=(way>0.?1.-p.x:p.x)*frame.x;if(out_<48.*scale)way=-way;                 // at the rim of the picture there is nothing further out: inwards
for(int i=0;i<fill;i++)for(int j=0;j<2;j++){vec2 q=p.xy+(j<1?vec2(way*(1.6*K[i]*scale+r_),0):vec2(0,-K[i]*scale))/frame,e=2./frame;float r=q.y;q.y=clamp(q.y,e.y,1.-e.y);if(q.x<e.x||q.x>1.-e.x)continue;r=q.y==r?1.:.02;      // above and below the rim of the frame is repeated, but only where nothing else is found

float z=front(n,q).x,g=w*(j<1?1.:.6)*(1.-st(2.,6.,(z-p.z)*base))*(1.-st(1.25,1.8,z/max(p.z,1e-5)))*exp(-K[i]/12.)*r;if(g>0.)sum+=vec4(tone(y,c,q),1)*g;}}
void main(){vec2 q=vec2(v.x,1.-v.y),u=(q-at.xy)/at.zw,c=vec2(q.x,1.-q.y),w=band*at.zw/frame;
// how far away the point is: the nearest within 2 px, so that a soft edge travels with what it belongs to
float d=textureLod(z,c,0.).r;d=min(d,min(min(textureLod(z,c+w,0.).r,textureLod(z,c-w,0.).r),min(textureLod(z,c+vec2(w.x,-w.y),0.).r,textureLod(z,c+vec2(-w.x,w.y),0.).r)));
float iz=max((1.-d)/${NEAR.toFixed(2)},2e-4),dense=abs(dFdx(u.x))*float(textureSize(ys,0).x);vec3 ray=vec3((u.x-.5+lt.y)/lt.x,(.5-u.y-lt.z)/(lt.x*ar),-1.);
vec3 A=into(ma*ray+ta*iz,la,iz),B=into(mb*ray+tb*iz,lb,iz),w3=eye+turn*ray/iz-spot;
float on=float(w3.z>.004&&w3.z<.24&&dot(w3.xy,w3.xy)<.007225),share=0.;vec2 a_=seen(na,A,baseA,on),b_=seen(nb,B,baseB,on),g=vec2(0);
// share: how much of the point belongs to the blur of the outline, which goes with it, outside and a little farther inside (without that a pale fringe ran along the edge). No loop round all of this: written like that, the page hung for four minutes in a test on 24 December. Why is not known
if(rim.z>.5){g=past(eye,turn*ray,lt.x);if(on>.5)share=${RIM ? 'g.x<3.?1.-st(.3,1.,max(-g.x,0.)/(1.6*rim.z)):0.' : 'flank(eye,turn*ray,lt.x,g.y)'};else{share=g.x<rim.z&&iz<g.y*.8?1.-st(.3,1.,g.x/rim.z):0.;a_*=1.-haze(A,iz,oa,ra,la,rim.x,baseA);b_*=1.-haze(B,iz,ob,rb,lb,rim.y,baseB);}}
float wa=(1.-f)*a_.x+1e-9,wb=f*b_.x+1e-9,best=max(f<.98?a_.y:0.,f>.02?b_.y:0.);
${LIGHT_}
float found=0.;if(best<(rim.z>.5?.99:.7)&&on<.5){vec4 sum=vec4(0);float side_=u.x>mid?1.:-1.;beside(na,ya,ca,A,baseA,1.05-f,side_,rim.x+10.*scale*step(.5,rim.z),sum);beside(nb,yb,cb,B,baseB,f+.05,side_,rim.y+10.*scale*step(.5,rim.z),sum);
h=mix(h,sum.rgb/max(sum.a,1e-6),(rim.z>.5?1.-best:1.-st(.2,.7,best))*clamp(sum.a/.004,0.,1.));found=sum.a;}
// neither frame shows what lies here, and nothing was found beside it: never a piece of the speaker, which is what the frames have at these places. What the frames show at the same place of the window counts, or farther out, as long as it is
// background there too
if(best<.05&&on<.5){vec4 own=vec4(0);float out_=u.x>mid?1.:-1.;for(int i=0;i<9;i++){float r=float(i);vec2 q=i<5?u+vec2(out_*.09*r,0):vec2(u.x+out_*.05*(r-5.),u.y-.12*(r-4.)),e=3./frame;q=clamp(q,e,1.-e);float g=exp(-1.6*r);
float za=front(na,q).x,zb_=front(nb,q).x,wa_=(1.05-f)*g*(1.-st(1.25,1.8,za/max(iz,1e-5)))*(za<.3*iz?.02:1.),wb_=(f+.05)*g*(1.-st(1.25,1.8,zb_/max(iz,1e-5)))*(zb_<.3*iz?.02:1.);own+=vec4(tone(ya,ca,q),1)*wa_+vec4(tone(yb,cb,q),1)*wb_;}
if(own.a>1e-9)h=mix(own.rgb/own.a,h,max(st(.0,.05,best),clamp(found/.004,0.,1.)));}
if(share>0.){A=into(ma*ray+ta*g.y,la,g.y);B=into(mb*ray+tb*g.y,lb,g.y);wa=(1.-f)*edges(A.xy);wb=f*edges(B.xy);h=mix(h,(tone(ya,ca,A.xy)*wa+tone(yb,cb,B.xy)*wb)/(wa+wb),share);}
// The still that stood there before the move goes with the camera over the first frames: it has more points than they have. Only on the speaker, where nothing stands in front of it or within 3 px beside it, and softly at the rim of the still.
// still: how much of it, and how far (px, for something 1 m away) its camera is from the one that is drawn. The light on the metal moves with the camera, so it has to be gone after a few frames (take.js, carried)
// Read as the page reads it at rest: points between two are mixed, and only a still with fewer points than the window has is read more finely. Always finely, the holes turned darker at the very first step
if(still.x>0.&&on>.5){vec3 C=into(ms*ray+ts*iz,ls,iz);vec2 n=front(ns,C.xy),e=min(C.xy,1.-C.xy)*frame;float lie=max(abs(n.x-C.z),abs(n.y-C.z))*still.y;h=mix(h,vec3(grain(ys,C.xy,vec2(.6,1.-st(.94,1.,dense))),textureLod(cs,C.xy,0.).rg),still.x*(1.-share)*(1.-st(1.,4.,lie))*st(0.,clamp(still.y*.5,1.,80.),min(e.x,e.y)));}
h.yz-=128./255.;vec3 r=vec3(h.x+1.5748*h.z,h.x-.187324*h.y-.468124*h.z,h.x+1.8556*h.y);
${tail}`

// s371: ?try=shore takes the change to the margin of a backdrop as it was before, with a fixed hundredth: a sharp line along the shore (up to 8.9 of 255, now 1.8), for comparing
const OLD_SHORE = tried('shore')
// s373: ?try=rows leaves the thin bright rows in the rock as they were
const ROWS = !OLD_SHORE && !tried('rows')

/** The same with backdrops: a program of its own, so that the other stays as short as it is. ba, bb: r g b the backdrop (brightness and colour), a the mask. zb: the depth of the window without the speaker; na, nb: b a how near things are without it. */
const split = (tail) => `#version 300 es
precision highp float;precision highp sampler2D;in vec2 v;out vec4 o;
uniform sampler2D ya,ca,yb,cb,na,nb,ba,bb,ea,eb,et;uniform highp sampler2D z,zb;uniform vec4 at,room;uniform vec2 side,px,frame,body,read;uniform float k,edge,lid,nook;
uniform mat3 turn,ma,mb;uniform vec3 eye,ta,tb,lt,la,lb,spot,rim;uniform float f,baseA,baseB,ar,band,shore,deep,strap;
${FINE}
float s(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
float st(float a,float b,float x){return s((x-a)/(b-a));}
vec3 into(vec3 c,vec3 l,float iz){float d=max(-c.z,1e-6);return vec3(.5+l.x*c.x/d-l.y,.5-l.x*ar*c.y/d-l.z,iz/d);}
vec4 front(sampler2D n,vec2 p){return textureLod(n,vec2(p.x,1.-p.y),0.)/${NEAR.toFixed(2)};}
float edges(vec2 p){vec2 e=min(p,1.-p)*frame;return st(-1.,40.,min(e.x,e.y))+1e-5*exp(min(min(e.x,e.y),0.)/8.)+1e-7;}
/** How much a frame counts at a point: s how near the nearest thing is there. */
float seen(float s_,vec3 p,float base,float on){float d=(s_-p.z)*base;return (1.-st(2.,6.,d))*(1.-on*st(2.,6.,-d))*edges(p.xy)+1e-7;}
vec2 past(vec3 e,vec3 r,float l){vec2 h=spot.xy-e.xy;float D=length(h),k=min(body.x*body.x/(D*D),.9);h/=D;float t=D*(1.-k)/max(dot(r.xy,h),1e-4);vec3 P=e+r*t-spot;
vec2 q=vec2(abs(P.x*h.y-P.y*h.x)-body.x*sqrt(1.-k),P.z-body.y);return vec2((length(max(q,0.))+min(max(q.x,q.y),0.))*l*frame.x/t,1./t);}
${FLANK}
vec2 rocky(sampler2D m,vec2 p){vec2 e=textureLod(m,(vec2(p.x,1.-p.y)+${ROOM})/${1 + 2 * ROOM},0.).rg;return vec2(e.r,e.g/max(e.r,1e-4)/${NEAR.toFixed(2)});}
vec3 crisp(sampler2D y,sampler2D c,vec2 p){return vec3(grain(y,p,read),textureLod(c,p,0.).rg);}
// room: how far the backdrop reaches past the frame, left, top, right, below, in shares of the frame (e.room; nothing: 0). Water that has run out of both frames is still on it (upright Move 5, 26 December)
vec2 field(vec2 p){return (p+room.xy)/(1.+room.xy+room.zw);}
vec4 behind(sampler2D b,vec2 p){return textureLod(b,field(p),0.);}
float rim_(vec2 p){vec2 e=min(p,1.-p)*frame;return min(e.x,e.y);}
/** How well a frame knows a point that lies outside its picture but on its backdrop, 0 to 1. It fills what the frames themselves leave open (main): with a fixed small share the change to it came within a few px, a line along the shore (26 December). s_: how near the nearest thing is there; that map reaches as far as the backdrop (look, box). */
float outer(float s_,vec3 p,float base){if(room==vec4(0))return 0.;float x=rim_(p.xy);vec2 e=min(p.xy+room.xy,1.+room.zw-p.xy)*frame;return ${OLD_SHORE ? '.01*' : ''}(1.-st(-1.,40.,x))*st(0.,20.,min(e.x,e.y))*(1.-st(2.,6.,(s_-p.z)*base));}
/** Sea and rock at a place of a frame: the frame itself where the speaker has no part in it, otherwise the backdrop. The frame counts right up to its rim: changed 2 px before it, the last row of the rock went soft (up to 8.3 of 255, now 1.1; s372) */
vec3 ground(sampler2D y,sampler2D c,sampler2D b,vec2 p){vec4 g=behind(b,p);float m_=st(0.,.025,g.a);if(room!=vec4(0))m_=max(m_,1.-st(-1.,0.,rim_(p)));return mix(crisp(y,c,p),g.rgb,m_);}
/** What the speaker alone gives to a place of a frame, and how much of it is the speaker. */
vec4 only(sampler2D y,sampler2D c,sampler2D b,vec2 p){vec4 g=behind(b,clamp(p,0.,1.));return vec4((crisp(y,c,p)-(1.-g.a)*g.rgb)*st(0.,.025,g.a),g.a);}
// The loop of the strap stands up to 23 mm out of the round body, on one side only (HOOK: its middle from the foot of the speaker, in a ball of 36 mm). Beside it the blur and the edge go with the depth of the strap and not with that of
// the body behind it: with that one the loop was drawn a second time a few px beside itself, and its seam broke where the outline of the body passes behind it (25 December, Move 5, frames 37 to 39)
const vec3 HOOK=vec3(.0438,.0487,.153);
/** x: how near the speaker is beside a point of the window that does not lie on it, 0: it is not there. y: how many px of the frame away. iz: only what is nearer than this counts. It must be nearer than everything behind the
 *  speaker: seen against the sea the edge of the rock is a nearer thing, too, and drew strokes of leather into the row above it (25 December, 38 to 39) */
vec2 beside(vec2 c,float iz,vec2 w,float R){for(int k=1;k<5;k++){float r=R*float(k*k)/16.,n=0.;for(int i=0;i<10;i++){float a=(float(i)+.5*float(k&1))*.6283185;float m=(1.-textureLod(z,c+vec2(cos(a),sin(a))*r*w,0.).r)/${NEAR.toFixed(2)};if(m>iz)n=max(n,m);}if(n>0.)return vec2(n,r);}return vec2(0);}
float near(highp sampler2D z,vec2 c,vec2 w){float d=textureLod(z,c,0.).r;d=min(d,min(min(textureLod(z,c+w,0.).r,textureLod(z,c-w,0.).r),min(textureLod(z,c+vec2(w.x,-w.y),0.).r,textureLod(z,c+vec2(-w.x,w.y),0.).r)));return max((1.-d)/${NEAR.toFixed(2)},2e-4);}
void main(){vec2 q=vec2(v.x,1.-v.y),u=(q-at.xy)/at.zw,c=vec2(q.x,1.-q.y),w=band*at.zw/frame;vec3 ray=vec3((u.x-.5+lt.y)/lt.x,(.5-u.y-lt.z)/(lt.x*ar),-1.),R=turn*ray;
// what lies behind, as if the speaker were not there
float iz=near(zb,c,w),h3=(eye+R/iz-spot).z;vec3 A=into(ma*ray+ta*iz,la,iz),B=into(mb*ray+tb*iz,lb,iz);float na_=front(na,field(A.xy)).z,nb_=front(nb,field(B.xy)).z,xa=outer(na_,A,baseA),xb=outer(nb_,B,baseB),a_=seen(na_,A,baseA,0.),b_=seen(nb_,B,baseB,0.),k_;vec2 cov=vec2(0);
// sea beside the edge of the rock: a frame in which the blur of that edge lies on the point does not count, if the edge has moved since
if(shore>0.&&h3<=${ROCK}){cov=rocky(et,q);vec2 e=rocky(ea,A.xy);k_=1.-st(.02,.35,e.x)*st(2.,6.,(e.y-A.z)*baseA);a_*=k_;xa*=k_;e=rocky(eb,B.xy);k_=1.-st(.02,.35,e.x)*st(2.,6.,(e.y-B.z)*baseB);b_*=k_;xb*=k_;}
// a row of rock that a small ridge hides in one frame takes the ridge in front of it, and not the margin of the other frame, which knows it from another side: that drew thin bright rows into the rock (7.8 of 255, now 2.7; s373)
${ROWS ? `if(room!=vec4(0)&&h3>${ROCK}){float ia=st(-1.,1.,rim_(A.xy)),ib=st(-1.,1.,rim_(B.xy));a_=max(a_,.02*ia);b_=max(b_,.02*ib);xa*=1.-ib;xb*=1.-ia;}` : ''}
${OLD_SHORE ? 'a_+=xa;b_+=xb;' : 'k_=1.-max(a_,b_);a_+=xa*k_;b_+=xb*k_;'}
float wa=(1.-f)*a_+1e-9,wb=f*b_+1e-9;vec3 g=(ground(ya,ca,ba,A.xy)*wa+ground(yb,cb,bb,B.xy)*wb)/(wa+wb);
// and what the lens mixes of the rock into it goes with the rock
if(cov.x>.004){float m_=max(st(.02,.4,cov.x),1.-max(${OLD_SHORE ? 'max(a_,b_),min(1.,100.*max(xa,xb))' : 'a_,b_'}))*st(.004,.02,cov.x);A=into(ma*ray+ta*cov.y,la,cov.y);B=into(mb*ray+tb*cov.y,lb,cov.y);wa=(1.-f)*edges(A.xy);wb=f*edges(B.xy);g=mix(g,(ground(ya,ca,ba,A.xy)*wa+ground(yb,cb,bb,B.xy)*wb)/(wa+wb),m_);}
// the speaker: on it with its own shape, near its outline and in the blur round it with the outline
iz=near(z,c,w);vec3 w3=eye+R/iz-spot;float on=float(w3.z>.004&&w3.z<.24&&dot(w3.xy,w3.xy)<.007225),in_=1.;vec2 p=past(eye,R,lt.x);if(on>.5)in_=${RIM ? 'p.x<3.?1.-st(.3,1.,max(-p.x,0.)/(1.6*rim.z)):0.' : 'flank(eye,R,lt.x,p.y)'};
float whole=1.;if(strap>.5){vec3 h_=spot+HOOK-eye;float t_=max(dot(h_,R)/dot(R,R),1e-3),R_=max(12.*max(frame.x,frame.y)/${BIG}.,1.3*rim.z);if(length(h_-R*t_)<.036+R_*t_/(lt.x*frame.x)){
if(on>.5)in_*=1.-st(body.x+.0008,body.x+.0022,length(w3.xy));else{vec2 n=beside(c,max(iz*1.25,1./(t_+.07)),at.zw/frame,R_);if(n.x>0.)p.y=n.x;whole=n.x>0.?1.-st(.7*R_,R_,n.y):0.;}}}
iz=mix(iz,p.y,in_);A=into(ma*ray+ta*iz,la,iz);B=into(mb*ray+tb*iz,lb,iz);
wa=(1.-f)*mix(seen(front(na,A.xy).x,A,baseA,1.),edges(A.xy),in_)+1e-9;wb=f*mix(seen(front(nb,B.xy).x,B,baseB,1.),edges(B.xy),in_)+1e-9;
vec4 S=(only(ya,ca,ba,A.xy)*wa+only(yb,cb,bb,B.xy)*wb)/(wa+wb);S*=whole;vec3 h=S.rgb+(1.-S.a)*g;
h.yz-=128./255.;vec3 r=vec3(h.x+1.5748*h.z,h.x-.187324*h.y-.468124*h.z,h.x+1.8556*h.y);
${tail}`

/** Row by row; as a uniform WebGL2 turns it round itself. */
const times = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]))
const flip = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]
const on = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z]
const less = (a, b) => a.map((v, i) => v - b[i])

/** How far the picture travels from camera a to camera b: the largest way of a point that both of them see, in shares of the width of a frame (w x h). The points lie on the speaker, on the rock round it and on the sea. */
export const apart = (a, b, w, h, spot) => {
  const big = Math.max(w, h), A = flip(a.r), B = flip(b.r); let most = 0
  const see = (c, m, p) => { const v = on(m, less(p, c.o)), d = -v[2]; if (d < 0.05) return null; const x = 0.5 + (big / w) * ((c.l * v[0]) / d - c.x), y = h / w / 2 - (big / w) * ((c.l * v[1]) / d - c.y); return x < 0 || x > 1 || y < 0 || y > h / w ? null : [x, y] }
  for (const [r, z] of RINGS) for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8, p = [spot[0] + r * Math.cos(t), spot[1] + r * Math.sin(t), z < 0 ? 0 : spot[2] + z], s = see(a, A, p), q = s && see(b, B, p); if (q) most = Math.max(most, Math.hypot(q[0] - s[0], q[1] - s[1])) }
  return most
}
const RINGS = [...[0.01, 0.04, 0.07, 0.1, 0.13, 0.16].map((z) => [0.054, z]), [0.045, 0.176], [0.02, 0.183], ...[0.09, 0.15, 0.25, 0.4, 0.7, 1.2].map((r) => [r, 0]), ...[8, 15, 40, 400].map((r) => [r, -1])]

/** The way of a camera: Float32Array, eleven numbers for each place: q, place (3), turn as a quaternion x y z w, lens / sensor, shift x, y. Gives the camera at any q. */
const READ = import.meta.env.VITE_DAY && /[?&]price=read/.test(globalThis.location?.search ?? '')
export const way = (list) => {
  const n = list.length / 11
  return (q) => {
    let a = 0, z = n - 1
    while (z - a > 1) { const m = (a + z) >> 1; list[m * 11] <= q ? (a = m) : (z = m) }
    const i = a * 11, j = z * 11, k = Math.min(1, Math.max(0, (q - list[i]) / (list[j] - list[i] || 1))), v = (t) => list[i + t] + (list[j + t] - list[i + t]) * k
    const s = list[i + 4] * list[j + 4] + list[i + 5] * list[j + 5] + list[i + 6] * list[j + 6] + list[i + 7] * list[j + 7] < 0 ? -1 : 1
    let [x, y, u, w] = [4, 5, 6, 7].map((t) => list[i + t] + (s * list[j + t] - list[i + t]) * k); const l = Math.hypot(x, y, u, w); x /= l; y /= l; u /= l; w /= l
    return { o: [v(1), v(2), v(3)], r: [1 - 2 * (y * y + u * u), 2 * (x * y - u * w), 2 * (x * u + y * w), 2 * (x * y + u * w), 1 - 2 * (x * x + u * u), 2 * (y * u - x * w), 2 * (x * u - y * w), 2 * (y * u + x * w), 1 - 2 * (x * x + y * y)], l: v(8), x: v(9), y: v(10) }
  }
}

/**
 * gl: the context of the films. w, h: size of the largest frames. build(name, vs, fs): gives a program { p, at } or null, in small steps (reel.js). tail: the last lines of the shader for whole frames.
 * mesh: { spot: the foot of the speaker, parts: [{ lo, size, first: byte of its first point, from: byte of its first corner, t: triangles }], points: Uint16Array (x y z 0), corners: Uint16Array }.
 * Answers null where the card cannot do it: then the page shows whole frames, as before.
 */
/** The same program where no outline is soft: every question after it is answered for good, so the card builds only what is left. */
const firm = (s) => {
  const put = (t, a, b, n) => { const l = t.split(a); if (l.length !== n + 1) throw Error(`firm: ${a} ${l.length - 1} times`); return l.join(b) }
  let t = put(put(put(s, 'rim.z>.5', 'false', 4), 'step(.5,rim.z)', '0.', 2), 'if(share>0.)', 'if(false)', 1)
  if (tried('wrong')) t = put(t, 'if(best<(false?.99:.7)&&on<.5)', 'if(false)', 1)
  return t
}
const TWINS = tried('twins')
const ASK = !!import.meta.env.DEV || (!!import.meta.env.VITE_DAY && /[?&]ask=yes/.test(globalThis.location?.search ?? ''))
/** What the first moves need, for asking before anything else (reel.js, start). */
export const firsts = (tail) => [['mesh', MESH, NONE], ['front', QUAD, FRONT], ['firm', QUAD, firm(mixer(tail))]]
export async function between(gl, { w: fw, h: fh, build, tail, mesh, once = false }) {
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null
  const spot = mesh.spot, P = {}, all_ = [['mesh', MESH, NONE], ['front', QUAD, FRONT], ['mix', QUAD, mixer(tail)], ['split', QUAD, split(tail)], ['shore', QUAD, SHORE], ['blur', QUAD, BLUR], ['firm', QUAD, firm(mixer(tail))]]
  // the browser compiles them beside the page, so all are asked for at once; one after the other they took as long as somebody needs to reach the first move
  const some = (l) => Promise.all(l.map(async ([n, vs, fs]) => { P[n] = await build(`between ${n}`, vs, fs) })), six = !once || (import.meta.env.VITE_DAY && /[?&]six=yes/.test(globalThis.location?.search ?? ''))
  if (once) await some(six ? all_ : all_.filter(([n]) => n === 'mesh' || n === 'front' || n === 'firm')); else for (const [n, vs, fs] of all_) P[n] = await build(`between ${n}`, vs, fs)
  if (Object.values(P).some((p) => !p)) return null
  // the mesh, once
  const before = gl.getParameter(gl.VERTEX_ARRAY_BINDING), vb = gl.createBuffer(), ib = gl.createBuffer(), parts = mesh.parts.map((m) => ({ ...m, vao: gl.createVertexArray() }))
  gl.bindVertexArray(parts[0].vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, mesh.points, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.corners, gl.STATIC_DRAW)
  for (const m of parts) { gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 8, m.first) }
  gl.bindVertexArray(before)
  const tex = (format, W, H, filter) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, W, H)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  const target = (point, t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, point, gl.TEXTURE_2D, t, 0); if (point === gl.DEPTH_ATTACHMENT) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE) } const ok = !ASK || gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return ok ? f : null }
  gl.activeTexture(gl.TEXTURE0)
  const hw = fw >> 1, hh = fh >> 1, deep = tex(gl.DEPTH_COMPONENT24, hw, hh, gl.NEAREST), deepF = target(gl.DEPTH_ATTACHMENT, deep)
  const [mw, mh] = fh > fw ? [MH, MW] : [MW, MH]        // the small maps lie like the frame: upright, a map 140 points high had only one for every 17 px across the shore
  const small = () => { const t = tex(gl.RGBA16F, mw, mh, gl.LINEAR); return { t, f: target(gl.COLOR_ATTACHMENT0, t) } }
  // how near things are, seen from the frames used last: a pair needs two, the next pair shares one of them, and one is for the still that goes with the camera
  const fronts = Array.from({ length: 4 }, () => { const t = tex(gl.RGBA16F, hw, hh, gl.LINEAR); return { t, f: target(gl.COLOR_ATTACHMENT0, t), id: '', used: 0, bare: false, edge: small() } })
  if (!deepF || fronts.some((q) => !q.f || !q.edge.f)) return null
  const one = small(), two = small(), here = small(), lowT = tex(gl.DEPTH_COMPONENT24, mw * 2, mh * 2, gl.NEAREST), lowF = target(gl.DEPTH_ATTACHMENT, lowT)
  let far = null, bare = null, turn = 0, w = fw, h = fh, big = Math.max(w, h)
  const lens = (c) => [(c.l * big) / w, (c.x * big) / w, -(c.y * big) / h]
  /** The depth of the window; old: the one there is. */
  const room = (old, W, H) => {
    if (old?.W === W && old.H === H) return old
    if (old) { gl.deleteTexture(old.t); gl.deleteFramebuffer(old.f) }
    gl.activeTexture(gl.TEXTURE0); const t = tex(gl.DEPTH_COMPONENT24, W, H, gl.NEAREST); return { t, f: target(gl.DEPTH_ATTACHMENT, t), W, H }
  }
  /** The mesh as camera c sees it. at: where the frame lies in the target, in shares of it. */
  // grow: the speaker is so many metres thicker to both sides: the drops on it are not in the mesh, and those along its outline move with it. It steps back from the camera by as much, so that its front stays
  // exactly where it is: a front that is too near makes the drops there soft (sharpness .85 instead of .96, frame 31 of Move 4)
  // all: with the speaker
  const shape = (c, at, grow, all = true) => {
    const { p, at: u } = P.mesh; gl.useProgram(p); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.uniform3f(u('o'), ...c.o); gl.uniformMatrix3fv(u('inv'), true, flip(c.r)); gl.uniform3f(u('lens'), ...lens(c)); gl.uniform4f(u('at'), ...at); gl.uniform1f(u('ar'), w / h)
    for (const m of parts) { if (!all && m.name === 'speaker') continue; const on_ = m.name === 'speaker' && grow > 0, k = on_ ? 1 + grow / 0.054 : 1, d = Math.hypot(spot[0] - c.o[0], spot[1] - c.o[1]) || 1, back = on_ ? grow / d : 0; gl.bindVertexArray(m.vao)
      gl.uniform3f(u('lo'), spot[0] + (m.lo[0] - spot[0]) * k + (spot[0] - c.o[0]) * back, spot[1] + (m.lo[1] - spot[1]) * k + (spot[1] - c.o[1]) * back, m.lo[2]); gl.uniform3f(u('size'), m.size[0] * k, m.size[1] * k, m.size[2]); gl.drawElements(gl.TRIANGLES, m.t * 3, gl.UNSIGNED_SHORT, m.from) }
    gl.bindVertexArray(before); gl.disable(gl.DEPTH_TEST)
  }
  // room: how far the backdrop of this frame reaches past it: what lies behind is drawn in that field, what is in front in that of the frame
  const front = (id, c, but, grow, without, room_) => {
    let q = fronts.find((x) => x.id === id)
    if (!q) {
      q = fronts.filter((x) => !but.includes(x.id)).sort((x, y) => x.used - y.used)[0]; q.id = id; q.bare = false; look(q, c, grow, true)
    }
    if (without && !q.bare) { gl.colorMask(false, false, true, true); look(q, c, grow, false, room_); gl.colorMask(true, true, true, true); shore(q.edge, c, [0, 0, 1, 1], without); q.bare = true }
    q.used = ++turn; return q.t
  }
  const look = (q, c, grow, all, [l, t, r, b_] = [0, 0, 0, 0]) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, deepF); gl.viewport(0, 0, hw, hh); shape(c, [l / (1 + l + r), t / (1 + t + b_), 1 / (1 + l + r), 1 / (1 + t + b_)], grow, all)
    gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.useProgram(P.front.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, deep); gl.uniform1i(P.front.at('z'), 0); gl.uniform1i(P.front.at('wide'), tune.wide); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  /** The blurred edge of the rock (SHORE, BLUR) as camera c sees it. box: where the frame lies in the window. r: the blur of the lens there, in px of the frame. */
  const shore = (out, c, box, r) => {
    const T = 1 + 2 * ROOM, wide = [(box[0] + ROOM) / T, (box[1] + ROOM) / T, box[2] / T, box[3] / T]
    gl.bindFramebuffer(gl.FRAMEBUFFER, lowF); gl.viewport(0, 0, mw * 2, mh * 2); shape(c, wide, 0, false)
    let { p, at: u } = P.shore; gl.viewport(0, 0, mw, mh); gl.bindFramebuffer(gl.FRAMEBUFFER, one.f); gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, lowT); gl.uniform1i(u('z'), 0)
    gl.uniform4f(u('at'), ...wide); gl.uniform3f(u('eye'), ...c.o); gl.uniform3f(u('lt'), ...lens(c)); gl.uniform3f(u('spot'), ...spot); gl.uniform2f(u('px'), 1 / mw, 1 / mh); gl.uniformMatrix3fv(u('turn'), true, c.r); gl.uniform1f(u('ar'), w / h); gl.drawArrays(gl.TRIANGLES, 0, 3)
    ;({ p, at: u } = P.blur); gl.useProgram(p); gl.uniform1i(u('n'), 0)
    // 0.6 of the radius: a disc of light looks most like a bell of that width
    for (const [from, to, x, y, k] of [[one, two, 1 / mw, 0, (mw * wide[2]) / w], [two, out, 0, 1 / mh, (mh * wide[3]) / h]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform2f(u('way'), x, y); gl.uniform1f(u('wide'), Math.min(7.5, Math.max(0.3, 0.6 * r * k))); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  }
  /** The four parts of one picture. The first time each of them may cost a frame, because the card then builds what it needs for it: price() takes them one by one. */
  const steps = function* ({ size, a, b, cam, f, at, w: ww, h: wh, W, H, sun, side, edge, grow = 0, lid = 0, nook = 0, read = [0.5, 0], still = null, onto = null }) {      // onto: where the trials paint, never the canvas
      const box = [at[0] / ww, at[1] / wh, at[2] / ww, at[3] / wh]; [w, h] = size; big = Math.max(w, h)
      far = room(far, W, H); if (!far.f) return false
      const px = big / BIG, both = !!(tune.split && a.back && b.back && P.split); if (both) { bare = room(bare, W, H); if (!bare.f) return false }
      const hard = Math.min(64, ((a.soft ?? 0) * (1 - f) + (b.soft ?? 0) * f) * tune.soft) * px <= 0.5, which = both ? P.split : hard && P.firm ? P.firm : P.mix; if (!which) return false
      const all = [a.id, b.id, still?.id], na = front(a.id, a.cam, all, grow, both && Math.max(0.3, a.shore * px), a.room); yield
      const nb = front(b.id, b.cam, all, grow, both && Math.max(0.3, b.shore * px), b.room); yield
      const ns = still && front(still.id, still.cam, all, grow)
      gl.bindFramebuffer(gl.FRAMEBUFFER, far.f); gl.viewport(0, 0, W, H); shape(cam, box, grow)
      if (both) { gl.bindFramebuffer(gl.FRAMEBUFFER, bare.f); shape(cam, box, grow, false); if (tune.shore) shore(here, cam, box, (a.shore * (1 - f) + b.shore * f) * px) }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); yield
      const edgeOf = (t) => fronts.find((q) => q.t === t).edge.t, paint = ({ p, at: u }) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, onto)
      gl.viewport(0, 0, W, H); gl.useProgram(p)
      for (const [i, [n, t]] of (both ? [['ya', a.y], ['ca', a.c], ['yb', b.y], ['cb', b.c], ['na', na], ['nb', nb], ['z', far.t], ['zb', bare.t], ['ba', a.back], ['bb', b.back], ['ea', edgeOf(na)], ['eb', edgeOf(nb)], ['et', here.t]] : [['ya', a.y], ['ca', a.c], ['yb', b.y], ['cb', b.c], ['na', na], ['nb', nb], ['z', far.t], ['ys', still?.y ?? a.y], ['cs', still?.c ?? a.c], ['ns', ns ?? na]]).entries()) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u(n), i) }
      gl.activeTexture(gl.TEXTURE0)
      const far_ = (c) => Math.hypot(...less(c.o, cam.o)) * c.l * BIG, pose = (c, m, t) => { const inv = flip(c.r); gl.uniformMatrix3fv(u(m), true, times(inv, cam.r)); gl.uniform3f(u(t), ...on(inv, less(cam.o, c.o))) }
      pose(a.cam, 'ma', 'ta'); pose(b.cam, 'mb', 'tb'); gl.uniform2f(u('read'), ...read); gl.uniform2f(u('still'), still?.much ?? 0, still ? far_(still.cam) : 0); if (still) { pose(still.cam, 'ms', 'ts'); gl.uniform3f(u('ls'), ...lens(still.cam)) } gl.uniformMatrix3fv(u('turn'), true, cam.r); gl.uniform3f(u('eye'), ...cam.o); gl.uniform3f(u('spot'), ...spot)
      gl.uniform3f(u('lt'), ...lens(cam)); gl.uniform3f(u('la'), ...lens(a.cam)); gl.uniform3f(u('lb'), ...lens(b.cam)); gl.uniform1f(u('baseA'), far_(a.cam)); gl.uniform1f(u('baseB'), far_(b.cam)); gl.uniform1i(u('fill'), tune.fill); gl.uniform1f(u('band'), tune.band); gl.uniform1f(u('f'), f); gl.uniform1f(u('shore'), both ? tune.shore : 0); gl.uniform1f(u('deep'), tune.deep); if (both) { gl.uniform1f(u('strap'), tune.strap); gl.uniform4f(u('room'), ...(a.room ?? [0, 0, 0, 0])) }
      if (!both) {
        // the light: of both frames, and in between. A straight line from one to the other: they are at most a few degrees apart
        const A = a.sun, B = b.sun, on_ = A && B && !PLAIN, way = (s) => { const z = (s[0] * Math.PI) / 180, e = (s[1] * Math.PI) / 180, c = 1 / Math.tan(e); return [-Math.sin(z) * c - .0018, -Math.cos(z) * c + .0044, c, s[2] / Math.sin(e)] }              // the last two: the rock is not quite level
        gl.uniform4fv(u('sun'), on_ ? [...way(A), ...way(B), ...way(A.map((v, i) => v + (B[i] - v) * f))] : new Array(12).fill(0))
        if (on_) gl.uniform3f(u('thin'), A[12], B[12], A[12] + (B[12] - A[12]) * f)
        if (on_) for (const [n, k] of [['open_', 3], ['shade_', 6], ['curve_', 9]]) gl.uniform3fv(u(n), [...A.slice(k, k + 3), ...B.slice(k, k + 3)])
      }
      // the strip of blur beside the outline, in px of these frames
      const rims = [a.soft, b.soft, (a.soft ?? 0) * (1 - f) + (b.soft ?? 0) * f].map((v) => Math.min(64, (v ?? 0) * tune.soft) * (big / BIG)); gl.uniform3f(u('rim'), ...(both ? rims.map((v) => Math.max(0.5, v)) : rims))
      if (both || rims[2] >= 0.5) { gl.uniform2f(u('body'), 0.054 + grow, TOP); gl.uniform3f(u('oa'), ...a.cam.o); gl.uniform3f(u('ob'), ...b.cam.o); gl.uniformMatrix3fv(u('ra'), true, a.cam.r); gl.uniformMatrix3fv(u('rb'), true, b.cam.r) }
      const c = on(flip(cam.r), less([spot[0], spot[1], spot[2] + 0.09], cam.o)); gl.uniform1f(u('mid'), 0.5 + (cam.l * big * c[0]) / -c[2] / w - (cam.x * big) / w)
      gl.uniform4f(u('at'), ...box); gl.uniform2f(u('side'), ...side); gl.uniform2f(u('px'), ww, wh); gl.uniform2f(u('frame'), w, h); gl.uniform1f(u('ar'), w / h); gl.uniform1f(u('scale'), big / BIG); gl.uniform1f(u('k'), sun); gl.uniform1f(u('edge'), edge); gl.uniform1f(u('lid'), lid); gl.uniform1f(u('nook'), nook)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      paint(which); if (onto) gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      if (TWINS && which === P.firm && P.mix) twin(gl, W, H, a.id, f, still?.much ?? 0, () => paint(P.mix))
      return true
  }
  /** A target for the trials: meet() needs only a corner of a picture, because a program is built for the card with its first point; price() needs all of it. */
  const aside = async (W, H, f) => { gl.activeTexture(gl.TEXTURE0); const t = tex(gl.RGBA8, W, H, gl.NEAREST), onto = target(gl.COLOR_ATTACHMENT0, t); try { return await f(onto) } finally { gl.deleteFramebuffer(onto); gl.deleteTexture(t) } }
  const time = async (o, rest) => {
      const l = steps(o)
      for (;;) { await rest(); if (gl.isContextLost()) return -1; const { done, value } = l.next(); gl.flush(); if (done) { if (!value) return -1; break } }
      const dot = new Uint8Array(4), list = [], read = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot)
      // done(): the card has finished everything so far. The page goes on meanwhile; at most a second
      const task = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r() }; c.port2.postMessage(0) })
      const done = READ ? async () => read() : async () => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t = performance.now(); gl.flush(); while (s && !gl.isContextLost() && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t < 1000) await task(); gl.deleteSync(s) }
      await done()
      for (let i = 0; i < 5; i++) { await rest(); const t = performance.now(); if (!draw(o)) return -1; if (READ) { read(); list.push(performance.now() - t) } else { await done(); list.push(performance.now() - t) } }
      return Math.min(...list)                 // a card that has slept needs a few pictures to wake up
  }
  const draw = (o) => { const l = steps(o); for (;;) { const { done, value } = l.next(); if (done) return value } }
  return {
    /** size: of a frame. a, b: { id, y, c (textures), cam }. cam: the camera now. f: 0 at a, 1 at b. The rest as in show() of reel.js. The canvas has its size already. */
    draw,
    /** The programs for frames with a backdrop. */
    async more() { if (!P.split) await some(all_.filter(([n]) => !P[n])); return Object.values(P).length === all_.length && Object.values(P).every(Boolean) },
    /** Every program draws once, unseen, in small parts: those without a backdrop, or (back) those with one. Answers false when it cannot be drawn. */
    meet: (o, rest, back = false) => aside(64, 64, async (onto) => {
      o = { ...o, onto }; const bare_ = (q) => ({ ...o, a: { ...o.a, back: null, soft: q ?? o.a.soft }, b: { ...o.b, soft: q ?? o.b.soft } })
      for (const x of back ? [o, bare_()] : [bare_(0)]) for (const l = steps(x); ;) { await rest(); if (gl.isContextLost()) return false; const { done, value } = l.next(); gl.flush(); if (done) { if (!value) return false; break } }
      return true
    }),
    /** A picture that nobody sees, in small parts, each when rest() says so; and then how many ms one costs on this card, script and card together. -1: it cannot be drawn. */
    price: (o, rest) => aside(o.W, o.H, async (onto) => {
      o = { ...o, onto }
      // both programs: first without the backdrops, which most moves do not have, then with them. The dearer one counts
      const plain = await time({ ...o, a: { ...o.a, back: null } }, rest); return plain < 0 || !o.a.back ? plain : Math.max(plain, await time(o, rest))
    }),
    free() { for (const q of fronts) { gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f) } gl.deleteTexture(deep); gl.deleteFramebuffer(deepF); for (const q of [far, bare, { t: lowT, f: lowF }, one, two, here, ...fronts.map((x) => x.edge)]) if (q) { gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f) } gl.deleteBuffer(vb); gl.deleteBuffer(ib); for (const m of parts) gl.deleteVertexArray(m.vao); for (const q of Object.values(P)) if (q) gl.deleteProgram(q.p) },
  }
}

/** For the check (?try=small,twins): what stands in the window now, against what the other program draws there. */
let one_ = null, two_ = null
function twin(gl, W, H, id, f, much, again) {
  const n = W * H, T = (globalThis.__twins ??= { pictures: 0, points: 0, by: {} }), name = String(id).replace(/^(rise|flow_\d).*$/, '$1'); if (one_?.length !== n * 4) { one_ = new Uint8Array(n * 4); two_ = new Uint8Array(n * 4) }
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, one_); again(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, two_)
  const a = new Uint32Array(one_.buffer), b = new Uint32Array(two_.buffer); let differ = 0, worst = 0, lit = 0, where = 0, more = 0; const far = []
  for (let i = 0; i < n; i++) { if (b[i]) lit++; if (a[i] !== b[i]) { differ++; let m = 0; for (let j = i * 4; j < i * 4 + 4; j++) { const d = Math.abs(one_[j] - two_[j]); if (d > m) m = d; if (d > worst) { worst = d; where = i } } if (m > 1) { more++; if (far.length < 20000) far.push(i) } } }
  // the place of the largest difference, 120 x 80 points of both, for a picture at 400 %
  if (worst > (T.by[name]?.worst ?? 0) && worst > 1) { const x0 = Math.max(0, Math.min(W - 120, (where % W) - 60)), y0 = Math.max(0, Math.min(H - 80, Math.floor(where / W) - 40)), cut = (s) => { const o = []; for (let y = 79; y >= 0; y--) o.push(...s.subarray(((y0 + y) * W + x0) * 4, ((y0 + y) * W + x0 + 120) * 4)); return o }; (T.crops ??= {})[name] = { id, f, x: x0, y: H - y0 - 80, worst, one: cut(one_), two: cut(two_) } }
  let spot = 0; { const left = new Set(far); for (const i of far) { if (!left.delete(i)) continue; const l = [i]; for (let k = 0; k < l.length; k++) for (const d of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) if (left.delete(l[k] + d)) l.push(l[k] + d); spot = Math.max(spot, l.length) } }
  const q = (T.by[name] ??= { pictures: 0, between: 0, still: 0, differ: 0, most: 0, more: 0, spot: 0, worst: 0, lit: 1 }); T.pictures++; T.points += n; q.pictures++; q.between += +(f > 0.02 && f < 0.98); q.still += +(much > 0.01); q.differ += +(differ > 0); q.most = Math.max(q.most, differ); q.worst = Math.max(q.worst, worst); q.more = Math.max(q.more, more); q.spot = Math.max(q.spot, spot); q.lit = Math.min(q.lit, lit / n)
}
