import FastNoiseLite from "fastnoise-lite";
import * as T from "three";
import { halls, forge } from "./legacy";
import { sunforge } from "./sunforge";
import { inlay, stonework } from "./starvault";
import { halo } from "./citadel";
import { figure } from "./actors";
import { randomStream } from "./game";

const tau = Math.PI * 2,
  gold = 0xd69a51,
  brass = 0x926636,
  cream = 0xc49f80,
  basalt = 0x2e253d,
  sand = 0x716078,
  warm = 0xffb34a;
const finish = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const flat = `varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// The whole garden shares the instanced stone batches and the citadel texture maps.
export function sanctuary(
  scene: T.Scene,
  maps: T.ShaderMaterial,
  asset: T.Group,
) {
  const root = new T.Group(),
    clock = { value: 0 },
    rng = randomStream(4179);
  root.position.y = 3.6;
  scene.add(root);
  // One metre per world unit. Sample two octaves on a two-metre grid once at construction.
  const crags = new FastNoiseLite(8811);
  crags.SetFrequency(0.056);
  crags.SetFractalType(FastNoiseLite.FractalType.FBm);
  crags.SetFractalOctaves(2);
  const { place, build } = stonework(root, maps, clock);
  const sky = new T.Mesh(
    new T.SphereGeometry(95, 32, 14),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { clock },
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
      fragmentShader:
        `varying vec3 ray;uniform float clock;
   float hash(vec2 p){return fract(sin(dot(p,vec2(37.3,19.1)))*43758.53);}
   float fog(vec2 p){
     vec2 u=floor(p),a=fract(p);a=a*a*(3.-2.*a);
     return mix(mix(hash(u),hash(u+vec2(1,0)),a.x),mix(hash(u+vec2(0,1)),hash(u+vec2(1,1)),a.x),a.y);
   }
   void main(){
     vec3 d=normalize(ray);float h=max(.0,d.y);
     vec2 uv=vec2(atan(d.x,-d.z),d.y);
     float dist=length(d-normalize(vec3(.072,.30,-1.)));
     vec3 c=mix(vec3(1.54,.49,.17),vec3(.43,.115,.225),smoothstep(.0,.26,h));
     c=mix(c,vec3(.059,.046,.162),smoothstep(.13,.44,h));
     c=mix(c,vec3(.006,.013,.068),smoothstep(.29,.8,h));
     vec2 p=uv*vec2(4.,20.)+clock*.009;
     float mist=fog(p)*.54+fog(p*2.)*.27+fog(p*4.)*.13+fog(p*8.)*.06;
     c+=vec3(.97,.39,.32)*smoothstep(.4,.72,mist)*pow(1.-h,3.);
     c+=vec3(1.,.56,.23)*(.084/max(.039,dist)+2.5*(1.-smoothstep(.093,.095,dist)));
     float star=hash(floor(uv*153.));
     c+=smoothstep(.967,.999,star)*2.*(1.-smoothstep(.016,.16,length(fract(uv*153.)-.5)))*smoothstep(.15,.49,h);
     for(int i=0;i<3;i++){
       float n=float(i);float x=uv.x*4.+n*7.;
       float ridge=.06-.058*n+.21*fog(vec2(x,n))+.074*fog(vec2(4.*x,n))+.022*fog(vec2(24.*x,n));
       c=mix(c,vec3(.308,.131,.226)*(.85-n*.29),1.-smoothstep(ridge-.002,ridge,d.y));
     }
     gl_FragColor=vec4(c,1.);` + finish,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -30;
  root.add(sky);
  function gem(x: number, y: number, z: number, c: number, r: number) {
    place("gem", c, x, y, z, r * 0.46, r, r * 0.46, 0, 0, 0, true);
  }
  function light(x: number, y: number, z: number, c: number, r: number) {
    const h = halo(c, r, 0.87);
    h.position.set(x, y, z);
    root.add(h);
  }
  function lamp(x: number, y: number, z: number, r = 0.6) {
    place("shaft", brass, x, y, z, r * 0.44, r * 0.48, r * 0.44);
    place(
      "spire",
      gold,
      x,
      y + r * 0.24,
      z,
      r * 0.51,
      r * 0.59,
      r * 0.51,
      Math.PI,
    );
    gem(x, y + r * 0.9, z, warm, r * 0.81);
    light(x, y + r * 0.9, z, warm, 4 * r);
  }
  function tower(x: number, z: number, h: number, r: number) {
    place("shaft", basalt, x, h * 0.5 - 5, z, r, h + 10, r);
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      place(
        "shaft",
        sand,
        x + Math.sin(a) * r,
        h * 0.5,
        z + Math.cos(a) * r,
        r * 0.18,
        h,
        r * 0.18,
      );
    }
    for (const b of [0.2, 0.63, 1.3, h - 0.72, h - 0.34, h]) {
      place(
        "shaft",
        b === 0.2 || b === h ? cream : gold,
        x,
        b,
        z,
        r * 1.34,
        b === 0.2 ? 0.43 : 0.15,
        r * 1.34,
      );
    }
    place("spire", basalt, x, h + 2.6, z, r * 1.52, 5.2, r * 1.52);
    place("spire", gold, x, h + 5.3, z, r * 0.25, 1.71, r * 0.25);
    gem(x, h + 6.35, z, warm, r * 0.41);
  }
  function archway(x: number, z: number, r: number, h: number, rotation = 0) {
    const c = Math.cos(rotation),
      s = Math.sin(rotation);
    for (const sign of [-1, 1]) {
      for (const layer of [0, 0.4, 0.65]) {
        for (let n = 0; n < 12; n++) {
          const a = ((n + 0.5) * Math.PI) / 24,
            dr = r - layer,
            len = (dr * Math.PI) / 24;
          place(
            "tile",
            layer ? gold : basalt,
            x + sign * dr * Math.cos(a) * c,
            h + dr * Math.sin(a),
            z - sign * dr * Math.cos(a) * s,
            layer ? 0.087 : 0.74,
            len + 0.06,
            layer ? 0.43 : 0.88,
            sign * a,
            rotation,
          );
        }
      }
    }
  }
  for (let x = -17; x < 18; x += 2)
    for (let z = -495; z < -462; z += 2) {
      if (Math.abs(x) + Math.abs(z + 479) > 30) continue;
      place(
        "tile",
        crags.GetNoise(x, z) > 0.03 ? 0x66546a : 0x564b65,
        x,
        -0.82,
        z,
        1.993,
        1.64,
        1.993,
      );
    }
  // A gilded processional path leads through the central mosaic.
  for (const side of [-1, 1]) {
    for (const offset of [2.28, 2.43, 3.06]) {
      place("tile", gold, side * offset, 0.011, -479, 0.045, 0.016, 32);
      place("tile", gold, 0, 0.011, -479 + side * offset, 26, 0.016, 0.045);
    }
    for (let z = -492; z <= -464; z += 2) {
      place("tile", gold, side * 2.76, 0.016, z, 0.25, 0.021, 0.25, 0, 0.785);
    }
    for (let i = 0; i < 4; i++)
      tower(18.7 * side, -490 + i * 7.3, 8 + (i % 2) * 2, 0.8);
    for (let i = 0; i < 3; i++)
      archway(18.7 * side, -486.35 + i * 7.3, 3.65, 7.85, Math.PI / 2);
    for (let j = 0; j < 51; j++) {
      const z = -531 + j * 2;
      const x = 44 * side;
      place(
        "rock",
        basalt,
        x,
        -4,
        z,
        7,
        14 + crags.GetNoise(x, z) * 13,
        6,
        0.11 * side,
        j * 0.24,
      );
    }
    for (let j = 0; j < 14; j++) {
      const x = side * (17 + 19 * rng()),
        z = -503 - rng() * 24;
      tower(x, z, rng() * 18 + 2, 1.1 + rng() * 0.98);
      place("rock", basalt, x, -4, z, 7, 8, 6);
    }
    for (let j = 0; j < 8; j++) {
      const x = (j - 3.5) * 6;
      tower(x, -452 + 4 * rng(), rng() * 10 + 6, 1.4);
    }
    for (const z of [-488, -473, -465]) {
      lamp(side * 4, 0.56, z, 0.73);
      place("shaft", basalt, side * 4, 0.26, z, 0.52, 0.63, 0.52);
    }
  }
  // Floating rose window, with brass tracery, in front of the setting sun.
  const rose = new T.Group();
  rose.position.set(0, 10.7, -496.6);
  root.add(rose);
  for (const r of [1.68, 1.85, 2.46, 2.66, 3.7]) {
    place("ring", gold, 0, 10.7, -496.6, r, r, 0.64);
  }
  for (let j = 0; j < 24; j++) {
    const a = (tau * j) / 24,
      x = Math.sin(a),
      y = Math.cos(a);
    place(
      "gem",
      gold,
      x * 3,
      10.7 + y * 3,
      -496.6,
      0.155,
      j % 2 ? 0.58 : 1.21,
      0.18,
      -a,
    );
    if (j % 2 === 0)
      place(
        "ring",
        brass,
        x * 2.53,
        10.7 + y * 2.53,
        -496.6,
        0.47,
        0.79,
        1,
        -a,
      );
  }
  for (let j = 0; j < 3; j++) {
    const m = new T.Mesh(
      new T.TorusGeometry(1.24 + j * 0.24, 0.023, 5, 64),
      new T.MeshBasicMaterial({ color: new T.Color(2, 0.92, 0.3) }),
    );
    rose.add(m);
  }
  gem(0, 10.7, -496.6, 0xffe49a, 1.04);
  light(0, 10.7, -496.6, 0xffa73c, 8);

  const sigils = halls.slice(0, 3).map(({ x, z, color }, i) => {
    const r = i ? 2.55 : 3.2;
    const disk = new T.Mesh(
      new T.CircleGeometry(r, 64),
      new T.ShaderMaterial({
        uniforms: { clock, hue: { value: new T.Color(color) } },
        side: T.DoubleSide,
        vertexShader: flat,
        fragmentShader:
          `varying vec2 st;uniform float clock;uniform vec3 hue;
     void main(){
       float r=length(st);float a=atan(st.y,st.x)+r*3.9-clock*.45;
       float swirl=.6+.31*sin(a*4.+r*10.+sin(a*5.+clock*.67))+.12*cos(a*16.-r*20.);
       float ring=abs(r-.895);
       float ray=pow(max(.0,cos(a*12.+clock*.1)),25.);
       vec3 c=hue*(.042+.43*swirl*swirl+.38*ray*r+1.6*pow(r,7.)+.71*exp(-28.*ring));
       c+=vec3(.88,.75,.43)*exp(-75.*abs(r-.969));
       c+=hue*.25/(.27+length(st+vec2(0.,.55)));
       gl_FragColor=vec4(c,1.);` + finish,
      }),
    );
    disk.scale.y = 1.24;
    disk.position.set(x, r * 1.12, z);
    root.add(disk);
    for (const k of [1, 1.07, 1.17]) {
      place(
        "ring",
        k === 1.07 ? gold : brass,
        x,
        r * 1.12,
        z + 0.1,
        k * r,
        k * r * 1.24,
        1.4,
      );
    }
    for (let j = 0; j < 32; j++) {
      const a = (tau * j) / 32;
      place(
        "gem",
        j % 4 ? gold : color,
        x + r * 1.12 * Math.sin(a),
        r * (1.12 + 1.39 * Math.cos(a)),
        z + 0.14,
        0.16,
        j % 4 ? 0.27 : 0.55,
        0.29,
        -a,
        0,
        0,
        j % 4 === 0,
      );
    }
    light(x, 1, z + 0.25, color, 7);
    const sigil = inlay(2.17, color);
    sigil.position.set(x, 0.042, z + 2.1);
    root.add(sigil);
    return sigil;
  });
  for (const s of [-1, 1]) {
    tower(4.8 * s, -495, 10, 0.87);
    tower(13 * s, -494, 8.35, 0.78);
    archway(8.9 * s, -495, 4.1, 6.4);
    for (const j of [0, 1, 2]) {
      const x = (4.8 + (j - 1) * 0.31) * s;
      place(
        "tile",
        j === 1 ? 0x861530 : 0xa33134,
        x,
        6.48,
        -493.84,
        0.316,
        5 - 0.73 * (j % 2 ? 0 : 1),
        0.08,
      );
      gem(x, 4.2, -493.73, 0xffe49a, 0.18);
    }
  }
  // Counters, cloth awnings and individual volumes in the opposing arcades.
  const hearth = sunforge(root, place, clock);
  const merchants = new T.Group();
  merchants.position.y = -root.position.y;
  root.add(merchants);
  const vendors = [
    figure(asset, "earth", undefined, true, "Mira"),
    figure(asset, "ice", undefined, true, "Ilyra"),
    figure(asset, "fire", undefined, true, "Kael"),
  ];
  for (const s of [-1, 1]) {
    const x = 14.2 * s,
      z = -478;
    merchants.add(vendors[s === 1 ? 1 : 0].root);
    place("tile", 0x61342a, x, 0.48, z, 1.41, 0.96, 6.68);
    for (const h of [0.08, 0.87, 1.02])
      place("tile", gold, x, h, z, 1.56, 0.069, 6.87);
    for (const side of [-1, 1]) {
      for (const n of [13.7, 17])
        place("shaft", brass, n * s, 2.35, z + side * 3.63, 0.11, 4.74, 0.11);
      lamp(x - s * 0.41, 1.16, z + side * 2.95, 0.52);
      place("tile", 0x522b23, 16.92 * s, 2.19, z + side * 2, 0.34, 4.3, 3.2);
      for (let j = 0; j < 6; j++) {
        place(
          "tile",
          brass,
          16.65 * s,
          0.75 + j * 0.64,
          z + side * 2,
          0.69,
          0.061,
          3.23,
        );
        for (let k = 0; k < 14; k++) {
          const h = 0.29 + rng() * 0.3;
          place(
            "tile",
            [0x48333a, 0x953e29, 0x1b545e, 0xab7954, 0x6f3c58][
              Math.floor(rng() * 5)
            ],
            16.52 * s,
            0.79 + j * 0.64 + h / 2,
            z + side * 2 - 1.43 + k * 0.22,
            0.41,
            h,
            0.19,
          );
        }
      }
    }
    for (let j = 0; j < 15; j++) {
      const hue = j % 2 ? 0xcb9659 : s < 0 ? 0x8e1736 : 0x264881;
      place(
        "tile",
        hue,
        s * 15.4,
        4.65,
        z - 3.5 + j * 0.5,
        5.55,
        0.14,
        0.51,
        s * 0.23,
      );
      place("gem", hue, s * 12.71, 3.87, z - 3.5 + j * 0.5, 0.09, 0.43, 0.34);
    }
    for (let j = 0; j < 9; j++) {
      const q = z + rng() * 4 - 2;
      if (s < 0) {
        place(
          "rock",
          j % 2 ? 0x008877 : 0x5a40af,
          x - s * 0.38,
          1.25,
          q,
          0.16,
          0.21,
          0.15,
        );
        place("shaft", gold, x - s * 0.38, 1.47, q, 0.067, 0.19, 0.071);
      } else
        place(
          "tile",
          0x9d5e39,
          x - s * 0.38,
          1.12 + j * 0.021,
          q,
          0.61,
          0.13,
          0.34,
          0,
          rng() * 0.34,
        );
    }
  }
  // Branches support clusters of tiny billowing, five-petal flowers in one draw.
  const blooms: number[] = [],
    hues: number[] = [];
  const scatter = randomStream(789);
  for (const s of [-1, 1])
    for (const z of [-487, -469]) {
      const x = 15.38 * s;
      place("shaft", basalt, x, 0.33, z, 1.57, 0.66, 1.57);
      place("shaft", gold, x, 0.61, z, 1.6, 0.1, 1.6);
      place("shaft", 0x492531, x, 3.2, z, 0.46, 6.4, 0.4, s * 0.15);
      for (let k = 0; k < 10; k++) {
        const a = rng() * tau,
          r = 1.85 + rng() * 2.2;
        const bx = x + Math.sin(a) * r - s,
          bz = z + Math.cos(a) * r,
          by = 5.2 + rng() * 2.9;
        const len = Math.hypot(bx - x, by - 2.79, bz - z);
        place(
          "spire",
          0x51343b,
          (x + bx) / 2,
          (by + 2.79) / 2,
          (z + bz) / 2,
          0.32,
          len,
          0.34,
          -Math.acos((by - 2.79) / len),
          Math.atan2(z - bz, bx - x),
        );
        for (let j = 0; j < 13; j++) {
          const q = rng() * 0.59 + 0.35;
          const blush = rng(),
            px = bx + rng() * 2.8 - 1.4,
            py = by + rng() * 1.31 - 0.6,
            pz = bz + rng() * 2.8 - 1.4;
          for (let f = 0; f < 72; f++) {
            const phi = scatter() * tau,
              v = scatter() * 2 - 1,
              r = Math.sqrt(1 - v * v) * q * Math.sqrt(scatter());
            blooms.push(
              px + r * Math.sin(phi),
              py + 0.76 * v * q,
              pz + r * Math.cos(phi),
            );
            hues.push(
              0.16 + 0.3 * blush + 0.28 * v + 0.32 * scatter(),
              scatter(),
            );
          }
          place(
            "rock",
            0x922249,
            px,
            py,
            pz,
            q * 0.71,
            q * 0.5,
            q * 0.71,
            rng(),
            a,
          );
        }
        if (k % 3 === 0) {
          place("shaft", gold, bx, by - 1, bz, 0.024, 2, 0.024);
          gem(bx, by - 2, bz, warm, 0.34);
        }
      }
    }
  const flowers = new T.BufferGeometry();
  flowers.setAttribute("position", new T.Float32BufferAttribute(blooms, 3));
  flowers.setAttribute("tone", new T.Float32BufferAttribute(hues, 2));
  const petals = new T.Points(
    flowers,
    new T.ShaderMaterial({
      uniforms: { clock },
      vertexShader: `uniform float clock;attribute vec2 tone; varying vec2 tint;
      void main(){
        vec3 p=position;
        p.x+=sin(clock*1.21+p.z+p.y)*.082;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;gl_PointSize=clamp((121.+tone.y*137.)/max(1.,-v.z),1.,38.);
        tint=tone;
      }`,
      fragmentShader:
        `varying vec2 tint;void main(){
       vec2 p=gl_PointCoord*2.-1.;float a=atan(p.y,p.x)+tint.y*6.28;
       float r=length(p);if(r>.84+.154*sin(a*5.)) discard;
       vec3 c=mix(vec3(.29,.017,.07),vec3(1.69,.61,.57),pow(max(.0,tint.x),1.83));
       c*=.79+.16*sin(a*5.)+.17*p.y;
       gl_FragColor=vec4(c,1.);` + finish,
    }),
  );
  root.add(petals);
  merchants.add(vendors[2].root);
  const practice = inlay(2.37, 0xffc95e);
  practice.position.set(-9, 0.038, -467);
  root.add(practice);
  for (let i = 0; i < 87; i++) {
    const a = rng() * tau,
      r = rng() * 11 + 5;
    const x = Math.cos(a) * r,
      z = -479 + Math.sin(a) * r,
      y = 4.1 + rng() * 10;
    place("shaft", cream, x, y, z, 0.061, 0.39, 0.061);
    gem(x, y + 0.28, z, warm, 0.115);
  }
  build();
  const dust = new T.BufferGeometry(),
    xyz = new Float32Array(1560 * 3);
  for (let j = 0; j < xyz.length; j += 3) {
    xyz[j] = (rng() - 0.5) * 38;
    xyz[j + 1] = rng() * 13;
    xyz[j + 2] = -479 + (rng() - 0.5) * 36;
  }
  dust.setAttribute("position", new T.BufferAttribute(xyz, 3));
  const motes = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float clock;varying float fade;void main(){
    vec3 p=position;float a=clock*.68+position.z;
    p.y=mod(p.y+.33*clock,13.);
    p.x+=sin(a);p.z+=cos(a*.7);
    vec4 v=modelViewMatrix*vec4(p,1.);fade=smoothstep(0.,1.,p.y)*(.55+.38*cos(a*3.));
    gl_Position=projectionMatrix*v;gl_PointSize=clamp(34./max(1.,-v.z),1.,5.);
  }`,
      fragmentShader: `varying float fade;void main(){gl_FragColor=vec4(1.,.74,.37,fade*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`,
    }),
  );
  root.add(motes);
  return {
    root,
    update(t: number, dt: number, viewer: { x: number; z: number }) {
      clock.value = t;
      rose.children.forEach((m, j) =>
        m.rotation.set(Math.sin(t * 0.68 + j) * 0.9, t * 0.4 + j, t * 0.25),
      );
      sigils.forEach((m, i) => (m.rotation.z = t * (0.09 + i * 0.03)));
      const close = Math.hypot(viewer.x - forge.x, viewer.z - forge.z) < 15;
      hearth.root.visible = close;
      vendors[2].root.visible = close;
      vendors.forEach((m, j) => {
        if (j === 2 && !close) return;
        m.animate(
          {
            x: j === 2 ? forge.x + 0.55 : j ? 15.4 : -15.4,
            y: 3.6 + (j === 2 ? 0.085 : 0.26),
            z: j === 2 ? forge.z + 0.58 : -478,
            hp: 1,
            max: 1,
            yaw:
              j === 2
                ? -2.04 + 0.12 * Math.sin(t * 0.81)
                : j
                  ? -Math.PI / 2
                  : Math.PI / 2,
            hit: 0,
            cast: 0,
            moving: false,
          },
          t,
          dt,
          false,
        );
      });
    },
    dispose() {
      hearth.dispose();
      flowers.dispose();
      petals.material.dispose();
      dust.dispose();
      motes.material.dispose();
    },
  };
}
