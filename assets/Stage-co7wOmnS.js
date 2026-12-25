import{a as Ee,R as We,L as Be,b as Ge,S as Y,V as C,M as Q,P as oe,B as _e,c as se,G as Oe,d as B,D as Ie,e as He,f as ye,g as xe,I as Ve,h as je,i as $e,j as Ne,W as Ke,k as Je,T as Ye}from"./three-DarqmfBi.js";import{l as v,s as ie,i as z,a as g,c as _,C as E,p as $,b as D,d as ae,e as Ze,f as Xe,g as W}from"./index-BPDnMkNy.js";import{d as pe}from"./swell-B7Neh04o.js";import"./motion-CF_yxrmk.js";const ne=`
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float vnoise3(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i), hash3(i+vec3(1,0,0)), f.x), mix(hash3(i+vec3(0,1,0)), hash3(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i+vec3(0,0,1)), hash3(i+vec3(1,0,1)), f.x), mix(hash3(i+vec3(0,1,1)), hash3(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*vnoise(p); p = p*2.03 + 7.1; a *= .5; } return s; }
`,ce={key:"#ff0000",deep:"#00ff00",mid:"#0000ff",paper:"#000000"},Qe=l=>l==="deep"?["#00ff00","#00ff0000"]:["#0000ff","#0000ff00"];function H(l,e,t,r,s=!1){const a=document.createElement("canvas");a.width=Math.round(l*t),a.height=Math.round(e*t);const o=a.getContext("2d");o.scale(a.width/l,a.height/e),r(o);const c=new Ee(a);return c.premultiplyAlpha=!0,c.generateMipmaps=!0,c.minFilter=Be,c.magFilter=Ge,c.anisotropy=4,s&&(c.wrapS=We),c}function et(l=512){const e=document.createElement("canvas");e.width=e.height=l;const t=e.getContext("2d"),r=t.createImageData(l,l),s=ie(77),a=new Float32Array(l*l),o=p=>{const m=Array.from({length:p*p},()=>s());return(d,w)=>{const x=d/l*p,b=w/l*p,M=Math.floor(x),P=Math.floor(b),q=x-M,y=b-P,S=T=>T*T*(3-2*T),A=(T,F)=>m[(F%p+p)%p*p+(T%p+p)%p];return v(v(A(M,P),A(M+1,P),S(q)),v(A(M,P+1),A(M+1,P+1),S(q)),S(y))}},c=o(4),n=o(9),h=o(23),i=o(7),u=o(6);for(let p=0;p<l;p++)for(let m=0;m<l;m++){const d=m+(i(m,p)-.5)*130,w=p+(u(m,p)-.5)*130;a[p*l+m]=c(d,w)*.52+n(w,d)*.32+h(d+w,w-d)*.16}for(let p=0;p<l*l;p++){const m=p/l|0;r.data[p*4]=128+(s()-.5)*70,r.data[p*4+1]=128+Math.sin(m*.785)*18+(s()-.5)*26,r.data[p*4+2]=a[p]*255,r.data[p*4+3]=255}t.putImageData(r,0,0);for(let p=0;p<260;p++){const m=s()*l,d=s()*l,w=s()*6.28,x=v(8,42,s());t.strokeStyle=s()<.5?`rgba(255,128,128,${v(.1,.4,s())})`:`rgba(0,128,128,${v(.08,.3,s())})`,t.lineWidth=v(.4,1.1,s());for(const b of[-l,0,l])for(const M of[-l,0,l])t.beginPath(),t.moveTo(m+b,d+M),t.quadraticCurveTo(m+b+Math.cos(w)*x*.5+6,d+M+Math.sin(w)*x*.5,m+b+Math.cos(w+.5)*x,d+M+Math.sin(w+.5)*x),t.stroke()}const f=new Ee(e);return f.wrapS=f.wrapT=We,f.generateMipmaps=!0,f.minFilter=Be,f}const tt=`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,st=`
precision highp float;
uniform sampler2D uTex, uPaper;
uniform vec3 cKey, cDeep, cMid, cPaper, uPress;
uniform vec2 uRes, uRepeat, uOffset, uWarp;
uniform float uTime, uGround, uFade, uHaze, uFloor;
uniform vec3 cHaze;
varying vec2 vUv;
${ne}

void main(){
  vec2 uv = vUv;
  // The drawing breathes: a slow travelling bend, strongest away from the base.
  float lift = mix(1., smoothstep(0., .75, uv.y), uWarp.y);
  uv.x += (sin(uv.y * 6.3 + uTime * .83) * .6 + sin(uv.y * 13. - uTime * 1.21 + uv.x * 5.) * .28) * uWarp.x * lift;
  uv.y += (sin(uv.x * 8.1 - uTime * .94) * .6 + sin(uv.x * 17. + uTime * 1.37) * .22) * uWarp.x * lift;
  uv = uv * uRepeat + uOffset;
  if (uv.y > .996) discard;
  if (uv.y < .002) { if (uFloor < .5) discard; uv.y = .002; }

  vec2 px = gl_FragCoord.xy / uRes.y;
  vec3 pap = texture2D(uPaper, px * 2.1).rgb;
  // Two scales of blotch, so the tile never shows on large flats.
  pap.b = pap.b * .45 + texture2D(uPaper, mat2(.8, .6, -.6, .8) * px * .61 + .37).b * .55;

  // Out of register until each block has settled.
  vec2 o1 = vec2(.010, -.006) * (1. - uPress.y), o2 = vec2(-.012, .008) * (1. - uPress.z);
  vec4 k = texture2D(uTex, uv);
  float g = texture2D(uTex, uv + o1).g, b = texture2D(uTex, uv + o2).b;

  // A block is rubbed down from one side, and the ink takes unevenly on the way.
  float sweep = px.x * .55 + (1. - px.y) * .45 + (fbm(px * 5.) - .5) * .7;
  vec3 take = smoothstep(vec3(sweep), vec3(sweep + .28), uPress * 2.1);
  float ground = smoothstep(sweep, sweep + .28, uGround * 2.1);

  float rk = k.r * take.x;
  float gk = g * take.y;
  float bk = b * take.z;
  float mott = .5 * pap.r + .5 * pap.b;
  gk *= .93 + .1 * smoothstep(.3, .68, mott);
  bk *= .88 + .17 * smoothstep(.3, .66, mott);
  float inks = rk + gk + bk;
  float bare = max(k.a - inks, 0.) * ground;

  vec3 paperCol = cPaper * (.965 + .07 * pap.r);
  vec3 deepCol = cDeep * (.93 + .14 * pap.g);
  vec3 col = paperCol * bare + cKey * rk + deepCol * gk + cMid * (.95 + .1 * pap.g) * bk;
  float a = clamp(bare + inks, 0., 1.);
  col = mix(col, cHaze * a, uHaze * smoothstep(.75, .0, vUv.y));
  gl_FragColor = vec4(col, a) * uFade;
}`,at=new oe(1,1);function me(l,e,t,r={}){const s=new Y({vertexShader:tt,fragmentShader:st,transparent:!0,premultipliedAlpha:!0,depthWrite:!1,depthTest:!1,uniforms:{...t,uTex:{value:l},cKey:{value:e.key},cDeep:{value:e.deep},cMid:{value:e.mid},cPaper:{value:e.paper},uRepeat:{value:new C(1,1)},uOffset:{value:new C(0,0)},uWarp:{value:new C(0,0)},uFade:{value:1},uHaze:{value:0},cHaze:{value:e.paper},uFloor:{value:0},...r}}),a=new Q(at,s);return a.frustumCulled=!1,a}const j=[[0,.004,.004],[.008,.022,.018],[.03,.04,.034],[.07,.057,.053],[.13,.076,.073],[.2,.09,.09],[.3,.101,.106],[.4,.102,.112],[.5,.094,.106],[.6,.079,.092],[.7,.06,.073],[.8,.041,.055],[.9,.026,.043],[.97,.017,.043],[1,.006,.042]];function le(l){let e=0;for(;e<j.length-2&&j[e+1][0]<l;)e++;const t=j[e],r=j[e+1],s=j[Math.max(e-1,0)],a=j[Math.min(e+2,j.length-1)],o=Math.min(Math.max((l-t[0])/(r[0]-t[0]),0),1),c=n=>{const h=r[0]-t[0],i=e===0?(r[n]-t[n])*1.6:(r[n]-s[n])/(r[0]-s[0])*h,u=e+2>j.length-1?r[n]-t[n]:(a[n]-t[n])/(a[0]-t[0])*h,f=o*o,p=f*o;return(2*p-3*f+1)*t[n]+(p-2*f+o)*i+(-2*p+3*f)*r[n]+(p-f)*u};return[Math.max(c(1),.001),Math.max(c(2),.001)]}const Z={body:0,fin:1,barbel:2};class be{pos=[];nor=[];uv=[];part=[];flex=[];index=[];grid(e,t,r,s){const a=this.pos.length/3,o=[];for(let n=0;n<=t;n++)for(let h=0;h<=e;h++){const i=s(h/e,n/t);o.push(i.p),this.pos.push(...i.p),this.uv.push(...i.uv??[h/e,n/t]),this.part.push(r),this.flex.push(i.flex??0)}const c=e+1;for(let n=0;n<=t;n++)for(let h=0;h<=e;h++){const i=(d,w)=>o[Math.min(Math.max(w,0),t)*c+Math.min(Math.max(d,0),e)],u=i(h+1,n).map((d,w)=>d-i(h-1,n)[w]),f=i(h,n+1).map((d,w)=>d-i(h,n-1)[w]),p=[u[1]*f[2]-u[2]*f[1],u[2]*f[0]-u[0]*f[2],u[0]*f[1]-u[1]*f[0]],m=Math.hypot(p[0],p[1],p[2])||1;this.nor.push(p[0]/m,p[1]/m,p[2]/m)}for(let n=0;n<t;n++)for(let h=0;h<e;h++){const i=a+n*c+h;this.index.push(i,i+1,i+c,i+1,i+c+1,i+c)}}build(){const e=new _e;return e.setAttribute("position",new se(new Float32Array(this.pos),3)),e.setAttribute("normal",new se(new Float32Array(this.nor),3)),e.setAttribute("uv",new se(new Float32Array(this.uv),2)),e.setAttribute("aPart",new se(new Float32Array(this.part),1)),e.setAttribute("aFlex",new se(new Float32Array(this.flex),1)),e.setIndex(this.index),e}}function ot(l=40,e=84){const t=new be;return t.grid(l,e,Z.body,(r,s)=>{const a=Math.pow(s,1.25),[o,c]=le(a),n=r*Math.PI*2,h=Math.cos(n),i=Math.sin(n),u=.86,f=Math.sign(h)*Math.pow(Math.abs(h),u)*o;let p=Math.sign(i)*Math.pow(Math.abs(i),u)*c;return p<0&&(p*=.86),p+=-.012*Math.exp(-a*14),{p:[f,p,a],uv:[r,a]}}),t.build()}function it(l=.86){const e=new be,t=(s,a,o)=>s+(a-s)*o;e.grid(26,6,Z.fin,(s,a)=>{const o=.35+.37*s,c=.125*Math.min(1,s*9)*(1-.68*s)+.012;return{p:[.02*Math.sin(s*6+a)*a,le(o)[1]*.93+a*c,o+a*t(.11,.07,s)],uv:[s,a],flex:a*.5}}),e.grid(44,14,Z.fin,(s,a)=>{const o=s*2-1,c=o*.92,n=.17+.33*Math.pow(Math.abs(o),1.25),i=.036*o+Math.sin(c)*n*a,u=.05*Math.sin(a*2.6+o*2.2)*a,f=.935+Math.cos(c*(1-.35*a))*n*a,p=l*Math.min(1,a*2.2);return{p:[u*Math.cos(p)-i*Math.sin(p),u*Math.sin(p)+i*Math.cos(p),f],uv:[s,a],flex:a*1.5}});const r=(s,a,o,c,n,h,i)=>{for(const u of[-1,1])e.grid(18,8,Z.fin,(f,p)=>{const m=t(o,c,f),d=a*(.62+.38*Math.sin(Math.PI*Math.min(1,f*.95+.2))),w=le(s)[0]*h,x=.03*(f-.5);return{p:[u*(w+Math.cos(m)*d*p),i-n*d*p*(.6+.4*p),s+x+Math.sin(m)*d*p],uv:[f,p],flex:p*1*u}})};return r(.235,.235,-.12,1.22,.24,.8,-.03),r(.52,.12,.28,1.3,.3,.72,-.055),e.grid(10,5,Z.fin,(s,a)=>{const o=.74+.09*s;return{p:[0,-le(o)[1]*.78-a*.075*(1-.4*s),o+a*.07],uv:[s,a],flex:a*.4}}),e.build()}function nt(){const l=new be;for(const[e,t,r,s]of[[.026,.03,.075,1],[.036,.05,.05,.8]])for(const a of[-1,1])l.grid(5,10,Z.barbel,(o,c)=>{const n=.0032*(1-c*.8),h=o*Math.PI*2;return{p:[a*(e+r*s*c*(1-.35*c))+Math.cos(h)*n,-.018-.016*c+Math.sin(h)*n,t-.02*Math.sin(c*3)+r*.75*c*c],uv:[o,c],flex:c*.35*a}});return l.build()}const X=24,he=-.04,Le=1.56,rt=`
#define J ${X}
attribute float aPart, aFlex;
uniform vec3 uP[J], uS[J], uU[J];
uniform float uTime, uSize, uSwell, uFlap;
uniform vec3 uShift;
varying vec3 vCanon, vN, vView;
varying vec2 vUv;
varying float vPart;

