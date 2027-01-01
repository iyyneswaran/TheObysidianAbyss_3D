import * as T from "three";
import type { Walker } from "./game";
import { figure } from "./actors";
import { burnished } from "./foundry";
import { halo } from "./citadel";
import { trail } from "./sorcery";

const tau = Math.PI * 2;
// A floating astrolabe whose rotating rings open around its eye before a volley.
export function oracle() {
  const root = new T.Group(),
    iris = new T.Group(),
    clock = { value: 0 };
  root.add(iris);
  const brass = burnished({
      color: 0xbe915e,
      metalness: 0.84,
      roughness: 0.24,
      emissive: 0x261220,
    }),
    gleam = new T.MeshBasicMaterial({ color: new T.Color(0.21, 1.27, 3.1) }),
    shell = burnished({
      color: 0x273e62,
      emissive: 0x071327,
      metalness: 0.72,
      roughness: 0.27,
    });
  const core = new T.Mesh(new T.IcosahedronGeometry(1.11, 2), shell);
  iris.add(core, halo(0x388fff, 6, 0.81));
  const focus = { value: 0 };
  const pupil = new T.Mesh(
    new T.SphereGeometry(0.493, 36, 20),
    new T.ShaderMaterial({
      uniforms: { focus, clock },
      vertexShader: `varying vec3 socket;void main(){socket=normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 socket;uniform float focus,clock;
      void main(){
        vec2 p=socket.xy;
        float r=length(p);
        float a=atan(p.y,p.x);
        float fibers=.62+.23*sin(87.*a+9.*r)+.16*cos(154.*a-13.*r)+.09*sin(43.*a+clock);
        float iris=1.-smoothstep(.63,.85,r);
        float pupil=smoothstep(.095,.18,length(p*vec2(1.45, .33+focus*.23)));
        vec3 azure=mix(vec3(.052,.157,.33),vec3(.28,1.51,2.37),fibers*iris);
        vec3 eye=azure*(.087+pupil)*(.75+focus*.88);
        eye+=.93*exp(-abs(r-.661)*41.)*vec3(.21,.45,.92);
        eye+=vec3(1.,.92,.74)*smoothstep(.918,.986,dot(normalize(socket),normalize(vec3(.41,.46,-1.))));
        gl_FragColor=vec4(eye,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  pupil.position.z = -1.006;
  pupil.scale.y = 0.78;
  iris.add(pupil);
  for (let j = 0; j < 2; j++) {
    const rim = new T.Mesh(
      new T.TorusGeometry(0.49 + 0.061 * j, 0.022 + 0.013 * j, 8, 48),
      brass,
    );
    rim.position.z = -1.11 + 0.072 * j;
    iris.add(rim);
  }
  const rings = Array.from({ length: 3 }, (_, i) => {
    const ring = new T.Mesh(
      new T.TorusGeometry(1.31 + i * 0.235, 0.043, 7, 46),
      i === 1 ? gleam : brass,
    );
    iris.add(ring);
    return ring;
  });
  const feather = new T.InstancedMesh(new T.OctahedronGeometry(), shell, 24);
  const edge = new T.InstancedMesh(new T.OctahedronGeometry(), gleam, 24);
  const matrix = new T.Matrix4();
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24,
      r = 1.79,
      h = i % 3 ? 0.62 : 1.21;
    feather.setMatrixAt(
      i,
      matrix
        .makeRotationZ(-a)
        .scale(new T.Vector3(0.207, h, 0.31))
        .setPosition(r * Math.sin(a), r * Math.cos(a), 0),
    );
    edge.setMatrixAt(
      i,
      matrix
        .makeRotationZ(-a)
        .scale(new T.Vector3(0.074, h * 0.61, 0.089))
        .setPosition(r * Math.sin(a), r * Math.cos(a), -0.26),
    );
  }
  const crown = new T.Group();
  crown.add(feather, edge);
  iris.add(crown);
  const stars = trail(new T.Color(0x84ffff), clock, true);
  stars.scale.setScalar(6);
  stars.position.y = -1.98;
  iris.add(stars);
  const dest = new T.Vector3();
  return {
    root,
    animate(p: Walker, t: number, dt: number) {
      root.visible = !!p.hp;
      clock.value = t;
      root.position.lerp(
        dest.set(p.x, p.y, p.z),
        root.position.z === 0 ? 1 : 1 - Math.exp(-dt * 16),
      );
      root.rotation.y = -p.yaw;
      iris.position.y = 2.96 + 0.23 * Math.sin(t * 2) + p.cast * 0.71;
      crown.rotation.z = t * 0.27;
      crown.scale.setScalar(1 + p.cast * 0.41);
      focus.value = T.MathUtils.damp(focus.value, p.cast, 12, dt);
      pupil.scale.y =
        0.824 +
        0.21 * focus.value -
        0.36 * Math.pow(Math.max(0, Math.sin(1.68 * t)), 56);
      rings.forEach((r, i) =>
        r.rotation.set(
          (i - 1) * (0.52 + Math.cos(t) * 0.22),
          i * t * 0.45 + 0.13,
          t * 0.18,
        ),
      );
      shell.emissive.setRGB(0.036 + p.hit * 2, 0.071, 0.127 + p.cast);
    },
  };
}
export function ironbound(model: T.Object3D, royal: boolean) {
  const base = figure(model, "guard");
  base.root.scale.setScalar(royal ? 2.02 : 1.43);
  const ring = new T.Group(),
    fire = new T.Color(royal ? 0xff5411 : 0x5fffb8);
  const hot = new T.MeshBasicMaterial({
    color: fire.clone().multiplyScalar(3.6),
  });
  const iron = burnished({
    color: 0x6e5240,
    metalness: 0.67,
    roughness: 0.25,
  });
  const band = new T.Mesh(
    new T.TorusGeometry(royal ? 0.94 : 0.59, 0.041, 6, 34),
    hot,
  );
  ring.add(band);
  const points = new T.InstancedMesh(new T.OctahedronGeometry(), iron, 16);
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16,
      r = royal ? 0.96 : 0.59;
    points.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationZ(-a)
        .scale(new T.Vector3(0.106, i % 2 ? 0.29 : 0.51, 0.134))
        .setPosition(r * Math.sin(a), r * Math.cos(a), 0),
    );
  }
  ring.add(points);
  ring.position.set(0, 1.64, 0.31);
  const clock = { value: 0 };
  const plume = trail(fire, clock, true);
  plume.position.y = 1.31;
  plume.scale.setScalar(royal ? 3.11 : 1.66);
  const glow = halo(fire.getHex(), royal ? 7 : 3, 0.81);
  glow.position.set(0, 1.54, 0.12);
  base.root.add(ring, glow, plume);
  return {
    root: base.root,
    animate(p: Walker, t: number, dt: number, ward: boolean) {
      base.animate(p, t, dt, ward);
      clock.value = t;
      ring.rotation.z = t * 0.35 + p.cast * 0.72;
      ring.scale.setScalar(1 + 0.13 * p.cast);
      glow.material.uniforms.power.value = 0.73 + p.cast * 2;
    },
  };
}
