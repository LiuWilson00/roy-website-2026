/**
 * 柔邊的能量環（MW-31）：取代實心的 ringGeometry。前緣一道細亮線、往內拖一段漸淡的餘光、往外一點暈。
 * 幾何用 SOFT_RING_GEOMETRY（1.2 半徑的面片，環在半徑 1）；材質每個環一份，每幀改 uOpacity／uWidth。
 */
import { AdditiveBlending, Color, DoubleSide, PlaneGeometry, ShaderMaterial } from 'three'

const EXTENT = 1.2
export const SOFT_RING_GEOMETRY = new PlaneGeometry(EXTENT * 2, EXTENT * 2)

export interface SoftRingOptions {
  /** 往內拖尾的長度（半徑的比例） */
  trail?: number
  /** 前緣亮線的半寬（半徑的比例）；螢幕上至少約 1px */
  width?: number
}

export function softRingMaterial(color: string | Color, { trail = 0.16, width = 0.006 }: SoftRingOptions = {}): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uColor: { value: new Color(color) }, uOpacity: { value: 0 }, uTrail: { value: trail }, uWidth: { value: width } },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTrail;
      uniform float uWidth;
      varying vec2 vP;
      void main(){
        float d=length(vP)-1.0;
        float w=max(uWidth,fwidth(d)*0.75);
        float line=exp(-(d*d)/(w*w));
        float wake=d<0.0?exp(d/uTrail*2.6):exp(-d/(w*3.0+0.012));
        // 面片邊緣收到 0，不留方框
        float a=(line*0.85+wake*0.2)*smoothstep(0.2,0.1,d)*uOpacity;
        if(a<0.002)discard;
        gl_FragColor=vec4(mix(uColor,vec3(1.0),line*0.45),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  })
}
