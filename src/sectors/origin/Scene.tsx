/**
 * 01 origin 的 3D 佈景（lazy chunk）：五顆衛星繞母星＝五個核心價值。
 * 目前展開的那顆轉到正面（面板與母星之間）、放大、套上 HUD 刻度環；IRIS 轉頭看它。可以直接點衛星。
 * 母星本體由引擎掛（assets3d/bodies/homeworld）；這裡只加衛星與軌道線。
 */
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, Vector3, type Group } from "three";
import { HudRing } from "../../assets3d/lib/kit";
import Moon, { type MoonKind } from "../../assets3d/lib/Moon";
import { coreValues, getSector } from "../../content";
import { BODY_ANCHORS, guide, useTier } from "../../engine";
import { activeValue, moonRequest } from "./store";

const def = getSector("origin");
const home = BODY_ANCHORS.homeworld;
const COUNT = coreValues.length;
const STEP = (Math.PI * 2) / COUNT;
/** 整個衛星系的基準傾角（各軌道在這之上再各自偏） */
const TILT: [number, number, number] = [0.3, 0, 0.12];
/**
 * 每顆衛星自己的軌道：半徑（母星半徑的倍數）、軌道面相對基準的偏轉、角速度（負＝逆行）、表面。
 * 不同半徑＋不同傾角，才不會像串在同一條線上。
 */
const ORBITS: { r: number; plane: [number, number, number]; speed: number; kind: MoonKind }[] = [
  { r: 1.3, plane: [0.04, 0, -0.06], speed: 0.11, kind: 'rock' },
  { r: 1.42, plane: [-0.34, 0.6, 0.2], speed: 0.085, kind: 'ice' },
  { r: 1.54, plane: [0.3, 1.7, -0.26], speed: -0.07, kind: 'lava' },
  { r: 1.66, plane: [-0.18, 2.9, 0.4], speed: 0.055, kind: 'dune' },
  { r: 1.78, plane: [0.46, 4.2, 0.08], speed: -0.045, kind: 'gas' },
]
const orbitOf = (i: number) => ORBITS[i % ORBITS.length];
/** 「正面」的角度：朝相機、偏面板那一側（母星在右，所以是左前方） */
const FRONT = Math.PI * 0.95;
/** 直式（手機）：母星在上半部正中央，正面＝正對相機、偏上（面板在下半部） */
const FRONT_PORTRAIT = Math.PI * 0.42;
const SIZE = 0.5;
const SIZE_ACTIVE = 0.92;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export default function OriginScene() {
  const tier = useTier();
  const orbit = useRef<Group | null>(null);
  const planes = useRef<(Group | null)[]>([]);
  const moons = useRef<(Group | null)[]>([]);
  const rings = useRef<(Group | null)[]>([]);
  const mem = useMemo(
    () => ({
      angle: coreValues.map((_, i) => i * STEP),
      scale: coreValues.map(() => SIZE),
      ring: coreValues.map(() => 0),
      tmp: new Vector3(),
    }),
    [],
  );
  const proximity = useRef(1);
  const portrait = useThree((s) => s.size.width / s.size.height < 0.8);
  const front = portrait ? FRONT_PORTRAIT : FRONT;

  // 換了一顆：IRIS 看它停下來的位置
  useEffect(() => {
    const look = (i: number) => {
      const g = i >= 0 ? planes.current[i] : null;
      if (!g) return guide.focus(null);
      g.updateWorldMatrix(true, false);
      const r = orbitOf(i).r * home.radius;
      const p = g.localToWorld(
        mem.tmp.set(Math.cos(front) * r, 0, Math.sin(front) * r),
      );
      guide.focus([p.x, p.y, p.z]);
    };
    look(activeValue.value);
    const off = activeValue.subscribe(look);
    return () => {
      off();
      guide.focus(null);
      document.body.style.cursor = "";
    };
  }, [mem, front]);

  useFrame((_, dt) => {
    const active = activeValue.value;
    const k = 1 - Math.exp(-dt * 3.2);
    for (let i = 0; i < COUNT; i++) {
      const g = moons.current[i];
      if (!g) continue;
      const o = orbitOf(i);
      // 選中的那顆滑到自己軌道的正面；其他照各自的速度繼續繞
      if (i === active) mem.angle[i] += wrap(front - mem.angle[i]) * k;
      else mem.angle[i] += dt * o.speed;
      const a = mem.angle[i];
      const r = o.r * home.radius;
      g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      mem.scale[i] += ((i === active ? SIZE_ACTIVE : SIZE) - mem.scale[i]) * k;
      g.scale.setScalar(mem.scale[i]);
      g.rotation.y += dt * 0.12;
      const ring = rings.current[i];
      if (ring) {
        mem.ring[i] += ((i === active ? 1 : 0) - mem.ring[i]) * k;
        ring.visible = mem.ring[i] > 0.02;
        ring.scale.setScalar(0.6 + 0.4 * mem.ring[i]);
      }
    }
  });

  if (tier === "static") return null;
  return (
    <group ref={orbit} position={home.pos} rotation={TILT}>
      {coreValues.map((v, i) => (
        <group
          key={v.id}
          rotation={orbitOf(i).plane}
          ref={(el) => {
            planes.current[i] = el;
          }}
        >
          {/* 這顆自己的軌道線 */}
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[orbitOf(i).r * home.radius, 0.01, 6, 160]} />
            <meshBasicMaterial
              color={def.accent}
              transparent
              opacity={0.16}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <group
            ref={(el) => {
              moons.current[i] = el;
            }}
            onClick={(e) => {
              e.stopPropagation();
              moonRequest.set({ index: i, n: performance.now() });
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "";
            }}
          >
            <Moon
              tier={tier}
              accent={def.accent}
              seed={i + 1}
              kind={orbitOf(i).kind}
              proximity={proximity}
              focused={false}
            />
            {tier !== "low" && (
              <group
                ref={(el) => {
                  rings.current[i] = el;
                }}
                visible={false}
              >
                <HudRing
                  inner={1.45}
                  outer={1.8}
                  color={def.accent}
                  major={12}
                  minor={60}
                  dash={24}
                  opacity={0.85}
                  speed={0.25}
                  tilt={[0.5, 0, 0.2]}
                />
              </group>
            )}
          </group>
        </group>
      ))}
    </group>
  );
}
