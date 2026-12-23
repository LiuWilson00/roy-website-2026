/**
 * 航跡的能量線（MW-31）：一條永遠面向鏡頭的帶子，取代兩條實心管。
 * - 粗細在螢幕上有上下限：近處不會變成大水管，遠處不會細到閃爍
 * - 已經飛過的那段亮、有光點往前流；還沒到的那段只剩一條淡線
 * - 離鏡頭很近的那一段淡掉；手機直式在抽屜範圍內淡出（MW-18）
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, ShaderMaterial, Vector2, type Curve, type Vector3 } from 'three'

export function energyLineGeometry(curve: Curve<Vector3>, segments: number): BufferGeometry {
  const pts = curve.getSpacedPoints(segments)
  const n = pts.length
  const pos = new Float32Array(n * 6)
  const next = new Float32Array(n * 6)
  const uv = new Float32Array(n * 4)
  const index: number[] = []
  for (let i = 0; i < n; i++) {
    const p = pts[i]
    // 最後一點沿著前一段的方向延伸
    const q = i < n - 1 ? pts[i + 1] : p.clone().multiplyScalar(2).sub(pts[i - 1])
    for (let k = 0; k < 2; k++) {
      const o = (i * 2 + k) * 3
      pos.set([p.x, p.y, p.z], o)
      next.set([q.x, q.y, q.z], o)
      uv.set([i / (n - 1), k * 2 - 1], (i * 2 + k) * 2)
    }
    if (i < n - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  return new BufferGeometry()
    .setAttribute('position', new BufferAttribute(pos, 3))
    .setAttribute('aNext', new BufferAttribute(next, 3))
    .setAttribute('aUv', new BufferAttribute(uv, 2))
    .setIndex(index)
}

export function energyLineMaterial(color: string, length: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uColor: { value: new Color(color) },
      uTime: { value: 0 },
      /** 已經飛過的比例（弧長） */
      uFrac: { value: 0 },
      uLength: { value: length },
      /** framebuffer 的大小（px）與 DPR */
      uView: { value: new Vector2(1, 1) },
      uDpr: { value: 1 },
      /** x＝抽屜上緣的 gl_FragCoord.y（0＝不淡出），y＝淡出距離（framebuffer px） */
      uDrawer: { value: new Vector2(0, 0) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aNext;
      attribute vec2 aUv;
      uniform vec2 uView;
      uniform float uDpr;
      varying float vU;
      varying float vSide;
      varying float vDepth;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.0);
        vec4 mvN=modelViewMatrix*vec4(aNext,1.0);
        vDepth=-mv.z;
        // 方向在相機平面上算：跨過鏡頭平面的那一段不會翻面
        vec2 dir=mvN.xy*max(vDepth,0.1)-mv.xy*max(-mvN.z,0.1);
        dir=dir/max(length(dir),1e-5);
        float pxPerUnit=projectionMatrix[1][1]*uView.y*0.5/max(vDepth,0.1);
        // 帶子含光暈的半寬：世界 0.16，螢幕上 5–11 CSS px
        float halfPx=clamp(0.16*pxPerUnit,5.0*uDpr,11.0*uDpr);
        mv.xy+=vec2(-dir.y,dir.x)*aUv.y*halfPx/pxPerUnit;
        vU=aUv.x;
        vSide=aUv.y;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uFrac;
      uniform float uLength;
      uniform vec2 uDrawer;
      varying float vU;
      varying float vSide;
      varying float vDepth;
      // 一串往前流的光點：頭亮、尾巴拖長
      float comet(float x){float f=fract(x);return pow(f,9.0)*smoothstep(1.0,0.965,f);}
      void main(){
        float d=abs(vSide);
        float glow=pow(1.0-d,3.0);
        float core=smoothstep(0.17,0.05,d);
        float s=vU*uLength;
        float passed=smoothstep(0.012,-0.012,vU-uFrac);
        // 前緣：剛飛到的地方最亮
        float head=exp(-abs(vU-uFrac)*uLength*0.55)*step(0.001,uFrac);
        float flow=comet(s/9.0-uTime*0.42)+0.55*comet(s/14.0-uTime*0.23+0.37);
        float dim=core*0.16+glow*0.05;
        float lit=core*(0.42+flow*0.9)+glow*(0.16+flow*0.5);
        float a=mix(dim+flow*glow*0.12,lit,passed)+head*(core*0.6+glow*0.4);
        a*=smoothstep(1.6,7.0,vDepth);
        if(uDrawer.x>0.0)a*=smoothstep(uDrawer.x,uDrawer.x+uDrawer.y,gl_FragCoord.y);
        vec3 col=mix(uColor,vec3(1.0),core*clamp(flow*0.8*passed+head*0.6,0.0,0.85));
        gl_FragColor=vec4(col,min(a,1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  })
}