void main(){
  vec3 c = position;
  // Fins trail behind the body: the further from the root, the later they move.
  float f = abs(aFlex);
  c.x += sin(uTime * 2.6 - c.z * 7. - f * 2.4) * .034 * f;
  c.y += sin(uTime * 1.7 - f * 2.2 + c.z * 3.) * .05 * f * f * uFlap;
  c += normal * uSwell;

  float t = clamp((c.z - (${he.toFixed(3)})) / ${(Le-he).toFixed(3)}, 0., 1.) * float(J - 1);
  int i = int(min(floor(t), float(J - 2)));
  float k = t - float(i);
  vec3 P = mix(uP[i], uP[i+1], k), S = normalize(mix(uS[i], uS[i+1], k)), U = normalize(mix(uU[i], uU[i+1], k));
  vec3 T = normalize(cross(S, U));
  vec3 w = P + (S * c.x + U * c.y) * uSize + uShift;
  vec4 mv = modelViewMatrix * vec4(w, 1.);
  vCanon = position;
  vUv = uv;
  vPart = aPart;
  vN = normalize(normalMatrix * (S * normal.x + U * normal.y + T * normal.z));
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`,Se=`
precision highp float;
uniform vec3 uRed, uRedDeep, uWhite, uWhiteDeep, uInk, uLight, uTint;
uniform float uSeed, uTintAmount, uOpacity;
varying vec3 vCanon, vN, vView;
varying vec2 vUv;
varying float vPart;
${ne}

float line(float d, float w){ float a = fwidth(d) * 1.1; return 1. - smoothstep(w - a, w + a, abs(d)); }

// Kohaku markings: red laid over white, with the hard edge breeders look for.
float markings(vec3 p){
  vec3 q = vec3(p.x * 1.1 + .02, p.y * .8, p.z);
  float n = vnoise3(q * vec3(9., 7., 8.5) + uSeed) * .62 + vnoise3(q * vec3(21., 18., 19.) + uSeed * 1.7) * .27 + vnoise3(q * 46. + 3.) * .11;
  float m = n + smoothstep(-.05, .07, p.y) * .15 - .112;
  // A crown on the head, and a clean break before the shoulder and the tail.
  m += .34 * exp(-pow((p.z - .115) / .052, 2.)) * smoothstep(.072, .02, abs(p.x));
  m -= .22 * exp(-pow((p.z - .225) / .022, 2.));
  m -= .3 * smoothstep(.05, .0, p.z) + .16 * smoothstep(.9, .99, p.z);
  return smoothstep(.5, .5 + fwidth(m) * 1.4 + .004, m);
}

void main(){
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
  vec3 V = normalize(vView);
  float light = dot(N, normalize(uLight));
  vec3 col; float alpha = 1.;

  if (vPart < .5) {
    vec3 p = vCanon;
    float red = markings(p);
    vec3 lit = mix(uWhite, uRed, red), dark = mix(uWhiteDeep, uRedDeep, red);
    // Two flat tones with a soft wiped edge, like a block inked by hand.
    float tone = smoothstep(-.12, .3, light);
    col = mix(dark, lit, tone);

    // Scales: rows of overlapping arcs, the same figure as a seigaiha cloth.
    float body = smoothstep(.235, .27, p.z) * (1. - smoothstep(.9, .97, p.z));
    vec2 g = vec2(vUv.x * 26., p.z * 33.);
    float r = floor(g.y);
    vec2 cell = vec2(fract(g.x + mod(r, 2.) * .5) - .5, fract(g.y));
    float d = length(vec2(cell.x * 1.05, cell.y)) - .62;
    float scale = line(d, .045) * body;
    vec3 cut = mix(uWhiteDeep * .86, uRedDeep * .82, red);
    col = mix(col, cut, scale * .75);
    col = mix(col, mix(uWhiteDeep, uRedDeep, red), body * .28 * smoothstep(-.02, -.5, d));

    // Head: gill plate, cheek, mouth and nostril, drawn with the outline block.
    float gill = p.z - (.205 - .55 * p.y * p.y * 12. - .02 * smoothstep(.0, .08, p.y));
    float g1 = line(gill, .0022) * smoothstep(.078, .05, p.y) ;
    float g2 = line(p.z - (.155 - p.y * p.y * 5.), .0014) * smoothstep(.03, .0, p.y);
    float mouth = line(length(p.xz * vec2(1., 1.25)) - .021, .0018) * step(p.z, .02) ;
    float nose = 1. - smoothstep(.003, .0046, length(vec2(abs(p.x) - .021, p.z - .046)) + step(p.y, 0.));
    float ridge = line(p.x, .0011) * smoothstep(.05, .08, p.z) * (1. - smoothstep(.17, .2, p.z)) * step(0., p.y) * .5;
    float marks = max(max(g1, g2 * .8), max(mouth, max(nose, ridge)));
    col = mix(col, uInk, marks * .92);

    // Eye
    vec3 e = vec3(abs(p.x) - .0525, (p.y - .016), p.z - .082);
    float ed = length(e * vec3(.8, 1., 1.)) * .86;
    float ew = fwidth(ed);
    col = mix(col, uInk, 1. - smoothstep(.0172 - ew, .0172 + ew, ed));
    col = mix(col, uWhite, 1. - smoothstep(.0142 - ew, .0142 + ew, ed));
    col = mix(col, uInk, 1. - smoothstep(.0098 - ew, .0098 + ew, ed));
    float glint = length(e - vec3(.004, .006, -.004));
    col = mix(col, uWhite, (1. - smoothstep(.0028, .0042, glint)) * step(ed, .0098));
  } else if (vPart < 1.5) {
    float u = vUv.x, v = vUv.y;
    float rays = 17.;
    float scallop = 1. - .075 * (1. - abs(sin(u * rays * 3.14159)));
    if (v > scallop) discard;
    float ray = abs(fract(u * rays) - .5);
    float rw = fwidth(u * rays);
    float lines = 1. - smoothstep(.05, .05 + rw * 1.3, .5 - ray);
    float fork = 1. - smoothstep(.04, .04 + rw * 1.3, ray);
    vec3 root = mix(uWhite, uRed, .85);
    float n = vnoise(vec2(u * 5. + uSeed, v * 2.));
    col = mix(root, uWhite, smoothstep(.05, .55, v + (n - .5) * .35));
    col = mix(col, uWhiteDeep, smoothstep(.2, -.4, light) * .5);
    col = mix(col, uWhiteDeep * .72, max(lines, fork * smoothstep(.35, .6, v)) * .62);
    // Outline kept to about the same weight on screen however the fin is turned.
    float ev = clamp(fwidth(v) * 2.1, .012, .07), eu = clamp(fwidth(u) * 2.1, .004, .05);
    float edge = smoothstep(scallop - ev * 1.5, scallop - ev * .9, v);
    edge = max(edge, 1. - smoothstep(eu * .8, eu * 1.4, min(u, 1. - u)));
    col = mix(col, uInk, edge * .95);
    alpha = mix(1., .9, smoothstep(.2, 1., v));
  } else {
    col = mix(uWhite, uRed, .55);
    col = mix(uInk, col, smoothstep(.12, .42, abs(dot(N, V))));
  }
  float grain = vnoise(gl_FragCoord.xy * .55) * .5 + vnoise(gl_FragCoord.xy * .16) * .5;
  col *= .955 + .09 * grain;
  col = mix(col, uTint, uTintAmount);
  gl_FragColor = vec4(col, alpha * uOpacity);
}`,Te=`
precision highp float;
uniform vec3 uInk; uniform float uOpacity;
varying vec2 vUv; varying float vPart;
void main(){
  if (vPart > .5 && vPart < 1.5 && vUv.y > 1. - .075 * (1. - abs(sin(vUv.x * 17. * 3.14159)))) discard;
  gl_FragColor = vec4(uInk, uOpacity);
}`,de=()=>Array.from({length:X},()=>new B);class L{group=new Oe;joints=X;points=de();sides=de();ups=de();own;materials=[];geometries;size;constructor({size:e,seed:t=4.2,outline:r=.0038,shadow:s,detail:a=1,tail:o}){this.size=e,this.own={uP:{value:this.points},uS:{value:this.sides},uU:{value:this.ups},uTime:{value:0},uSize:{value:e},uFlap:{value:1},uRed:{value:z.terracotta.clone().lerp(z.vermilion,.2).offsetHSL(0,.12,.02)},uRedDeep:{value:z.terracotta.clone().multiplyScalar(.68)},uWhite:{value:z.washi.clone().lerp(z.washi.clone().setRGB(1,1,1),.28)},uWhiteDeep:{value:z.sand.clone()},uInk:{value:z.sumi.clone()},uTint:{value:z.teal.clone()},uTintAmount:{value:0},uLight:{value:new B(-.35,.8,.6)},uSeed:{value:t},uOpacity:{value:1}};const c=ot(Math.round(40*a),Math.round(84*a)),n=it(o),h=nt();this.geometries=[c,n,h];const i=(d,w,x={})=>{const b=new Y({vertexShader:rt,fragmentShader:d,side:Ie,transparent:!0,uniforms:{...this.own,uSwell:{value:0},uShift:{value:new B},...w},...x});return this.materials.push(b),b},u=(d,w,x)=>{const b=new Q(d,w);return b.frustumCulled=!1,b.renderOrder=x,this.group.add(b),b},f=i(Se,{},{}),p=i(Se,{},{}),m=i(Te,{uSwell:{value:r},uOpacity:{value:1}},{side:He});if(s){const d=i(Te,{uShift:{value:new B(...s.shift)},uOpacity:{value:s.opacity},uInk:{value:z.prussian.clone().multiplyScalar(.55)}},{depthWrite:!1});u(c,d,1)}u(c,m,2),u(c,f,2),u(h,f,3),u(n,p,3)}set order(e){this.group.children.forEach(t=>t.renderOrder=e)}get uniforms(){return this.own}dispose(){this.geometries.forEach(e=>e.dispose()),this.materials.forEach(e=>e.dispose())}static at(e){return he+(Le-he)*e/(X-1)}frame(e,t){const r=lt,s=ct;for(let a=0;a<X;a++){const o=this.points[Math.max(a-1,0)],c=this.points[Math.min(a+1,X-1)];r.subVectors(c,o).normalize(),typeof e=="function"?e(a,s):s.copy(e),this.sides[a].crossVectors(s,r).normalize(),this.ups[a].crossVectors(r,this.sides[a]).normalize()}this.own.uTime.value=t,this.own.uSize.value=this.size}}const lt=new B,ct=new B,Me=(l,e,t=1)=>Math.sin(l*5.4-e*3.1*t)*(.012+.085*Math.max(l,0)*Math.max(l,0)),Pe=4,ht=`
precision highp float;
uniform sampler2D uPaper; uniform vec2 uRes, uFish; uniform float uTime, uAspect, uTravel, uLeft, uRight, uRock, uWander;
uniform vec3 cPaper, cWater, cMid, cDeep, cKey, cStone, cMoss;
varying vec2 vUv;
${ne}

float edge(float y, float seed){
  // Cliffs: long runs with sudden ledges.
  float a = vnoise(vec2(y * .9, seed)) - .5, b = vnoise(vec2(y * 3.1, seed + 9.)) - .5;
  float s = floor(y * 1.7 + seed); float l = hash(vec2(s, seed)) - .5;
  float k = fract(y * 1.7 + seed);
  return (a * .16 + b * .05 + l * .07 * smoothstep(0., .12, k) * smoothstep(1., .9, k)) * uWander;
}

// Ribbons of water. Each strand swells and thins to a point as it falls.
float strands(float u, float y, float n, float speed, float seed, float keep, out float d){
  float x = u * n + (vnoise(vec2(u * 4. + seed, y * .55)) - .5) * .9;
  float id = floor(x), f = fract(x) - .5;
  float r = hash(vec2(id, seed));
  float len = mix(.5, 1.1, hash(vec2(id, seed + 3.)));
  float w = vnoise(vec2(id * 13.7 + seed, (y + uTime * speed * mix(.75, 1.3, r)) * len));
  float half_ = (w - keep) * 1.25;
  d = abs(f + (r - .5) * .3) - clamp(half_, 0., .46);
  float a = fwidth(x) * .9;
  return (1. - smoothstep(-a, a, d)) * step(0.002, half_);
}

void main(){
  vec2 s = gl_FragCoord.xy / uRes;
  vec2 p = vec2((s.x * 2. - 1.) * uAspect, s.y * 2. - 1.);
  vec2 px = gl_FragCoord.xy / uRes.y;
  float wy = p.y - uTravel;
  vec2 pw = vec2(px.x, px.y - uTravel * .5);
  vec3 pap = texture2D(uPaper, pw * 2.1).rgb;
  vec3 c = cPaper * (.965 + .07 * pap.r) * (.985 + .03 * pap.b);

  float xl = uLeft + edge(wy, 3.), xr = uRight + edge(wy, 17.);
  float rl = xl - uRock * (1. + .8 * (vnoise(vec2(wy * 1.3, 40.)) - .4)), rr = xr + uRock * (1. + .8 * (vnoise(vec2(wy * 1.1, 60.)) - .4));
  float aa = fwidth(p.x) * 1.2;

  // Water parts around the fish.
  vec2 fd = (p - uFish) * vec2(1., .42);
  float part_ = exp(-dot(fd, fd) * 42.);
  float x = p.x + sign(p.x - uFish.x) * part_ * -.045;

  // Rock face on both banks
  float rock = step(rl, p.x) * step(p.x, rr);
  if (rock > .5) {
    float side = p.x < xl ? 1. : -1.;
    float inward = side > 0. ? (p.x - rl) / max(xl - rl, .001) : (rr - p.x) / max(rr - xr, .001);
    vec3 stone = mix(cStone, cMoss, smoothstep(.35, .7, vnoise(vec2(p.x * 3., wy * 2.1)) + (1. - inward) * .2));
    float crack = fbm(vec2(p.x * 7. + wy * 2., wy * 4.)) * 8.;
    float cl = abs(fract(crack) - .5);
    float ct = .02 + .07 * vnoise(vec2(p.x * 9., wy * 9.));
    float cg = smoothstep(.4, .6, vnoise(vec2(p.x * 5. + 3., wy * 5.)));
    stone = mix(stone, cKey, (1. - smoothstep(ct, ct + fwidth(crack) * 1.2, cl)) * cg * .85);
    stone = mix(stone, cKey, 1. - smoothstep(.006, .006 + aa, min(p.x - rl, rr - p.x)));
    c = stone * (.94 + .12 * pap.g);
  }

  float u = (x - xl) / (xr - xl);
  if (u > 0. && u < 1.) {
    vec3 w = cDeep;
    float d;
    float m = strands(u, wy, 11., .55, 2., .34, d);
    w = mix(w, cMid, m);
    float t = strands(u + .03, wy * 1.1, 15., .8, 31., .5, d);
    w = mix(w, cWater, t);
    float t2 = strands(u, wy, 27., 1.15, 57., .56, d);
    w = mix(w, cWater, t2);
    float k = strands(u + .01, wy * 1.4, 21., .7, 77., .64, d);
    w = mix(w, cKey, k * .55);
    float bank = min(p.x - xl, xr - p.x);
    // White water where the fall drags on the rock.
    float froth = vnoise(vec2(bank * 40., wy * 7. + uTime * 2.4)) * .05 + .008;
    w = mix(w, cWater, 1. - smoothstep(froth, froth + aa, bank));
    w = mix(w, cKey, 1. - smoothstep(.004, .004 + aa, bank));
    // Bow wave around the koi's head.
    vec2 q = p - uFish - vec2(0., .02);
    float bow = length(q * vec2(1., .78)) - .13 - .012 * vnoise(vec2(q.x * 20., uTime * 3.));
    float bowMask = smoothstep(-.02, .07, q.y);
    w = mix(w, cWater, (1. - smoothstep(.008, .008 + aa, abs(bow))) * bowMask);
    w = mix(w, cWater, (1. - smoothstep(.004, .004 + aa, abs(bow - .035))) * bowMask * step(.4, vnoise(vec2(q.x * 14., 3. + uTime))));
    c = w * (.94 + .12 * pap.g) * (.97 + .06 * smoothstep(.3, .65, pap.b));
  }
  gl_FragColor = vec4(c, 1.);
}`;class ut{scene=new ye;camera=new xe(2*Math.atan(1/Pe)*180/Math.PI,1,.1,40);fall;koi;fish=new C;slip=0;lastTravel=0;lane=0;swim=0;constructor({paper:e}){this.fall=new Q(new oe(2,2),new Y({depthTest:!1,depthWrite:!1,vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",fragmentShader:ht,uniforms:{uPaper:{value:e},uRes:{value:new C(1,1)},uFish:{value:this.fish},uTime:{value:0},uAspect:{value:1},uTravel:{value:0},uLeft:{value:-1},uRight:{value:0},uRock:{value:.1},uWander:{value:1},cPaper:{value:g("#E6DABD")},cWater:{value:g("#EFE5CC")},cMid:{value:g("#7FA898")},cDeep:{value:g("#2B6A6B")},cKey:{value:g("#16292D")},cStone:{value:g("#514E43")},cMoss:{value:g("#4C655B")}}})),this.fall.frustumCulled=!1,this.scene.add(this.fall),this.koi=new L({size:.62,seed:4.2,outline:.005,shadow:{opacity:.35,shift:[.05,-.07,-.2]}}),this.koi.order=5,this.scene.add(this.koi.group)}resize(e){this.camera.aspect=e.aspect,this.camera.position.set(0,0,Pe),this.camera.updateProjectionMatrix();const t=this.fall.material.uniforms,r=e.aspect;t.uRes.value.set(e.width*e.dpr,e.height*e.dpr),t.uAspect.value=r,e.tall?(t.uLeft.value=-r-.02,t.uRight.value=-r+.085,t.uRock.value=.016,t.uWander.value=.22,this.koi.size=.19):(t.uLeft.value=-r*.86,t.uRight.value=-r*.86+_(r*.42,.42,.8),t.uRock.value=.1,t.uWander.value=1,this.koi.size=.66),this.lane=(t.uLeft.value+t.uRight.value)/2}update({time:e,dt:t,travel:r,pointer:s}){const a=this.fall.material.uniforms;a.uTime.value=e,a.uTravel.value=r;const o=t>0?(r-this.lastTravel)/t:0;this.lastTravel=r,this.slip=v(this.slip,_(o*.12,-.4,.4),1-Math.exp(-t*3)),this.swim+=t*(1.35+Math.abs(this.slip)*2.5);const c=this.koi,n=a.uRight.value-a.uLeft.value,h=this.lane+Math.sin(e*.37)*n*.12+s.x*n*.06,i=.12-this.slip*.8+Math.sin(e*.6)*.03+s.y*.05;this.fish.set(h,i);for(let u=0;u<c.joints;u++){const f=L.at(u),p=Me(f,this.swim,1.25)*c.size*1.15;c.points[u].set(h+p+Math.sin(e*.37-f)*.03*f,i-f*c.size,0)}c.frame(pt,this.swim*1.2)}dispose(){this.fall.geometry.dispose(),this.fall.material.dispose(),this.koi.dispose()}}const pt=new B(.12,.1,1).normalize();class Ue{mesh;constructor(e,t,r=.05,s=1.2){const a=new oe(1,1,4,4),o=new Ve;o.index=a.index,o.setAttribute("position",a.getAttribute("position")),o.setAttribute("uv",a.getAttribute("uv"));const c=ie(404);o.setAttribute("aSeed",new je(new Float32Array(Array.from({length:e*4},c)),4)),o.instanceCount=e;const n=new Y({side:Ie,transparent:!0,depthWrite:!1,depthTest:!1,uniforms:{uTime:{value:0},uSize:{value:r},uBounds:{value:new B(2,1.2,s)},uWind:{value:new C(-.085,-.055)},uGust:{value:0},uAmount:{value:1},cLight:{value:t.light},cDark:{value:t.dark},cLine:{value:t.line}},vertexShader:`
        attribute vec4 aSeed;
        uniform float uTime, uSize, uGust; uniform vec3 uBounds; uniform vec2 uWind;
        varying vec2 vUv; varying float vTurn, vPick;
        mat3 turn(vec3 a, float t){ a = normalize(a); float s = sin(t), c = cos(t), o = 1. - c;
          return mat3(o*a.x*a.x+c, o*a.x*a.y-a.z*s, o*a.z*a.x+a.y*s, o*a.x*a.y+a.z*s, o*a.y*a.y+c, o*a.y*a.z-a.x*s, o*a.z*a.x-a.y*s, o*a.y*a.z+a.x*s, o*a.z*a.z+c); }
        void main(){
          vUv = uv; vPick = aSeed.w;
          float speed = mix(.6, 1.5, aSeed.z);
          vec2 drift = uWind * uTime * speed;
          drift.x -= uGust * mix(.4, 1., aSeed.w);
          vec3 p;
          p.x = (fract(aSeed.x + drift.x / (uBounds.x * 2.)) * 2. - 1.) * uBounds.x;
          p.y = (fract(aSeed.y + drift.y / (uBounds.y * 2.)) * 2. - 1.) * uBounds.y;
          p.z = (aSeed.z * 2. - 1.) * uBounds.z;
          p.x += sin(uTime * .9 * speed + aSeed.w * 20.) * .05;
          p.y += cos(uTime * .7 * speed + aSeed.x * 20.) * .035;
          vec3 l = position;
          l.z += (.18 - dot(l.xy, l.xy)) * .5;
          mat3 r = turn(vec3(aSeed.y - .5, aSeed.x - .5, aSeed.w - .3), uTime * mix(.5, 1.7, aSeed.x) + aSeed.z * 9.);
          vTurn = (r * vec3(0., 0., 1.)).z;
          p += r * l * uSize * mix(.55, 1.25, aSeed.w);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        }`,fragmentShader:`
        uniform vec3 cLight, cDark, cLine; uniform float uAmount;
        varying vec2 vUv; varying float vTurn, vPick;
        void main(){
          vec2 p = vUv * 2. - 1.;
          // One petal: narrow at the base, notched at the tip.
          float w = .56 * pow(max(1. - pow(abs(p.y * .98 + .06), 2.2), 0.), .62) * mix(.62, 1.12, vUv.y);
          float notch = .22 * smoothstep(.2, 0., abs(p.x));
          float d = max(abs(p.x) - w, p.y - .96 + notch);
          float a = fwidth(d);
          float body = 1. - smoothstep(-a, a, d);
          if (body < .02) discard;
          vec3 c = mix(cDark, cLight, smoothstep(-.7, .5, p.y + (vPick - .5) * .7));
          c = mix(c * .8, c, step(0., vTurn));
          c = mix(c, cLine, smoothstep(-.09 - a, -.05, d) * .75);
          gl_FragColor = vec4(c, body * uAmount);
        }`});this.mesh=new Q(o,n),this.mesh.frustumCulled=!1}update(e,t=0){this.mesh.material.uniforms.uTime.value=e,this.mesh.material.uniforms.uGust.value=t}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}}const J={w:1900,h:1500};function dt(l,e){const{w:t,h:r}=J,s=ie(31),a=new E([[t+60,760],[1760,560],[1610,390],[1430,250],[1230,150],[1040,110],[860,130],[700,205],[570,330],[500,470]]),o=new E([[-60,1440],[180,1400],[430,1310],[650,1180],[820,1010],[920,820],[945,650],[900,520],[790,450],[640,450],[500,470]]),c=$([...a.sample(90),...o.sample(110).reverse(),[-60,r+40],[t+60,r+40]]);D(l,[c],e.deep,e.key,5),l.save(),l.clip(c);const n=new E([[t+60,r+60],[t+40,1180],[1800,900],[1650,640],[1450,430],[1220,300],[1e3,250],[800,290],[640,380],[500,470]]),h=(y,S,A,T,F)=>{const G=[];for(let R=0;R<=46;R++){const V=v(A,T,R/46),U=o.at(V),N=n.at(V),I=Math.min(1,y+S*Math.sin(V*3.1)),k=W(0,1,I);G.push([v(U[0],N[0],k),v(U[1],N[1],k)])}return ae(G,F,.42)},i=[],u=[];for(let y=0;y<15;y++){const S=.05+y*.066;i.push(h(S,.03,v(0,.2,s()),v(.72,.96,s()),v(26,52,s()))),(y%2===0||y>9)&&u.push(h(S+.018,.03,v(.02,.3,s()),v(.6,.9,s()),v(12,30,s())))}D(l,i,e.mid,e.key,0),D(l,u,e.paper,e.key,0);const f=$([...a.sample(60,0,.72),...new E([[1010,200],[1180,270],[1330,390],[1480,470],[1560,640],[1700,720],[1790,930],[t+60,1040]]).sample(40)]);D(l,[f],e.paper,e.key,3),l.restore();const p=(y,S,A,T,F={})=>{const{jitter:G=.3,scatter:R=12,bend:V=-1.5,cover:U=.3,...N}=F,I=[];for(let k=0;k<S;k++){const O=(k+v(.2,.8,s()))/S,ee=y.at(O),te=v(A[0],A[1],Math.pow(s(),1.3))*v(.7,1,Math.sin(Math.PI*v(.1,.9,O))),ue=T(O)+v(-G,G,s()),re=ee[0]+v(-R,R,s()),ke=ee[1]+v(-R,R,s());Ze(l,e,s,re,ke,ue,te,V*v(.75,1.25,s())*(s()<.85?1:-.8),N),I.push({x:re,y:ke,s:te,a:T(O)})}if(!(U<=0)){l.fillStyle=e.paper;for(const k of I)l.beginPath(),l.ellipse(k.x,k.y,k.s*U,k.s*U*.8,k.a,0,7),l.fill();for(const k of I)for(let O=0;O<3;O++){const ee=v(-.34,.3,s())*k.s,te=v(-.3,.3,s())*k.s,ue=k.x+Math.cos(k.a)*ee-Math.sin(k.a)*te,re=k.y+Math.sin(k.a)*ee+Math.cos(k.a)*te;l.fillStyle=O===0?e.mid:e.key,l.fill(Xe(ue,re,k.a+v(-.6,.2,s()),k.s*v(.2,.42,s()),Math.sign(V)*v(1,2.4,s()),O===0?k.s*.12:4))}}},m=(y,S,A)=>{const T=[];for(let F=0;F<=60;F++){const G=y.at(F/60),R=new Path2D;R.arc(G[0],G[1],S(F/60),0,7),T.push(R)}D(l,T,e.paper,e.key,A)};l.save(),l.clip(c);const d=new E([[1860,1190],[1690,1130],[1540,1010],[1390,930],[1270,810],[1180,730]]);m(d,y=>30*Math.sin(Math.PI*(.12+y*.8)),3),p(d,34,[80,132],y=>v(1.95,2.35,y),{bend:1.2});const w=new E([[1790,860],[1630,770],[1500,620],[1360,520],[1210,450],[1080,430],[980,470]]);m(w,y=>40*Math.sin(Math.PI*(.1+y*.8)),3),p(w,44,[92,160],y=>v(1.85,2.3,y),{bend:1.2}),l.restore();const x=new E([[1570,345],[1410,235],[1230,170],[1050,152],[880,185],[740,262],[640,365]]);m(x,y=>v(12,88,Math.sin(Math.PI*Math.min(1,y*.72+.04))),4.5);const b=new E([[1520,390],[1350,310],[1180,280],[1020,300],[900,360],[820,440],[780,520]]);p(b,44,[100,172],y=>v(1.75,2.35,y),{bend:1.25,scatter:16});const M=new E([[900,230],[790,300],[710,390],[690,470],[760,510],[860,540]]);m(M,y=>v(92,58,y),4);const P=new E([[880,150],[770,205],[672,290],[606,385],[588,470],[628,535],[720,560],[830,580],[915,640]]);p(P,40,[120,205],y=>v(3.05,1.5,W(0,.78,y)),{bend:-1.25,scatter:14,weight:3.6,jitter:.24});const q=new E([[1240,215],[1060,212],[910,255],[796,330],[726,420],[712,500]]);p(q,32,[84,140],y=>v(2.9,1.9,y),{bend:-1.2,scatter:26,shade:.8}),l.fillStyle=e.paper,l.strokeStyle=e.key,l.lineWidth=2;for(let y=0;y<210;y++){const S=P.at(s()*.75),A=Math.pow(s(),1.5)*400+190,T=v(2.5,3.75,s()),F=v(2,9,Math.pow(s(),2.6));l.beginPath(),l.arc(S[0]+Math.cos(T)*A,S[1]+Math.sin(T)*-A*.55+A*.1,F,0,7),F>5&&l.stroke(),l.fill()}}const ve={w:2400,h:760},we={w:1500,h:520};function ft(l,e,t){const{w:r,h:s}=ve,a=(f,p,m,d,w,x,b)=>{const M=ie(f),P=[[-80,p]];let q=-80,y=!0;for(;q<r+80;)q+=d*v(.6,1.4,M()),P.push([q,p-(y?v(.55,1,M()):v(.12,.42,M()))*m]),y=!y;const S=new E(P).sample(420),A=$([...S,[r+90,s+10],[-90,s+10]]),T=l.createLinearGradient(0,x,0,p+40),[F,G]=t(w);T.addColorStop(0,F),T.addColorStop(1,G),D(l,[A],e.paper,e.key,b),l.fillStyle=T,l.fill(A),l.save(),l.clip(A),l.fillStyle=e.key;for(let R=8;R<S.length-8;R+=Math.round(v(7,15,M()))){const V=S[R+3][1]-S[R-3][1],U=v(20,76,M())*(m/260),N=Math.sign(V||1),I=S[R];l.globalAlpha=.55,l.fill(ae([[I[0],I[1]+5],[I[0]+N*U*.35,I[1]+U*.6],[I[0]+N*U*.5,I[1]+U]],2.6,.25))}l.restore(),l.globalAlpha=1},o=new E([[820,560],[1010,430],[1150,280],[1236,150],[1278,118],[1322,120],[1366,156],[1470,300],[1630,440],[1840,560]]),c=$([...o.sample(120),[1840,s],[820,s]]),[n,h]=t("mid"),i=l.createLinearGradient(0,200,0,600);i.addColorStop(0,n),i.addColorStop(1,h),D(l,[c],e.paper,e.key,2.6),l.save(),l.clip(c),l.fillStyle=i;const u=[[800,420],[1090,372],[1130,318],[1158,352],[1196,262],[1224,322],[1262,236],[1294,312],[1330,240],[1362,322],[1398,270],[1430,352],[1476,334],[1530,392],[1860,430],[1860,s],[800,s]];l.fill($(u)),l.restore(),a(5,560,210,210,"mid",330,2.4),a(12,640,240,260,"deep",380,2.8)}function mt(l,e){const t=we.h,r=new E([[-40,390],[160,352],[380,344],[600,356],[800,388],[960,430],[1090,452]]),s=$([...r.sample(80),[1090,470],[700,500],[-40,t]]);D(l,[s],e.mid,e.key,3);const a=(n,h,i,u)=>{const f=new E([[n,h],[n+u*i*.2,h-i*.35],[n+u*i*.08,h-i*.65],[n+u*i*.34,h-i]]);l.fillStyle=e.key,l.fill(ae(f.sample(20),i*.075,.2));const p=[];for(let m=0;m<6;m++){const d=f.at(v(.42,1,m/5)),w=i*v(.3,.15,m/5),x=new Path2D,b=(m%2?1:-1)*w*.55;x.moveTo(d[0]+b-w,d[1]+w*.12),x.bezierCurveTo(d[0]+b-w*.8,d[1]-w*.5,d[0]+b+w*.8,d[1]-w*.5,d[0]+b+w,d[1]+w*.12),x.closePath(),p.push(x)}D(l,p,e.deep,e.key,2.2)},o=(n,h,i)=>{const u=i*.36,f=new Path2D;f.rect(n-i*.36,h-u,i*.72,u),D(l,[f],e.paper,e.key,2.4),l.fillStyle=e.key;for(let d=0;d<4;d++)l.fillRect(n-i*.3+d*i*.18,h-u*.86,i*.045,u*.86);const p=$([[n-i*.56,h-u*.86],[n-i*.3,h-u*1.95],[n+i*.3,h-u*1.95],[n+i*.56,h-u*.86]]);D(l,[p],e.deep,e.key,2.6),l.save(),l.clip(p),l.strokeStyle=e.mid,l.lineWidth=2;for(let d=-7;d<=7;d++)l.beginPath(),l.moveTo(n+d*i*.045,h-u*1.95),l.lineTo(n+d*i*.082,h-u*.8),l.stroke();l.restore();const m=new Path2D;m.rect(n-i*.33,h-u*2.08,i*.66,u*.2),D(l,[m],e.paper,e.key,2.2)};a(70,372,210,1),a(330,350,168,-1),o(200,366,128),o(438,358,150),o(570,366,118),a(520,352,230,1),o(690,384,132),a(790,392,128,-1);const c=(n,h,i)=>{const u=$([[n-74*i,h-14*i],[n-50*i,h+9*i],[n+42*i,h+9*i],[n+82*i,h-24*i],[n+38*i,h-7*i],[n-46*i,h-7*i]]),f=new Path2D;f.moveTo(n-34*i,h-122*i),f.lineTo(n+30*i,h-128*i),f.quadraticCurveTo(n+48*i,h-72*i,n+32*i,h-20*i),f.lineTo(n-32*i,h-18*i),f.quadraticCurveTo(n-20*i,h-70*i,n-34*i,h-122*i),D(l,[f],e.paper,e.key,2.2),l.strokeStyle=e.key,l.lineWidth=1.5;for(let p=1;p<4;p++)l.beginPath(),l.moveTo(n+(-34+p*16)*i,h-123*i),l.quadraticCurveTo(n+(-20+p*17)*i,h-70*i,n+(-32+p*16)*i,h-19*i),l.stroke();D(l,[u],e.mid,e.key,2.4)};c(1130,402,.72),c(1330,436,1)}const K=4;function Ae(l,e){const t=420*e,r=document.createElement("canvas").getContext("2d");r.font=`400 ${t}px Gloock`;const s=r.measureText(l),a=t*.06,o=s.actualBoundingBoxLeft+s.actualBoundingBoxRight+a*2,c=s.actualBoundingBoxAscent+s.actualBoundingBoxDescent+a*2;return{texture:H(o,c,1,h=>{h.font=`400 ${t}px Gloock`,h.fillStyle=ce.key,h.fillText(l,a+s.actualBoundingBoxLeft,a+s.actualBoundingBoxAscent)}),ratio:o/c,pad:a/c}}const vt=`
precision highp float;
uniform sampler2D uPaper; uniform vec2 uRes, uSun; uniform float uTime, uSunR, uPrint, uSunPress, uAspect, uHorizon;
uniform vec3 cTop, cHigh, cMid, cLow, cSun, cSunEdge, cMist;
varying vec2 vUv;
${ne}
float bar(vec2 p, vec2 c, vec2 h){ vec2 d = abs(p - c) - h + h.y; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - h.y; }
void main(){
  vec2 s = gl_FragCoord.xy / uRes;
  vec2 p = vec2((s.x * 2. - 1.) * uAspect, s.y * 2. - 1.);
  vec2 px = gl_FragCoord.xy / uRes.y;
  vec3 pap = texture2D(uPaper, px * 2.1).rgb;
  float y = p.y + (vnoise(px * vec2(3., 1.)) - .5) * .05;
  vec3 c = mix(cLow, cMid, smoothstep(uHorizon, uHorizon + .62, y));
  c = mix(c, cHigh, smoothstep(.35, .95, y) * .8);
  // The dark band wiped along the top edge of a print.
  c = mix(c, cTop, smoothstep(.68, .98, y) * .92);
  vec3 bare = cMist * (.965 + .07 * pap.r);
  float sweep = px.x * .5 + (1. - px.y) * .4 + (fbm(px * 4.) - .5) * .7;
  c = mix(bare, c * (.95 + .1 * pap.g) * (.955 + .09 * smoothstep(.3, .65, pap.b)), smoothstep(sweep, sweep + .3, uPrint * 2.));

  float d = length(p - uSun) - uSunR;
  float aa = fwidth(d);
  vec3 sun = mix(cSunEdge, cSun, smoothstep(-uSunR * 1.3, uSunR * .9, p.y - uSun.y));
  sun *= .93 + .14 * smoothstep(.28, .66, pap.b);
  float sunIn = (1. - smoothstep(-aa, aa, d)) * smoothstep(sweep, sweep + .3, uSunPress * 2.);
  c = mix(c, sun, sunIn);

  // Suyari-gasumi: flat bars of mist that let the painter skip the middle distance.
  float t = uTime * .006;
  float m = bar(p, vec2(uSun.x - .52 + sin(t) * .1, uSun.y - uSunR * .30), vec2(.62, .034));
  m = min(m, bar(p, vec2(uSun.x + .10 + sin(t) * .1, uSun.y - uSunR * .30 - .062), vec2(.72, .030)));
  m = min(m, bar(p, vec2(uSun.x + .62 - sin(t * 1.3) * .12, uSun.y + uSunR * .38), vec2(.46, .026)));
  m = min(m, bar(p, vec2(-uAspect * .62 - sin(t * .8) * .1, uHorizon + .30), vec2(.5, .026)));
  float ma = 1. - smoothstep(-fwidth(m), fwidth(m), m);
  c = mix(c, bare, ma * smoothstep(.2, .9, uPrint));
  gl_FragColor = vec4(c, 1.);
}`,qe={sky:{top:g("#8A3A26"),high:g("#CE9A74"),mid:g("#DDC29A"),low:z.washi,sun:z.terracotta,sunEdge:z.coral,mist:g("#EADFC5")},water:{key:g("#16292D"),deep:g("#1C5058"),mid:g("#7FA898"),paper:g("#EFE5CC")},far:{key:g("#5C6A62"),deep:g("#5E8478"),mid:g("#A9BBA2"),paper:g("#E6DABD")},land:{key:g("#2B3A36"),deep:z.forest,mid:g("#94A588"),paper:g("#EADFC5")},letters:z.sumi},wt={sky:{top:g("#1B2E35"),high:g("#6E4A44"),mid:g("#B4603F"),low:g("#E0A46C"),sun:g("#F6DDA8"),sunEdge:g("#EDB475"),mist:g("#D98F62")},water:{key:g("#0C1C21"),deep:g("#15363F"),mid:g("#4C7F78"),paper:g("#EBC493")},far:{key:g("#5B3B36"),deep:g("#7C4A40"),mid:g("#A65F4B"),paper:g("#D98F62")},land:{key:g("#1E211F"),deep:g("#33403A"),mid:g("#4E4A40"),paper:g("#EBC493")},letters:z.sumi};class ze{constructor({paper:e,detail:t},r=!1){this.dusk=r;const s=r?wt:qe;this.press={uTime:{value:0},uPaper:{value:e},uPress:{value:new B(1,1,1)},uGround:{value:1},uRes:{value:new C(1,1)}};const a=s.sky;this.sky=new Q(new oe(2,2),new Y({depthTest:!1,depthWrite:!1,vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",fragmentShader:vt,uniforms:{uTime:this.press.uTime,uPaper:this.press.uPaper,uRes:this.press.uRes,uSun:{value:new C},uSunR:{value:.5},uPrint:{value:1},uSunPress:{value:1},uAspect:{value:1},uHorizon:{value:-.3},cTop:{value:a.top},cHigh:{value:a.high},cMid:{value:a.mid},cLow:{value:a.low},cSun:{value:a.sun},cSunEdge:{value:a.sunEdge},cMist:{value:a.mist}}})),this.sky.frustumCulled=!1,this.sky.renderOrder=0,this.scene.add(this.sky);const o=d=>(this.textures.push(d),d),c=ce,n=o(H(ve.w,ve.h,.85*t,d=>ft(d,c,Qe))),h=o(H(we.w,we.h,.8*t,d=>mt(d,c))),i=o(H(2400,420,.8*t,d=>pe(d,c,{seed:8,w:2400,h:420,level:120,foam:!1,line:3,crests:[{x:.06,a:52,w:90},{x:.22,a:70,w:110},{x:.41,a:44,w:90},{x:.58,a:74,w:120},{x:.79,a:60,w:100},{x:.93,a:40,w:70}]}),!0)),u=o(H(2400,620,.85*t,d=>pe(d,c,{seed:21,w:2400,h:620,level:210,foam:!0,line:3.6,crests:[{x:.12,a:120,w:150},{x:.38,a:78,w:120},{x:.63,a:142,w:170},{x:.88,a:86,w:130}]}),!0)),f=o(H(2400,760,.95*t,d=>pe(d,c,{seed:3,w:2400,h:760,level:330,foam:!0,line:4.2,crests:[{x:.17,a:205,w:210},{x:.55,a:128,w:170},{x:.83,a:232,w:240}]}),!0)),p={key:s.letters,deep:s.letters,mid:s.letters,paper:s.letters},m=(d,w,x,b)=>{const M=me(w,x,this.press);return M.renderOrder=b,this.layers[d]=M,this.scene.add(M),M};if(m("mountains",n,s.far,1),m("village",h,s.land,2),m("far",i,s.water,4),!r){const d=o(H(J.w,J.h,t,w=>dt(w,c)));this.names={rayan:Ae("RAYAN",t),ahsan:Ae("AHSAN",t)},m("rayan",o(this.names.rayan.texture),p,3),m("ahsan",o(this.names.ahsan.texture),p,5),m("wave",d,s.water,6)}m("mid",u,s.water,7),m("near",f,s.water,20);for(const d of["far","mid","near"])this.layers[d].material.uniforms.uFloor.value=1;this.layers.mountains.material.uniforms.uHaze.value=.9,this.layers.mountains.material.uniforms.cHaze.value=a.low,this.koi=new L({size:.8,seed:4.2,outline:.0042,detail:1,tail:-.6}),this.koi.order=10,this.scene.add(this.koi.group),this.petals=new Ue(r?30:54,{light:g("#F3E4D2"),dark:z.coral,line:z.brick},.052),this.petals.mesh.renderOrder=30,this.scene.add(this.petals.mesh)}dusk;scene=new ye;camera=new xe(2*Math.atan(1/K)*180/Math.PI,1,.1,40);press;sky;layers={};textures=[];names;koi;petals;view={width:1,height:1,aspect:1.6,dpr:1,tall:!1};printing=1;base={};put(e,t,r,s,a,o){this.base[e]={x:t,y:r,w:s,h:a,z:o};const c=(K-o)/K,n=this.layers[e];n.position.set(t*c,r*c,o),n.scale.set(s*c,a*c,1)}resize(e){this.view=e,this.camera.aspect=e.aspect,this.camera.updateProjectionMatrix(),this.press.uRes.value.set(e.width*e.dpr,e.height*e.dpr);const t=e.aspect,r=this.sky.material.uniforms;r.uAspect.value=t;const s=(c,n,h,i,u)=>{const f=t*2+1.6,p=i+5;this.put(c,0,n-p/2,f,p,u);const m=this.layers[c].material.uniforms;m.uRepeat.value.set(f/h,p/i),m.uOffset.value.y=1-p/i};if(!this.names){this.arrangeDusk(e,s);return}const{rayan:a,ahsan:o}=this.names;if(e.tall){const c=t*1.84*a.ratio/Math.max(a.ratio,o.ratio),n=c/a.ratio;this.put("rayan",0,.62,c,n,-.5),this.put("ahsan",0,.62-n*.98,c*(o.ratio/a.ratio),n,-.25),r.uSun.value.set(t*.1,-.02),r.uSunR.value=t*.62,r.uHorizon.value=-.42,this.put("mountains",-t*.3,-.33,2.3,.73,-3),this.put("village",-t*.55,-.47,1,.35,-2);const h=1.75;this.put("wave",t*1-h*.28,-.42,h,h*(J.h/J.w),-.1),s("far",-.47,1.5,.27,-1),s("mid",-.62,1.7,.46,.15),s("near",-.62,1.8,.62,.5),this.koi.size=.62}else{const c=Math.min(t*1.06,2.24),n=c/a.ratio,h=-t*.94;this.put("rayan",h+c/2,.8-n/2,c,n,-.5);const i=n*o.ratio;this.put("ahsan",h+i/2,.8-n*1.47,i,n,-.25);const u=Math.min(2.5,t*1.41),f=u*(J.h/J.w);this.put("wave",t-u*.36,-.1,u,f,-.1),r.uSun.value.set(t-1.62,.02),r.uSunR.value=.6,r.uHorizon.value=-.34,this.put("mountains",-t+1.5,-.19,2.7,.855,-3),this.put("village",-t+.62,-.36,1.25,.433,-2),s("far",-.36,2.1,.37,-1),s("mid",-.5,2.6,.67,.15),s("near",-.52,2.9,.92,.5),this.koi.size=.98}}arrangeDusk(e,t){const r=e.aspect,s=this.sky.material.uniforms,a=e.tall?0:r*.64;s.uSun.value.set(a,e.tall?-.36:-.3),s.uSunR.value=e.tall?.3:.42,s.uHorizon.value=-.5;const o=e.tall?2.2:Math.max(3.1,r*2+.3);this.put("mountains",e.tall?.2:0,e.tall?-.3:-.27,o,o*.317,-3),this.put("village",-r+(e.tall?.28:.6),e.tall?-.47:-.45,e.tall?.85:1.25,e.tall?.295:.433,-2),t("far",e.tall?-.5:-.46,e.tall?1.5:2.2,e.tall?.27:.36,-1),t("mid",e.tall?-.64:-.62,e.tall?1.7:2.6,e.tall?.4:.56,.15),t("near",e.tall?-.74:-.72,e.tall?1.8:2.9,e.tall?.55:.8,.5)}press01(e,t){return _((this.printing-e)/(t-e))}update({time:e,progress:t,pointer:r}){if(this.dusk)return this.updateDusk(e,t,r);const{tall:s,aspect:a}=this.view;this.press.uTime.value=e,this.press.uGround.value=this.press01(.02,.3),this.press.uPress.value.set(this.press01(0,.34),this.press01(.46,.8),this.press01(.3,.62));const o=this.sky.material.uniforms;o.uPrint.value=this.press01(.2,.55),o.uSunPress.value=this.press01(.62,.92);const c=t,n=W(.08,1,c);this.camera.position.set(r.x*.09,r.y*.05-c*.1,K-n*.35),this.camera.lookAt(r.x*.03,-c*.12,0);const h=this.layers,i=this.at,u=this.slide;i("mountains",0,-n*.12),i("village",0,-n*.1),i("rayan",0,-n*.34),i("ahsan",0,-n*.42+Math.sin(e*.7)*.004),i("wave",-n*.16+Math.sin(e*.45)*.014,-n*.06+Math.sin(e*.6)*.016,Math.sin(e*.4)*.008+n*.06),h.wave.material.uniforms.uWarp.value.set(.0036,1),i("far",0,n*.5+Math.sin(e*.8)*.007),i("mid",0,n*.95+Math.sin(e*.72+1.4)*.016),i("near",0,n*2.1+Math.sin(e*.66+3)*.022),u("far",e*.0035,.0012),u("mid",e*.0062,.0022),u("near",e*.0098,.0026),this.swim(e,c,s,a,r),this.petals.mesh.material.uniforms.uBounds.value.set(a*1.25,1.25,1),this.petals.mesh.material.uniforms.uAmount.value=this.press01(.85,1)*(1-W(.75,.95,c)),this.petals.update(e)}at=(e,t,r,s=0)=>{const a=this.base[e],o=(K-a.z)/K;this.layers[e].position.set((a.x+t)*o,(a.y+r)*o,a.z),this.layers[e].rotation.z=s};slide=(e,t,r)=>{const s=this.layers[e].material.uniforms;s.uOffset.value.x=t,s.uWarp.value.set(r,0)};updateDusk(e,t,r){const{tall:s,aspect:a}=this.view;this.press.uTime.value=e,this.camera.position.set(r.x*.07,r.y*.04,K),this.camera.lookAt(r.x*.02,0,0);const o=this.sky.material.uniforms.uSun.value;o.y=(s?-.3:-.24)-t*.14;const c=(1-t)*.12;this.at("mountains",0,0),this.at("village",0,0),this.at("far",0,Math.sin(e*.6)*.005),this.at("mid",0,Math.sin(e*.5+1.4)*.01-c),this.at("near",0,Math.sin(e*.45+3)*.014-c*2),this.slide("far",e*.0022,.001),this.slide("mid",e*.004,.0016),this.slide("near",e*.0062,.002);const n=8.5,h=e%n/n,i=W(.15,1,t),u=this.koi;u.size=v(s?.42:.56,s?.17:.2,i);const f=u.size*.62;u.order=i>.72?5:10;const p=v(a*(s?.5:.62),o.x+.02,i),m=v(s?-.7:-.68,-.5,i);this.pose(e,v(-.7,2.6,W(0,.62,h)*.55+h/.62*.45),p,m,f),u.group.visible=h<.7,this.petals.mesh.material.uniforms.uBounds.value.set(a*1.25,1.25,1),this.petals.update(e)}pose(e,t,r,s,a,o=0,c=0){const n=this.koi,h=n.size,i=a*Math.PI*1.32;for(let u=0;u<n.joints;u++){const f=L.at(u),p=t-f*h/i,m=_(v(-.42,Math.PI*1.02,p),-.3,Math.PI*.99),d=Me(f,e,.85)*h*.75,w=Math.min(p,.034)-.034+Math.min(1-p,.02)-.02;n.points[u].set(r+Math.cos(m)*(a*.98+d*.35)+o,s+Math.sin(m)*(a*.92+d*.35)+w*i+c+Math.sin(e*.8)*.006,.12+d*.9)}Re.set(r,s,0),n.frame((u,f)=>f.subVectors(n.points[u],Re).normalize().multiplyScalar(.72).add(gt).normalize(),e),n.uniforms.uLight.value.set(-.3,.75,.7)}swim(e,t,r,s,a){const o=this.koi,c=r?s*.02:s-1.3,n=r?-.2:-.16,h=r?.34:.56,i=W(.55,1,this.printing),u=W(.02,.62,t),f=v(-.35,.44,i)+u*1.75+Math.sin(e*.5)*.012;this.pose(e,f,c,n,h,a.x*.02,a.y*.02),o.group.visible=i>.01&&u<.96}dispose(){this.textures.forEach(e=>e.dispose()),Object.values(this.layers).forEach(e=>e.material.dispose()),this.sky.material.dispose(),this.koi.dispose(),this.petals.dispose()}}const Re=new B,gt=new B(0,0,.7),De=4,ge=10,yt=`
precision highp float;
#define R ${ge}
uniform sampler2D uPaper; uniform vec2 uRes; uniform float uTime, uAspect, uGlow, uDepth, uSmall;
uniform vec4 uRipple[R];
uniform vec3 cDeep, cMid, cDark, cLine, cEmber, cGlow;
varying vec2 vUv;
${ne}

float lantern(vec2 p, vec2 at, float r, float t){
  // A reflection is the lantern cut into slices by the water.
  vec2 q = p - at;
  float row = floor(q.y * 30.) / 30.;
  float jag = (vnoise(vec2(row * 21. - floor(t * 3.) * .12, at.x * 3. + t * .25)) - .5);
  float far = smoothstep(r * .4, -r * 2.2, q.y);
  q.x += jag * (.05 + .2 * far) + sin(q.y * 20. - t * 1.2) * .012;
  q.y *= .62;
  return length(q * vec2(1.12, 1.)) - r;
}

void main(){
  vec2 s = gl_FragCoord.xy / uRes;
  vec2 p = vec2((s.x * 2. - 1.) * uAspect, s.y * 2. - 1. - uDepth);
  vec2 px = gl_FragCoord.xy / uRes.y;
  vec3 pap = texture2D(uPaper, px * 2.1).rgb;

  // Rings from the pointer and from the fish.
  vec2 bend = vec2(0.); float rings = 0.;
  for (int i = 0; i < R; i++) {
    float age = uTime - uRipple[i].z;
    if (age < 0. || age > 4.5) continue;
    vec2 v = p - uRipple[i].xy; float d = length(v);
    float front = age * .34; float amp = uRipple[i].w * exp(-age * .95);
    float w = d - front;
    float env = exp(-w * w * 90.);
    bend += normalize(v + 1e-4) * sin(w * 60.) * env * amp * .03;
    for (int k = 0; k < 3; k++) {
      float rr = front - float(k) * (.045 + age * .012);
      if (rr < .008) continue;
      vec2 dir = v / max(d, 1e-4);
      float wob = (vnoise(dir * 1.7 + float(i) * 5. + float(k) * 3.) - .5) * .02;
      float th = (.0032 - float(k) * .0008) * amp + .0004;
      rings = max(rings, (1. - smoothstep(th, th + fwidth(d) * 1.2, abs(d + wob - rr))) * smoothstep(0., .25, amp) * smoothstep(.02, -.02, vnoise(dir * 2.1 + float(i) * 7. + age * .3) - .4 - amp * .5));
    }
  }
  vec2 q = p + bend;

  float n = fbm(q * vec2(1.1, 1.7) + vec2(uTime * .02, -uTime * .015));
  vec3 c = mix(cDeep, cMid, smoothstep(.42, .78, n + q.y * .06) * .55);
  c = mix(c, cDark, smoothstep(.35, 1.35, length(q * vec2(.62 / max(uAspect * .6, .6), .72))) * .75);

  // Broken contour lines, the printer's way of drawing still water.
  vec2 w = q * vec2(1.15, 3.1); w.x += uTime * .03;
  float f = fbm(w + fbm(w * .7 + uTime * .035) * 1.3) * 9.;
  float g = abs(fract(f) - .5);
  float thick = .035 + .075 * vnoise(q * vec2(2.3, 5.) + 9.);
  float gate = smoothstep(.5, .68, vnoise(q * vec2(1.6, 3.6) + vec2(uTime * .04, 4.)));
  float lines = (1. - smoothstep(thick, thick + fwidth(f) * 1.3, g)) * gate;
  c = mix(c, cLine, lines * .34);

  // Two lanterns somewhere above, out of the picture.
  float l1 = lantern(q, vec2(uAspect * .80, .26 + uSmall * .3), .20 - uSmall * .08, uTime), l2 = lantern(q, vec2(uAspect * .58, .56 + uSmall * .26), .115 - uSmall * .045, uTime + 7.);
  float l = min(l1, l2);
  float cut = fract(q.y * 30. + sin(q.x * 9. + uTime * .6) * .22);
  float slice = smoothstep(.0, .1, cut) * (1. - smoothstep(.62, .74, cut + .25 * vnoise(vec2(q.x * 6., floor(q.y * 30.)))));
  float body = (1. - smoothstep(0., fwidth(l) * 1.6, l)) * slice;
  c = mix(c, cEmber, exp(-max(l, 0.) * 5.5) * .34 * uGlow);
  c = mix(c, mix(cEmber, cGlow, smoothstep(.0, -.13, l)), body * uGlow * .93);

  c = mix(c, cLine, rings * .85);
  c *= (.94 + .12 * pap.g) * (.96 + .08 * smoothstep(.3, .65, pap.b));
  gl_FragColor = vec4(c, 1.);
}`;function xt(l,e,t,r){const s=ie(t),a=(n,h,i,u)=>{const f=[];for(let d=0;d<=90;d++){const w=u+.2+(Math.PI*2-.4)*d/90,x=i*(1+.022*Math.sin(w*7+t)+.014*Math.sin(w*13));f.push([n+Math.cos(w)*x,h+Math.sin(w)*x])}const m=new Path2D;m.moveTo(n+Math.cos(u)*i*.1,h+Math.sin(u)*i*.1),f.forEach(d=>m.lineTo(d[0],d[1])),m.closePath(),D(l,[m],e.deep,e.key,4),l.save(),l.clip(m);for(let d=0;d<17;d++){const w=u+.35+(Math.PI*2-.7)*d/16,x=w+v(-.08,.08,s());l.fillStyle=e.mid,l.fill(ae(Array.from({length:12},(b,M)=>{const P=.08+M/11*.86;return[n+Math.cos(v(w,x,P))*i*P,h+Math.sin(v(w,x,P))*i*P]}),i*.026,.75))}l.restore()};if(a(330,360,230,.6),a(700,250,160,2.7),a(610,560,190,-1.2),a(250,720,120,3.6),a(900,470,96,1.9),!r)return;const o=(n,h,i,u,f)=>{const p=new Path2D,m=Math.cos(i),d=Math.sin(i);p.moveTo(n,h),p.bezierCurveTo(n+m*u*.3-d*f,h+d*u*.3+m*f,n+m*u*.8-d*f*.7,h+d*u*.8+m*f*.7,n+m*u,h+d*u),p.bezierCurveTo(n+m*u*.8+d*f*.7,h+d*u*.8-m*f*.7,n+m*u*.3+d*f,h+d*u*.3-m*f,n,h),D(l,[p],e.paper,e.key,3),l.fillStyle=e.key,l.globalAlpha=.5,l.fill(ae([[n+m*u*.35,h+d*u*.35],[n+m*u*.6,h+d*u*.6],[n+m*u*.9,h+d*u*.9]],3,.6)),l.globalAlpha=1};for(const[n,h,i,u]of[[11,128,34,0],[9,98,30,.3],[6,62,24,.1]])for(let f=0;f<n;f++)o(560,420,u+f/n*Math.PI*2,h,i);const c=new Path2D;c.arc(560,420,20,0,7),D(l,[c],e.mid,e.key,3)}const Ce=.13,Fe=l=>Math.atan2(Math.sin(l),Math.cos(l));class fe{constructor(e,t,r,s,a){this.koi=e,this.heading=s,this.pace=a,this.head.set(t,r),this.goal.set(t,r),this.speed=a,this.trail=Array.from({length:e.joints},(o,c)=>new C(t-Math.cos(s)*L.at(c)*e.size,r-Math.sin(s)*L.at(c)*e.size))}koi;heading;pace;head=new C;goal=new C;trail;turn=0;speed;beat=0;swim(e,t,r,s=1){const{head:a,goal:o,koi:c}=this;o.x+=(e-o.x)*(1-Math.exp(-r*1.1)),o.y+=(t-o.y)*(1-Math.exp(-r*1.1));const n=Math.hypot(o.x-a.x,o.y-a.y);let h=Fe(Math.atan2(o.y-a.y,o.x-a.x)-this.heading);Math.abs(h)>2.3&&Math.abs(this.turn)>.02&&(h=Math.abs(h)*Math.sign(this.turn));const i=this.speed/(c.size*.78),u=_(h*.8,-1,1)*i*W(.06,.6,n);this.turn+=(u-this.turn)*(1-Math.exp(-r*1.5)),this.speed+=(this.pace*s-this.speed)*(1-Math.exp(-r*.7)),this.heading+=this.turn*r,a.x+=Math.cos(this.heading)*this.speed*r,a.y+=Math.sin(this.heading)*this.speed*r,this.beat+=r*(.62+.42*(this.speed/this.pace)),this.pose()}pose(){const{koi:e,trail:t,beat:r}=this;t[0].copy(this.head);const s=(L.at(1)-L.at(0))*e.size;let a=this.heading+Math.PI;for(let o=1;o<t.length;o++){const c=Math.atan2(t[o].y-t[o-1].y,t[o].x-t[o-1].x);a+=_(Fe(c-a),-Ce,Ce),t[o].set(t[o-1].x+Math.cos(a)*s,t[o-1].y+Math.sin(a)*s)}for(let o=0;o<t.length;o++){const c=t[Math.max(o-1,0)],n=t[Math.min(o+1,t.length-1)],h=Math.hypot(n.x-c.x,n.y-c.y)||1,i=L.at(o),u=Me(i,r)*e.size*(i>1?v(.8,.55,(i-1)/.56):.8);e.points[o].set(t[o].x-(n.y-c.y)/h*u,t[o].y+(n.x-c.x)/h*u,e.group.userData.depth??0)}e.frame(bt,r)}}const bt=new B(0,-.1,1).normalize();class Mt{scene=new ye;camera=new xe(2*Math.atan(1/De)*180/Math.PI,1,.1,40);press;water;pads=[];textures=[];petals;veil;lead;school;ripples=Array.from({length:ge},()=>new $e(0,0,-99,0));next=0;lastWake=0;lastTouch=-99;lastPointer=new C(9,9);view;time=0;constructor({paper:e,detail:t}){this.press={uTime:{value:0},uPaper:{value:e},uPress:{value:new B(1,1,1)},uGround:{value:1},uRes:{value:new C(1,1)}},this.water=new Q(new oe(2,2),new Y({depthTest:!1,depthWrite:!1,vertexShader:"varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",fragmentShader:yt,uniforms:{uTime:this.press.uTime,uPaper:this.press.uPaper,uRes:this.press.uRes,uAspect:{value:1},uGlow:{value:1},uDepth:{value:0},uSmall:{value:0},uRipple:{value:this.ripples},cDeep:{value:g("#1C5058")},cMid:{value:g("#2F746E")},cDark:{value:g("#0F3039")},cLine:{value:g("#A7C3AE")},cEmber:{value:g("#C2582F")},cGlow:{value:g("#F0C98A")}}})),this.water.frustumCulled=!1,this.scene.add(this.water);const r={key:g("#10242A"),deep:g("#3F6A55"),mid:g("#7E9C74"),paper:g("#EBC9B4")};for(const[o,c]of[[5,!0],[12,!1]]){const n=H(1060,880,.8*t,i=>xt(i,ce,o,c));this.textures.push(n);const h=me(n,r,this.press);h.renderOrder=12,this.pads.push(h),this.scene.add(h)}const s={opacity:.4,shift:[.09,-.14,-.3]};this.lead=new fe(new L({size:.78,seed:4.2,outline:.0042,shadow:s}),-.3,1.3,-1.35,.25),this.school=[new fe(new L({size:.36,seed:9.1,outline:.006,shadow:s,detail:.6}),1.3,-.5,2,.13),new fe(new L({size:.28,seed:15.4,outline:.007,shadow:s,detail:.6}),1.5,.1,-1.9,.11)],this.lead.koi.order=8,this.lead.koi.uniforms.uTint.value=g("#1C5058"),this.scene.add(this.lead.koi.group),this.school.forEach((o,c)=>{o.koi.order=5+c,o.koi.group.userData.depth=-.25,o.koi.uniforms.uTint.value=g("#1C5058"),o.koi.uniforms.uTintAmount.value=.34,this.scene.add(o.koi.group)}),this.petals=new Ue(26,{light:g("#F3E4D2"),dark:z.coral,line:z.brick},.045,.05),this.petals.mesh.material.uniforms.uWind.value.set(-.012,-.007),this.petals.mesh.renderOrder=10,this.scene.add(this.petals.mesh);const a=H(8,8,1,o=>{o.fillStyle=ce.deep,o.fillRect(0,0,8,8)});this.textures.push(a),this.veil=me(a,qe.water,this.press),this.veil.renderOrder=99,this.scene.add(this.veil)}resize(e){this.view=e,this.camera.aspect=e.aspect,this.camera.position.set(0,0,De),this.camera.updateProjectionMatrix(),this.press.uRes.value.set(e.width*e.dpr,e.height*e.dpr),this.water.material.uniforms.uAspect.value=e.aspect,this.water.material.uniforms.uSmall.value=e.tall?1:0,this.veil.scale.set(e.aspect*2.4,2.4,1);const t=e.tall?.72:1;this.pads[0].scale.set(1*t,.83*t,1),this.pads[1].scale.set(.8*t,-.66*t,1),this.lead.koi.size=e.tall?.48:.78}ripple(e,t,r){this.ripples[this.next].set(e,t,this.time,r),this.next=(this.next+1)%ge}tap(e,t){const r=e*this.view.aspect;this.ripple(r,t,1.5),this.lastTouch=this.time}update({time:e,dt:t,progress:r,pointer:s,stir:a}){this.time=e,this.press.uTime.value=e;const o=this.view.aspect,c=v(-.12,.22,r);this.water.material.uniforms.uDepth.value=c,this.pads[0].position.set(o*.93,(this.view.tall?-1.02:-.66)+c*1.4+Math.sin(e*.3)*.01,.2),this.pads[1].position.set(-o*1,-.98+c*1.7+Math.sin(e*.27+2)*.01,.2),this.pads[0].rotation.z=2.5+Math.sin(e*.17)*.03,this.pads[1].rotation.z=.5+Math.sin(e*.15+1)*.03;const n=s.x*o,h=s.y;this.lastPointer.distanceTo(s)>.05&&(this.lastPointer.copy(s),this.lastTouch=e,a>.15&&e-this.lastWake>.16&&(this.lastWake=e,this.ripple(n,h,_(a*.9,.3,1))));const i=this.view.tall,u=i?0:W(.48,.6,r),f=W(3.4,.4,e-this.lastTouch),p=i?Math.cos(e*.3)*o*.8:o*v(.42,-.56,u)+Math.sin(e*.21)*o*v(.38,.24,u),m=i?Math.sin(e*.3)*.78:Math.sin(e*.42)*.46-u*.2,d=v(p,n,f*.85),w=v(m+c,h,f*.85);this.lead.koi.uniforms.uTintAmount.value=i?.5*W(.3,.42,r)*W(.95,.85,r):0;const x=Math.hypot(d-this.lead.head.x,w-this.lead.head.y);this.lead.swim(d,w,t,.9+f*.75*W(.2,1.3,x)),this.school.forEach((b,M)=>{const P=M*1.9+1,[q,y]=i?[.45,.62]:[.88,.2];b.swim(o*q+Math.sin(e*.13+P)*o*y,Math.cos(e*.17+P)*.75+c,t)}),this.petals.mesh.material.uniforms.uBounds.value.set(o*1.1,1.15,.03),this.petals.update(e),this.veil.material.uniforms.uFade.value=1-W(0,.17,r),this.veil.visible=r<.18}dispose(){this.textures.forEach(e=>e.dispose()),this.pads.forEach(e=>e.material.dispose()),this.water.material.dispose(),this.veil.material.dispose(),this.lead.koi.dispose(),this.school.forEach(e=>e.koi.dispose()),this.petals.dispose()}}class zt{constructor(e){this.canvas=e,Ne.enabled=!1;const t=Math.min(window.innerWidth,window.innerHeight)<720;this.renderer=new Ke({canvas:e,antialias:window.devicePixelRatio<2,powerPreference:"high-performance",alpha:!1,preserveDrawingBuffer:!1}),this.renderer.outputColorSpace=Je,this.renderer.setClearColor(15129277,1),this.maxDpr=t?1.6:1.75,this.assets={paper:et(),renderer:this.renderer,detail:t?.72:1},this.build("sea"),this.measure()}canvas;renderer;assets;scenes=new Map;rooms=[];view={width:1,height:1,aspect:1,dpr:1,tall:!1};pointer=new C;target=new C;stir=0;last=0;clock=0;lowest=1;slow=0;seen=0;before=0;settled=!1;maxDpr;disposed=!1;current=null;get sea(){return this.scenes.get("sea")}async prepare(){const e=()=>new Promise(t=>"requestIdleCallback"in window?window.requestIdleCallback(()=>t(),{timeout:1200}):setTimeout(t,200));for(const t of["pond","falls","dusk"]){if(await e(),this.disposed)return;if(this.scenes.has(t))continue;const r=this.build(t);r.resize(this.view),await this.renderer.compileAsync(r.scene,r.camera).catch(()=>{});for(const s of kt(r)){if(await e(),this.disposed)return;this.renderer.initTexture(s)}}}build(e){const t=e==="sea"?new ze(this.assets):e==="dusk"?new ze(this.assets,!0):e==="pond"?new Mt(this.assets):new ut(this.assets);return this.scenes.set(e,t),t}measure(){const e=this.canvas.clientWidth,t=this.canvas.clientHeight,r=Math.min(window.devicePixelRatio,this.maxDpr)*this.lowest,s=e/t;this.view={width:e,height:t,aspect:s,dpr:r,tall:s<.9},this.renderer.setPixelRatio(r),this.renderer.setSize(e,t,!1),this.scenes.forEach(a=>a.resize(this.view)),this.rooms=[...document.querySelectorAll("[data-scene]")].map(a=>{const o=a.getBoundingClientRect();return{el:a,name:a.dataset.scene,top:o.top+window.scrollY,height:o.height}})}point(e,t){this.target.set(e/this.view.width*2-1,1-t/this.view.height*2)}tap(e,t){this.current&&this.scenes.get(this.current)?.tap?.(e/this.view.width*2-1,1-t/this.view.height*2)}room(e,t){for(let r=this.rooms.length-1;r>=0;r--){const s=this.rooms[r];if(s.top<e+t-1&&s.top+s.height>e)return s}return null}frame(e,t,r,s,a){const o=r-t.top,c=e==="sea"?o/Math.max(t.height-s,1):(o+s)/(e==="dusk"?t.height:t.height+s);return{time:this.clock,dt:a,progress:_(c),travel:o/(this.view.height/2),pointer:this.pointer,stir:this.stir}}tick(e){const t=this.last?_(e-this.last,0,.05):.016,r=e-this.last;this.last=e;const s=window.scrollY,a=window.innerHeight,o=this.room(s,a);if(this.current=o?.name??null,!o)return;this.clock+=t;const c=1-Math.exp(-t*4.5),n=this.pointer.x,h=this.pointer.y;this.pointer.lerp(this.target,c),this.stir+=(_(Math.hypot(this.pointer.x-n,this.pointer.y-h)/Math.max(t,.001)/2.2)-this.stir)*c;let i=this.scenes.get(o.name);i||(i=this.build(o.name),i.resize(this.view)),i.update(this.frame(o.name,o,s,a,t)),this.renderer.render(i.scene,i.camera),this.watch(r)}watch(e){if(this.settled||e>.25||document.hidden||(this.seen++,this.seen<=30)||(this.slow+=e,this.seen<100))return;const t=this.slow/(this.seen-30);if(this.seen=0,this.slow=0,this.before&&t>this.before*.9)this.lowest=Math.min(1,this.lowest/.8),this.settled=!0;else if(t>.024&&this.lowest>.6)this.before=t,this.lowest*=.8;else{this.before=0;return}this.measure()}still(e,t,r,s=0){let a=this.scenes.get(e);a||(a=this.build(e));const o={width:t*r,height:r,aspect:t,dpr:1,tall:t<.9};this.renderer.setPixelRatio(1),this.renderer.setSize(o.width,o.height,!1),a.resize(o);const c=new C,n=e==="pond"?o.tall?100:24:e==="dusk"?3.2:4,h=e==="pond"&&o.tall?130:240;for(let u=0;u<h;u++)a.update({time:n+(e==="pond"?u/20:0),dt:1/20,progress:e==="sea"?0:.45,travel:s,pointer:c,stir:0});this.renderer.render(a.scene,a.camera);const i=document.createElement("canvas");return i.width=o.width,i.height=o.height,i.getContext("2d").drawImage(this.canvas,0,0),i}dispose(){this.disposed=!0,this.scenes.forEach(e=>e.dispose()),this.renderer.dispose()}}function kt(l){const e=new Set;return l.scene.traverse(t=>{const r=t.material;if(r instanceof Y)for(const s of Object.values(r.uniforms))s.value instanceof Ye&&e.add(s.value)}),e}export{zt as Stage};
