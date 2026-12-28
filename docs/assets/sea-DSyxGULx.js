import{c as e,g as t,l as n,n as r,u as i}from"./gl-DPn5T224.js";import{r as a}from"./clock-BR5CQuNt.js";import{a as o,h as s}from"./pictures-D2QRhR66.js";var c=`void water(vec2 u,float a,float r,float t,float hor,float shore,float side,out vec2 p,out vec2 q,out float e,out float l){
 float d=clamp((u.y-hor)/(shore-hor),0.,1.),z=1./(d+.045),x=(u.x-.5)*z*r,k=smoothstep(.02,.9,d)*(.35+d);
 float w=sin(z*5.+t*1.1+sin(x*1.3+t*.35)*1.4)+.6*sin(z*9.3+x*2.1+t*1.7)+.45*sin(z*14.-x*3.7+t*2.2);
 float s=sin(x*4.1+z*3.+t*.9)+.5*sin(x*9.+z*6.-t*1.5);
 float n=fract(t*.21+.5+.5*sin(x*1.7+sin(z*2.3)*1.3)*sin(z*3.1+x*.9)),m=fract(n+.5),g=.08*(shore-hor)*pow(d+.045,1.6);
 side*=smoothstep(0.,.01,min(u.x,1.-u.x));
 vec2 f=vec2(s*.0011*side,w*.005*(shore-hor))*k,h=vec2(.25*side,-1.)*g;
 p=u+(f+h*(n-.5))*a;q=u+(f+h*(m-.5))*a;e=1.-abs(2.*n-1.);l=1.+.04*w*smoothstep(.05,.45,d)*a;}`,l=`#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D A,B,M;uniform vec2 res,img;uniform float t,mixed,hor,shore,fx,fy,amp,over;uniform vec3 near;
vec2 cover(vec2 u){float r=res.x/res.y,i=img.x/img.y;vec2 s=(r>i?vec2(1.,i/r):vec2(r/i,1.))/over;return (vec2(u.x,1.-u.y)-near.xy)/near.z*s+(1.-s)*vec2(fx,fy);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
${c}
vec2 dx,dy;
vec3 at(vec2 q){vec3 a=lin(textureGrad(A,q,dx,dy).rgb);return mixed<1.?mix(lin(textureGrad(B,q,dx,dy).rgb),a,mixed):a;}
void main(){vec2 u=cover(v),p,q;float a=texture(M,u).r*amp,e,l;dx=dFdx(u);dy=dFdy(u);
 vec3 c;
 if(a>0.){water(u,a,img.x/img.y,t,hor,shore,1.,p,q,e,l);c=mix(at(q),at(p),e)*l;}else c=at(u);
 o=vec4(pow(c,vec3(1./2.2))+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1);}`,u=()=>n(`sea`,l);function d(n,c,{a:l,mask:d,where:f}){let p={hor:.3,shore:.7,...o(f)},m=new Map,h={near:[0,0,1],over:1,mixed:1,busy:!1,ready:!1,showing:l},g,_,v,y,b,x=.5,S=.62,C=0,w=null,T=async(e,n)=>(m.set(e,(m.get(e)??0)+1),t(e,n)),E=e=>{let t=m.get(e);t&&(t>1?m.set(e,t-1):m.delete(e),i(e))};return h.size=()=>{let e=getComputedStyle(n.view);x=+e.getPropertyValue(`--fx`)||.5,S=+e.getPropertyValue(`--fy`)||0},h.load=async e=>r()?(h.size(),[g,_,y]=await Promise.all([u(),T(l,e),T(d,e)]),v=_,h.ready=!!(g&&_&&v&&y),h.ready):!1,h.draw=(t=C)=>{h.ready&&(C=t,e(c,(e,{w:r,h:i,use:a,quad:o})=>{a(g,{A:_,B:v,M:y,res:[r,i],img:[_.w,_.h],t,near:h.near,mixed:h.mixed,amp:s.reduced?0:n.tide,hor:p.hor,shore:p.shore,fx:x,fy:S,over:h.over}),o()}))},h.show=()=>{if(s.reduced||!h.ready)return h.draw(0);b??=a(e=>!n.active||h.seen?.()===!1?null:(h.draw(e),h.busy),{sea:!0}),n.kick()},h.hide=()=>{b?.(),b=null},h.to=async(e,t=.32)=>{if(h.want=e,!h.ready||h.showing===e)return;let r=await T(e,{now:!0});if(w&&(w.timeScale(4),await w),h.want!==e||!r||!h.ready||h.showing===e)return E(e);let i=h.showing;v=_,_=r,h.mixed=0,h.busy=!0,n.kick(),s.reduced?(h.mixed=1,h.draw(0)):(await(w=n.gsap.to(h,{mixed:1,duration:t,ease:`sine.inOut`})),w=null),h.busy=!1,h.showing=e,v=_,E(i),n.kick()},h.free=()=>{h.hide(),w?.kill(),h.ready=!1;for(let[e,t]of m)for(let n=0;n<t;n++)i(e);m.clear()},h}export{d as n,u as r,c as t};