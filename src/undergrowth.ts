import * as T from "three";
import { sequence } from "./living";
import { entry } from "./kingdom";

// Each species is an instanced mesh of bent leaves or folded blades.
// No botanical cards or opacity masks. The pivot stays anchored in wind.
export function undergrowth(
  root: T.Group,
  clock: { value: number },
  mask: T.Texture,
) {
  const rng = sequence(72041),
    r = () => rng() - 0.5;
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: { clock, mask: { value: mask } },
    vertexShader: `
 varying vec3 wp,leaf;
 uniform float clock;
 void main(){
  vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
  float tip=abs(position.y);
  p.x+=.054*tip*tip*(sin(clock*1.29+p.z*.26)+.51*sin(1.91*clock-p.x*.51));
  leaf=color.rgb*instanceColor.rgb;
  wp=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `
 varying vec3 wp,leaf;
 uniform sampler2D mask;
 void main(){
   vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
   vec3 ray=normalize(vec3(-14.,18.,-15.));
   float d=distance(cameraPosition,wp);
   float torch=texture2D(mask,vec2(wp.x+32.,-670.-wp.z)*vec2(6./384.,6./2048.)).b;
   vec3 c=leaf*(vec3(.32,.43,.57)+vec3(.847,.934,1.14)*abs(dot(ray,n))+vec3(1.61,.67,.19)*torch);
   gl_FragColor=vec4(mix(c,vec3(.077,.124,.19),1.-exp(-max(0.,d-4.)*.019)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
  });
  const batches = new Map<
    number,
    { g: T.BufferGeometry; objects: [T.Matrix4, T.Color][]; z: number }
  >();
  function species(mode: number) {
    const positions: number[] = [],
      colors: number[] = [],
      index: number[] = [];
    function leaf(
      x: number,
      y: number,
      z: number,
      a: number,
      l: number,
      h: number,
      w: number,
      c: number,
    ) {
      const sx = Math.sin(a),
        sz = Math.cos(a);
      const start = positions.length / 3;
      function put(v: number, u: number, t: number, b: number) {
        positions.push(
          x + l * sx * v + sz * w * u,
          y + h * v + t,
          z + l * sz * v - sx * w * u,
        );
        colors.push(b * c, b * c, b * c);
      }
      put(0, 0, 0, 0.196);
      put(0.44, -1, 0.022, 0.83);
      put(0.46, 1, 0.042, 0.74);
      put(1, 0, 0, 1.12);
      index.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
    }
    if (mode === 0) {
      for (let j = 0; j < 53; j++)
        leaf(
          r(),
          -0.016,
          r(),
          j * 2.4,
          0.23 + r() * 0.362,
          0.26 + 0.73 * rng(),
          0.006 + rng() * 0.013,
          0.33 + rng() * 0.65,
        );
    } else if (mode === 1) {
      for (let j = 0; j < 6; j++) {
        const x = r(),
          z = r() * 0.18,
          l = rng() * 0.62 + 0.4;
        for (let i = 0; i < 17; i++) {
          const q = (l * i) / 17;
          const u = x + 0.049 * Math.sin(q * 10 + j);
          leaf(
            u,
            -q,
            z,
            2.4 * i + 0.71 * j,
            0.097,
            -0.048,
            0.085,
            0.26 + rng() * 0.81,
          );
          if (i % 2 === 0)
            leaf(
              u,
              -q,
              z,
              2.4 * i + 2.61 * j,
              0.123,
              -0.061,
              0.054,
              0.33 + rng() * 0.83,
            );
        }
      }
    } else {
      for (let i = 0; i < 26; i++)
        leaf(
          r() * 0.7,
          0.43 + r() * 0.69,
          r() * 0.72,
          i * 2.4,
          0.16,
          0.103 + r() * 0.44,
          0.051,
          0.47 + rng() * 0.82,
        );
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(index);
    return g;
  }
  const geo = [species(0), species(1), species(2)];
  function plant(
    kind: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    w: number,
    h: number,
    d: number,
    col: number,
  ) {
    const bin = Math.floor((entry - z) / 16),
      key = bin * 3 + kind;
    const batch = batches.get(key) ?? {
      g: geo[kind],
      objects: [] as [T.Matrix4, T.Color][],
      z: entry - (bin + 0.5) * 16,
    };
    const m = new T.Matrix4()
      .makeRotationY(yaw)
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    batch.objects.push([
      m,
      new T.Color(col).multiplyScalar(0.57 + 0.54 * rng()),
    ]);
    batches.set(key, batch);
  }
  const nodes: { mesh: T.InstancedMesh; z: number }[] = [];
  return {
    grass(x: number, z: number, size: number) {
      for (let j = 0; j < 3; j++)
        plant(
          0,
          x + r() * size * 1.8,
          0,
          z + r() * size,
          5 * r(),
          0.95,
          0.114 + rng() * 0.367,
          0.71,
          rng() < 0.33 ? 0x927541 : 0x596036,
        );
    },
    ivy(x: number, y: number, z: number, len: number, a = 0) {
      for (let j = 0; j < 2; j++) {
        const v = 0.71 * j - 0.326;
        plant(
          1,
          x + v * Math.cos(a),
          y + 0.076,
          z - v * Math.sin(a),
          a,
          1.13 + j * 0.36,
          len * (0.65 + 0.37 * rng()),
          0.862,
          rng() < 0.81 ? 0x506933 : 0x99532b,
        );
      }
    },
    branch(p: T.Vector3, a: number) {
      if (rng() < 0.46) return;
      const k = 0.54 + 0.76 * rng();
      plant(
        2,
        p.x,
        p.y,
        p.z,
        a,
        k,
        k * 0.93,
        k,
        rng() < 0.84 ? 0xb36426 : 0x8c391c,
      );
    },
    build() {
      for (const { g, objects, z } of batches.values()) {
        const mesh = new T.InstancedMesh(g, mat, objects.length);
        objects.forEach(([m, c], i) => {
          mesh.setMatrixAt(i, m);
          mesh.setColorAt(i, c);
        });
        root.add(mesh);
        nodes.push({ mesh, z });
      }
      batches.clear();
    },
    update(z: number, reduced: boolean) {
      // Each blade uses two triangles. Thin every clump evenly rather
      // than culling whole patches when the rendering budget changes.
      geo[0].setDrawRange(0, reduced ? 22 * 6 : Infinity);
      geo[2].setDrawRange(0, reduced ? 16 * 6 : Infinity);
      for (const e of nodes)
        e.mesh.visible = Math.abs(z - e.z) < (reduced ? 18 : 32);
    },
  };
}
