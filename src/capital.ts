import { masons } from "./lethara";
import * as T from "three";
import { inlay } from "./starvault";
import { mineral, bakeCourt, type CityMaps } from "./patina";
import { workshop, ruins } from "./ruins";
import { combustion } from "./embers";
import { undergrowth } from "./undergrowth";
import { halo } from "./citadel";
import { noise } from "./surfaces";
import { royal } from "./royals";
import { palette } from "./actors";
import { sequence } from "./living";
import {
  entry,
  stages,
  shrines,
  gates,
  guide,
  gap,
  beatLength,
  scripts,
} from "./kingdom";
import type { Expedition3D } from "./game";

const iron = 0x383443,
  stone = 0x5c5963,
  dark = 0x232436,
  gold = 0xc98e4a,
  brass = 0x96653c,
  ice = 0x53ffdd,
  warm = 0xff943e;
const finish = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
// The eye of the cavern and the wind-driven cloud deck are procedural.
// All architecture, including the serrated skyline, is in world space.
function vault(clock: { value: number }, sunset: { value: number }) {
  // Sample a repeatable noise lattice in hardware. The roof still responds
  // to view direction, changing wind, light and time at every pixel.
  const rng = sequence(602117);
  const lattice = new T.DataTexture(
    Uint8Array.from({ length: 128 * 128 * 2 }, () => Math.floor(rng() * 256)),
    128,
    128,
    T.RGFormat,
  );
  lattice.wrapS = lattice.wrapT = T.RepeatWrapping;
  lattice.minFilter = lattice.magFilter = T.LinearFilter;
  lattice.needsUpdate = true;
  const roof = new T.Mesh(
    new T.SphereGeometry(115, 42, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { clock, sunset, lattice: { value: lattice } },
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}`,
      fragmentShader:
        `
 varying vec3 ray;uniform float clock,sunset;
 uniform sampler2D lattice;
 float cloudNoise(vec2 p){
   vec2 b=fract(p);
   vec2 xy=(floor(p)+b*b*(3.-2.*b)+.5)/128.;
   vec2 n=texture2D(lattice,xy).rg;
   return mix(n.x,n.y,.5+.49*sin(clock*.013));
 }
 void main(){
    vec3 v=normalize(ray);
    vec3 source=normalize(vec3(-.211,.288,-1.));
    vec2 u=v.xz/max(.083,.08+v.y);
    vec2 cloud=u*3.11+vec2(clock*.008,0.);
    float n=.516*cloudNoise(cloud)+.26*cloudNoise(cloud*2.07)+.14*cloudNoise(cloud*4.17)+.064*cloudNoise(cloud*8.53)+.025*cloudNoise(cloud*17.);
    float rim=smoothstep(.35,.753,n);
    float day=smoothstep(-.043,.163,v.y);
    float d=length(v-source);
    vec3 horizon=mix(vec3(.102,.179,.309),vec3(.359,.19,.104),sunset);
    vec3 zenith=vec3(.007,.018,.044);
    vec3 c=mix(horizon,zenith,smoothstep(.025,.703,v.y));
    vec3 glow=mix(vec3(.392,.599,1.),vec3(1.07,.56,.218),sunset);
    c+=glow*(.32*exp(-3.71*d)+.633*exp(-14.*d)+4.21*(1.-smoothstep(.031,.033,d)));
    c=mix(c,vec3(.008,.017,.041)+glow*exp(-5.*d)*.285+vec3(.022,.032,.057)*(1.-n),rim*.89*day);
    c+=glow*.073*day*exp(-18.*abs(n-.398));
    c=mix(horizon,c,smoothstep(-.08,.095,v.y));
    gl_FragColor=vec4(c,1.);` + finish,
    }),
  );
  roof.renderOrder = 5;
  return roof;
}
// All inlaid bands share a draw call, visible only in the epilogues.
function ferry() {
  const positions: number[] = [],
    colors: number[] = [];
  const wood = 0x5b281d,
    oak = 0x88392a;
  const bands = [
    [0, -0.62, iron],
    [0.77, -0.23, brass],
    [0.89, -0.11, wood],
    [0.96, 0.08, gold],
    [0.97, 0.11, dark],
    [1, 0.32, gold],
    [1, 0.39, gold],
    [0.9, 0.39, brass],
    [0.9, 0.32, wood],
    [0.84, 0.11, oak],
    [0.6, 0.11, wood],
    [0.37, 0.11, brass],
    [0.35, 0.11, oak],
    [0.15, 0.11, wood],
    [0, 0.11, 0],
  ];
  const point = (s: number, i: number, j: number) => {
    const u = i / 16,
      [x, y] = bands[j];
    return [s * x * 1.38 * (1 - u ** 4), y + 0.77 * u ** 6, 4.24 * u];
  };
  for (const s of [-1, 1])
    for (let i = -16; i < 16; i++) {
      for (let j = 0; j < bands.length - 1; j++) {
        const a = point(s, i, j),
          b = point(s, i + 1, j);
        const c = point(s, i + 1, j + 1),
          d = point(s, i, j + 1);
        positions.push(...a, ...b, ...c, ...a, ...c, ...d);
        const color = new T.Color(bands[j][2]);
        for (let v = 0; v < 6; v++) colors.push(color.r, color.g, color.b);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      metalness: 0.32,
      roughness: 0.51,
    }),
  );
}
function river(
  clock: { value: number },
  wake: { value: number },
  sunset: { value: number },
  micro: T.Texture,
) {
  const water = new T.Mesh(
    new T.PlaneGeometry(210, 444, 58, 115),
    new T.ShaderMaterial({
      uniforms: { clock, wake, sunset, micro: { value: micro } },
      vertexShader: `uniform float clock;varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz; p.y+=.068*sin(.72*p.x+.47*p.z+clock*2.4)+.035*sin(.9*p.z-.24*p.x-clock*3.11);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:
        noise +
        `varying vec3 p;uniform float clock,wake;uniform sampler2D micro;uniform float sunset;
   void main(){
    vec2 uv=p.xz*vec2(.093,.31);
    vec3 v=normalize(cameraPosition-p);
    vec2 r=texture2D(micro,uv+clock*vec2(.016,.063)).xy+texture2D(micro,uv.yx*.52-clock*.036).yx-1.;
    float rip=rock(vec3(uv*3.+r,.19*clock));
    vec3 n=normalize(vec3(r.x*.46,1.,r.y*.39));
    vec3 dir=reflect(-v,n);

    float fresnel=pow(1.-clamp(dot(n,v),0.,1.),3.);
    vec3 sky=mix(vec3(.129,.24,.341),vec3(.485,.274,.16),sunset);
    float shadow=smoothstep(.1,.58,dir.y+.163*rip);
    vec3 c=vec3(.006,.032,.041)*(.57+.77*rip)+sky*(.17+.59*fresnel)*(.35+shadow);
    float bank=min(abs(abs(p.x)-20.),abs(abs(p.x)-27.));
    c+=vec3(.095,.186,.19)*exp(-bank*1.28)*smoothstep(.44,.74,rip);
    c+=vec3(.42,.56,.72)*pow(max(.0,dot(dir,normalize(vec3(-.211,.288,-1.)))),34.);
    c+=vec3(.53,.66,.85)*pow(max(0.,dot(dir,normalize(vec3(-14.,18.,-15.)))),91.);
    c+=vec3(.035,.24,.23)*max(.0,rip-.56)*fresnel;
    if (wake<0.) {
      float z=p.z-wake+4.;
      float v=abs(p.x)-1.15*smoothstep(.0,3.7,z)-max(.0,z-3.7)*.31;
      float foam=exp(-abs(v+(rip-.69)*.43)*7.)+.4*exp(-abs(v-.36+.14*rip)*15.);
      c+=vec3(.55,1.2,1.08)*foam*rip*smoothstep(0.,3.,z)*(1.-smoothstep(5.,13.,z));
      c*=.56+.44*smoothstep(.8,2.1,abs(p.x)+.03*z*z);
    }
    float range=length(cameraPosition-p);
    c=mix(c,vec3(.047,.077,.126),smoothstep(23.,80.,range)*.8);
    c=mix(c,sky*.53,smoothstep(55.,111.,range));
    gl_FragColor=vec4(c,1.);
   ` +
        finish,
    }),
  );
  // Only shade open water after the opaque courts and bridges have filled depth.
  water.renderOrder = 3;
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -2.24, entry - 114);
  return water;
}
function cataract(clock: { value: number }) {
  const m = new T.Mesh(
    new T.PlaneGeometry(5.6, 19),
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        noise +
        `varying vec2 u;uniform float clock;
    void main(){
       vec3 p=vec3(u.x*13.,u.y*5.+clock*1.86,.3);
       float n=rock(p)+.49*rock(2.5*p);
       float edge=smoothstep(.0,.27,u.x)*smoothstep(0.,.27,1.-u.x);
       gl_FragColor=vec4(.37,.52,.73,edge*(.031+.32*smoothstep(.53,1.42,n)+.25*exp(-u.y*12.))*smoothstep(.0,.21,1.-u.y));
    }`,
    }),
  );
  return m;
}

