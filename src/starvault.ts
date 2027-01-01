import * as T from "three";
import { randomStream, type Expedition3D } from "./game";
import { halo } from "./citadel";
import { turbulence, density } from "./sorcery";
import {
  terraces,
  vaultFloor,
  vaultPiers,
  plates,
  gates,
  bells,
  exit,
  coffers,
  tones,
  numerals,
  unlocked,
} from "./vault";

const amber = 0xffa233,
  azure = 0x59ccff,
  ivory = 0xf8dd9d,
  bronze = 0xcd9347,
  slate = 0x505165,
  iron = 0x282839;
const tau = 2 * Math.PI,
  floor = 3.6;
const plain = `varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const finish = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const transparent = {
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
};
export function inlay(radius: number, color: number) {
  const m = new T.Mesh(
    new T.PlaneGeometry(radius * 2.25, radius * 2.25),
    new T.ShaderMaterial({
      ...transparent,
      uniforms: {
        tone: { value: new T.Color(color) },
        intensity: { value: 1 },
      },
      vertexShader: plain,
      fragmentShader:
        `varying vec2 p;uniform vec3 tone; uniform float intensity;
     void main(){
       float r=length(p)*1.125,a=atan(p.y,p.x);
       float width=max(.004,fwidth(r)*.66);
       float sector=abs(fract(a*5.09296)-.5);
       float v=abs(abs(r-.86)+.137*sector-.064);
       float diamond=abs(abs(p.x)+abs(p.y)-.696);
       float tick=abs(fract(a*15.27887)-.5)*.088+max(.0,abs(r-.975)-.018);
       float star=abs(r-.511-.178*cos(a*8.));
       float rim=min(abs(r-.997),min(abs(r-.94),abs(r-.759)));
       float g=min(min(tick,v),min(star,diamond));
       float n=1.-smoothstep(.003,.003+width,min(g,rim));
       float aura=.4*exp(-28.*rim)+.11*exp(-24.*g);
       gl_FragColor=vec4(tone*(n*1.4+aura+.054*(1.-r))*intensity,1.-smoothstep(1.03,1.12,r));
     ` + finish,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
// Brass and engraved stone share two maps already in GPU memory from the citadel.
export function masonry(maps: T.ShaderMaterial, clock: { value: number }) {
  return new T.ShaderMaterial({
    uniforms: {
      clock,
      stone: maps.uniforms.albedo,
      detail: maps.uniforms.normalTex,
      flash: maps.uniforms.pulseOrigin,
      radiance: maps.uniforms.hue,
    },
    vertexShader: `varying vec3 w,n,tint;
   void main(){
     mat3 m=mat3(instanceMatrix);
     n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
     w=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
     tint=instanceColor;
     gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
   }`,
    fragmentShader:
      `varying vec3 w,n,tint;
    uniform float clock;uniform sampler2D stone,detail;
    uniform vec3 flash,radiance;
    void main(){
      vec3 q=w-cameraPosition;float d=length(q);vec3 v=-q/max(d,.001);
      vec3 a=abs(n);
      vec2 st=(a.y>.61?w.xz:vec2(a.z>a.x?w.x:w.z,w.y))*.37;
      vec3 albedo=texture2D(stone,st).rgb;
      vec3 nm=texture2D(detail,st).rgb*2.-1.;
      vec3 N=normalize(n+(a.y>.61?nm.xzy:nm.xyz)*vec3(.55,.26,.55));
      float hot=smoothstep(10.,32.,-w.x);
      float ice=smoothstep(10.,33.,w.x);
      vec3 ambient=mix(vec3(.19,.36,.62),vec3(.11,.53,.78),ice);
      ambient=mix(ambient,vec3(.65,.17,.055),hot);
      if(w.z< -650.){
        float hotSpot=.5+.5*cos(w.z*.103+1.1);
        ambient=mix(vec3(.09,.33,.48),vec3(.55,.185,.113),hotSpot*.66);
        float torch=1./(1.+pow(abs(abs(w.x)-6.),2.)+.57*pow(abs(mod(w.z+2.5,5.)-2.5),2.));
        ambient+=vec3(2.18,.75,.13)*torch*(.82+.12*sin(clock*6.7+w.z));
        hot=.3+.41*hotSpot;
      }else if(w.z< -520.){
        vec2 dp=abs(mod(w.xz+vec2(12.,562.),24.)-12.);
        vec3 offset=vec3(dp-5.12,w.y-5.78);
        ambient=vec3(.24,.21,.52)+vec3(.14,1.5,2.)*(1.+.12*sin(4.*clock))/(1.+dot(offset,offset)*.45);
        hot=.14;
      }else if(w.z< -432.) {
        ambient=mix(vec3(.43,.29,.63),vec3(.96,.43,.23),smoothstep(.0,1.,.55+.35*sin(w.z*.41)+.11*sin(w.x*.72)));
        hot=.63;
        vec3 forgeOffset=w-vec3(9.25,5.1,-469.7);
        ambient+=vec3(3.7,.91,.14)*(.89+.11*sin(8.*clock))/(.64+dot(forgeOffset,forgeOffset));
      }else if(w.z< -245.) {
        ambient=mix(vec3(.066,.54,.49),vec3(.34,.094,.22),smoothstep(363.,396.,-w.z));
        hot=.22;
      }
      vec3 l=normalize(vec3(.17,.64,-1.));
      vec3 r=reflect(-v,N);
      float spec=max(.0,dot(l,r));
      float light=clamp(dot(N,l),0.,1.);
      float edge=pow(1.-max(0.,dot(N,v)),4.);
      vec3 c=tint*(.39+2.14*albedo);
      vec3 glow=ambient*(.57+light*1.79)+vec3(.136,.118,.096);
      float floorLight=1./(1.+abs(w.y-3.6));
      float lamp=1./(1.+.59*pow(abs(abs(w.x)-10.8),2.)+.42*pow(abs(mod(w.z+3.,7.)-3.5),2.));
      glow+=vec3(2.92,1.17,.27)*lamp*floorLight;
      vec3 ref=mix(vec3(.58,.82,1.),vec3(1.,.41,.16),hot);
      vec3 shine=ref*(pow(spec,42.)*.28+pow(spec,210.)*.77+edge*.084);
      vec2 reach=w.xz+r.xz*2.07/max(.16,r.y);
      float amber=1./(1.+pow(abs(abs(reach.x)-10.82),2.)+.25*pow(abs(mod(reach.y+3.,7.)-3.5),2.));
      glow+=radiance/(1.+dot(w-flash,w-flash)*.67);
      float metal=smoothstep(.22,.51,tint.r);
      float patina=.39+.51*dot(albedo,vec3(1.));
      c=c*glow+shine*(.19+albedo.g*1.5)+metal*tint*(.39+light+spec)*patina;
      // Tarnished brass inlays and a broken octagonal compass under each astrolabe.
      if(a.y>.92&&abs(w.y-3.6)<.06){
        vec2 s=w.xz;
        vec2 center=vec2((abs(s.x)>19.)?sign(s.x)*32.:0.,s.y> -145.?-133.:(s.y< -174.?-188.:-159.));
        if(w.z< -245.) center=vec2(0.,s.y> -290.?-274.:s.y> -325.?-308.:s.y> -366.?-345.:-386.);
        if(w.z< -432.)center=vec2(0.,-479.);
        if(w.z< -520.)center=round((s+vec2(0.,550.))/24.)*24.-vec2(0.,550.);
        if(w.z< -650.)center=vec2(0.,w.z> -750.?-722.:w.z> -806.?-778.:w.z> -864.?-834.:-896.);
        vec2 dp=s-center;
        float radial=length(dp),angle=atan(dp.y,dp.x);
        float medallion=abs(radial-2.18-.57*cos(8.*angle));
        float band=min(abs(radial-3.03),abs(radial-3.36));
        float wedge=abs(fract(angle*5.093)-.5)*.57;
        float mark=abs(abs(radial-3.2)+wedge-.123);
        float arc=min(min(medallion,band),min(mark,min(abs(radial-7.95),abs(radial-8.08))));
        float line=min(abs(mod(abs(w.x)+.55,8.)-3.66),abs(mod(abs(w.x)+.55,8.)-3.55));
        float etch=min(arc,line*(1.+smoothstep(.3,2.,radial)*.3));
        float aa=clamp(fwidth(radial),.002,.12);
        float fill=1.-smoothstep(.003,.021+aa*.66,etch);
        vec2 tile=abs(fract(w.xz*.5)-.5);
        float border=min(abs(tile.x-.473),abs(tile.y-.473));
        c*=.53+.43*smoothstep(.0,.013,border)+.1*patina;
        if(w.z< -432.){
          // Derive a chipped stone edge and polished inlay gloss from the same masks.
          float wear=1.-smoothstep(.001,.021,border+.009*(albedo.g-.28));
          c*=1.-wear*.23;
          c+=vec3(1.,.55,.21)*pow(spec,22.)*(1.-wear)*(.11+fill*.5);
        }
        c+=fill*vec3(.57,.29,.082)*(.29+light)*patina;
        c+=ref*pow(spec,8.)*.078;
      }
      if(w.z< -245.&&w.z> -432.){
        vec2 p=vec2(w.x+w.y*.37,w.z+w.y*.6);
        float ripple=.45*sin(p.y*1.65+clock*.81)+.31*sin(p.x*2.41-clock*.32)+.48*cos((p.x-p.y)*1.72-clock*.49);
        c+=vec3(.07,.63,.52)*(.16+exp(-abs(ripple)*13.)*.31)*floorLight;
      }
      if(w.z> -520.)c+=vec3(1.,.36,.065)*amber*floorLight*.36;
      if(w.z< -650.) {
        c+=vec3(.13,.42,.52)*pow(spec,23.)*(.32+.92*albedo.b);
        float haze=smoothstep(17.,94.,d);
        c=mix(c,vec3(.033,.081,.113)+vec3(.012,.025,.031)*sin(w.y*.45),haze*.98);
      }else c=mix(c,ambient*.165,(1.-exp(-max(0.,d-8.)*.023))*.95);
      gl_FragColor=vec4(c,1.);
    ` + finish,
  });
}
// Group instances by region so distant sections can be culled independently.
export function stonework(
  root: T.Group,
  maps: T.ShaderMaterial,
  clock: { value: number },
) {
  const stone = masonry(maps, clock);
  const luminous = new T.MeshBasicMaterial({
    color: new T.Color(3.4, 3.4, 3.4),
  });
  const geos = {
    tile: new T.BoxGeometry(),
    shaft: new T.CylinderGeometry(1, 1, 1, 12),
    spire: new T.ConeGeometry(1, 1, 7),
    rock: new T.IcosahedronGeometry(1, 0),
    gem: new T.OctahedronGeometry(),
    ring: new T.TorusGeometry(1, 0.033, 5, 46),
  };
  type Shape = keyof typeof geos;
  const piles = new Map<
    string,
    { shape: Shape; light: boolean; parts: [T.Matrix4, T.Color][] }
  >();
  function place(
    shape: Shape,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    rx = 0,
    light = false,
  ) {
    const zone =
      z < -650
        ? Math.floor(-z / 52)
        : z < -245
          ? Math.floor(-z / 22)
          : Math.abs(x) > 20
            ? x > 0
              ? "ice"
              : "kiln"
            : z < -174
              ? "echo"
              : "landing";
    const key = shape + light + zone;
    if (!piles.has(key)) piles.set(key, { shape, light, parts: [] });
    const m = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(rx, ry, rz, "YXZ"))
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    piles.get(key)!.parts.push([m, new T.Color(c)]);
  }
  function build() {
    for (const { shape, light, parts } of piles.values()) {
      const m = new T.InstancedMesh(
        geos[shape],
        light ? luminous : stone,
        parts.length,
      );
      parts.forEach(([mat, col], i) => {
        m.setMatrixAt(i, mat);
        m.setColorAt(i, col);
      });
      root.add(m);
    }
    piles.clear();
  }
  return { place, build };
}
export function starvault(scene: T.Scene, maps: T.ShaderMaterial) {
  const root = new T.Group();
  root.position.y = floor;
  scene.add(root);
  const rng = randomStream(23985),
    clock = { value: 0 },
    field = turbulence();
  const { place, build } = stonework(root, maps, clock);
  function flare(
    x: number,
    y: number,
    z: number,
    color: number,
    size: number,
    intensity = 0.91,
  ) {
    const g = halo(color, size, intensity);
    g.position.set(x, y, z);
    root.add(g);
  }
  function column(x: number, z: number, h: number, r: number, c: number) {
    place("shaft", slate, x, h * 0.47, z, r * 0.77, h * 0.94, r * 0.77);
    for (const a of [0.05, 0.095, 0.14, 0.74, 0.81, 0.86, 0.93]) {
      const k = a === 0.81 || a === 0.095 ? 0.91 : 1.11;
      place(
        "shaft",
        a === 0.14 || a === 0.86 ? bronze : iron,
        x,
        h * a,
        z,
        r * k,
        r * 0.32,
        r * k,
      );
    }
    for (const y of [0.99, 1.2, h * 0.73, h * 0.776]) {
      place("shaft", bronze, x, y, z, r * 0.95, 0.067, r * 0.95);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8,
        u = x + 0.78 * r * Math.sin(a),
        v = z + 0.78 * r * Math.cos(a);
      place("shaft", slate, u, h * 0.47, v, r * 0.102, h * 0.68, r * 0.102);
      place("spire", bronze, u, h * 0.965, v, 0.11 * r, h * 0.25, 0.11 * r);
      if (i % 2 === 0)
        place(
          "tile",
          c,
          u + 0.095 * r * Math.sin(a),
          h * 0.552,
          v + 0.095 * r * Math.cos(a),
          0.043 * r,
          h * 0.26,
          0.058 * r,
          0,
          a,
          0,
          true,
        );
      place(
        "gem",
        bronze,
        u + 0.073 * r * Math.sin(a),
        h * 0.354,
        v + 0.073 * r * Math.cos(a),
        r * 0.132,
        r * 0.54,
        r * 0.132,
        0,
        a,
      );
    }
    place("spire", iron, x, h * 1.14, z, 0.93 * r, h * 0.52, 0.93 * r);
    place(
      "gem",
      c,
      x,
      1.395 * h,
      z,
      0.092 * r,
      0.35 * r,
      0.092 * r,
      0,
      0,
      0,
      true,
    );
  }
  function arch(
    x: number,
    z: number,
    r: number,
    h: number,
    depth: number,
    c: number,
    yaw = 0,
  ) {
    const cs = Math.cos(yaw),
      sn = Math.sin(yaw);
    for (const s of [-1, 1]) {
      column(x + s * r * cs, z - s * r * sn, h * 1.35, 0.66, c);
      for (let j = 0; j < 15; j++) {
        const a = ((j + 0.5) * Math.PI) / 45,
          u = s * r * (2 * Math.cos(a) - 1);
        const y = h + r * 2 * Math.sin(a);
        place(
          "tile",
          slate,
          x + cs * u,
          y,
          z - sn * u,
          0.77,
          2 * r * 0.071 + 0.028,
          depth,
          s * a,
          yaw,
        );
        place(
          "tile",
          bronze,
          x + cs * u + sn * depth * 0.5,
          y,
          z - sn * u + cs * depth * 0.5,
          0.19,
          2 * r * 0.073,
          depth * 0.14,
          s * a,
          yaw,
        );
        if (j % 3 === 1)
          place(
            "spire",
            iron,
            x + cs * u,
            y + 0.92,
            z - sn * u,
            0.23,
            2.3,
            0.23,
            0,
            yaw,
          );
      }
    }
  }
  // Tiles, gold edges and the void between causeways follow the same floor plan as movement.
  for (const [x, z, w, d] of terraces) {
    place("tile", iron, x, -1.56, z, w, 2.83, d);
    for (let dx = -w / 2; dx < w / 2; dx += 2)
      for (let dz = -d / 2; dz < d / 2; dz += 2) {
        const u = x + dx + 1,
          v = z + dz + 1;
        place(
          "tile",
          rng() < 0.33 ? 0x51556a : 0x45485b,
          u,
          -0.1,
          v,
          1.983,
          0.19,
          1.983,
          0,
          0,
          0,
        );
        for (const sign of [-1, 1]) {
          for (const turn of [false, true]) {
            const a = turn ? 0 : sign,
              b = turn ? sign : 0;
            if (vaultFloor(u + a * 1.2, v + b * 1.2)) continue;
            const X = u + 0.88 * a,
              Z = v + 0.88 * b,
              angle = turn ? Math.PI / 2 : 0;
            place("tile", bronze, X, 0.04, Z, 0.21, 0.11, 2, 0, angle);
            place("tile", slate, X, 0.15, Z, 0.36, 0.13, 1.99, 0, angle);
            if ((turn ? dx : dz) % 4 === 0) {
              place("shaft", slate, X, 0.57, Z, 0.28, 1.05, 0.28);
              place("shaft", bronze, X, 1.13, Z, 0.31, 0.09, 0.31);
              place(
                "gem",
                x < -18 ? amber : azure,
                X,
                1.38,
                Z,
                0.12,
                0.31,
                0.12,
                0,
                0,
                0,
                true,
              );
            }
          }
        }
      }
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        place(
          "shaft",
          iron,
          x + s * (w / 2 - 1.4),
          -9,
          z + t * (d / 2 - 1.4),
          1.48,
          15,
          1.48,
        );
  }
  for (const z of [-119, -126, -133, -140, -180, -187, -195])
    for (const side of [-1, 1]) {
      const x = side * 12.28;
      column(x, z, 12 + rng() * 4, 0.88, azure);
      place("shaft", bronze, side * 11.24, 1.56, z, 0.3, 0.19, 0.3);
      place(
        "gem",
        amber,
        side * 11.24,
        2.09,
        z,
        0.221,
        0.69,
        0.221,
        0,
        0,
        0,
        true,
      );
      flare(side * 11.24, 2.1, z, amber, 4.4, 1.27);
    }
  for (const p of vaultPiers)
    column(p.x, p.z, 15, 1.04, p.x < 0 ? amber : azure);
  for (const s of [-1, 1]) {
    const color = s < 0 ? amber : azure;
    for (const b of [-1, 1]) {
      // Banks of cooling slag in the west and tall splintered ice in the east.
      for (let i = 0; i < 58; i++) {
        const x = s * (20.6 + rng() * 23),
          z = -159 + b * (13.6 + rng() * 3.7),
          h = 0.81 + Math.pow(rng(), 2) * 7.55;
        place(
          "rock",
          slate,
          x,
          -0.52,
          z,
          1.14,
          h * 0.64,
          0.95,
          rng() * 0.27,
          rng() * 4,
        );
        place(
          "gem",
          s < 0 ? 0xfa5a16 : 0x68ccff,
          x,
          h * 0.39,
          z,
          0.13 + rng() * 0.34,
          h,
          0.22 + rng() * 0.46,
          (rng() - 0.5) * 0.65,
          rng() * 4,
          0,
          i % 5 === 0,
        );
        if (i % 18 === 1) flare(x, 1.3, z, color, 6.6, 0.62);
      }
      // Stepped flying buttresses rise above the two flanks of each gallery.
      for (let j = 0; j < 4; j++) {
        const u = s * (23.5 + 5.9 * j),
          v = -159 + b * 13.6;
        column(u, v, 10.6 + j * 1.1, 0.91, color);
        if (j < 3) arch(u + 2.95 * s, v, 2.96, 6.11, 0.74, color);
      }
    }
    arch(18 * s, -159, 4.44, 6.2, 1.47, color, Math.PI * 0.5);
    arch(43 * s, -159, 6.45, 8.19, 1.12, color, Math.PI * 0.5);
    arch(32 * s, -174, 3.43, 4.4, 0.74, color);
    for (let i = 0; i < 27; i++) {
      const z = -148 - rng() * 23,
        x = s * (44.6 + rng() * 3.16),
        h = 5 + rng() * 15;
      place("shaft", iron, x, h * 0.45, z, 0.57, h, 0.57);
      place("spire", slate, x, h, z, 0.63, h * 0.44, 0.63);
      place(
        "tile",
        color,
        x - s * 0.57,
        h * 0.52,
        z,
        0.085,
        h * 0.71,
        0.105,
        0,
        0,
        0,
        true,
      );
    }
    for (let i = 0; i < 115; i++) {
      const z = -149 - rng() * 22,
        x = s * (44.6 + rng() * 7),
        h = 1 + rng() ** 2 * 9;
      place("rock", slate, x, -2, z, 1.62, h, 1.26, rng() * 0.52, rng() * 6);
      if (s === 1) {
        place(
          "gem",
          i % 3 ? 0x1262a1 : 0x55dcff,
          x,
          h * 0.21,
          z,
          0.19 + rng() * 0.55,
          h,
          0.56,
          rng() * 0.62,
          rng() * 6,
          0,
          i % 6 === 0,
        );
      } else {
        place(
          "tile",
          0xfe4907,
          x,
          -1,
          z,
          0.13,
          h * 1.9,
          0.13,
          0,
          0,
          0.084,
          true,
        );
      }
    }
  }
  for (const z of [...gates, exit.z])
    arch(0, z, z === exit.z ? 4.76 : 4.28, 5.34, 1.18, ivory);
  for (const s of [-1, 1]) {
    for (const g of gates)
      for (let i = 0; i < 6; i++) {
        const x = s * (5.85 + i * 1.07),
          h = 9 + rng() * 7;
        place("shaft", iron, x, h * 0.5 - 2, g, 0.61, h + 4, 0.61);
        place("spire", slate, x, h + 1.52, g, 0.71, 4.6, 0.71);
        place(
          "tile",
          azure,
          x,
          h * 0.62,
          g + 0.603,
          0.09,
          h * 0.47,
          0.07,
          0,
          0,
          0,
          true,
        );
      }
  }
  // Suspended ruins and hanging basalt. No rocks encroach on the walkable decks.
  for (let i = 0; i < 530; i++) {
    const x = (rng() - 0.5) * 146,
      z = -90 - rng() * 153;
    if (
      vaultFloor(x, z) ||
      vaultFloor(x - 5, z) ||
      vaultFloor(x + 5, z) ||
      vaultFloor(x, z + 6) ||
      vaultFloor(x, z - 6)
    )
      continue;
    const far = Math.abs(x) > 48 || z < -225 || z > -110;
    const h = far ? 8 + rng() * 38 : 3 + rng() * 7;
    place(
      "rock",
      slate,
      x,
      -9,
      z,
      far ? 8 : 2,
      h,
      far ? 6 : 2,
      rng() * 0.4,
      rng() * 4,
    );
    if (i % 3 === 0 && far) column(x, z, h, 1.61, azure);
    if (far) place("spire", iron, x, 29, z, 5, h, 6, Math.PI + rng() * 0.17);
  }

  const orbits: T.Group[] = [];
  function orrery(
    x: number,
    y: number,
    z: number,
    r: number,
    color: number,
    yaw: number,
  ) {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    root.add(g);
    const middle = new T.Mesh(
      new T.SphereGeometry(0.586 * r, 28, 18),
      new T.ShaderMaterial({
        uniforms: {
          tone: { value: new T.Color(color) },
          clock,
          field: { value: field },
        },
        vertexShader: `varying vec3 pt,eye,n;void main(){pt=normal;n=normalMatrix*normal;
       vec4 v=modelViewMatrix*vec4(position,1.);eye=-v.xyz;gl_Position=projectionMatrix*v;}`,
        fragmentShader:
          density +
          `varying vec3 pt,eye,n;uniform vec3 tone;uniform float clock;
       void main(){
         float u=cloud(pt.xy*.071+pt.z*.025-clock*.006);
         float v=cloud(pt.zy*.048+.048*u+clock*.01);
         float edge=pow(1.-max(.0,dot(normalize(n),normalize(eye))),2.);
         vec3 c=tone*(edge*3.66+pow(u*v,2.)*2.56)+vec3(.001,.006,.019);
         c+=vec3(1.,.86,.53)*smoothstep(.41,.66,u*v)*.64;
         gl_FragColor=vec4(c,1.);
       ` +
          finish,
      }),
    );
    g.add(middle);
    const rings = new T.Group();
    g.add(rings);
    orbits.push(rings);
    for (let i = 0; i < 4; i++) {
      const ring = new T.Mesh(
        new T.TorusGeometry(r * (0.79 + i * 0.126), 0.038 * r, 6, 72),
        new T.MeshStandardMaterial({
          color: bronze,
          metalness: 0.68,
          roughness: 0.28,
          emissive: 0x5a2b09,
        }),
      );
      ring.rotation.set(0.32 * i, 0.66 * i, 0.49 * i);
      rings.add(ring);
      const satellite = new T.Mesh(
        new T.OctahedronGeometry(r * 0.079),
        new T.MeshBasicMaterial({
          color: new T.Color(color).multiplyScalar(3),
        }),
      );
      satellite.position.x = r * (0.79 + i * 0.126);
      ring.add(satellite);
    }
    flare(x, y, z, color, 4.46 * r, 0.55);
    const dial = inlay(1.61 * r, color);
    dial.rotation.x = 0;
    dial.position.z = -0.74 * r;
    dial.material.uniforms.intensity.value = 0.64;
    g.add(dial);
  }
  orrery(0, 10.66, -151, 3.29, azure, 0);
  orrery(-43, 6.44, -159, 5.31, 0xff5616, Math.PI / 2);
  orrery(43, 7.04, -159, 4.44, 0x6adeff, -Math.PI / 2);
  orrery(0, 11.63, -205, 4, 0xb58aff, 0);
  build();
  const water = new T.Mesh(
    new T.PlaneGeometry(190, 190),
    new T.ShaderMaterial({
      uniforms: { clock, field: { value: field } },
      vertexShader: `varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader:
        density +
        `
   uniform float clock;varying vec3 w;
   void main(){
     vec2 uv=w.xz*.012;
     float f=cloud(uv+clock*.003);
     float n=cloud(uv*1.13+f*.033-clock*.006);
     vec3 light=mix(vec3(.062,.71,1.3),vec3(2.52,.24,.016),smoothstep(8.,23.,-w.x));
     vec3 color=light*(.069+n*n*.57+.92*smoothstep(.64,.89,n));
     gl_FragColor=vec4(color,1.);
   ` +
        finish,
    }),
  );
  water.position.set(0, -7.4, -164);
  water.rotation.x = -Math.PI / 2;
  root.add(water);
  const sky = new T.Mesh(
    new T.SphereGeometry(104, 28, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { clock, field: { value: field } },
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
      fragmentShader:
        density +
        `
   uniform float clock;varying vec3 ray;
   void main(){
     vec3 r=normalize(ray);
     vec2 st=vec2(r.x+r.z*.41,r.y*.46+r.z*.21);
     float f=cloud(st*.126+clock*.0007),v=cloud(st*.24+f*.061);
     float band=pow(max(.01,1.-abs(r.y-.22-f*.13)),3.);
     vec3 c=vec3(.002,.009,.029)+vec3(.019,.22,.68)*(band+.21)*v*v;
     c+=vec3(.13,.048,.29)*v*f;
     gl_FragColor=vec4(c,1.);
   ` +
        finish,
    }),
  );
  sky.renderOrder = 9;
  sky.frustumCulled = false;
  root.add(sky);
  const sparks = Float32Array.from({ length: 12000 }, () => rng());
  const dustGeo = new T.BufferGeometry();
  dustGeo.setAttribute("position", new T.BufferAttribute(sparks, 3));
  const dust = new T.Points(
    dustGeo,
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float clock;varying float lum,fire;
    void main(){
     vec3 q=position*vec3(89.,28.,105.)-vec3(44.5,0.,220.);
     q.y=mod(q.y+clock*(.34+position.x*.48),28.);
     q.x+=sin(clock*.42+q.z)*.64;
     vec4 p=modelViewMatrix*vec4(q,1.);
     lum=.52+.48*sin(position.z*771.+clock*1.86);
     fire=smoothstep(12.,26.,-q.x);
     gl_PointSize=clamp(62./max(.35,-p.z),1.,6.);gl_Position=projectionMatrix*p;
    }`,
      fragmentShader: `varying float lum,fire;void main(){
     gl_FragColor=vec4(mix(vec3(.55,1.2,2.2),vec3(2.,.48,.06),fire),lum*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));
   }`,
    }),
  );
  dust.frustumCulled = false;
  root.add(dust);
  const seals = [...gates, exit.z].map((z, j) => {
    const bolt = new T.Group();
    bolt.position.z = z;
    root.add(bolt);
    const tint = new T.Color(j === 3 ? 0xffa63c : 0x588bff);
    const veil = new T.Mesh(
      new T.PlaneGeometry(8.1, 10.4),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { clock, field: { value: field }, tint: { value: tint } },
        transparent: true,
        depthWrite: false,
        vertexShader: plain,
        fragmentShader:
          density +
          `varying vec2 p;uniform float clock;uniform vec3 tint;
    void main(){
      float a=atan(p.y,p.x),r=length(p);
      float m=cloud(p*.052+vec2(0.,-clock*.014));
      float f=cloud(p*.14+vec2(.023*cos(a+clock),.04*m-clock*.022));
      float edge=pow(abs(p.x),8.);
      vec3 c=tint*(.073+f*f*.51+.36*edge+smoothstep(.59,.87,f)*.61);
      gl_FragColor=vec4(c,(1.-smoothstep(.54,1.,p.y+.2*p.x*p.x))*.81);
    ` +
          finish,
      }),
    );
    veil.position.y = 5;
    bolt.add(veil);
    const glyph = inlay(2.72, j === 3 ? amber : azure);
    glyph.rotation.x = 0;
    glyph.position.set(0, 3.65, 0.16);
    glyph.renderOrder = 3;
    bolt.add(glyph);
    return { bolt, glyph };
  });
  const runes = [...plates, ...bells].map((p, j) => {
    const i = j % 4,
      c = tones[i],
      g = inlay(1.78, c);
    g.position.set(p.x, 0.039, p.z);
    root.add(g);
    const text = document.createElement("canvas");
    text.width = text.height = 128;
    const ctx = text.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.font = "bold 76px Georgia";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(numerals[i], 64, 68);
    const tex = new T.CanvasTexture(text);
    const symbol = new T.Mesh(
      new T.PlaneGeometry(1.06, 1.06),
      new T.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        color: new T.Color(c).multiplyScalar(2.4),
      }),
    );
    symbol.position.set(p.x, 1.4, p.z);
    const glow = halo(c, 2.6, 0.35);
    symbol.add(glow);
    root.add(symbol);
    const pillar = new T.Mesh(
      new T.CylinderGeometry(0.38, 1.57, 5, 26, 1, true),
      new T.ShaderMaterial({
        ...transparent,
        uniforms: {
          tone: { value: new T.Color(c) },
          clock,
          intensity: { value: 1 },
        },
        vertexShader: plain,
        fragmentShader: `varying vec2 p;uniform float clock,intensity;uniform vec3 tone;
     void main(){float rays=pow(.5+.5*cos(p.x*69.115+clock+p.y*2.),6.);
     gl_FragColor=vec4(tone,pow(.5-.5*p.y,3.)*(.19+.48*rays)*intensity);
     }`,
      }),
    );
    pillar.position.set(p.x, 2.5, p.z);
    root.add(pillar);
    return { pillar, g, symbol, tex };
  });
  const treasures = coffers.map(({ x, z }, i) => {
    const stand = new T.Mesh(
      new T.CylinderGeometry(0.78, 1.19, 1.05, 8),
      new T.MeshStandardMaterial({ color: bronze, metalness: 0.62 }),
    );
    stand.position.set(x, 0.52, z);
    root.add(stand);
    const twin = inlay(2.6, i ? azure : amber);
    twin.position.set(x, 0.04, z);
    root.add(twin);
    const gem = new T.Mesh(
      new T.OctahedronGeometry(0.51),
      new T.MeshBasicMaterial({
        color: new T.Color(i ? azure : amber).multiplyScalar(2.75),
      }),
    );
    gem.scale.y = 1.87;
    gem.position.set(x, 2, z);
    gem.add(halo(i ? azure : amber, 4, 1.1));
    root.add(gem);
    return { gem, twin };
  });
  return {
    root,
    update(t: number, w: Expedition3D, camera: T.Camera) {
      clock.value = t;
      const v = w.vault;
      const visibleGate = gates.findIndex((_, i) => !unlocked(v, i));
      seals.forEach(({ bolt, glyph }, i) => {
        bolt.visible = i === (visibleGate < 0 ? 3 : visibleGate);
        glyph.rotation.z = t * 0.144;
      });
      orbits.forEach((group) =>
        group.children.forEach((o, i) => {
          o.rotation.y = t * (i % 2 ? -0.28 : 0.23) + i;
          o.rotation.z = t * (0.09 + i * 0.041);
        }),
      );
      runes.forEach(({ pillar, g, symbol }, j) => {
        const i = j % 4;
        const lit =
          j < 4 ? v.held[i] : v.sequence.slice(0, v.played).includes(i);
        const active = j < 4 ? v.charge < 1 : v.played < 4;
        const next = j >= 4 && v.sequence[v.played] === i;
        g.material.uniforms.intensity.value = !active
          ? 0.41
          : lit || next
            ? 2.2
            : 0.86;
        g.rotation.z = t * (i % 2 ? -0.167 : 0.185);
        symbol.visible = active && !lit;
        symbol.position.y = 1.35 + 0.14 * Math.sin(t * 2 + i);
        symbol.quaternion.copy(camera.quaternion);
        pillar.visible = active;
        pillar.material.uniforms.intensity.value = lit || next ? 1.18 : 0.26;
      });
      treasures.forEach(({ gem, twin }, i) => {
        gem.visible = !v.loot[i];
        gem.rotation.y = t * 1.47;
        gem.position.y = 2.05 + Math.sin(t * 2) * 0.17;
        twin.rotation.z = t * 0.25;
      });
    },
    dispose() {
      field.dispose();
      runes.forEach((r) => r.tex.dispose());
      dust.material.dispose();
      dustGeo.dispose();
    },
  };
}
