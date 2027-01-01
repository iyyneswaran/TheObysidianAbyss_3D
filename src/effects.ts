import { entry } from "./kingdom";
import { burst, turbulence, trail } from "./sorcery";
import { noise } from "./surfaces";
import * as T from "three";
import { halo } from "./citadel";
import { palette } from "./actors";
import { elevation, obstacles, type Expedition3D } from "./game";
import type { debris } from "./debris";

export function enchant(scene: T.Scene) {
  let active = true;
  let shards: Awaited<ReturnType<typeof debris>> | undefined;
  import("./debris")
    .then((m) => m.debris(scene))
    .then((d) => {
      if (active) shards = d;
      else d.dispose();
    })
    .catch((e) => console.warn("Debris unavailable", e));
  const clock = { value: 0 },
    field = turbulence();
  const crystals = obstacles.map(({ x, z }, i) => {
    const color = [0xff8e26, 0x56ceff, 0x84ffdb][Math.min(i, 2)];
    const root = new T.Group();
    const core = new T.Group();
    const tint = new T.Color(color);
    const dark = new T.ShaderMaterial({
      uniforms: { tint: { value: tint }, clock },
      vertexShader: `varying vec3 pt;void main(){pt=position;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:
        noise +
        `
      uniform vec3 tint;uniform float clock;
      varying vec3 pt;
      void main(){
        float seam=abs(rock(pt*5.+clock*.09)+.28*rock(pt*17.)-.62);
        vec3 n=normalize(cross(dFdx(pt),dFdy(pt)));
        float top=.5+.5*n.y;
        vec3 c=vec3(.014,.017,.027)+vec3(.18,.098,.043)*pow(top,3.);
        c+=tint*(.05+1.74*exp(-seam*71.))*top;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    const teeth = new T.InstancedMesh(new T.OctahedronGeometry(1), dark, 9);
    const matrix = new T.Matrix4();
    for (let j = 0; j < 9; j++) {
      const a = (j * Math.PI * 2) / 9,
        extent = 0.51 + 0.14 * Math.sin(j * 7),
        v = j % 2 ? 1 : -1;
      teeth.setMatrixAt(
        j,
        matrix
          .makeRotationFromEuler(new T.Euler(v * 0.23, a, 0, "YXZ"))
          .scale(new T.Vector3(0.188, extent, 0.175))
          .setPosition(0.403 * Math.sin(a), v * 0.381, 0.403 * Math.cos(a)),
      );
    }
    const gem = new T.Mesh(
      new T.IcosahedronGeometry(0.25, 1),
      new T.MeshBasicMaterial({
        color: tint.clone().multiplyScalar(2.87).addScalar(0.26),
      }),
    );
    gem.scale.y = 1.94;
    const band = new T.Mesh(
      new T.TorusGeometry(0.49, 0.032, 5, 24),
      new T.MeshStandardMaterial({
        color: 0xd8974d,
        metalness: 0.56,
        roughness: 0.31,
      }),
    );
    band.rotation.x = Math.PI / 2;
    const glints = trail(tint, clock, true);
    glints.scale.setScalar(2.56);
    glints.position.y = -0.54;
    core.add(teeth, gem, band, glints);
    core.scale.setScalar(i < 2 ? 1.52 : 0.88);
    root.add(core, halo(color, i < 2 ? 4.86 : 2.36, 0.62));
    if (i < 2) {
      const ring = new T.Mesh(
        new T.TorusGeometry(1.38, 0.015, 6, 72),
        new T.MeshBasicMaterial({
          color: new T.Color(color).multiplyScalar(1.8),
        }),
      );
      root.add(ring);
      const studs = new T.InstancedMesh(
        new T.OctahedronGeometry(0.063),
        ring.material,
        14,
      );
      for (let j = 0; j < 14; j++) {
        const a = (j * Math.PI) / 7;
        studs.setMatrixAt(
          j,
          matrix
            .makeRotationZ(a - Math.PI / 2)
            .scale(new T.Vector3(1, j % 2 ? 1.61 : 3.4, 1))
            .setPosition(1.38 * Math.cos(a), 1.38 * Math.sin(a), 0),
        );
      }
      ring.add(studs);
      const ray = new T.Mesh(
        new T.CylinderGeometry(0.025, 0.32, 20, 16, 1, true),
        new T.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.11,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      ray.position.y = 10;
      root.add(ray);
    }
    root.position.set(x, i < 2 ? 1.86 : 1.02, z);
    scene.add(root);
    return { root, core };
  });
  const pool = Array.from({ length: 20 }, () => {
    const fx = burst(field);
    scene.add(fx.root);
    return fx;
  });
  let lastFracture = 0,
    last = 0,
    between = 0;
  return {
    update(w: Expedition3D, t: number, dt: number, reduced: boolean) {
      crystals.forEach(({ root, core }, i) => {
        if (root.visible && !w.props[i] && last > 0)
          shards?.burst(obstacles[i]);
        root.visible = w.zone === "citadel" && !!w.props[i];
        root.rotation.y =
          Math.sin(t * 0.71 + i) * 0.5 + (i === 0 ? 0.72 : -0.72);
        core.rotation.y = t * 0.86;
        core.position.y = 0.11 * Math.sin(t * 2 + i);
      });
      if (w.time < last || !(w.living || w.kingdom)) lastFracture = 0;
      for (const e of w.effects) {
        if (e.id <= lastFracture) continue;
        if (e.kind === "fracture") shards?.burst(e);
        else if (w.kingdom && e.age < 0.18) {
          shards?.gust(
            e,
            e.kind === "ultimate" ? 6.8 : e.kind === "nova" ? 4.1 : 1.24,
          );
          if (e.kind === "impact") shards?.burst(e, 4, e.height);
          else if (
            e.kind === "ultimate" ||
            (e.kind === "nova" && e.color === "earth")
          )
            shards?.burst(e, 9, 0.27);
        }
        lastFracture = e.id;
      }
      between = last === w.time ? Math.min(0.05, between + dt) : 0;
      last = w.time;
      clock.value = t;
      shards?.step(
        dt,
        !!w.kingdom,
        !!w.kingdom && w.party.some((p) => p.z > entry - 95),
      );
      pool.forEach((fx, i) => {
        const e = w.effects[w.effects.length - 1 - i];
        fx.root.visible = !!e;
        if (!e) return;
        const hit = e.kind === "hit" || e.kind === "impact",
          ult = e.kind === "ultimate";
        fx.root.position.set(
          e.x,
          elevation(e.z) + (e.height ?? (hit ? 1.34 : 0.104)),
          e.z,
        );
        fx.show(
          palette[e.color],
          e.color,
          e.id,
          Math.min(1, (e.age + between) / 0.85),
          e.radius,
          hit,
          ult,
          reduced,
        );
      });
    },
    dispose() {
      active = false;
      field.dispose();
      shards?.dispose();
    },
  };
}