export function capital(
  scene: T.Scene,
  maps: T.ShaderMaterial,
  wall: T.ShaderMaterial,
  cast: T.Group,
  textures: CityMaps,
) {
  const root = new T.Group(),
    clock = { value: 0 },
    rng = sequence(92017);
  root.position.y = 3.6;
  scene.add(root);
  const sunset = { value: 0 };
  const sky = vault(clock, sunset);
  const wake = { value: 0 };
  const water = river(clock, wake, sunset, maps.uniforms.normalTex.value);
  root.add(sky, water);
  const mask = bakeCourt(),
    surface = mineral(maps, wall, clock, mask.sheet);
  const cityscape = masons(root, textures.kit, surface.mat, mask);
  const shop = workshop(root, surface.mat),
    { place, build } = shop;
  const glow: { o: T.Mesh; x: number; z: number }[] = [];
  const lamp = (x: number, y: number, z: number, c: number, r: number) => {
    const o = halo(c, r, 1.12);
    o.position.set(x, y, z);
    root.add(o);
    glow.push({ o, x, z });
  };
  const plants = undergrowth(root, clock, mask.sheet);
  const hearths = ruins(root, shop, cast, mask, plants, lamp);
  const fire = combustion(hearths, clock);
  root.add(fire.torches);
  for (const d of [24, 70, 117, 168, 223]) {
    const s = d % 2 === 0 ? -1 : 1,
      f = cataract(clock);
    f.position.set(s * 27.6, 7.14, entry - d);
    // Water spills from fissures in the cavern wall.
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const y = j * 4.1 + 1;
        place(
          "rock",
          0x4a4946,
          s * (33 + 0.51 * j),
          y,
          entry - d + side * 6.4,
          7,
          7.4,
          5.6,
          side * 0.22,
          rng(),
        );
      }
    }
    place("rock", 0x494843, s * 35.2, 7, entry - d, 7.35, 14.6, 9.2);
    place("rock", 0x363638, s * 33.6, 19, entry - d, 8, 4.7, 9, -0.14);
    place("rock", 0x37383c, s * 27.4, -2, entry - d + 3.9, 4.3, 3.56, 3.2);

    f.rotation.y = -s * 1.31;
    root.add(f);
  }
  // The suspended lanterns in Gallows End are Jolt distance constraints.
  const iris = entry - 109;
  for (let j = 0; j < 36; j++) {
    const a = (j * Math.PI) / 18;
    place(
      "gem",
      j % 2 ? 0x30144c : 0x094762,
      Math.sin(a) * 4.68,
      8.74 + Math.cos(a) * 4.68,
      iris,
      0.56,
      2,
      0.33,
      -a,
    );
    place(
      "gem",
      0xffbe57,
      Math.sin(a) * 3.51,
      8.74 + Math.cos(a) * 3.51,
      iris + 0.36,
      0.146,
      0.737,
      0.14,
      -a,
      0,
      0,
      true,
    );
  }
  for (const r of [2.62, 3.13, 4.89, 5.11])
    place("ring", gold, 0, 8.74, iris + 0.35, r, r, 1.3);
  place("rock", 0xd37b2d, 0, 8.74, iris, 2.43, 1.53, 0.43);
  place(
    "rock",
    0xe8974a,
    0,
    8.74,
    iris + 0.46,
    1.12,
    1.18,
    0.18,
    0,
    0,
    0,
    true,
  );
  place("gem", dark, 0, 8.74, iris + 0.74, 0.35, 1.14, 0.21);
  for (let j = 0; j < 16; j++) {
    const a = (j * Math.PI) / 8;
    place(
      "gem",
      iron,
      Math.sin(a) * 8.1,
      8.36 + Math.cos(a) * 7,
      entry - 232,
      1.02,
      3.5,
      1.2,
      -a,
    );
    place(
      "gem",
      0xff421d,
      Math.sin(a) * 7.81,
      8.36 + Math.cos(a) * 7,
      entry - 230.71,
      0.134,
      1.7,
      0.13,
      -a,
      0,
      0,
      true,
    );
  }
  for (const r of [5.2, 5.47, 6.29])
    place(
      "ring",
      r === 5.47 ? 0xff5a23 : gold,
      0,
      8.36,
      entry - 230,
      r,
      r,
      1.6,
      0,
      0,
      0,
      r === 5.47,
    );
  // An isolated stretch of the underground river for the final tracking shot.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const z = entry - 262 - j * 5;
      place(
        "rock",
        dark,
        side * (12 + 1.34 * Math.cos(j)),
        0.6,
        z,
        4,
        7 + (j % 4),
        5,
      );
      place("shaft", stone, side * 8, 1.1, z, 1.26, 10, 1.26);
      place("shaft", gold, side * 8, 5.76, z, 1.57, 0.35, 1.57);
      place("gem", ice, side * 8, 7.42, z, 0.61, 1.62, 0.61, 0, 0, 0, true);
      if (j % 2 === 0) lamp(side * 8, 7.4, z, ice, 6.3);
    }
  }
  for (const r of [5.7, 6.1, 7.24])
    place(
      "ring",
      r === 5.7 ? ice : gold,
      0,
      3.76,
      entry - 310,
      r,
      r,
      1.8,
      0,
      0,
      0,
      r === 5.7,
    );
  lamp(0, 2.93, entry - 308, 0xffcb81, 34);

  build();
  const bars = gates.map((d) => {
    const group = new T.Group(),
      batch = workshop(group, surface.mat);
    group.position.z = entry - d;
    root.add(group);
    const wrought = 0x1000000 + 7 * 256 + 52;
    for (const x of [-14, 0, 14]) {
      for (const y of [0.35, 2.67, 5.12, 6.94])
        batch.place("tile", wrought, x, y, 0, x ? 4.83 : 8.76, 0.19, 0.31);
      for (let i = -8; i <= 8; i++) {
        const px = x + i * (x ? 0.29 : 0.536);
        batch.place("tile", wrought, px, 3.6, 0, 0.142, 7.2, 0.142, 0, 0.785);
        if (i % 3) continue;
        batch.place(
          "gem",
          0xb83347,
          px,
          2.67,
          0.16,
          0.116,
          0.46,
          0.116,
          0,
          0,
          0,
          true,
        );
      }
    }
    batch.build();
    return group;
  });
  const lamps = shrines.map(({ x, z }) => {
    const group = new T.Group();
    group.position.set(x, 0, z);
    root.add(group);
    const ring = inlay(1.78, ice),
      light = halo(ice, 5.8, 1.53),
      gem = new T.Mesh(
        new T.OctahedronGeometry(0.312),
        new T.MeshBasicMaterial({ color: new T.Color(0.15, 3, 2) }),
      );
    gem.scale.y = 1.86;
    ring.position.y = 0.061;
    gem.add(light);
    group.add(gem, ring);
    return { group, gem };
  });
  const guideActor = royal(cast, "Ferrier");
  const boat = ferry();
  root.add(guideActor.root, boat);
  const souls = shrines.map(() => {
    const orb = new T.Mesh(
      new T.SphereGeometry(0.159, 10, 7),
      new T.MeshBasicMaterial({ color: new T.Color(1.63, 3.6, 2.76) }),
    );
    orb.add(halo(ice, 3.5, 1.34));
    root.add(orb);
    return orb;
  });
  const echo = inlay(1.46, warm),
    eye = new T.Mesh(
      new T.CircleGeometry(28, 40, -0.9, 1.8),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: { u: clock },
        vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 p;uniform float u;void main(){float a=abs(atan(p.y,p.x));float v=.16+.35*pow(.5+.5*cos(3.*length(p)-u*6.),12.)+.77*smoothstep(.86,.9,a);gl_FragColor=vec4(1.,.08,.015,v);}`,
      }),
    );
  root.add(echo, eye);
  const flame = fire.plume;
  root.add(flame);
  const axis = new T.Vector3(0, 1, 0),
    delta = new T.Vector3();
  // Thirty-two motes for the stolen element share one draw and track the victim until release.
  const thread = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial(),
    32,
  );
  thread.frustumCulled = false;
  const transform = new T.Matrix4();
  const drifting = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ color: new T.Color(0.45, 1.64, 1.8) }),
    164,
  );
  drifting.frustumCulled = false;
  root.add(thread, drifting);
  const dawn = halo(0xffb662, 55, 1.74);
  dawn.position.set(0, 4, entry - 310);
  root.add(dawn);
  return {
    root,
    dispose() {
      mask.sheet.dispose();
      sky.material.uniforms.lattice.value.dispose();
      fire.dispose();
    },
    update(
      w: Expedition3D,
      camera: T.Camera,
      t: number,
      dt: number,
      quality: number,
      scale: number,
    ) {
      clock.value = t;
      const reduced = quality === 0 || scale <= 0.75;
      surface.update(w, camera, reduced);
      // Plane rows advance from north to south after rotation. Submit
      // only water within the useful range of the river mist.
      const { widthSegments, heightSegments, height } =
        water.geometry.parameters;
      const row =
        ((camera.position.z - water.position.z + height * 0.5) *
          heightSegments) /
        height;
      const interval = ((reduced ? 74 : 128) * heightSegments) / height;
      const first = Math.max(0, Math.floor(row - interval));
      const count = Math.min(heightSegments, Math.ceil(row + interval)) - first;
      water.geometry.setDrawRange(
        first * widthSegments * 6,
        Math.max(count, 0) * widthSegments * 6,
      );
      fire.budget(reduced, quality === 1);
      shop.cull(camera, reduced);
      cityscape(camera, reduced, quality);
      sunset.value =
        w.kingdom!.scene === 5 ? 1 : w.kingdom!.act === 3 ? 0.18 : 0;
      plants.update(camera.position.z, reduced);
      const k = w.kingdom!,
        ending = k.scene >= 5;
      sky.position.copy(camera.position);
      sky.position.y -= 3.6;
      for (const l of glow) l.o.visible = gap(l, camera.position) < 39;
      bars.forEach((o, i) => {
        o.position.y = T.MathUtils.damp(
          o.position.y,
          k.act > i ? -7.6 : 0,
          2.2,
          dt,
        );
        o.visible =
          o.position.y > -7.24 &&
          Math.abs(o.position.z - camera.position.z) < 80;
      });
      lamps.forEach(({ group, gem }, i) => {
        group.visible = !k.memories[i];
        gem.position.y = 1.6 + 0.18 * Math.sin(3 * t);
        gem.rotation.y = t;
      });
      thread.visible = k.copy >= 0 && k.victim >= 0;
      if (thread.visible) {
        const victim = w.party[k.victim],
          mage = w.foes[2];
        thread.material.color.set(palette[k.echo]).multiplyScalar(3.7);
        for (let i = 0; i < thread.count; i++) {
          const q = (i / thread.count + t * 0.93) % 1,
            a = t * 8 + i * 0.53,
            r = 0.55 * Math.sin(Math.PI * q),
            size = 0.038 + 0.06 * q;
          transform
            .makeScale(size, size * 1.71, size)
            .setPosition(
              victim.x + (mage.x - victim.x) * q + r * Math.sin(a),
              1.34 + 1.34 * q + Math.sin(q * Math.PI) * 1.7 + r * Math.cos(a),
              victim.z + (mage.z - victim.z) * q + r * Math.sin(a * 0.7),
            );
          thread.setMatrixAt(i, transform);
        }
        thread.instanceMatrix.needsUpdate = true;
      }
      const band = Math.round((entry - camera.position.z) / 17) * 17;
      for (let j = 0; j < drifting.count; j++) {
        const a = t * 0.48 + j * 2.17,
          q = (t * 0.076 + j * 0.618) % 1;
        const size =
          0.03 * Math.sin(q * Math.PI) * (0.67 + 0.32 * Math.cos(t * 2 + j));
        transform
          .makeScale(size, size * 1.8, size)
          .setPosition(
            21 * Math.sin(j * 31.7) + Math.cos(a) * 1.4,
            10 * q,
            entry - band - 15 - 31 * Math.sin(j * 57.2) + Math.sin(a),
          );
        drifting.setMatrixAt(j, transform);
      }
      drifting.instanceMatrix.needsUpdate = true;
      dawn.visible = ending && k.scene === 5;
      if (dawn.visible)
        dawn.material.uniforms.power.value = Math.max(
          0,
          (11 - w.cinematic) * 0.235,
        );
      const elapsed = ending
        ? scripts[k.scene].length * beatLength - w.cinematic
        : 0;
      boat.visible = ending;
      boat.position.set(
        0,
        -2.03 + 0.045 * Math.sin(elapsed * 2),
        entry - 276 - elapsed * 0.92,
      );
      wake.value = ending ? boat.position.z : 0;
      guideActor.root.visible = ending || gap(guide, camera.position) < 26;
      if (guideActor.root.visible)
        guideActor.animate(
          {
            ...w.party[0],
            x: ending ? 0 : guide.x,
            y: ending ? boat.position.y + 0.11 : 0,
            z: ending ? boat.position.z : guide.z,
            hp: 1,
            cast: 0,
            hit: 0,
            moving: false,
            yaw: Math.PI,
          },
          t,
          dt,
        );
      souls.forEach((o, i) => {
        o.visible = ending && k.memories[i];
        o.position.set(
          Math.cos(t + i * 2) * 1.57,
          0.24 + Math.sin(t * 1.47 + i),
          boat.position.z + 1.83 * Math.sin(t + i * 2),
        );
      });
      echo.visible = !!k.hunt;
      if (k.hunt) {
        echo.position.set(k.hunt.x, 0.086, k.hunt.z);
        echo.scale.setScalar(0.4 + ((t * 1.68) % 1.2));
      }
      eye.visible = !!k.gaze;
      eye.position.set(w.foes[1].x, 0.093, w.foes[1].z);
      eye.rotation.set(-Math.PI / 2, Math.PI / 2 - k.angle, 0, "YXZ");
      const b = w.foes[3];
      flame.visible =
        k.act === 3 && k.active && k.beat % 2 === 1 && b.cast > 0.05;
      if (flame.visible) {
        const sn = Math.sin(b.yaw),
          cs = Math.cos(b.yaw);
        const h = b.y - 3.6 + 2.85,
          len = 1 + 14 * Math.min(1, (1.1 - b.cast) * 1.45);
        delta.set(-sn * len, h, cs * len);
        flame.position.set(
          b.x + sn * (5 + len / 2),
          h / 2,
          b.z - cs * (5 + len / 2),
        );
        flame.scale.set(1, delta.length(), 1);
        flame.quaternion.setFromUnitVectors(axis, delta.normalize());
      }
    },
  };
}

export function direct(
  camera: T.PerspectiveCamera,
  w: Expedition3D,
  remaining: number,
) {
  const k = w.kingdom!,
    s = k.scene;
  const elapsed = scripts[s].length * beatLength - remaining;
  const shot = Math.min(
      scripts[s].length - 1,
      Math.floor(elapsed / beatLength),
    ),
    u = elapsed / beatLength - shot;
  const ease = u * u * (3 - 2 * u);
  const aim = (
    x: number,
    y: number,
    d: number,
    tx: number,
    ty: number,
    td: number,
  ) => {
    camera.position.set(x, y + 3.6, entry - d);
    camera.lookAt(tx, ty + 3.6, entry - td);
  };
  if (!s) {
    if (!shot) aim(-11 + ease * 16, 18 - ease * 8, 1 + ease * 19, 0, 6, 53);
    else if (shot === 1)
      aim(-5 + ease * 2, 2.17, 4 + ease * 1.25, -2.3, 1.51, 9);
    else aim(-1.36 + ease, 1.82, 5.92 + ease * 0.57, -2.3, 1.81, 9);
  } else if (s < 5) {
    const d = stages[s - 1],
      dragon = s === 4;
    const dist = dragon ? 17.5 : 10,
      zoom = dragon ? 10 : 4;
    if (!shot)
      aim(
        -dist * 0.36 + u * dist * 0.61,
        dragon ? 6.3 - ease * 3 : s === 3 ? 6.7 - ease * 5.4 : 1.15,
        d - dist + ease * 1.33,
        0,
        dragon ? 4.1 : 2.4,
        d,
      );
    else
      aim(
        zoom * (0.47 - ease * 0.78),
        dragon ? 4.85 : 3.14,
        d - zoom + u * 0.54,
        0,
        dragon ? 4.47 : 3.29,
        d + (dragon ? -4 : 0),
      );
  } else {
    const d = 276 + elapsed * 0.92;
    if (shot === 0) aim(-4 + ease * 3, 3.45 - ease * 2, d - 8, 0, -0.55, d);
    else if (shot === 1) aim(-1.6 + ease * 2, 0.46, d - 4.6, 0, -0.16, d);
    else if (shot === 2)
      aim(-2 + u * 4, 0.36 + ease * 2, d - 5 - u * 4, 0, -0.21, d);
    else
      aim(2 + ease * 2, 2.36 + ease * 9, d - 9 - ease * 11, 0, 0, d + 4 * ease);
  }
}
