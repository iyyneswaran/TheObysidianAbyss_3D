import * as T from "three";
import type { Guardian, Walker } from "./game";
import { foundry } from "./foundry";
import { sampleClip, type BossClips } from "./motion";

// Blender joints are in metres, Y up. COLOR_0.a stores the material class.
export function royal(
  cast: T.Group,
  role: NonNullable<Guardian["castRole"]> | "Ferrier",
  stone = false,
  simplified = false,
) {
  const root = new T.Group(),
    rig = cast
      .getObjectByName(
        stone
          ? role + "Stone"
          : simplified && role === "Wraith"
            ? role + "Lite"
            : role,
      )!
      .clone(true);
  root.add(rig);
  const joints: Record<string, T.Object3D> = {};
  const {
    material: mat,
    hit,
    pulse,
    time: wind,
    beat,
  } = foundry({ role, stone });
  rig.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.material = mat;
      o.castShadow = !stone;
      o.receiveShadow = true;
      joints[o.userData.joint] = o;
    }
  });
  const dest = new T.Vector3();
  const parts = Object.entries(joints);
  const clips = cast.userData.bossTracks as BossClips;
  const stroke = new Float32Array(3),
    strike = new Float32Array(4);
  const axeman = role === "Headsman";
  const length = axeman ? 1.19 : 0.98;
  let elapsed = length;
  let step = 0,
    flight = 0,
    stride = 0,
    previous = 0,
    recoil = 0;
  return {
    root,
    animate(p: Walker, t: number, dt: number) {
      root.visible = !!p.hp;
      dest.set(p.x, p.y, p.z);
      root.position.lerp(
        dest,
        root.position.distanceToSquared(dest) > 16 ? 1 : 1 - Math.exp(-24 * dt),
      );
      root.rotation.y = Math.PI - p.yaw;
      hit.value = Math.min(1, p.hit * 3);
      wind.value = t;
      pulse.value = 2.35 + 0.42 * Math.sin(3 * t) + p.cast * 4;
      stride = T.MathUtils.damp(stride, Number(p.moving), 9, dt);
      step += dt * (1.75 + stride * 5.31);
      flight += dt * (3.04 + 0.86 * stride + 0.16 * Math.cos(t * 1.87));
      beat.value = flight;
      const swing = Math.sin(step) * (0.037 + 0.41 * stride);
      if (p.cast > previous + 0.01) {
        recoil = 1;
        elapsed = Math.max(0, (axeman ? 0.86 : 0.85) - p.cast);
      } else elapsed = Math.min(length, elapsed + dt);
      if (role === "Dragon")
        sampleClip(clips.flight, (flight / (2 * Math.PI)) % 1, stroke);
      else
        sampleClip(
          axeman ? clips.strike : clips.invoke,
          elapsed / length,
          strike,
        );
      previous = p.cast;
      recoil *= Math.exp(-dt * 7);
      const attack = Math.sin(Math.min(1, p.cast / 0.87) * Math.PI);
      for (const [joint, o] of parts) {
        const s = joint.endsWith("L") ? -1 : 1;
        if (joint === "blade") o.rotation.x = strike[1];
        if (joint.startsWith("leg")) {
          o.rotation.x = s * (swing + 0.14 * (1 - stride));
          o.rotation.z = s * 0.078;
        }
        if (joint.startsWith("arm")) {
          o.rotation.x =
            role === "Headsman"
              ? -s * swing * 0.64 + (s > 0 ? strike[0] : strike[0] * 0.31)
              : -0.11 * Math.cos(t * 2 + 0.44 * s) +
                strike[0] * (s === 1 && role === "Magus" ? 0.43 : 1);
          o.rotation.z =
            s *
            (0.05 +
              0.092 * Math.sin(2 * t) +
              (axeman ? attack * 0.17 : strike[1]));
          if (role === "Headsman") {
            o.rotation.z += s > 0 ? -0.26 : 0.042;
            o.rotation.y = s > 0 ? -0.21 - attack * 0.38 : 0.24;
          }
        }
        if (joint === "hood" || joint === "mask") {
          // The Executioner listens to either side. The Queen fixes her
          // gaze as she casts, and the Magus recoils with his invocation.
          const listen = axeman ? 0.247 : role === "Queen" ? 0.068 : 0.132;
          o.rotation.y =
            listen * Math.sin(t * 1.34) * (1 - attack) - (axeman ? 0.26 : 0);
          o.rotation.z = axeman
            ? -0.09 * Math.sin(t * 1.34)
            : 0.025 * Math.sin(t + 0.35);
          o.rotation.x =
            0.038 * Math.sin(2.4 * t) +
            (axeman ? 0.094 * recoil : -0.105 * attack);
        }
        if (joint === "wheel")
          o.rotation.z = t * (role === "Queen" ? 0.145 : -0.32);
        if (joint === "chest" || joint === "mantle") {
          o.rotation.y = swing * 0.22 + (axeman ? 0.25 + strike[3] : strike[2]);
          o.rotation.x =
            0.046 * Math.sin(t * 2.7) +
            (axeman ? strike[2] : strike[3]) -
            recoil * 0.052 +
            p.hit * 0.26 +
            (role === "Headsman" ? 0.094 : 0);
        }
        if (joint.startsWith("wing")) {
          o.rotation.z = s * stroke[0];
          o.rotation.y = s * stroke[1];
        }
        if (joint.startsWith("tail")) {
          const n = Number(joint.slice(4));
          o.rotation.y = 0.2 * Math.sin(t * 2 - n * 0.62);
          o.rotation.x = 0.106 * Math.cos(t * 2.28 - n * 0.72);
        }
        if (joint === "jaw")
          o.rotation.x = 0.13 + 0.13 * Math.sin(3 * t) + p.cast * 0.48;
        if (joint === "neck")
          o.rotation.x = 0.12 * Math.cos(t * 2) + 0.28 * p.cast;
        if (joint === "skull") o.rotation.y = 0.2 * Math.sin(2 * t);
        if (joint.startsWith("paw"))
          o.rotation.x = 0.36 * Math.sin(t * 1.9 + s);
      }
      rig.position.y =
        role === "Headsman"
          ? 0.071 * Math.abs(swing)
          : role === "Ferrier"
            ? 0.022 * Math.sin(2 * t)
            : 0.16 + 0.137 * Math.sin(2.1 * t + p.x);
      if (role === "Dragon") {
        rig.rotation.z = 0.074 * Math.cos(flight * 0.49);
        rig.position.y += stroke[2];
        rig.rotation.x = 0.047 * Math.sin(flight - 0.9) + 0.094 * attack;
      }
    },
  };
}
