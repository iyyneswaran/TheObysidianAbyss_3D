import * as T from "three";
import { elevation, randomStream, pillars } from "./game";

export const noise = `
float hash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float rock(vec3 p) {
 vec3 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 vec3 s=vec3(0,1,0);
 return mix(mix(mix(hash(a),hash(a+s.yxx),b.x),mix(hash(a+s),hash(a+s.yyx),b.x),b.y),
 mix(mix(hash(a+s.xxy),hash(a+s.yxy),b.x),mix(hash(a+s.xyy),hash(a+1.),b.x),b.y),b.z);
}
`;

// Poly Haven CC0. The packed ARM data and tangent-space normals are linear.
export function masonry(fail: () => void) {
  const loader = new T.TextureLoader();
  const pending: Promise<T.Texture>[] = [];
  const maps: T.Texture[] = [];
  function material(kind: "rock_surface" | "stone_wall" | "dark_rock") {
    const floor = kind === "rock_surface",
      basalt = kind === "dark_rock";
    function map(channel: string) {
      let tex!: T.Texture;
      pending.push(
        new Promise<T.Texture>((resolve, reject) => {
          tex = loader.load(
            "/assets/descent/" + kind + "_" + channel + "_1k.jpg",
            resolve,
            undefined,
            reject,
          );
        }),
      );
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      if (channel === "diff") tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = floor ? 4 : 2;
      maps.push(tex);
      return tex;
    }
    const packed = map("arm");
    const m = new T.ShaderMaterial({
      vertexColors: floor,
      uniforms: {
        albedo: { value: map("diff") },
        finish: { value: packed },
        normalTex: { value: map("nor_gl") },
        flame: { value: 0 },
        pulseOrigin: { value: new T.Vector3() },
        hue: { value: new T.Color(0) },
      },
      defines: floor ? { PAVING: 1 } : basalt ? { BASALT: 1 } : {},
      vertexShader: `
      varying vec2 atlas;
      varying vec3 tone,worldP,worldN;
      void main(){
        vec4 pos=vec4(position,1.);
        vec3 n=normal;
        tone=vec3(1.);
        #ifdef USE_INSTANCING
          mat3 scale=mat3(instanceMatrix);
          n=normalize(scale*(normal/vec3(dot(scale[0],scale[0]),dot(scale[1],scale[1]),dot(scale[2],scale[2]))));
          pos=instanceMatrix*pos;
          #ifdef USE_INSTANCING_COLOR
            tone=instanceColor;
          #endif
        #endif
        #ifdef USE_COLOR
          tone=color;
        #endif
        worldP=(modelMatrix*pos).xyz;
        worldN=normalize(mat3(modelMatrix)*n);
        vec3 a=abs(worldN);
        #ifdef PAVING
          atlas=uv;
        #else
          atlas=.26*(a.y>.74?worldP.xz:vec2(a.x>a.z?worldP.z:worldP.x,worldP.y));
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
      }`,
      fragmentShader: `
        varying vec2 atlas;
        varying vec3 tone,worldP,worldN;
        uniform sampler2D albedo,finish,normalTex;
        uniform float flame;
        uniform vec3 pulseOrigin,hue;
        float falloff(vec3 p){return 1./(1.+dot(p,p));}
        void main(){
          vec3 v=cameraPosition-worldP;
          float d=length(v);v/=max(.001,d);
          vec3 P=worldP;
          vec3 A=texture2D(albedo,atlas).rgb;
          vec3 N=normalize(worldN);
          vec3 T=texture2D(normalTex,atlas).xyz*2.-1.;
          vec2 arm=texture2D(finish,atlas).rg;
          vec3 detail=texture2D(albedo,P.xz*.076+P.y*.11).rgb;
          float mottling=.55+clamp(detail.g*3.,0.,1.25);
          float lum=dot(A,vec3(.23,.69,.08));
          vec3 base=mix(A,vec3(lum),.82)*mix(tone,vec3(dot(tone,vec3(.333))),.70);
          #ifdef PAVING
            base*=.235;
            N=normalize(N+vec3(T.x,0.,T.y)*.64);
          #else
            #ifdef BASALT
              base*=19.;
            #else
              base*=1.33;
            #endif
            N=normalize(N+(abs(N.x)>.65?vec3(0.,T.y,T.x):vec3(T.x,T.y,0.))*.65);
          #endif
          base*=mottling*(.34+.66*arm.x);
          vec3 sun=normalize(vec3(.12,.46,-1.));
          float lit=max(0.,dot(N,sun));
          float outline=pow(1.-max(0.,dot(N,v)),4.);
          float hall=smoothstep(27.,35.,-P.z);
          vec3 light=vec3(.38,.47,.59)*(.75+N.y*.45)+vec3(1.,.63,.335)*lit*1.68*(1.-.89*hall);
          vec3 b=vec3(abs(P.x),P.y,P.z);
          float court=falloff((b-vec3(5.2,1.86,29.))*vec3(.6,.44,.53))+falloff((b-vec3(5.,1.8,8.))*.6)+falloff((b-vec3(11.,1.8,20.))*.6);
          float bridge=falloff(vec3((b.x-5.9)*.52,(P.y-2.3)*.43,mod(P.z+1.35,10.7)*.52-2.78))*smoothstep(-23.,-17.,P.z)*(1.-smoothstep(4.,9.,P.z));
          float throne=falloff(vec3((b.x-7.7)*.51,(P.y-5.5)*.4,mod(P.z+40.,5.5)-2.75))*hall;
          float lava=falloff((P-vec3(-9.,2.,-8.))*vec3(.25,.26,.12));
          float gate=falloff((P-vec3(0.,6.,-29.))*.25);
          vec3 fire=vec3(1.,.30,.067)*(1.+.068*flame);
          float energy=dot(P-pulseOrigin,P-pulseOrigin);
          light+=hue/(1.+energy*.6);
          light+=fire*(court*3.66+bridge*3.4+throne*5.+lava*7.+gate*4.);
          vec3 c=base*light;
          vec3 R=reflect(-v,N);
          float grazing=max(0.,dot(R,sun));
          float wet=clamp(1.24-arm.y*.8-mottling*.22,0.,1.)*arm.x;
          float spec=pow(grazing,22.)*.31+pow(grazing,140.)*1.34;
          c+=vec3(1.,.67,.36)*spec*wet*(1.-hall);
          c+=vec3(.10,.115,.134)*outline*arm.x*wet;
          #ifdef PAVING
            vec2 hit=P.xz+R.xz*1.84/max(.15,R.y);
            float flicker=falloff(vec3((abs(hit.x)-5.3)*.58,(hit.y-8.)*.33,0.))+falloff(vec3((abs(hit.x)-5.1)*.67,(hit.y-29.)*.27,0.));
            c+=fire*wet*(.055*(bridge+court+lava+gate)+.54*flicker)*tone.r;
          #endif
          float haze=1.-exp(-max(0.,d-7.)*.0087);
          float radiance=pow(max(0.,dot(-v,sun)),7.);
          vec3 air=mix(vec3(.055,.076,.099),vec3(.132,.12,.108),radiance);
          air*=.45+.37*smoothstep(-4.,14.,P.y);
          air+=vec3(.24,.168,.113)*exp(-abs(P.y-3.)*.25)*radiance;
          #ifdef PAVING
            // Contact and long umbrae from the court columns in the low sun.
            float penumbra=0.;
            for (int i=0;i<2;i++){
              float dz=P.z-10.-float(i)*12.;
              float col=abs(abs(P.x+dz*.195)-8.);
              penumbra=max(penumbra,smoothstep(-.5,.2,dz)*(1.-smoothstep(.56,1.+max(0.,dz)*.083,col))*(1.-smoothstep(8.2,18.,dz)));
            }
            c*=1.-penumbra*.68;
          #endif
          c=mix(c,air,haze);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    return m;
  }
  const floor = material("rock_surface"),
    wall = material("stone_wall"),
    basalt = material("dark_rock");
  let active = true,
    loaded = false;
  void Promise.all(pending)
    .then(() => {
      loaded = true;
    })
    .catch(() => {
      if (active) fail();
    });
  return {
    floor,
    wall,
    basalt,
    ready: () => loaded,
    dispose() {
      active = false;
      maps.forEach((m) => m.dispose());
    },
  };
}

// Split a row along the occasional diagonal fissure. Each polygon has a broken
// shoulder, a narrow worn bevel and an occluded vertical face below the lip.
export function flagstones(mat: T.Material) {
  const rand = randomStream(1324);
  const shoulders: Array<[number, number, number, number]> = [];
  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const sectors = new Map<
    string,
    { close: number[]; distant: number[]; bounds: T.Box3 }
  >();
  type Corner = [number, number];
  function slab(polygon: Corner[], y: number) {
    let cx = 0,
      cz = 0;
    for (const [x, z] of polygon) {
      cx += x / polygon.length;
      cz += z / polygon.length;
    }
    const key = Math.floor((cx + 5) / 10) + "/" + Math.floor(cz / 9);
    let sector = sectors.get(key);
    if (!sector) {
      sector = { close: [], distant: [], bounds: new T.Box3() };
      sectors.set(key, sector);
    }
    sector.bounds.expandByPoint(new T.Vector3(cx, y, cz));
    const startIndex = indices.length;
    const perimeter: Corner[] = [];
    for (const [i, [x, z]] of polygon.entries()) {
      const [x1, z1] = polygon[(i + 1) % polygon.length]!;
      const size = Math.hypot(x1 - x, z1 - z);
      const steps = Math.max(1, Math.ceil(size * 1.95));
      const start = 0.02 + rand() ** 2 * 0.14,
        end = 0.02 + rand() ** 2 * 0.1;
      for (let j = 0; j <= steps; j++) {
        const f = start + (1 - start - end) * (j / steps);
        const chip = 0.005 + rand() ** 5 * 0.091;
        perimeter.push([
          T.MathUtils.lerp(x, x1, f) + (cx - x) * chip,
          T.MathUtils.lerp(z, z1, f) + (cz - z) * chip,
        ]);
      }
    }
    const first = positions.length / 3,
      count = perimeter.length,
      value = 0.53 + rand() * 0.51;
    const rotation = rand() * 6.28,
      cos = Math.cos(rotation),
      sin = Math.sin(rotation);
    const dx = (rand() - 0.5) * 0.044,
      dz = (rand() - 0.5) * 0.036;
    shoulders.push([first, count, dx, dz]);
    let shelter = 1;
    for (const [px, pz, r] of pillars) {
      const d = Math.hypot(cx - px, cz - pz) - r;
      shelter *= 0.29 + 0.71 * T.MathUtils.smoothstep(d, 0, 1.85);
    }
    function vert(x: number, z: number, level: number, brightness: number) {
      positions.push(x, y + level + dx * (x - cx) + dz * (z - cz), z);
      uv.push(
        0.53 * (x * cos + z * sin),
        0.53 * (z * cos - x * sin) - level * 0.45,
      );
      const v = brightness * value * shelter;
      colors.push(v, v, v);
    }
    vert(cx, cz, 0.002, 1);
    const lips = perimeter.map(() => 0.011 + rand() ** 3 * 0.048);
    for (const [ring, [inset, level, brightness]] of (
      [
        [0.043, -0.003, 1],
        [0.011, -0.026, 0.92],
        [0.003, -0.054, 0.38],
        [0.007, -0.34, 0.07],
      ] as const
    ).entries()) {
      for (const [i, [x, z]] of perimeter.entries()) {
        const r = Math.min(
          0.46,
          (inset + (ring === 0 ? lips[i]! : 0)) / Math.hypot(cx - x, cz - z),
        );
        const id = first + 1 + count * ring + i,
          next = first + 1 + count * ring + ((i + 1) % count);
        vert(
          x + (cx - x) * r,
          z + (cz - z) * r,
          level - (ring === 1 ? lips[i]! * 0.53 : rand() * 0.006),
          brightness,
        );
        if (ring === 1) sector.distant.push(first, id, next);
        if (!ring) indices.push(first, id, next);
        else indices.push(id - count, id, next, id - count, next, next - count);
      }
    }
    sector.close.push(...indices.slice(startIndex));
  }
  for (const [from, to] of [
    [34, 5.93],
    [5.93, -18.04],
    [-25.94, -56.71],
  ] as const) {
    let z: number = from;
    while (z > to + 0.001) {
      const z1 = Math.max(to, z - 0.57 - rand() * 0.61);
      const span = z > 5.93 ? 19 : z < -32 ? 9.13 : z < -25 ? 5.16 : 6.36;
      let x = -span,
        skew = 0;
      while (x < span - 0.01) {
        let x1 = Math.min(span, x + 0.62 + rand() * 1.25);
        if (span - x1 < 0.56) x1 = span;
        const shift = x1 === span ? 0 : (rand() - 0.5) * 0.31;
        const a: Corner = [x, z],
          b: Corner = [x1, z],
          c: Corner = [x1 + shift, z1],
          d: Corner = [x + skew, z1];
        const y = elevation(z1) + rand() * 0.025;
        if (rand() < 0.24) {
          const cut: Corner = [x + 0.31 * (x1 - x), z],
            tip: Corner = [x1 + shift, z1 + 0.25 * (z - z1)];
          slab([a, cut, tip, c, d], y);
          slab([cut, b, tip], y - 0.009);
        } else slab([a, b, c, d], y);
        x = x1;
        skew = shift;
      }
      z = z1;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const normals = g.getAttribute("normal"),
    top = new T.Vector3(),
    slope = new T.Vector3();
  for (const [first, count, dx, dz] of shoulders) {
    top.set(-dx, 1, -dz).normalize();
    for (let i = first; i <= first + count; i++) {
      slope.fromBufferAttribute(normals, i).lerp(top, 0.94).normalize();
      normals.setXYZ(i, slope.x, slope.y, slope.z);
    }
  }
  // All sectors share immutable vertex data. Only their trimmed index sets differ.
  const ground = new T.Group();
  for (const { close, distant, bounds } of sectors.values()) {
    const sphere = bounds
      .expandByScalar(1.32)
      .getBoundingSphere(new T.Sphere());
    const lod = new T.LOD();
    lod.position.copy(sphere.center);
    for (const set of [close, distant]) {
      const batch = new T.BufferGeometry();
      batch.attributes = g.attributes;
      batch.setIndex(set);
      batch.boundingSphere = sphere;
      const mesh = new T.Mesh(batch, mat);
      mesh.position.copy(sphere.center).negate();
      mesh.renderOrder = -1;
      lod.addLevel(mesh, set === close ? 0 : 23, 0.085);
    }
    ground.add(lod);
  }
  return ground;
}
