import * as T from "three";
import { forge } from "./legacy";
import { halo } from "./citadel";
import { inlay, type stonework } from "./starvault";

// Only the embers, the corona and the sigil need their own draws. The metal,
// anvil and furnace join the courtyard's existing stone and light batches.
export function sunforge(
  parent: T.Group,
  place: ReturnType<typeof stonework>["place"],
  clock: { value: number },
) {
  const root = new T.Group();
  const { x, z } = forge,
    gold = 0xeca243,
    iron = 0x32253a,
    copper = 0x974025,
    fire = 0xff6814;
  parent.add(root);
  const circle = inlay(2.08, 0xff923c);
  circle.position.set(x, 0.036, z);
  root.add(circle);
  place("shaft", iron, x, 0.052, z, 1.7, 0.093, 1.7);
  const fx = x + 0.27,
    fz = z - 0.7,
    tilt = -0.62;
  for (const [y, r, h, c] of [
    [0.18, 0.86, 0.25, copper],
    [0.29, 0.9, 0.05, gold],
    [0.61, 0.68, 0.62, iron],
    [0.92, 0.79, 0.1, gold],
    [1, 0.82, 0.09, iron],
    [1.11, 0.88, 0.12, copper],
    [1.2, 0.88, 0.07, gold],
  ]) {
    place("shaft", c, fx, y, fz, r, h, r);
  }
  place("shaft", fire, fx, 1.23, fz, 0.79, 0.035, 0.79, 0, 0, 0, true);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      c = Math.cos(a),
      s = Math.sin(a);
    place(
      "gem",
      i % 2 ? gold : fire,
      fx + c * 0.7,
      0.61,
      fz + s * 0.7,
      0.091,
      0.28,
      0.091,
      0,
      a,
      0,
      i % 2 === 0,
    );
    place(
      "spire",
      iron,
      fx + c * 0.82,
      1.29,
      fz + s * 0.82,
      0.109,
      0.37,
      0.109,
    );
  }
  // The orrery hangs over the coals, angled towards the main path.
  for (const r of [1.06, 1.17, 1.39])
    place(
      "ring",
      r === 1.17 ? fire : gold,
      fx,
      2.69,
      fz,
      r,
      r,
      1.22,
      0,
      tilt,
      0,
      r === 1.17,
    );
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12,
      s = Math.sin(a),
      c = Math.cos(a);
    place(
      "gem",
      i % 3 ? gold : fire,
      fx + s * 1.39 * Math.cos(tilt),
      2.69 + 1.39 * c,
      fz - s * 1.39 * Math.sin(tilt),
      0.09,
      i % 3 ? 0.14 : 0.35,
      0.098,
      -a,
      tilt,
      0,
      i % 3 === 0,
    );
  }
  // The anvil has a tapered horn and a hot billet resting on the striking face.
  const ax = x - 0.61,
    az = z + 0.57;
  for (const [y, w, h, d, c] of [
    [0.21, 0.86, 0.24, 0.78, iron],
    [0.34, 0.88, 0.065, 0.8, gold],
    [0.57, 0.6, 0.45, 0.53, copper],
    [0.77, 0.78, 0.09, 0.65, gold],
    [0.93, 1.1, 0.25, 0.68, iron],
    [1.055, 1.13, 0.045, 0.69, gold],
  ]) {
    place("tile", c, ax, y, az, w, h, d, 0, -1.1);
  }
  place(
    "spire",
    iron,
    ax - 0.33,
    0.956,
    az - 0.65,
    0.179,
    0.545,
    0.219,
    Math.PI / 2,
    -1.1,
  );
  place("tile", fire, ax, 1.12, az, 0.22, 0.083, 0.62, 0, 0.32, 0, true);
  const glow = halo(0xff7818, 5.6, 0.92);
  glow.position.set(fx, 1.82, fz);
  root.add(glow);
  const sun = new T.Mesh(
    new T.PlaneGeometry(2.28, 2.28),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 st;void main(){st=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;uniform float clock;void main(){
    float d=length(st),a=atan(st.y,st.x);
    float wave=.05*sin(9.*a-clock*2.)+.02*sin(31.*a+clock*3.);
    float r=d+.14*sin(3.*a+clock+d*9.)*d+wave;
    float fire=.016/max(.008,abs(r-.55))+.07/max(.014,abs(d-.76));
    float spark=pow(max(0.,cos(12.*a+clock)),18.);
    vec3 c=vec3(1.,.25,.028)*(fire+smoothstep(.32,.58,d)*spark*1.16);
    c+=vec3(1.,.72,.29)*(1.-smoothstep(.20,.255+wave,d))*3.;
    gl_FragColor=vec4(c,1.-smoothstep(.82,.99,d));
  }`,
    }),
  );
  sun.position.set(fx, 2.69, fz);
  sun.rotation.y = tilt;
  root.add(sun);
  const g = new T.BufferGeometry(),
    seeds = new Float32Array(210 * 3);
  for (let i = 0; i < seeds.length; i++)
    seeds[i] = (i * 0.618033989 + i * i * 0.012853) % 1;
  g.setAttribute("position", new T.BufferAttribute(seeds, 3));
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.6, 0), 3.4);
  const sparks = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float clock;varying float heat;
  void main(){
    float h=fract(position.y+clock*(.22+.4*position.z));
    float a=6.283*position.x+h*2.;
    float r=(.1+.69*position.z)*(.9+.31*sin(a+clock));
    vec3 p=vec3(cos(a)*r,h*(2.2+position.z*2.),sin(a)*r);
    heat=1.-h;
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp((16.+52.*position.x)*heat/max(1.,-v.z),1.,12.);
  }`,
      fragmentShader: `varying float heat;void main(){
    float f=1.-smoothstep(.08,.5,length((gl_PointCoord-.5)*vec2(1.9,1.)));
    gl_FragColor=vec4(3.,heat*1.6,.09,f*heat);
  }`,
    }),
  );
  sparks.position.set(fx, 1.27, fz);
  root.add(sparks);
  return {
    root,
    dispose() {
      g.dispose();
      sparks.material.dispose();
    },
  };
}
