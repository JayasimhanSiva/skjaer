import{c as e,g as t,l as n,n as r,u as i}from"./gl-CGWqRM17.js";import{v as a}from"./pictures-CtiRtmfR.js";import{n as o}from"./time-CtkUU2CC.js";var s=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D T;uniform vec4 box,win;uniform float t,L;uniform vec4 hit[4];
// frame (0..1) to the plane of the glass (radius 1), solved from the render camera
const mat3 H=mat3(2.988018,.208975,0.,.171524,-2.621484,.225679,-1.569614,.227881,1.);
float axes(vec2 p,float k,float n){float s=0.;for(float i=0.;i<n;i++){float a=3.14159265*i/n+.26;s+=cos(k*dot(p,vec2(cos(a),sin(a))));}return s/sqrt(n);}
float h(vec2 p){float r=length(p);
 float a1=smoothstep(.0,.3,L)*(1.-smoothstep(.42,.62,L)),a2=smoothstep(.40,.62,L)*(1.-smoothstep(.74,.9,L)),a3=smoothstep(.72,.92,L);
 float rings=cos(62.*r)/sqrt(1.+9.*r),beat=.74+.26*sin(t*4.2);
 float s=(a1*rings*.8+a2*axes(p,44.,3.)*.60*mix(1.,rings*2.+1.,.25)+a3*axes(p,52.,6.)*.70)*beat*(1.-.75*smoothstep(.86,1.,r));
 // no sheet of water is even: it is thicker in slow, wandering patches and drains off the engraved mark first
 float th=.5+.5*sin(p.x*3.1+sin(p.y*2.3+t*.11)*1.4+t*.07)*sin(p.y*2.7-p.x*1.2+t*.05);
 float mark=1.-.72*exp(-pow(p.x/.40,2.)-pow((p.y-.02)/.20,2.));
 s*=(.30+.46*L)*mix(.30,1.25,th)*mark;
 for(int i=0;i<4;i++){float a=hit[i].z;if(a<0.)continue;float d=distance(p,hit[i].xy),f=a*1.75;s*=1.-.85*min(1.,hit[i].w)*exp(-pow((d-f)/.17,2.))*exp(-a*1.2);s+=hit[i].w*2.6*exp(-pow((d-f)/.13,2.))*exp(-a*1.5)*sin(44.*(d-f));}
 return s;}
vec3 env(vec3 l){ // the same morning as the picture: cool window left, low warm sun right, pale sky ahead
 vec3 c=vec3(.50,.55,.62)*smoothstep(.80,.42,l.z)*smoothstep(-.2,.7,l.y);
 c+=vec3(.62,.74,.92)*smoothstep(.10,.55,-l.x)*.9; c+=vec3(1.,.80,.56)*smoothstep(.12,.42,l.x)*1.15;
 c+=vec3(1.,.86,.66)*pow(max(dot(l,normalize(vec3(.46,.60,.66))),0.),260.)*3.2; c+=vec3(.80,.90,1.)*pow(max(dot(l,normalize(vec3(-.42,.62,.66))),0.),120.)*1.5; return c;}
void main(){vec2 f=box.xy+vec2(v.x,1.-v.y)*box.zw;vec3 q=H*vec3(f,1.);vec2 p=q.xy/q.z;float r=length(p);float al=smoothstep(1.,.994,r);if(al<=0.){o=vec4(0);return;}
 float e=.006;float h0=h(p);vec2 g=vec2(h(p+vec2(e,0.))-h0,h(p+vec2(0.,e))-h0)/e*.0092;
 float rim=smoothstep(.955,.995,r);g+=p/r*rim*rim*.42*smoothstep(0.,.25,L+hit[0].w*smoothstep(0.,.15,hit[0].z)*(1.-smoothstep(1.8,3.,hit[0].z)));
 vec3 n=normalize(vec3(-g,1.)),V=vec3(.046,-.747,.663);vec3 l=reflect(-V,n),l0=vec3(-.046,.747,.663);
 float F=.10+.90*pow(1.-max(dot(n,V),0.),4.);
 vec3 c=texture(T,(f-win.xy)/win.zw-g*vec2(.020,-.012)*vec2(1./win.z,1.)).rgb;c=pow(c,vec3(2.2));
 c=max(c*(1.-.28*clamp(length(g)*1.6,0.,1.))+(env(l)-env(l0))*F*mix(1.25,.86,L),c*.45);
 o=vec4(pow(c,vec3(1./2.2)),1.)*al;}`,c=()=>n(`water`,s);function l(n,{url:s,box:l,win:u}){let d=[],f=new Float32Array(16),p=o(),m=null,h=null,g=0,_={level:0,shown:0,async load(e){return r()&&([m,h]=await Promise.all([c(),t(s,e)])),!!(m&&h)},plane:(e,t)=>{let n=.225679*t+1;return[(2.988018*e+.171524*t-1.569614)/n,(.208975*e-2.621484*t+.227881)/n]},hit(e,t,n){d.unshift({x:e,y:t,s:n,t:performance.now()}),d.length=Math.min(4,d.length)},draw(t=g){if(!m||!h)return!1;g=t;let r=performance.now(),i=p.step(r,r)/1e3;_.shown=a.reduced?_.level:_.shown+(_.level-_.shown)*(1-Math.exp(-9*i));for(let e=0;e<4;e++){let t=d[e],n=t?(r-t.t)/1e3:-1;f.set(t&&n<3&&!a.reduced?[t.x,t.y,n,t.s]:[0,0,-1,0],e*4)}return e(n,(e,{use:n,quad:r})=>{n(m,{T:h,box:l,win:u,hit:f,t:a.reduced?.4:t,L:_.shown}),r()},{max:1.5}),Math.abs(_.level-_.shown)>.001||d[0]&&r-d[0].t<3e3||!1},free(){h&&i(s),h=null}};return _}export{l as n,c as t};