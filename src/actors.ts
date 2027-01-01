import { catalog, type Kit } from "./legacy";
import { trail } from "./sorcery";
import { mantle, dye } from "./regalia";
import * as T from "three";
import { elevation, type CombatClass, type Walker } from "./game";
import { halo } from "./citadel.js";
import { foundry } from "./foundry";
import { poseStream, soleHeight, type MotionLibrary } from "./motion";

export const palette: Record<CombatClass, number> = {
  fire: 0xff5612,
  ice: 0x4aa9ff,
  lightning: 0xaa48ff,
  healer: 0x3dde76,
  wind: 0x63ffea,
  earth: 0xbd902b,
  defense: 0x4064a4,
};

type Role = CombatClass | "overlord" | "guard";

function glowAt(
  owner: T.Object3D,
  color: number,
  size: number,
  y: number,
  z = 0,
) {
  const glow = halo(color, size, 0.95);
  glow.position.set(0, y, z);
  owner.add(glow);
}

export function figure(
  template: T.Object3D,
  role: Role,
  kit?: Kit,
  simplified = false,
  keeper?: "Mira" | "Ilyra" | "Kael",
) {
  const smith = keeper === "Kael";
  const root = new T.Group();
  const clock = { value: 0 };
  const boss = role === "overlord";
  const guard = role === "guard";
  const wizard = !boss && !guard;
  const joints: Record<string, T.Mesh> = {};
  const gust = new T.Vector3(0, 0, Number(boss));
  const staff =
    kit?.staff && kit.staff !== "ash" ? catalog[kit.staff] : undefined;
  const gem = staff?.color ?? (wizard ? palette[role] : 0xeb511d);
  const uniform =
    kit?.robe && kit.robe !== "linen"
      ? catalog[kit.robe].color
      : wizard
        ? dye[role]
        : 0x472934;
  const trim = wizard
    ? {
        fire: 0xc29754,
        ice: 0xa8bcca,
        lightning: 0xe1be88,
        earth: 0xc5966f,
        healer: 0xe4c791,
        wind: 0x8ca59d,
        defense: 0xad8647,
      }[role]
    : 0xb48c52;
  const name = boss
    ? "Regent"
    : (guard ? "Watchman" : "Traveller") + (simplified ? "Lite" : "");
  const puppet = template.getObjectByName(name)!.clone();
  const motion = poseStream(template.userData.tracks as MotionLibrary);
  const plate = foundry({
    dye: uniform,
    trim,
    gem,
    companion: !!keeper || role === "defense" || role === "earth",
  });
  puppet.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    o.castShadow = o.receiveShadow = true;
    joints[o.userData.joint] = o;
    o.material = plate.material;
  });
  const torso = joints.Mantle!,
    head = joints.Cowl!,
    focus = joints.FocusL!;
  const scale = boss ? 2.04 : guard ? 1.32 : 1;
  root.scale.setScalar(scale);
  if (wizard) puppet.scale.set(0.96, 1.032, 1);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.03, 4.3),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v; void main(){
        float q=1.-v.y;
        float r=length(vec2((v.x-.5)/(.6+.5*q),q*.56));
        gl_FragColor=vec4(.003,.004,.009,(1.-smoothstep(.12,.58,r))*.63);
      }`,
    }),
  );
  shadow.rotation.order = "YXZ";
  shadow.rotation.x = -Math.PI / 2;
  root.add(shadow);
  const shade = new T.Mesh(
    new T.PlaneGeometry(1.85, 1.54),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v;void main(){gl_FragColor=vec4(.003,.001,.007,.94*(1.-smoothstep(.04,.49,length(v))));}",
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  root.add(puppet, shade);
  const shield = new T.Mesh(
    new T.SphereGeometry(1.17, 40, 26),
    new T.ShaderMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 normalEye,eye;
        void main(){normalEye=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;
        gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 normalEye,eye;
        void main(){
          float edge=1.-max(0.,dot(normalize(normalEye),normalize(eye)));
          gl_FragColor=vec4(.17,.63,1.19,.022+pow(edge,4.)*.88);
        }`,
    }),
  );
  shield.position.y = 1.1;
  root.add(shield);

  const cape = mantle(wizard ? role : "enemy", gust, simplified);
  joints.Train.geometry = cape.geo;
  joints.Train.material = cape.fabric;
  joints.Train.castShadow = false;
  cape.fabric.uniforms.dye.value.set(uniform);
  joints.Train.position.z = 0.239;
  joints.Train.position.y = 0.419;
  joints.Train.scale.set(guard ? 0.86 : 0.964, guard ? 0.78 : 0.897, 1);
  if (wizard) {
    torso.scale.x =
      role === "earth" || role === "defense"
        ? 1.064
        : role === "wind" || role === "healer"
          ? 0.934
          : 1;
    const crest = {
      fire: "",
      ice: "diadem",
      wind: "ranger",
      lightning: "seer",
      earth: "stag",
      defense: "watch",
      healer: "mercy",
    }[role];
    if (keeper)
      head.geometry = (
        template.getObjectByName("Artisans_" + keeper) as T.Mesh
      ).geometry;
    else if (crest)
      head.geometry = (
        template.getObjectByName(
          (simplified ? "CrestsLite_" : "Crests_") + crest,
        ) as T.Mesh
      ).geometry;
    if (smith) {
      focus.geometry = (
        template.getObjectByName("Artisans_Sunforge") as T.Mesh
      ).geometry;
    }
    if (staff) {
      const ring = new T.Mesh(
        new T.TorusGeometry(0.183, 0.014, 6, 28),
        new T.MeshBasicMaterial({ color: new T.Color(gem).multiplyScalar(2) }),
      );
      ring.position.y = 1.04;
      focus.add(ring);
      if (staff.tier >= 2) {
        const flare = ring.clone();
        flare.rotation.y = Math.PI / 2;
        focus.add(flare);
      }
    }
    if (smith) glowAt(focus, 0xff8c1c, 0.85, 0.5);
    else {
      glowAt(focus, gem, 1.38, 1.04);
      glowAt(focus, gem, 0.52, 1.04);
      const flicker = trail(new T.Color(gem), clock, true);
      flicker.position.y = 1.04;
      focus.add(flicker);
      const star = new T.Mesh(
        new T.IcosahedronGeometry(0.062, 1),
        new T.MeshBasicMaterial({
          color: new T.Color(gem).multiplyScalar(4.5).addScalar(0.86),
        }),
      );
      star.position.y = 1.04;
      star.scale.y = 1.62;
      focus.add(star);
      if (staff === catalog.aurora) {
        const sun = new T.Mesh(
          new T.TorusGeometry(0.25, 0.009, 4, 24),
          star.material,
        );
        sun.position.y = 1.04;
        for (let j = 0; j < 8; j++) {
          const ray = star.clone();
          const a = (Math.PI * j) / 4;
          ray.scale.set(0.28, 1.15, 0.28);
          ray.rotation.z = -a;
          ray.position.set(0.27 * Math.sin(a), 0.27 * Math.cos(a), 0);
          sun.add(ray);
        }
        focus.add(sun);
      }
    }
  } else {
    glowAt(head, 0xe68041, 0.105, 0.162, -0.138);
    if (boss) {
      glowAt(torso, 0xe43316, 0.58, 0.38, -0.308);
      glowAt(focus, 0xff5711, 1.07, 0.906, -0.169);
      glowAt(joints.FocusR!, 0xb83cff, 1.45, -0.244);
      glowAt(puppet, 0x9019ff, 2.8, 0.94, 0.38);
      const sigil = trail(new T.Color(0xef4a19), clock, true);
      sigil.position.set(0, 0.91, -0.17);
      sigil.scale.setScalar(1.7);
      focus.add(sigil);
      const cinders = trail(new T.Color(0xca46ff), clock, true);
      cinders.position.y = -0.25;
      joints.FocusR.add(cinders);
    }
  }

  const dest = new T.Vector3();
  const grip = new T.Euler();
  const upright = new T.Quaternion();
  let ready = false,
    cycle = 0,
    stride = 0,
    reach = 0,
    turn = 0,
    priorYaw = 0,
    forward = 1,
    sideStep = 0,
    rush = 0,
    coil = 0,
    release = 1,
    lastCast = 0;
  return {
    root,
    animate(p: Walker, t: number, dt: number, ward: boolean) {
      root.visible = p.hp > 0;
      if (!root.visible) return;
      clock.value = t;
      dest.set(p.x, p.y, p.z);
      const dx = dest.x - root.position.x,
        dz = dest.z - root.position.z;
      const dist = Math.hypot(dx, dz),
        cs = Math.cos(p.yaw),
        sn = Math.sin(p.yaw);
      const twist = p.yaw - priorYaw;
      const delta = Math.atan2(Math.sin(twist), Math.cos(twist));
      turn = T.MathUtils.damp(
        turn,
        ready ? T.MathUtils.clamp(delta / Math.max(dt * 4, 0.016), -1, 1) : 0,
        7,
        dt,
      );
      priorYaw = p.yaw;
      if (dist > 0.03 && p.moving) {
        forward = T.MathUtils.damp(forward, (dx * sn - dz * cs) / dist, 9, dt);
        sideStep = T.MathUtils.damp(
          sideStep,
          (dx * cs + dz * sn) / dist,
          9,
          dt,
        );
      }
      root.position.lerp(
        dest,
        !ready || dest.distanceToSquared(root.position) > 9
          ? 1
          : 1 - Math.exp(-dt * 19),
      );
      root.rotation.y = -p.yaw;
      shield.visible = ward;
      ready = true;
      shade.position.y = (elevation(p.z) - p.y + 0.044) / scale;
      const sunAngle = p.yaw - 0.195;
      shadow.position.set(
        1.82 * Math.sin(sunAngle),
        shade.position.y + 0.006,
        1.82 * Math.cos(sunAngle),
      );
      shadow.rotation.y = sunAngle;
      shadow.visible = p.z > -17 && p.y < 0.3;
      const airborne = Math.min(1, Math.max(0, (p.y - elevation(p.z)) * 2));
      const sprint = "speed" in p && Number(p.speed) > 6;
      stride = T.MathUtils.damp(stride, Number(p.moving), 13, dt);
      if (p.cast > lastCast) {
        coil = 1;
        release = 0;
      }
      release = Math.min(1, release + dt / 0.54);
      lastCast = p.cast;
      coil *= Math.exp(-dt * 9);
      reach = T.MathUtils.damp(
        reach,
        Math.min(1, p.cast * 5),
        p.cast > 0.15 ? 24 : 9,
        dt,
      );
      rush = T.MathUtils.damp(rush, sprint ? 1 : 0, 8, dt);
      cycle = (cycle + dt * stride * (1.68 + 0.52 * rush)) % 1;
      const pose = motion.sample(cycle, rush, release);
      const gait = stride * (1 - airborne);
      const walk = Math.sin(cycle * Math.PI * 2) * gait;
      const roll = "roll" in p ? Number(p.roll) : 0;
      const angle = roll ? 2 * Math.PI * (roll / 0.42) : 0;
      puppet.rotation.x = angle;
      puppet.position.z = roll ? -Math.sin(angle) * 0.95 : 0;
      const breath = Math.sin(t * 2.22 + p.x * 0.31);
      gust.set(t, Math.max(stride, airborne), wizard ? turn : Number(boss));
      plate.hit.value = Math.min(1, p.hit * 1.88);
      plate.time.value = t;
      plate.pulse.value = 1.87 + 0.16 * Math.sin(2.37 * t) + reach * 1.78;
      puppet.position.y = boss
        ? 0.152 + 0.067 * breath
        : pose.left[4] * gait + 0.009 * breath + 0.96 * (1 - Math.cos(angle));
      torso.rotation.set(
        -0.035 -
          (0.09 + 0.115 * rush) * stride * forward +
          0.017 * breath -
          0.133 * reach +
          0.17 * coil,
        0.118 * walk +
          (wizard ? 0.121 : 0) -
          reach * 0.045 +
          pose.cast[2] +
          turn * 0.135,
        0.034 * walk - p.hit * 0.41 - turn * 0.16 - 0.089 * sideStep * gait,
      );
      if (boss) {
        torso.rotation.y += 0.098 * Math.sin(t * 1.4) + reach * 0.19;
        torso.rotation.z += 0.045 * Math.sin(t * 2);
        joints.Train.rotation.y = 0.119 * Math.sin(t * 1.5);
      }
      // Let the head settle on the target ahead of the shoulders. Dampen
      // the idle look and roll as the hand starts to extend.
      const idleLook = (1 - reach) * (1 - 0.77 * stride);
      const glance =
        Math.sin(t * 1.24) * 0.042 + 0.036 * Math.sin(t * 0.69 + 1.5);
      head.rotation.set(
        0.035 + 0.025 * breath + 0.076 * stride - 0.083 * coil + 0.032 * reach,
        -0.8 * torso.rotation.y - 0.237 * turn + idleLook * glance,
        0.024 * breath * idleLook - 0.046 * turn,
      );
      let lowFoot = Infinity;
      for (const sign of [-1, 1]) {
        const side = sign < 0 ? "L" : "R";
        const leg = sign < 0 ? pose.left : pose.right;
        const thigh = joints["Hip" + side],
          shin = joints["Knee" + side],
          boot = joints["Foot" + side];
        thigh.rotation.x =
          (1 - gait) * (0.133 * sign + 0.123) +
          gait * (leg[0] * forward - 0.39 * leg[1] * (1 - forward)) +
          airborne * (0.35 - 0.31 * sign);
        thigh.rotation.z = sign * (0.05 + sideStep * walk * 0.49);
        shin.rotation.x = -0.192 * (1 - gait) + leg[1] * gait - 0.58 * airborne;
        boot.rotation.x =
          leg[2] * gait - thigh.rotation.x - shin.rotation.x - 0.35 * airborne;
        lowFoot = Math.min(
          lowFoot,
          soleHeight(thigh.rotation.x, shin.rotation.x, leg[2] * gait),
        );
        const shoulder = joints["Shoulder" + side]!,
          elbow = joints["Elbow" + side]!;
        if (boss) {
          shoulder.rotation.set(
            0.16 + reach * 0.674,
            0,
            sign * (0.931 + 0.07 * breath + 0.198 * reach),
          );
          elbow.rotation.x =
            side === "L" ? 1.225 - 0.24 * reach : 1.52 + breath * 0.17;
        } else if (guard) {
          shoulder.rotation.set(
            0.12 - 0.25 * walk * sign + 0.83 * reach,
            0,
            sign * 0.367,
          );
          elbow.rotation.x = side === "L" ? 1.13 : 0.37 + 0.294 * reach;
        } else if (side === "L") {
          shoulder.rotation.set(
            -0.161 +
              pose.left[3] * gait * 0.127 +
              0.32 * reach -
              0.14 * coil +
              (smith ? 0.23 * Math.sin(t * 2.2) : 0),
            0,
            -0.566 - 0.044 * breath + 0.107 * reach,
          );
          elbow.rotation.x = 1.142 + 0.138 * reach + 0.07 * stride;
        } else {
          shoulder.rotation.set(
            pose.cast[0] +
              pose.right[3] * gait * (1 - 0.87 * reach) +
              0.087 * airborne,
            0,
            0.211 + 0.16 * reach + 0.134 * airborne,
          );
          elbow.rotation.x = pose.cast[1] + 0.37 * rush * gait * (1 - reach);
        }
      }
      if (!boss && !roll && airborne < 1) {
        // Plant the weight-bearing sole. Let the feet leave the floor
        // during the suspension phase of a run and when jumping.
        const flight =
          rush * gait * T.MathUtils.smoothstep(pose.left[4], 0.018, 0.09);
        const ground = -lowFoot + 0.002;
        const adjustment = Math.max(
          ground,
          T.MathUtils.lerp(ground, puppet.position.y, flight),
        );
        puppet.position.y = T.MathUtils.lerp(
          T.MathUtils.clamp(adjustment, -0.097, 0.144),
          puppet.position.y,
          airborne,
        );
        torso.position.y = 1 + 0.006 * breath;
      }
      plate.folds.value.set(
        Math.max(0, joints.HipL.rotation.x - torso.rotation.x - 0.032),
        Math.max(0, joints.HipR.rotation.x - torso.rotation.x - 0.032),
      );
      // Keep the staff upright in character space while the elbow flexes.
      grip.set(
        guard
          ? 0
          : -0.066 -
              0.19 * stride -
              0.309 * reach +
              0.194 * coil +
              0.041 * walk,
        0,
        guard ? 0 : (boss ? 0.108 : 0.165) + 0.038 * walk + 0.026 * breath,
      );
      focus
        .parent!.getWorldQuaternion(focus.quaternion)
        .invert()
        .multiply(root.quaternion)
        .multiply(puppet.quaternion)
        .multiply(upright.setFromEuler(grip));
      if (guard) {
        // Rotate the blade through the shoulder's strike. Preserve the grip
        // frame even on the simplified skeleton.
        grip.set(
          -0.35 - 1.27 * reach + 0.21 * coil - 0.056 * walk,
          0,
          -0.24 - 0.31 * reach,
        );
        const sword = joints.FocusR;
        sword
          .parent!.getWorldQuaternion(sword.quaternion)
          .invert()
          .multiply(root.quaternion)
          .multiply(upright.setFromEuler(grip));
      }
      if (boss) joints.FocusR!.rotation.y = 2.7 * t;
    },
  };
}
