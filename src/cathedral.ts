import * as T from "three";
import { stonework, inlay } from "./starvault";
import { halo } from "./citadel";
import { randomStream, type Expedition3D, type Point } from "./game";
import { tones, numerals } from "./vault";
import {
  footprints,
  mirrors,
  locks,
  pass,
  treasure,
  springs,
  lamps,
  screens,
  aligned,
  focusing,
} from "./depths";

const tau = Math.PI * 2,
  gold = 0xc0904a,
  iron = 0x25313b,
  slate = 0x535762,
  pearl = 0xffce76,
  foam = 0x5cffe0;
const additive = {
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
};
const vertex = `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const finish = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function cathedral(scene: T.Scene, maps: T.ShaderMaterial) {
  const root = new T.Group(),
    clock = { value: 0 },
    rng = randomStream(533);
  root.position.y = 3.6;
  scene.add(root);
  const { place, build } = stonework(root, maps, clock);
  const glow = (c: number, scale = 2) =>
    new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(scale) });
  const light = (
    x: number,
    y: number,
    z: number,
    c: number,
    size: number,
    power = 0.81,
  ) => {
    const h = halo(c, size, power);
    h.position.set(x, y, z);
    root.add(h);
    return h;
  };
  const flare = (x: number, y: number, z: number, c: number, size: number) => {
    place("gem", c, x, y, z, size * 0.33, size, size * 0.33, 0, 0, 0, true);
  };
  function pillar(x: number, z: number, h: number, r: number) {
    place("shaft", iron, x, h / 2 - 1, z, r, h + 2, r);
    for (const off of [0, 0.65, h - 0.62, h]) {
      place(
        "shaft",
        off === 0 || off === h ? slate : gold,
        x,
        off,
        z,
        r * 1.38,
        0.45,
        r * 1.38,
      );
    }
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6;
      place(
        "shaft",
        slate,
        x + Math.cos(a) * r,
        h * 0.5,
        z + Math.sin(a) * r,
        r * 0.29,
        h - 0.6,
        r * 0.29,
      );
    }
    place("spire", iron, x, h + 3, z, r * 1.4, 6.2, r * 1.4);
    flare(x, h + 6, z, foam, 0.57);
  }
  function arch(z: number, width: number, height: number) {
    for (const s of [-1, 1]) {
      pillar(s * width, z, height, 0.74);
      for (const layer of [0, 0.6]) {
        for (let j = 0; j < 9; j++) {
          const a = j / 9,
            b = (j + 1) / 9;
          const curve = (p: number) => [
            s * (width - layer) * (1 - p * p),
            height + 7 * p - layer * 1.5,
          ];
          const [x, y] = curve(a),
            [xx, yy] = curve(b),
            angle = Math.atan2(x - xx, yy - y);
          place(
            "tile",
            layer ? gold : slate,
            (x + xx) / 2,
            (y + yy) / 2,
            z,
            layer ? 0.22 : 1,
            Math.hypot(x - xx, y - yy) + 0.11,
            layer ? 0.71 : 1.15,
            angle,
          );
        }
      }
      const x = width * s;
      for (const k of [-1, 1]) {
        place("spire", gold, x, 1.64, z + 1.19 * k, 0.6, 1.25, 0.6, Math.PI);
        flare(x, 2.63, z + 1.19 * k, pearl, 0.68);
      }
      for (let j = 1; j < 5; j++) {
        const u = j / 5,
          length = 2 + 2 * rng(),
          top = height + 7 * Math.sqrt(1 - u) - 1;
        place("shaft", gold, x * u, top - length / 2, z, 0.026, length, 0.026);
        flare(x * u, top - length, z, j % 2 ? pearl : foam, 0.38);
      }
    }
    for (let i = 0; i < 3; i++) {
      const r = 1.12 + i * 0.55;
      place(
        "ring",
        i === 1 ? pearl : gold,
        0,
        height + 1,
        z,
        r,
        r,
        0.71,
        0,
        0,
        0,
        i === 1,
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      place(
        "gem",
        gold,
        Math.cos(a) * 1.61,
        height + 1 + Math.sin(a) * 1.61,
        z,
        0.2,
        0.95,
        0.2,
        a - Math.PI / 2,
      );
    }
    flare(0, height + 1, z, pearl, 1.02);
  }
  for (const [x, z, w, h] of footprints) {
    place("tile", 0x455358, x, -1.26, z, w, 2.5, h);
    for (let i = 0; i < w; i += 2)
      for (let j = 0; j < h; j += 2)
        place(
          "tile",
          rng() < 0.4 ? 0x54616a : 0x4b5862,
          x + i - w / 2 + 1,
          -0.2,
          z + j - h / 2 + 1,
          1.991,
          0.4,
          1.991,
        );
    for (const side of [-1, 1]) {
      place("tile", gold, x + side * (w / 2 - 0.35), 0.006, z, 0.075, 0.012, h);
      for (let j = 0; j < h; j += 2) {
        if (w > 18 && j % 6 === 0)
          flare(
            x + side * (w / 2 - 0.24),
            0.22,
            z - h / 2 + j + 0.6,
            foam,
            0.23,
          );
        place(
          "tile",
          iron,
          x + side * (w / 2 - 0.12),
          -0.33,
          z - h / 2 + j + 1,
          0.27,
          0.71,
          1.98,
        );
      }
    }
  }
  for (const [z, width, height] of [
    [-268, 14.7, 9],
    [-282, 14.7, 11],
    [-290, 5.5, 6.6],
    [-298, 16.8, 10],
    [-318, 16.8, 10],
    [-325, 5.5, 7],
    [-345, 6.3, 8],
    [-366, 5.5, 7],
    [-375, 18.9, 10],
    [-396, 18.9, 13],
  ])
    arch(z, width, height);
  // Sunk colonnades, leaning basalt and the luminous branches of sea fans.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 27; j++) {
      const z = -254 - j * 6;
      pillar(s * (36 + 7 * rng()), z, 8 + 27 * rng(), 1.68);
      if (Math.abs(z + 308) < 6 || Math.abs(z + 334) < 6) continue;
      const x = s * (19 + 6 * rng());
      for (let k = 0; k < 8; k++) {
        place(
          "rock",
          0x3d4950,
          x + s * rng() * 6,
          rng() * 2 - 1,
          z + rng() * 5,
          2 + rng(),
          rng() * 7 + 1,
          rng() * 3 + 1,
          rng() * 0.43 - 0.2,
          j,
        );
      }
      for (let k = 0; k < 9; k++) {
        const a = (rng() - 0.5) * 1.44,
          h = 3 + rng() * 6;
        place(
          "spire",
          j % 3 === 0 ? gold : 0x2e8c89,
          x - Math.sin(a) * h * 0.5,
          Math.cos(a) * h * 0.5,
          z,
          0.22,
          h,
          0.22,
          a,
        );
        flare(
          x - Math.sin(a) * h,
          Math.cos(a) * h,
          z,
          j % 3 === 0 ? pearl : foam,
          0.19,
        );
      }
    }
  }
  // The far end is a broken stained glass rose behind the boss.
  for (let j = 0; j < 24; j++) {
    const a = (j * tau) / 24;
    const x = Math.sin(a),
      y = Math.cos(a);
    place(
      "gem",
      j % 2 ? gold : 0xb03459,
      8 * x,
      8 + 8 * y,
      -404,
      1.37,
      j % 2 ? 7 : 5.34,
      1,
      -a,
      0,
      0,
      !(j % 2),
    );
    place(
      "ring",
      pearl,
      x * 6,
      8 + y * 6,
      -403.5,
      0.69,
      2.95,
      1,
      -a,
      0,
      0,
      true,
    );
  }
  for (const r of [4.2, 4.5, 9, 10, 12])
    place("ring", gold, 0, 8, -403, r, r, 1);
  const water = new T.Mesh(
    new T.PlaneGeometry(180, 215),
    new T.ShaderMaterial({
      uniforms: { clock },
      vertexShader: vertex,
      fragmentShader:
        `varying vec2 st; uniform float clock; void main(){
    vec2 p=st*vec2(180.,215.);
    float w=sin(p.x*.84+clock)+sin(p.y*1.6-clock)+.27*sin(p.x*3.+p.y*4.-clock*1.2);
    float glint=exp(-abs(w)*9.);
    vec3 c=vec3(.013,.082,.109)+vec3(.052,.32,.32)*(.25*w+.52)+glint*vec3(.1,.67,.61);
    gl_FragColor=vec4(c,1.);` + finish,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -1.44, -330);
  root.add(water);
  const fallMat = new T.ShaderMaterial({
    uniforms: { clock },
    side: T.DoubleSide,
    vertexShader: vertex,
    fragmentShader:
      `varying vec2 st; uniform float clock; void main(){
    float u=st.x+.003*sin(13.*st.y+clock*2.);
    float v=st.y+clock*.41;
    float strand=sin(79.*u)+.77*sin(146.*u+v*2.)+.39*cos(447.*u-v*14.);
    float foam=pow(1.-st.y,8.)+pow(max(.0,sin(487.*u+v*8.)),10.)*.4;
    vec3 c=mix(vec3(.016,.096,.14),vec3(.14,.64,.64),.28+.16*strand+.09*sin(37.*v+strand));
    gl_FragColor=vec4(c+vec3(.4,.84,.74)*foam,1.);` + finish,
  });
  for (const [x, z] of [
    ...screens.map((s) => [s.x, s.z]),
    [14, -274],
    [-14, -274],
    [16, -308],
    [-13, -334],
    [-13, -356],
    [13, -356],
    [18, -386],
    [-18, -386],
  ]) {
    const curtain = new T.Mesh(new T.PlaneGeometry(7, 17), fallMat);
    curtain.rotation.y = Math.PI / 2;
    curtain.position.set(x, 7.6, z);
    root.add(curtain);
    light(x * 0.974, 0.42, z, foam, 6, 0.67);
    for (const k of [-1, 1])
      pillar(x + Math.sign(x) * 0.9, z + 3.92 * k, 14, 0.69);
    place("tile", iron, x, 15, z, 2, 1.2, 10);
    if (screens.some((c) => c.x === x && c.z === z))
      for (let j = -1; j <= 1; j++)
        flare(
          x - Math.sign(x) * 0.18,
          1.83 - Math.abs(j) * 0.3,
          z + 0.58 * j,
          pearl,
          j ? 0.21 : 0.46,
        );
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(118, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
      fragmentShader:
        `varying vec3 ray;void main(){
    vec3 v=normalize(ray);
    float d=distance(v,normalize(vec3(.24,.32,-1.)));
    float cloud=.5+.5*sin(36.*v.y+4.*sin(v.x*14.+v.z*7.)+1.25*sin(v.y*55.+18.*v.z));
    vec3 c=mix(vec3(.075,.25,.31),vec3(.003,.014,.036),smoothstep(.0,.49,v.y));
    c+=vec3(.045,.24,.18)*cloud*pow(max(.0,1.-abs(v.y-.28)),8.);
    c+=vec3(.42,.93,.8)*(.15/(d+.073)+1.81*(1.-smoothstep(.106,.109,d)));
    gl_FragColor=vec4(c,1.);` + finish,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -20;
  root.add(sky);
  const gateMat = new T.ShaderMaterial({
    ...additive,
    uniforms: { clock },
    vertexShader: vertex,
    fragmentShader:
      `varying vec2 st;uniform float clock;void main(){
   vec2 v=st-.5;float r=length(v);
   float spoke=pow(abs(cos(atan(v.y,v.x)*6.+clock*.25)),18.);
   float edge=min(abs(r-.37),abs(r-.32-.04*spoke));
   float band=pow(abs(sin(st.x*37.7)),15.);
   float a=.3+1.72*exp(-abs(edge)*190.)+band*.29+.46*exp(-9.*st.y);
   gl_FragColor=vec4(vec3(.16,.91,.72)*a,1.-smoothstep(.61,1.,st.y));` + finish,
  });
  const gates = locks.map((z) => {
    const m = new T.Mesh(new T.PlaneGeometry(8, 8), gateMat);
    m.position.set(0, 4, z);
    root.add(m);
    return m;
  });
  const pearlCore = new T.Mesh(
    new T.IcosahedronGeometry(0.83, 3),
    glow(0xa7ffe8),
  );
  pearlCore.position.set(0, 2.65, -274);
  pearlCore.add(halo(foam, 7, 1.24));
  root.add(pearlCore);
  for (const r of [1.22, 1.34, 1.75])
    place("ring", gold, 0, 2.65, -274, r, r, 1, 0, r * 3, 0.4);
  const text = tones.map((tone, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.textAlign = "center";
    ctx.font = "bold 72px Georgia";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#" + tone.toString(16);
    ctx.fillText(numerals[i], 64, 89);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  });
  function plinth(p: Point, i: number, mirror = false) {
    const { x, z } = p,
      c = tones[i];
    place("shaft", iron, x, 0.21, z, 0.72, 0.4, 0.72);
    place("shaft", gold, x, 0.43, z, 0.78, 0.08, 0.78);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8;
      place(
        "spire",
        gold,
        x + Math.cos(a) * 0.49,
        0.58,
        z + Math.sin(a) * 0.49,
        0.103,
        0.59,
        0.103,
      );
    }
    const rune = inlay(mirror ? 2.18 : 1.61, c);
    rune.position.set(x, 0.034, z);
    root.add(rune);
    const label = new T.Mesh(
      new T.PlaneGeometry(1.62, 1.62),
      new T.MeshBasicMaterial({
        map: text[i],
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    label.position.set(x, mirror ? 3.13 : 2.48, z);
    root.add(label);
    return { label, rune };
  }
  const lenses = mirrors.map((p, i) => {
    const base = plinth(p, i, true);
    const dial = new T.Group();
    dial.position.set(p.x, 1.56, p.z);
    root.add(dial);
    const rim = new T.Mesh(
      new T.TorusGeometry(0.85, 0.081, 7, 35),
      new T.MeshStandardMaterial({
        color: gold,
        metalness: 0.57,
        roughness: 0.25,
      }),
    );
    const disk = new T.Mesh(
      new T.CircleGeometry(0.8, 34),
      new T.MeshStandardMaterial({
        color: tones[i],
        emissive: tones[i],
        emissiveIntensity: 0.46,
        metalness: 0.73,
        roughness: 0.19,
        side: T.DoubleSide,
      }),
    );
    dial.add(rim, disk, halo(tones[i], 3, 0.86));
    const ray = new T.Mesh(
      new T.CylinderGeometry(0.038, 0.047, 1, 6),
      glow(tones[i], 3),
    );
    ray.add(
      new T.Mesh(
        new T.CylinderGeometry(0.18, 0.21, 1, 6),
        new T.MeshBasicMaterial({
          ...additive,
          color: tones[i],
          opacity: 0.18,
        }),
      ),
    );
    root.add(ray);
    return { ...base, dial, ray };
  });
  const fires = springs.map((p, i) => {
    const gem = new T.Mesh(new T.OctahedronGeometry(0.29), glow(tones[i], 3));
    gem.scale.y = 2;
    gem.add(halo(tones[i], 2, 0.85));
    root.add(gem);
    return { gem, a: plinth(p, i), b: plinth(lamps[i], i) };
  });
  const hoards = treasure.map(({ x, z }, i) => {
    const group = new T.Group();
    group.position.set(x, 0, z);
    place("shaft", gold, x, 0.42, z, 1, 0.84, 1);
    const jewel = new T.Mesh(
      new T.IcosahedronGeometry(0.53, i === 0 ? 2 : 0),
      glow(i ? 0xbd67ff : 0xffd683, 2),
    );
    jewel.add(halo(i ? 0xdd63ff : pearl, 5, 1));
    group.add(jewel);
    root.add(group);
    return group;
  });
  build();
  const spray = new T.BufferGeometry(),
    coords = new Float32Array(1400 * 3);
  for (let j = 0; j < coords.length; j += 3) {
    coords[j] = (rng() - 0.5) * 52;
    coords[j + 1] = rng() * 14;
    coords[j + 2] = -255 - rng() * 150;
  }
  spray.setAttribute("position", new T.BufferAttribute(coords, 3));
  const dust = new T.Points(
    spray,
    new T.PointsMaterial({
      color: 0x9cffdb,
      size: 0.054,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    }),
  );
  root.add(dust);
  const up = new T.Vector3(0, 1, 0),
    diagonal = new T.Vector3();
  const chunks = root.children.filter((o) => o instanceof T.InstancedMesh);
  chunks.forEach((o) => o.computeBoundingSphere());
  return {
    root,
    dispose() {
      text.forEach((tex) => tex.dispose());
      spray.dispose();
      dust.material.dispose();
    },
    update(t: number, w: Expedition3D, camera: T.Camera) {
      const d = w.tide;
      clock.value = t;
      dust.position.x = 1.2 * Math.sin(t * 0.34);
      dust.position.y = Math.sin(t * 0.82);
      for (const m of chunks) {
        const b = m.boundingSphere!;
        m.visible = Math.abs(b.center.z - camera.position.z) < 52 + b.radius;
      }
      gates.forEach(
        (g, i) =>
          (g.visible =
            !pass(d, i) && Math.abs(camera.position.z - g.position.z) < 46),
      );
      pearlCore.position.y = 2.65 + 0.1 * Math.cos(t * 1.6);
      lenses.forEach(({ label, rune, dial, ray }, i) => {
        const active = Math.abs(dial.position.z - camera.position.z) < 34;
        dial.visible = ray.visible = rune.visible = active;
        label.visible = active && !aligned(d) && !focusing(w, i);
        if (!active) return;
        label.quaternion.copy(camera.quaternion);
        rune.material.uniforms.intensity.value = d.turns[i] ? 0.77 : 1.68;
        const angle =
          Math.atan2(-dial.position.x, -274 - dial.position.z) +
          (d.turns[i] * Math.PI) / 2;
        dial.rotation.y = angle;
        diagonal.set(
          Math.sin(angle) * 9.22,
          d.turns[i] ? 0.3 : pearlCore.position.y - 1.56,
          Math.cos(angle) * 9.22,
        );
        ray.position.copy(dial.position).addScaledVector(diagonal, 0.5);
        ray.scale.y = diagonal.length();
        ray.quaternion.setFromUnitVectors(up, diagonal.normalize());
      });
      fires.forEach(({ a, b, gem }, i) => {
        const state = d.flames[i],
          p = w.party[i];
        const show = camera.position.z < -300 && camera.position.z > -386;
        a.label.visible = show && !state;
        b.label.visible = show && state === 1;
        a.rune.visible = b.rune.visible = gem.visible = show;
        if (!show) return;
        for (const q of [a, b]) q.label.quaternion.copy(camera.quaternion);
        a.rune.material.uniforms.intensity.value = state ? 0.31 : 1.31;
        b.rune.material.uniforms.intensity.value = state ? 1.65 : 0.55;
        const at = state === 1 ? p : state === 2 ? lamps[i] : springs[i];
        gem.position.set(
          at.x,
          (state === 1 ? 2.57 : 1.29) + Math.sin(2 * t + i) * 0.13,
          at.z,
        );
        gem.rotation.y = t;
      });
      hoards.forEach((h, i) => {
        h.visible = !d.taken[i];
        h.children[0].position.y = 1.94 + Math.sin(t * 2) * 0.23;
        h.rotation.y = t;
      });
    },
  };
}
