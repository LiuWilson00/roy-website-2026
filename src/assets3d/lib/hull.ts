/**
 * 人造物共用的船殼（MW-31 追加）：訊號站、平台、航標、船、機器、IRIS 都套這一套，星球與生物不套。
 *
 * 在 MeshStandardMaterial 上注入：
 *  - 鋼板分割線：物件座標的格線切過表面（圓筒會得到環縫＋縱縫），暗縫＋兩側倒角（改法線，吃得到光）；
 *  - 每塊板的明度／粗糙度微差、少量髒污、縫邊的磨亮；離鏡頭遠（一格不到幾個像素）就淡掉，不會閃；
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
  /** 整個材質是發光件：只做「中心偏白」，不畫縫 */
  glow?: boolean
}

const env = { texture: null as Texture | null, enabled: true }

/** 場景（或檢視頁）一開始呼叫：決定這個 tier 套不套，並畫好環境貼圖。要在任何人造物材質建立之前 */
export function setHullTier(gl: WebGLRenderer, tier: 'high' | 'mid' | 'low'): () => void {
  env.enabled = tier !== 'low'
  if (!env.enabled) return () => undefined
  const target = buildEnvironment(gl)
  env.texture = target.texture
  return () => {
    if (env.texture === target.texture) env.texture = null
    target.dispose()
  }
}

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
/** 算出這個像素的縫、板差、磨損；回傳底色要乘的倍率 */
float hullShade() {
  vec3 fw = fwidth( vHullP ) / uHullCell;
  // 一格剩不到幾個像素就淡掉
  float w = max( fw.x, max( fw.y, fw.z ) ) + 1e-5;
  float detail = uHullAmount * ( 1.0 - smoothstep( 0.09, 0.3, w ) );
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
#else
  vec3 q = vHullP / uHullCell;
  vec3 n = on;
  float arc = 1.0;
#endif
  // 往內縮一點再取格子：平面剛好落在格線上時不會兩格打架
  vec3 inner = q - n * vec3( 0.0, 0.06, 0.06 );
  // 錯縫：每一層的縱縫錯開
  float row = floor( inner.y );
  vec3 stagger = vec3( mod( row, 2.0 ) * 0.5, 0.0, 0.0 );
  vec3 g = q + stagger;
  vec3 cell = floor( inner + stagger );
#ifdef HULL_POLAR
  cell.x = mod( cell.x, count );
#endif
  float id = hullHash( cell + 7.0 );
  // 表面跟格子面平行的那一軸不畫線（不然整面都是縫）
  vec3 use = 1.0 - smoothstep( 0.6, 0.85, abs( n ) );
  vec3 d = ( fract( g + 0.5 ) - 0.5 ) * vec3( arc, 1.0, 1.0 );
  vec3 a = abs( d );
  // 縫固定很細：再遠也只是一條一像素左右的線，用深淺而不是粗細淡出
  vec3 line = ( 1.0 - smoothstep( vec3( 0.006 ), vec3( 0.006 + w * 1.1 ), a ) ) * use;
  // 部分的板多一道內縫（檢修門），讓格子不要太規律
  vec3 b = abs( a - 0.36 );
  vec3 hatch = ( 1.0 - smoothstep( vec3( 0.003 ), vec3( 0.003 + w ), b ) ) * use * step( 0.7, id ) * 0.45;
  line = max( line, hatch );
  hullSeam = max( line.x, max( line.y, line.z ) ) * detail;
  // 倒角：縫兩側很窄的一段往縫裡傾，向光的那一側會亮
  vec3 bevel = ( 1.0 - smoothstep( vec3( 0.0 ), vec3( 0.022 + w * 1.2 ), a ) ) * use;
  vec3 sl = sign( d ) * bevel * 0.3 * detail;
#ifdef HULL_POLAR
  hullSlope = HULL_UNPOLAR( ( td * sl.x + vec3( 0.0, 0.0, sl.y ) + rd * sl.z ) );
#else
  hullSlope = sl;
#endif
  float grime = hullNoise( vHullP / uHullCell * 0.9 + 3.1 );
  float fine = hullNoise( vHullP / uHullCell * vec3( 6.0, 2.0, 6.0 ) );
  float edge = max( bevel.x, max( bevel.y, bevel.z ) );
  hullWear = smoothstep( 0.75, 1.0, edge * 0.7 + fine * 0.45 ) * ( 1.0 - hullSeam ) * detail;
  hullRough = ( ( id - 0.5 ) * 0.26 + ( grime - 0.5 ) * 0.28 ) * uHullAmount;
  // 大多數的板只差一點，少數幾塊是另一種塗裝
  float odd = step( 0.88, fract( id * 7.31 ) ) * 0.3;
  float plate = 1.0 + ( ( id - 0.5 ) * 0.14 - odd ) * uHullAmount * smoothstep( 0.7, 0.2, w ) + ( grime - 0.55 ) * 0.24 * uHullAmount;
  return plate * ( 1.0 - 0.62 * hullSeam ) * ( 1.0 + 0.3 * hullWear );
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
  const pars = o.polar
    ? `#define HULL_POLAR( v ) ( v ).${to[o.polar]}\n#define HULL_UNPOLAR( v ) ( v ).${back[o.polar]}\n#define HULL_SPLIT ${typeof split === 'number' ? split.toFixed(1) : split}\n${PARS}`
    : PARS
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${pars}`)
    .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= hullShade();')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = clamp( roughnessFactor + hullRough + hullSeam * 0.3 - hullWear * 0.16, 0.14, 1.0 );')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = clamp( metalnessFactor + hullWear * 0.3, 0.0, 1.0 );')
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

export const hullKey = (o: HullOptions): string => `hull2${o.polar ?? ''}${o.split ?? ''}`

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
