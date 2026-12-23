/**
 * 人造物共用的船殼（MW-31 追加）：訊號站、平台、航標、船、機器、IRIS 都套這一套，星球與生物不套。
 *
 * 在 MeshStandardMaterial 上注入：
 *  - 鋼板分割線：物件座標的格線切過表面（圓筒會得到環縫＋縱縫，靠近轉軸只留環縫），暗縫＋兩側倒角（改法線，吃得到光）；
 *  - 板子大小不一（2×2 併成一塊／一格／對半切），部分的板有嵌片、百葉、警示色塊、一排鉚釘；
 *  - 每塊板的明度／粗糙度差、髒污、縫邊掉漆、流痕；離鏡頭遠（一格不到幾個像素）就淡掉，不會閃，也跳過近看才需要的計算；
 *  - 發光件：正對鏡頭的地方偏白、邊緣是強調色，看起來像燈管而不是色塊；
 *  - 環境反射：開機時程式畫一張小的攝影棚環境（主光方向跟星球的 KEY_LIGHT 一樣），只給這些材質用，不設 scene.environment。
 * low tier 不套（`setHullTier`）：維持原本的材質。
 */
import {
  BackSide,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type MeshStandardMaterial,
  type Texture,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three'

/** 主光方向（世界座標，指向光源）：左上前方。星球（kit.tsx）、環境貼圖、場景的平行光共用 */
export const KEY_LIGHT = new Vector3(-0.55, 0.5, 0.67).normalize()

/** 居民的鋼板大小（模型單位）。不在表上的（生物）不套船殼 */
export const HULL_CELL: Record<string, number> = {
  Hauler: 0.42,
  Scout: 0.2,
  Tender: 0.3,
  Ark: 1.5,
  PadTug: 0.16,
  SurveyDrone: 0.12,
  SyncShuttle: 0.14,
  LanternFerry: 0.16,
  RingButler: 0.13,
  LedgerFreighter: 0.24,
  ExhibitBuoy: 0.14,
  RockMiner: 0.15,
  DockHand: 0.12,
}

/** 船身是繞機頭軸（z）的迴轉體：縫照環切 */
export const HULL_ROUND = new Set(['Tender', 'Ark', 'Scout'])

export interface HullOptions {
  /** 一塊鋼板多大（跟 scale 同一個單位） */
  cell: number
  /** 頂點座標 → cell 單位的倍率（glb 量化過的節點縮放） */
  scale?: number
  /** 縫與板差的強度 0…1 */
  amount?: number
  /** 金屬度／粗糙度的基準（不給就用材質自己的） */
  metalness?: number
  roughness?: number
  envIntensity?: number
  /** 迴轉體（圓筒、環、碟盤）：縫照角度＋沿軸＋半徑切（值＝轉軸）；不給＝直角格線 */
  polar?: 'x' | 'y' | 'z'
  /** 一圈固定切幾片（碟盤）；不給＝照半徑加倍 */
  split?: number
  /** 居民：頂點色最暗的那個藍當玻璃處理 */
  glass?: boolean
  /** 整個材質是發光件：只做「中心偏白」，不畫縫 */
  glow?: boolean
}

const env = { texture: null as Texture | null, enabled: true }

/** 場景（或檢視頁）一開始呼叫：決定這個 tier 套不套，並畫好環境貼圖。要在任何人造物材質建立之前 */
export function setHullTier(gl: WebGLRenderer, tier: 'high' | 'mid' | 'low'): () => void {
  env.enabled = tier !== 'low'
  if (!env.enabled) return () => undefined
  // 一個 renderer 只畫一次、換 tier 時不丟：自動降級（high → mid）後，已經建好的材質還指著同一張貼圖
  let target = built.get(gl)
  if (!target) built.set(gl, (target = buildEnvironment(gl)))
  env.texture = target.texture
  return () => undefined
}
const built = new WeakMap<WebGLRenderer, ReturnType<typeof buildEnvironment>>()

function buildEnvironment(gl: WebGLRenderer) {
  const scene = new Scene()
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { uKey: { value: KEY_LIGHT } },
    vertexShader: 'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: /* glsl */ `
uniform vec3 uKey;varying vec3 vDir;
float box(vec3 d,vec3 c,float r,float soft){return smoothstep(cos(r+soft),cos(r),dot(d,normalize(c)));}
void main(){
  vec3 d=normalize(vDir);
  // 深空底：上面偏藍、下面幾乎全黑，金屬才有明暗可以反射
  vec3 col=mix(vec3(0.006,0.008,0.014),vec3(0.05,0.07,0.115),smoothstep(-0.35,0.9,d.y));
  // 主光（大柔光箱＋中間更亮的燈）
  col+=vec3(1.0,0.93,0.82)*(box(d,uKey,0.3,0.28)*3.2+box(d,uKey,0.1,0.08)*9.0);
  // 對側的冷色長條燈：勾出背光面的輪廓
  float strip=smoothstep(0.13,0.02,abs(dot(d,normalize(vec3(0.72,0.1,0.55)))-0.05))*smoothstep(0.1,0.6,dot(d,normalize(vec3(0.62,0.25,-0.74))));
  col+=vec3(0.42,0.62,1.0)*strip*1.5;
  // 地平線一道很淡的亮帶：曲面上會出現一條水平反光
  col+=vec3(0.16,0.2,0.28)*smoothstep(0.1,0.0,abs(d.y+0.04));
  gl_FragColor=vec4(col,1.0);
}`,
  })
  const geometry = new SphereGeometry(10, 32, 24)
  scene.add(new Mesh(geometry, material))
  const pmrem = new PMREMGenerator(gl)
  const target = pmrem.fromScene(scene, 0.02, 0.1, 50)
  pmrem.dispose()
  geometry.dispose()
  material.dispose()
  return target
}

const PARS = /* glsl */ `
uniform float uHullCell;
uniform float uHullAmount;
varying vec3 vHullP;
varying vec3 vHullN;
vec3 hullSlope = vec3( 0.0 );
float hullSeam = 0.0;
float hullWear = 0.0;
float hullRough = 0.0;
float hullGlass = 0.0;
float hullHash( vec3 p ) {
  p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );
  p += dot( p, p.yxz + 33.33 );
  return fract( ( p.x + p.y ) * p.z );
}
float hullNoise( vec3 p ) {
  vec3 i = floor( p );
  vec3 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  vec2 e = vec2( 0.0, 1.0 );
  return mix(
    mix( mix( hullHash( i ), hullHash( i + e.yxx ), f.x ), mix( hullHash( i + e.xyx ), hullHash( i + e.yyx ), f.x ), f.y ),
    mix( mix( hullHash( i + e.xxy ), hullHash( i + e.yxy ), f.x ), mix( hullHash( i + e.xyy ), hullHash( i + e.yyy ), f.x ), f.y ),
    f.z );
}
/** 一個方向的板：回傳（離最近的邊多遠、往哪一側），單位是格 */
vec2 hullEdge( float x, float size ) {
  float f = fract( x / size );
  return f < 0.5 ? vec2( f * size, 1.0 ) : vec2( ( 1.0 - f ) * size, -1.0 );
}
/**
 * 算出這個像素的縫、板差、小插件、磨損與流痕，回傳處理過的底色。
 * 板子大小不一：先切 2×2 的大格，一部分整塊留著，其餘切成小格，小格再有一部分對半切。
 */
vec3 hullShade( vec3 base ) {
  vec3 fw = fwidth( vHullP ) / uHullCell;
  // 一格剩不到幾個像素就淡掉
  float w = max( fw.x, max( fw.y, fw.z ) ) + 1e-5;
  float detail = uHullAmount * ( 1.0 - smoothstep( 0.09, 0.3, w ) );
  float lum = dot( base, vec3( 0.2126, 0.7152, 0.0722 ) );
#ifdef HULL_GLASS
  // 居民的玻璃是頂點色裡最暗的藍：不畫縫、很光滑，靠反射表現
  hullGlass = 1.0 - smoothstep( 0.0125, 0.0155, lum );
  detail *= 1.0 - hullGlass;
#endif
  vec3 on = normalize( vHullN );
#ifdef HULL_POLAR
  // 迴轉體：x＝角度、y＝沿軸、z＝半徑。一圈的片數跟著半徑加倍，每片大小差不多
  vec3 rp = HULL_POLAR( vHullP );
  float rr = length( rp.xy );
  vec3 rd = vec3( rp.xy / max( rr, 1e-5 ), 0.0 );
  vec3 td = vec3( - rd.y, rd.x, 0.0 );
  vec3 rn = HULL_POLAR( on );
  vec3 n = vec3( dot( rn, td ), rn.z, dot( rn, rd ) );
  float count = HULL_SPLIT;
  float arc = 6.2831853 * rr / ( count * uHullCell );
  vec3 q = vec3( atan( rp.y, rp.x ) / 6.2831853 * count, rp.z / uHullCell, rr / uHullCell );
  // 靠近轉軸的地方縱縫會擠成一點（像籃球的極點）：淡掉，只留環縫
  float pole = smoothstep( 0.35, 1.1, rr / uHullCell ) * smoothstep( 0.3, 0.6, arc );
#else
  vec3 q = vHullP / uHullCell;
  vec3 n = on;
  float arc = 1.0;
  float pole = 1.0;
#endif
  float grime = hullNoise( vHullP / uHullCell * 0.8 + 3.1 );
  // 往內縮一點再取格子：平面剛好落在格線上時不會兩格打架
  vec3 inner = q - n * vec3( 0.0, 0.06, 0.06 );
  // 錯縫：每一層大格的縱縫錯開一小格
  float shift = mod( floor( inner.y * 0.5 ), 2.0 );
  inner.x += shift;
  q.x += shift;
#ifdef HULL_POLAR
  inner.x = mod( inner.x, count );
#endif
  vec3 big = floor( inner * 0.5 );
  float hb = hullHash( big + 7.0 );
  vec3 small = floor( inner );
  float hs = hullHash( small + 31.0 );
  float whole = step( 0.68, hb );
  vec3 size = mix( vec3( 1.0 ), vec3( 2.0 ), whole );
  // 小格：三成橫切、兩成縱切
  float cutY = ( 1.0 - whole ) * step( 0.7, hs );
  float cutX = ( 1.0 - whole ) * step( hs, 0.2 );
  size.y *= 1.0 - 0.5 * cutY;
  size.x *= 1.0 - 0.5 * cutX;
  float id = fract( mix( hs, hb, whole ) * 17.31 + dot( floor( fract( inner ) * 2.0 ), vec3( cutX, cutY, 0.0 ) ) * 0.37 );
  // 遠看只剩明暗差：每塊差一點，少數幾塊是另一種塗裝
  float far = smoothstep( 0.75, 0.2, w ) * uHullAmount;
  float odd = step( 0.84, fract( id * 7.31 ) );
  float tone = 1.0 + ( ( id - 0.5 ) * 0.2 - odd * 0.26 ) * far * pole + ( grime - 0.55 ) * 0.34 * uHullAmount;
  hullRough = ( ( id - 0.5 ) * 0.3 * pole + ( grime - 0.5 ) * 0.4 ) * uHullAmount;
  vec3 color = base * tone;
  if ( detail < 0.01 ) return color;

  // 表面跟格子面平行的那一軸不畫線（不然整面都是縫）
  vec3 use = 1.0 - smoothstep( 0.6, 0.85, abs( n ) );
  use.x *= pole;
  vec2 ex = hullEdge( q.x, size.x ) * vec2( arc, 1.0 );
  vec2 ey = hullEdge( q.y, size.y );
  vec2 ez = hullEdge( q.z, size.z );
  vec3 a = vec3( ex.x, ey.x, ez.x );
  // 縫固定很細：再遠也只是一條一像素左右的線，用深淺而不是粗細淡出
  vec3 line = ( 1.0 - smoothstep( vec3( 0.005 ), vec3( 0.005 + w * 1.1 ), a ) ) * use;
  hullSeam = max( line.x, max( line.y, line.z ) );
  // 不在這個面上的那一軸當成無限遠；edge2＝離縫第二近的方向（鉚釘、插件的長寬用）
  vec3 open = mix( vec3( 9.0 ), a, step( 0.5, use ) );
  float near = min( open.x, min( open.y, open.z ) );
  float detailFine = 1.0 - smoothstep( 0.02, 0.06, w );

  // 小插件：三成的板中間嵌一塊（深淺、粗糙度不同），其中一部分是百葉、極少數是警示色
  float kind = fract( id * 41.7 );
  float has = step( 0.66, kind ) * pole;
  float margin = 0.13 + 0.12 * fract( id * 91.3 );
  float insert = has * smoothstep( margin, margin + w, near );
  float rim = has * ( 1.0 - smoothstep( 0.004, 0.004 + w, abs( near - margin ) ) );
  hullSeam = max( hullSeam, rim * 0.7 ) * detail;
  float louvre = insert * step( 0.86, kind ) * smoothstep( 0.28, 0.1, w );
#ifdef HULL_POLAR
  // 百葉只放在筒身，不放在往軸心收的端面（會被切成扇形）
  louvre *= smoothstep( 0.86, 0.95, abs( n.z ) );
#endif
  float slat = abs( fract( vHullP.y / uHullCell * 11.0 ) - 0.5 ) * 2.0;
  color *= 1.0 - detail * insert * ( 0.1 + 0.22 * fract( id * 23.9 ) );
  color *= 1.0 - detail * louvre * smoothstep( 0.35, 0.75, slat ) * 0.55;
  float warn = insert * step( 0.66, kind ) * step( kind, 0.69 ) * smoothstep( 0.03, 0.12, lum );
  color = mix( color, vec3( 0.52, 0.27, 0.05 ) * tone, warn * detail * 0.75 );
  hullRough += insert * 0.14 * detail;

  // 倒角：縫兩側很窄的一段往縫裡傾，向光的那一側會亮
  vec3 bevel = ( 1.0 - smoothstep( vec3( 0.0 ), vec3( 0.02 + w * 1.2 ), a ) ) * use;
  vec3 sl = vec3( ex.y, ey.y, ez.y ) * bevel * 0.3 * detail;

  // 磨損：縫邊與髒的地方掉漆（淺色塗裝露出底下的金屬、深色件磨亮）；流痕從縫往下（迴轉體是往船尾）拖
  float chip = hullNoise( vHullP / uHullCell * 9.0 );
#ifdef HULL_POLAR
  float streak = hullNoise( vec3( q.x * 7.0, q.y * 0.7, 1.7 ) );
#else
  float streak = hullNoise( vHullP / uHullCell * vec3( 8.0, 0.7, 8.0 ) + 5.0 );
#endif
  float edge = 1.0 - smoothstep( 0.0, 0.11, near );
  hullWear = smoothstep( 0.62, 0.78, chip * 0.62 + edge * 0.3 + ( grime - 0.5 ) * 0.5 ) * ( 1.0 - hullSeam ) * detail * ( 0.35 + 0.65 * detailFine );
  float painted = smoothstep( 0.03, 0.12, lum );
  color = mix( color, mix( color * 1.7, vec3( 0.17, 0.18, 0.2 ), painted ), hullWear * 0.62 );
  float run = smoothstep( 0.56, 0.86, streak ) * smoothstep( 0.35, 0.65, grime ) * detail * pole;
  color *= 1.0 - run * 0.3;
  hullRough += run * 0.18;

  // 鉚釘：大板沿著邊一排（只有近看才有）
  vec2 along = abs( n.y ) > 0.7 ? vec2( q.x * arc, q.z ) : abs( n.z ) > 0.7 ? vec2( q.x * arc, q.y ) : vec2( q.y, q.z );
  vec2 cellRivet = abs( fract( along * 7.0 ) - 0.5 );
  float rivet = ( 1.0 - smoothstep( 0.1, 0.1 + w * 8.0, length( vec2( min( cellRivet.x, cellRivet.y ) , ( near - 0.055 ) * 7.0 ) ) ) ) * step( 0.45, fract( id * 5.3 ) ) * detail * detailFine * pole;
  color *= 1.0 - rivet * 0.35;
#ifdef HULL_POLAR
  hullSlope = HULL_UNPOLAR( ( td * sl.x + vec3( 0.0, 0.0, sl.y ) + rd * sl.z ) );
#else
  hullSlope = sl;
#endif
  return color * ( 1.0 - 0.66 * hullSeam );
}
/** 用螢幕空間導數把格線方向的斜率轉成法線（instancing 也能用，不需要物件的旋轉） */
vec3 hullNormal( vec3 N, vec3 viewPos, float facing ) {
  vec3 px = dFdx( viewPos );
  vec3 py = dFdy( viewPos );
  vec3 qx = dFdx( vHullP );
  vec3 qy = dFdy( vHullP );
  float unit = length( px ) / max( length( qx ), 1e-7 );
  vec2 dh = vec2( dot( qx, hullSlope ), dot( qy, hullSlope ) ) * unit;
  vec3 r1 = cross( py, N );
  vec3 r2 = cross( N, px );
  float det = dot( px, r1 ) * facing;
  vec3 grad = sign( det ) * ( dh.x * r1 + dh.y * r2 );
  return normalize( abs( det ) * N - grad );
}
`

/** 正對鏡頭偏白、邊緣是強調色 */
export const GLOW_CORE = /* glsl */ `
vec3 hullGlowCore( vec3 c, float facing ) {
  float peak = max( c.r, max( c.g, c.b ) );
  float core = facing * facing * facing;
  return mix( c * 0.72, mix( c, vec3( peak ), 0.62 ) * 1.12, core );
}
`

type Shader = WebGLProgramParametersWithUniforms

/** 把船殼片段注入 shader（lifeMaterial 自己有 onBeforeCompile，所以分開成函式） */
export function injectHull(shader: Shader, o: HullOptions): void {
  shader.uniforms.uHullCell = { value: o.cell }
  shader.uniforms.uHullAmount = { value: o.amount ?? 1 }
  shader.uniforms.uHullScale = { value: o.scale ?? 1 }
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uHullScale;\nvarying vec3 vHullP;\nvarying vec3 vHullN;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vHullP = position * uHullScale;\n  vHullN = normal;')
  // 迴轉體：把軸換到 z（POLAR），算完斜率再換回來（UNPOLAR）
  const to = { x: 'yzx', y: 'zxy', z: 'xyz' } as const
  const back = { x: 'zxy', y: 'yzx', z: 'xyz' } as const
  const split = o.split ?? '( 8.0 * exp2( floor( log2( max( rr / uHullCell, 1.0 ) ) ) ) )'
  const pars = (o.glass ? '#define HULL_GLASS\n' : '') + (o.polar
    ? `#define HULL_POLAR( v ) ( v ).${to[o.polar]}\n#define HULL_UNPOLAR( v ) ( v ).${back[o.polar]}\n#define HULL_SPLIT ${typeof split === 'number' ? split.toFixed(1) : split}\n${PARS}`
    : PARS)
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${pars}`)
    .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = hullShade( diffuseColor.rgb );')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix( clamp( roughnessFactor + hullRough + hullSeam * 0.3, 0.16, 1.0 ), 0.1, hullGlass );')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = mix( clamp( metalnessFactor + hullWear * 0.3, 0.0, 1.0 ), 0.0, hullGlass );')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = hullNormal( normal, - vViewPosition, faceDirection );')
    // 反光壓在 1.5 以下：再亮的話，後製的顆粒（soft-light）會把它算成負的，亮面上出現黑點
    .replace('#include <opaque_fragment>', 'outgoingLight = min( outgoingLight - totalEmissiveRadiance, vec3( 1.5 ) ) + totalEmissiveRadiance;\n  #include <opaque_fragment>')
}

/** 材質的反射與粗糙度基準（縫由 injectHull 畫） */
export function tuneHull(m: MeshStandardMaterial, o: HullOptions): void {
  if (o.metalness != null) m.metalness = o.metalness
  if (o.roughness != null) m.roughness = o.roughness
  m.envMap = env.texture
  m.envMapIntensity = o.envIntensity ?? 1
}

export const hullKey = (o: HullOptions): string => `hull3${o.polar ?? ''}${o.split ?? ''}${o.glass ? 'g' : ''}`

export const hullEnabled = (): boolean => env.enabled

/** glb 帶的 MeshStandardMaterial（天體、IRIS）套船殼。low tier 不動 */
export function applyHull(m: MeshStandardMaterial, o: HullOptions): void {
  if (!env.enabled) return
  if (o.glow) {
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${GLOW_CORE}`)
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n  totalEmissiveRadiance = hullGlowCore( totalEmissiveRadiance, clamp( abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 0.0, 1.0 ) );',
        )
    }
    m.customProgramCacheKey = () => 'hull-glow'
    return
  }
  tuneHull(m, o)
  m.onBeforeCompile = (shader) => injectHull(shader, o)
  m.customProgramCacheKey = () => hullKey(o)
}
