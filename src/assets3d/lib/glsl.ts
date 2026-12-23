/**
 * 天體 shader 共用的 GLSL 片段。
 * snoise：Ian McEwan／Stefan Gustavson 的 3D simplex noise（webgl-noise，MIT；見 docs/redesign/assets-credits.md）。
 */

export const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){
  float a=0.5;float s=0.0;
  for(int i=0;i<OCTAVES;i++){s+=a*snoise(p);p=p*2.03+vec3(17.1,3.7,9.2);a*=0.5;}
  return s;
}
float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hash31(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
`

/** 世界座標的法線與視線；物件座標留給程式化圖樣（圖樣跟著自轉） */
export const BODY_VERTEX = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec3 vRelW;
varying vec3 vLightO;
uniform vec3 uLight;
void main(){
  vObj=position;
  vRelW=mat3(modelMatrix)*position;
  // 光的方向換到物件座標：雲影、環影要沿著光往回找，圖樣又是跟著自轉的
  vLightO=normalize(transpose(mat3(modelMatrix))*uLight);
  vec4 wp=modelMatrix*vec4(position,1.0);
  vNormalW=normalize(mat3(modelMatrix)*normal);
  vViewW=normalize(cameraPosition-wp.xyz);
  gl_Position=projectionMatrix*viewMatrix*wp;
}
`

/** fragment 開頭：uniform、varying、雜訊。uLight 是世界座標裡指向光源的單位向量 */
export const BODY_HEAD = /* glsl */ `
uniform float uTime;
uniform float uProx;
uniform float uFocus;
uniform vec3 uAccent;
uniform vec3 uLight;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec3 vRelW;
varying vec3 vLightO;
${NOISE}
float lineAA(float d,float w){float fw=fwidth(d)+1e-6;return 1.0-smoothstep(w,w+fw*1.5,abs(d));}
// ── 光影（MW-31，每顆星球共用）──
// 凹凸：用高度場在螢幕上的變化量推歪法線（Mikkelsen 的做法），不用多取樣雜訊。h 以星球半徑為單位
vec3 bump(vec3 n,float h,float k){
  vec3 p=vRelW/max(length(vRelW),1e-4);
  vec3 dx=dFdx(p);vec3 dy=dFdy(p);
  vec3 r1=cross(dy,n);vec3 r2=cross(n,dx);
  float det=dot(dx,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
  // 導數剛好是 0 的像素（極點、整塊同色）會變成 normalize(0)＝NaN，Bloom 會把它擴散成整片黑
  vec3 v=abs(det)*n-k*g;
  float l=length(v);
  vec3 b=l>1e-12?v/l:n;
  // 邊緣的像素跨很大一塊表面，導數不可靠：越靠邊越收回原本的法線
  return normalize(mix(n,b,smoothstep(0.05,0.35,dot(n,normalize(vViewW)))));
}
// 日照：晨昏線那一帶是低角度的暖光，正午是白光。mu＝法線．光
vec3 sunlight(float mu){
  return mix(vec3(1.0,0.46,0.22),vec3(1.0,0.98,0.95),smoothstep(-0.02,0.42,mu))*smoothstep(-0.05,0.95,mu)*1.12;
}
// 夜面不是全黑：天光一點點藍
const vec3 NIGHT=vec3(0.012,0.017,0.03);
// 空氣透視：越靠近邊緣、越向光，表面被大氣的顏色蓋過去越多
vec3 aerial(vec3 col,vec3 air,float mu,float k){
  float f=1.0-clamp(dot(normalize(vNormalW),normalize(vViewW)),0.0,1.0);
  float day=smoothstep(-0.25,0.5,mu);
  return col+air*(pow(f,2.2)*0.55+pow(f,6.0)*0.6)*k*(0.1+0.9*day);
}
`

/** fragment 結尾：跟場景其他材質一樣走 tone mapping 與輸出色域 */
export const BODY_TAIL = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`
