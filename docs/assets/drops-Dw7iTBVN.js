import{c as e,g as t,l as n,n as r,u as i}from"./gl-DPn5T224.js";import{h as a}from"./pictures-D2QRhR66.js";var o={l:[.62,.6],p:[.7,.6]},s=1.9,c=`#version 300 es
layout(location=0) in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`,l=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D W,D,M;uniform vec2 res,size,foc;uniform float t,calm;uniform vec4 H0,H1,H2,H3;
vec4 own(vec2 P){return texelFetch(M,ivec2(clamp(P,vec2(0.),size-1.)),0);}
float hop(vec4 h,vec2 q,float n){float a=t-h.z-distance(q,h.xy)/size.y*.42;return a>0.&&h.w>0.?h.w*exp(-3.4*a)*abs(sin(a*(9.+5.*n))):0.;}
void main(){float r=res.x/res.y,i=size.x/size.y;vec2 k=r>i?vec2(1.,i/r):vec2(r/i,1.),P=(v*k+(1.-k)*foc)*size;
 vec3 c=textureLod(W,P/size,0.).rgb;vec4 m=own(P);
 if(calm>0.&&m.b>0.){vec2 q=P+floor(m.rg*255.+.5)-128.;float n=fract(m.b*37.),j=(hop(H0,q,n)+hop(H1,q,n)+hop(H2,q,n)+hop(H3,q,n))*calm*(.7+.5*n);
  if(j>.003){j=min(j,1.);vec2 s=q+(P-q)/vec2(1.-.40*j,1.-.30*j)+vec2(0.,j*3.);vec4 z=own(s);
   vec3 d=textureLod(D,P/size,0.).rgb,e=abs(d-c);float wet=smoothstep(.015,.09,max(e.r,max(e.g,e.b)));vec3 dry=mix(c,d,max(wet,smoothstep(0.,.35,j)))*(1.-.30*j*wet);
   c=abs(z.b-m.b)<.002?textureLod(W,s/size,0.).rgb*(1.+.22*j):dry;}}
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1.);}`,u=()=>n(`rain`,l,c);function d(n,c){let l=a.o,d=[],f=[],p={ready:!1,moving:!1},m,h,g=``,_=!1,v=(e,r,i=n.pic(e))=>(d.push(i),t(i,r));return p.load=async e=>{if(!r())return!1;let[t,n,i,a]=await Promise.all([u(),v(`rain_wet`,e),v(`rain_dry`,e),v(`rain_map`,e)]);return m=t,h={W:n,D:i,M:a},p.ready=!_&&!!(t&&n&&i&&a)},p.hit=(e,t,n,r)=>{f.unshift([e*h.M.w,t*h.M.h,n,r]),f.length=Math.min(4,f.length),p.moving=!0},p.draw=t=>{if(!p.ready)return;p.moving=f.some(e=>t-e[2]<s),p.moving||(f.length=0);let r=p.moving?n.tide:0,i=[n.width,n.height,r&&t].join();if(i===g)return;g=i;let a=e=>f[e]??[0,0,0,0];e(c,(e,{w:n,h:i,use:s,quad:c})=>{s(m,{...h,res:[n,i],size:[h.M.w,h.M.h],foc:o[l],t,calm:r,H0:a(0),H1:a(1),H2:a(2),H3:a(3)}),c()},{max:1.5})},p.free=()=>{_=!0,p.ready=!1,d.forEach(i),d.length=0},p}export{u as i,s as n,d as r,o as t};