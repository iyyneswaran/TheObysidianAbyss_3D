import * as T from "three";
import FastNoiseLite from "fastnoise-lite";
import { inlay, stonework } from "./starvault";
import { halo } from "./citadel";
import { noise } from "./surfaces";
import { coffer } from "./coffer";
import { elevation, type Expedition3D } from "./game";
import {
  plan,
  sequence,
  center,
  origin,
  breach,
  fissure,
  gap,
  curses,
  type Living,
} from "./living";

const brass = 0xc99351,
  gilt = 0xffc67b,
  stone = 0x594e69,
  slate = 0x363245,
  cyan = 0x47e6fc,
  violet = 0xb661ff;
export function riftPortal(safe: boolean) {
  const p = safe ? fissure : breach,
    root = new T.Group();
  root.position.set(p.x, elevation(p.z) + 0.075, p.z);
  const rune = inlay(2.14, violet);
  if (!safe) rune.rotation.x += Math.atan(0.45);
  root.add(rune);
  const jewel = new T.Mesh(
    new T.OctahedronGeometry(0.37),
    new T.MeshBasicMaterial({ color: new T.Color(1.87, 0.5, 3.1) }),
  );
  jewel.scale.y = 1.7;
  jewel.add(halo(0x9950ff, 4.1, 1.28));
  root.add(jewel);
  return {
    root,
    update(t: number) {
      jewel.rotation.y = t;
      jewel.position.y = (safe ? 1.48 : 1.18) + 0.21 * Math.sin(t * 2);
      rune.rotation.z = t * 0.13;
    },
  };
}
function heavens(clock: { value: number }, tint: number) {
  const sky = new T.Mesh(
    new T.SphereGeometry(108, 36, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { clock, hue: { value: new T.Color(tint) } },
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        noise +
        `
 varying vec3 v;uniform float clock;uniform vec3 hue;
 void main(){
   vec3 n=normalize(v);
   vec3 sky=mix(vec3(.069,.026,.146),vec3(.003,.002,.022),smoothstep(.0,.49,abs(n.y)));
   vec3 p=n*vec3(3.,8.,3.)+vec3(clock*.009,0.,0.);
   float mist=rock(p)+.51*rock(p*2.5)+.23*rock(p*6.2);
   float cloud=pow(max(0.,mist-.42),2.)*exp(-3.*abs(n.y-.14));
   sky+=cloud*(hue*.23+mix(vec3(.41,.049,.68),vec3(.031,.29,.46),smoothstep(-.35,.32,n.x)));
   vec3 stars=n*215.;
   float twinkle=hash(floor(stars));
   sky+=smoothstep(.97,.997,twinkle)*max(.0,1.-length(fract(stars)-.5)*2.9)*vec3(.91,.83,1.36);
   // A black sun with filaments of hot gas and a tilted orbital arc.
   vec3 u=n-vec3(.014,.239,-.971);
   float r=length(u),edge=abs(r-.106);
   float corona=(.34+rock(n*43.+clock*.043))*.01/(edge+.002);
   sky+=vec3(1.,.37,.15)*(corona+.22*exp(-9.*edge));
   sky=mix(vec3(.016,.009,.038)+cloud*.043,sky,smoothstep(.102,.107,r));
   vec2 orbit=mat2(.966,-.259,.259,.966)*u.xy;
   float ring=length(orbit*vec2(1.,4.2));
   sky+=vec3(1.,.46,.18)*(.53*exp(-abs(ring-.215)*213.)+.33*exp(-abs(ring-.232)*115.))*step(.0,orbit.y+.006);
   gl_FragColor=vec4(sky,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
    }),
  );
  sky.renderOrder = -2;
  return sky;
}

export function labyrinth(scene: T.Scene, maps: T.ShaderMaterial, l: Living) {
  const seed = l.seed,
    m = plan(seed),
    rng = sequence(seed ^ 0x734a),
    root = new T.Group(),
    clock = { value: 0 };
  root.position.y = 3.6;
  scene.add(root);
  const sky = heavens(clock, curses[m.curse].tone);
  root.add(sky);
  const main = stonework(root, maps, clock),
    { place } = main;
  const hidden = m.secret.map(() => {
    const room = new T.Group();
    root.add(room);
    return { room, geometry: stonework(room, maps, clock) };
  });
  // Signed 2-octave FBm, sampled every 3 m once per expedition. One unit = one metre.
  const crags = new FastNoiseLite(seed);
  crags.SetFrequency(0.071);
  crags.SetFractalType(FastNoiseLite.FractalType.FBm);
  crags.SetFractalOctaves(2);
  for (let i = -81; i <= 81; i += 3)
    for (let j = -72; j <= 72; j += 3) {
      if (Math.abs(i) < 62 && Math.abs(j) < 52) continue;
      const z = origin - 36 + j,
        h = crags.GetNoise(i, z);
      const y = -11 + h * 21 + Math.max(0, Math.abs(i) - 64) * 0.48;
      place(
        "rock",
        slate,
        i,
        y - 12,
        z,
        3 + rng() * 3,
        12 + rng() * 6,
        4,
        0.2 * h,
        1.1 * rng(),
      );
      if (rng() < 0.13)
        place("spire", slate, i, y + 2, z, 1.8, 16 + rng() * 13, 1.8, 0.19 * h);
    }
  const lights: { flare: T.Mesh; x: number; z: number }[] = [];
  function glow(x: number, y: number, z: number, color: number, size: number) {
    const flare = halo(color, size, 0.85);
    root.add(flare);
    flare.position.set(x, y, z);
    lights.push({ x, z, flare });
  }
  const rooms = [...m.rooms, ...m.secret];
  for (const n of rooms) {
    const pocket = hidden[m.secret.indexOf(n)];
    const { place } = pocket?.geometry ?? main;
    const { x, z } = center(n),
      key = m.keys.indexOf(n),
      royal = m.finish === n;
    const flame = royal
      ? violet
      : key === 0
        ? 0xffac3a
        : key === 1
          ? 0x64bfff
          : cyan;
    const height = royal ? 9.8 : key >= 0 ? 7.5 : 3.9 + rng() * 1.7;
    place("tile", 0x665c76, x, -0.42, z, 15, 0.84, 15);
    place("tile", brass, x, -0.9, z, 15.12, 0.17, 15.12);
    place("tile", slate, x, -1.72, z, 14.7, 1.49, 14.7);
    const depth = 10 + rng() * 9;
    place("rock", slate, x, -depth - 0.35, z, 8.39, depth, 8.39, Math.PI, 0.42);
    for (let j = 0; j < 18; j++) {
      const a = j * 2.4;
      place(
        "rock",
        stone,
        x + Math.cos(a) * 6,
        -6.55 - rng() * 4,
        z + Math.sin(a) * 6,
        0.8 + rng(),
        1 + rng() * 5,
        0.9 + rng(),
        0.21 * Math.cos(a),
        a,
      );
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const px = x + 5.6 * s,
          pz = z + 5.6 * t;
        place("shaft", slate, px, height / 2, pz, 0.48, height, 0.48);
        for (const h of [0.24, 0.71, height - 0.62, height]) {
          const r = h === 0.24 ? 0.82 : 0.66;
          place(
            "shaft",
            h === 0.24 || h === height ? stone : brass,
            px,
            h,
            pz,
            r,
            h === 0.24 ? 0.48 : 0.18,
            r,
          );
        }
        for (const k of [-1, 1]) {
          place(
            "tile",
            brass,
            px + 0.47 * k,
            height / 2,
            pz,
            0.074,
            height - 0.46,
            0.135,
          );
          place(
            "tile",
            brass,
            px,
            height / 2,
            pz + 0.47 * k,
            0.135,
            height - 0.46,
            0.074,
          );
        }
        place("spire", slate, px, height + 1.53, pz, 0.69, 3.07, 0.69);
        place(
          "gem",
          flame,
          px,
          height + 3.21,
          pz,
          0.12,
          0.35,
          0.12,
          0,
          0,
          0,
          true,
        );
        // Paired lanterns and brass floor edging leave the full walkway clear.
        const lx = px - s * 0.48,
          lz = pz - t * 0.48;
        place("shaft", brass, lx, 1.62, lz, 0.26, 0.18, 0.26);
        place("gem", flame, lx, 2.18, lz, 0.19, 0.61, 0.19, 0, 0, 0, true);
        if (!pocket) glow(lx, 2.18, lz, flame, 4.3);
        for (const flip of [false, true]) {
          place(
            "tile",
            brass,
            x + s * (flip ? 7.26 : 5.22),
            0.017,
            z + t * (flip ? 5.22 : 7.26),
            flip ? 0.12 : 4.44,
            0.036,
            flip ? 4.44 : 0.12,
          );
          place(
            "tile",
            stone,
            x + s * (flip ? 7.28 : 5.22),
            0.26,
            z + t * (flip ? 5.22 : 7.28),
            flip ? 0.36 : 4.44,
            0.5,
            flip ? 4.44 : 0.36,
          );
          place(
            "tile",
            brass,
            x + s * (flip ? 7.28 : 5.22),
            0.53,
            z + t * (flip ? 5.22 : 7.28),
            flip ? 0.39 : 4.44,
            0.055,
            flip ? 4.44 : 0.39,
          );
        }
      }
    if (royal || key >= 0 || n === 2 || n === 7) {
      for (const s of [-1, 1]) {
        // Pointed arch above the north colonnade.
        for (let i = 0; i < 9; i++) {
          const a = ((i + 0.5) / 9) * 1.24;
          const px = x + s * (5.6 - 8.2 * (1 - Math.cos(a))),
            py = height - 1 + 6.3 * Math.sin(a);
          const angle = s * Math.atan2(8.2 * Math.sin(a), 6.3 * Math.cos(a));
          place("tile", stone, px, py, z - 5.6, 0.77, 1.15, 0.83, angle);
          place("tile", brass, px, py, z - 5.1, 0.23, 1.15, 0.13, angle);
        }
      }
      place("gem", brass, x, height + 4.32, z - 5.6, 0.83, 1.48, 0.84);
      place(
        "gem",
        flame,
        x,
        height + 3.7,
        z - 4.97,
        0.27,
        0.72,
        0.28,
        0,
        0,
        0,
        true,
      );
      glow(x, height + 3.69, z - 4.94, flame, 5);
    }
    if (royal || key >= 0) {
      for (const r of [2.54, 2.83, 3.64]) {
        place(
          "ring",
          r === 2.83 ? brass : flame,
          x,
          4.3,
          z - 4.8,
          r,
          r,
          0.86,
          0,
          0,
          0,
          r !== 2.83,
        );
      }
      for (let j = 0; j < 16; j++) {
        const a = (j * Math.PI) / 8;
        place(
          "gem",
          brass,
          x + 3.15 * Math.sin(a),
          4.3 + 3.15 * Math.cos(a),
          z - 4.8,
          0.15,
          0.69,
          0.18,
          -a,
        );
      }
    }
  }
  const bridges: {
    group: T.Group;
    index: number;
    fall: number;
    alarm: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  }[] = [];
  for (const link of m.links) {
    const { x, z, horizontal, fragile } = link,
      rot = horizontal ? Math.PI / 2 : 0;
    if (fragile < 0) {
      const { place } = hidden[link.secret]?.geometry ?? main;
      place("tile", stone, x, -0.54, z, 5.2, 1.08, 9, 0, rot);
      for (const s of [-1, 1]) {
        place(
          "tile",
          brass,
          x + (horizontal ? 0 : s * 2.42),
          0.035,
          z + (horizontal ? s * 2.42 : 0),
          0.12,
          0.08,
          9,
          0,
          rot,
        );
        for (const j of [-3, 0, 3]) {
          const px = x + (horizontal ? j : 2.5 * s),
            pz = z + (horizontal ? 2.5 * s : j);
          place("tile", slate, px, -0.3, pz, 0.37, 2.3, 0.36, 0, rot);
          place("gem", cyan, px, 0.93, pz, 0.12, 0.26, 0.12, 0, 0, 0, true);
        }
      }
      continue;
    }
    const group = new T.Group(),
      batch = stonework(group, maps, clock);
    root.add(group);
    group.rotation.y = rot;
    group.position.set(x, 0, z);
    for (let i = -5; i <= 5; i++) {
      batch.place(
        "tile",
        i % 2 ? 0x90513a : 0x704848,
        0,
        -0.205,
        i * 0.82,
        5.2,
        0.41,
        0.78,
      );
      for (const s of [-1, 1]) {
        batch.place(
          "tile",
          0xff7929,
          2.33 * s,
          0.011,
          i * 0.82,
          0.13,
          0.04,
          0.67,
          0,
          0,
          0,
          true,
        );
        batch.place("tile", brass, s * 1.93, 0.012, i * 0.82, 0.17, 0.05, 0.8);
        batch.place(
          "tile",
          0xffad40,
          s * 0.48,
          0.018,
          i * 0.82,
          0.96,
          0.045,
          0.065,
          0,
          -s * 0.41,
          0,
          true,
        );
      }
    }
    batch.build();
    const alarm = inlay(2.04, 0xff2905);
    alarm.position.y = 0.078;
    group.add(alarm);
    bridges.push({
      group,
      index: fragile,
      fall: l.bridges[fragile] < 0 ? 2 : 0,
      alarm,
    });
  }
  main.build();
  for (const pocket of hidden) pocket.geometry.build();
  const walls = m.walls.map(({ x, z }) => {
    const group = new T.Group(),
      batch = stonework(group, maps, clock);
    root.add(group);
    group.position.set(x, 0, z);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 5; j++) {
        const off = i % 2 ? 0.23 : -0.23;
        batch.place(
          "tile",
          rng() < 0.5 ? 0x584453 : 0x635664,
          0,
          0.31 + 0.62 * i,
          (j - 2) * 1.09 + off,
          0.71,
          0.589,
          1.06,
        );
      }
    for (let side of [-1, 1]) {
      let prev = 0;
      for (let j = 0; j < 14; j++) {
        const next = (rng() - 0.5) * 1.25;
        batch.place(
          "tile",
          0xffaa36,
          side * 0.37,
          0.19 + j * 0.35,
          (prev + next) * 0.5,
          0.06,
          Math.hypot(next - prev, 0.35) + 0.077,
          0.074,
          0,
          0,
          Math.atan2(next - prev, 0.35),
          true,
        );
        if (j % 3 === 1) {
          const sign = Math.sign(next),
            y = 0.365 + j * 0.35;
          let dy = 0,
            dz = 0;
          for (let k = 0; k < 3; k++) {
            const delta = k === 1 ? -0.22 : k === 2 ? 0.31 : 0.28,
              span = (k === 2 ? 0.63 : 0.58) * sign;
            batch.place(
              "tile",
              0xff7630,
              side * 0.37,
              y + dy + delta / 2,
              next + dz + span / 2,
              0.045,
              Math.hypot(span, delta) + 0.044,
              0.048 - k * 0.012,
              0,
              0,
              Math.atan2(span, delta),
              true,
            );
            dy += delta;
            dz += span;
          }
        }
        prev = next;
      }
    }
    batch.build();
    const light = halo(0xff761d, 5, 0.71);
    light.position.set(x < 0 ? 0.51 : -0.51, 2.2, 0);
    group.add(light);
    return { group, light };
  });
  const chests = m.chests.map(({ x, z }, i) => {
    const chest = coffer();
    root.add(chest.root);
    chest.root.position.set(x, 0, z);
    chest.lid.rotation.x = l.chests[i] === -1 ? -1.79 : 0;
    return chest;
  });
  const exit = center(m.finish),
    door = inlay(3, 0xd7a4ff);
  door.position.set(exit.x, 0.07, exit.z);
  root.add(door);
  const circle = inlay(3.12, curses[m.curse].tone);
  circle.position.set(0, 0.059, origin);
  root.add(circle);
  return {
    root,
    seed,
    update(w: Expedition3D, t: number, dt: number, camera: T.Camera) {
      const l = w.living!;
      clock.value = t;
      sky.position.copy(camera.position);
      sky.position.y -= 3.6;
      door.visible = !w.foes[2].hp;
      door.rotation.z = -0.32 * t;
      circle.rotation.z = t * 0.087;
      for (const f of lights) f.flare.visible = gap(f, camera.position) < 29;
      for (const bridge of bridges) {
        const d = l.bridges[bridge.index];
        bridge.alarm.visible = d > 0;
        bridge.alarm.material.uniforms.intensity.value =
          2.45 + 1.65 * Math.sin(t * 15);
        if (d < 0) {
          bridge.fall += dt;
          bridge.group.position.y = -11 * bridge.fall ** 2;
          bridge.group.rotation.z = bridge.fall * 0.74;
          bridge.group.visible = bridge.fall < 1.7;
        } else {
          bridge.group.position.y = d ? 0.047 * Math.sin(t * 41) : 0;
          bridge.group.rotation.z = d ? 0.035 * Math.cos(t * 29) : 0;
        }
      }
      walls.forEach(({ group, light }, i) => {
        group.visible = l.walls[i] > 0;
        hidden[i].room.visible = !group.visible;
        light.material.uniforms.power.value =
          1.36 - l.walls[i] * 0.007 + 0.19 * Math.sin(t * 4);
      });
      chests.forEach(({ root, lid, shine }, i) => {
        const state = l.chests[i],
          d = gap(root.position, camera.position);
        root.visible =
          !(i >= 4 && l.walls[i - 4]) &&
          d < 33 &&
          state !== -2 &&
          (state !== -1 || m.chests[i].type !== "mimic");
        shine.visible = state !== -1;
        lid.rotation.x = T.MathUtils.damp(
          lid.rotation.x,
          state === -1 ? -1.79 : state > 0 ? -0.45 : 0,
          7,
          dt,
        );
      });
    },
  };
}
