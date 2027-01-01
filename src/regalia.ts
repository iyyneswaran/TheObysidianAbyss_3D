import * as T from "three";
import { type CombatClass } from "./game";

const tau = Math.PI * 2;
const { sin, cos } = Math;
export const dye: Record<CombatClass, number> = {
  fire: 0xbd0d16,
  ice: 0x205c96,
  healer: 0xc4b77d,
  lightning: 0x643288,
  defense: 0x2a4077,
  earth: 0x786033,
  wind: 0x11716c,
};

let brocade: T.Texture;
export function silk() {
  if (!brocade) {
    brocade = new T.TextureLoader().load("/assets/descent/cope.webp");
    brocade.colorSpace = T.SRGBColorSpace;
    brocade.anisotropy = 4;
  }
  return brocade;
}
// A small shared embroidery atlas. Each design can be dyed independently
// of the fabric, and follows the same folds and wear as the gold border.
const heraldry = {
  fire: "M128 177Q82 164 99 115L109 137Q134 111 119 77Q176 121 151 162L146 130Q114 153 128 177Z",
  ice: "M128 72L128 184M80 100L176 156M80 156L176 100M108 93L128 112L148 93M108 163L128 144L148 163M95 125L111 118L111 98M161 125L145 118L145 98M95 131L111 138L111 158M161 131L145 138L145 158",
  wind: "M81 122L143 122Q178 121 158 95Q140 78 130 102M88 138L151 138Q180 140 164 164M97 152L117 152Q138 153 124 169",
  lightning: "M139 74L97 135L128 135L116 181L162 114L126 114Z",
  healer:
    "M128 77Q102 112 128 171Q154 114 128 77ZM121 159Q104 126 84 125Q84 154 121 159ZM135 159Q152 126 172 125Q172 154 135 159Z",
  earth: "M82 151L128 92L175 151L82 151M103 151L128 123L151 151",
  defense:
    "M128 84Q140 101 165 99Q164 151 128 174Q92 151 91 99Q116 101 128 84ZM128 85L128 174",
  enemy:
    "M79 126Q128 76 177 126Q128 176 79 126ZM128 110L134 126L128 142L122 126Z",
};
let embroidery: T.CanvasTexture;
function insignia() {
  if (embroidery) return embroidery;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ink = canvas.getContext("2d")!;
  ink.strokeStyle = "white";
  ink.fillStyle = "white";
  Object.values(heraldry).forEach((script, i) => {
    ink.save();
    ink.translate((i % 4) * 256, (1 - Math.floor(i / 4)) * 256);
    ink.lineWidth = 6;
    ink.stroke(new Path2D(script));
    ink.lineWidth = 3;
    ink.stroke(
      new Path2D(
        "M128 12L155 58Q212 90 209 128Q203 179 147 203L128 243L109 203Q53 179 47 128Q44 90 101 58Z",
      ),
    );
    ink.beginPath();
    ink.arc(128, 128, 64, 0, tau);
    ink.stroke();
    for (const side of [1, -1]) {
      ink.save();
      ink.translate(128, 128);
      ink.scale(side, 1);
      for (let j = 0; j < 10; j++) {
        const a = (j - 4.5) * 0.251;
        ink.save();
        ink.translate(86 * cos(a), 86 * sin(a));
        ink.rotate(a + 0.465);
        ink.fill(new Path2D("M0 0Q7 -19 27 -29Q23 -9 0 0Z"));
        ink.restore();
      }
      ink.restore();
    }
    ink.restore();
  });
  embroidery = new T.CanvasTexture(canvas);
  embroidery.anisotropy = 2;
  return embroidery;
}
export function mantle(
  role: CombatClass | "enemy",
  gust: T.Vector3,
  simplified = false,
) {
  const tile = Object.keys(heraldry).indexOf(role);
  const geo = new T.PlaneGeometry(
    1,
    1,
    simplified ? 40 : 68,
    simplified ? 16 : 34,
  );
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, -0.6, 0.42), 2.6);
  const fabric = new T.ShaderMaterial({
    side: T.DoubleSide,
    lights: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      insignia: { value: insignia() },
      cell: { value: new T.Vector2(tile % 4, Math.floor(tile / 4)) },
      velvet: { value: silk() },
      dye: { value: new T.Color(role === "enemy" ? 0x472934 : dye[role]) },
      gust: { value: gust },
    },
    vertexShader: `
    uniform vec3 gust;
    varying vec2 fabric;
    varying vec3 point;
    varying float patina;
    varying vec3 clothNormal;
    vec3 drape(vec2 st,out float pleat){
      float s=2.*st.x-1.,v=max(0.,1.-st.y),t=gust.x;
      float billow=sin(5.3*v-t*2.35+s*2.3)+.48*sin(9.*v-t*4.21+s*5.);
      float wind=.79+.165*sin(t*1.71)+gust.y*.29;
      // Advect the pleats with the wind. Multiplying v by elapsed time
      // would make the folds progressively tighter during a long run.
      float weave=s+v*(.041+.017*gust.y)*billow;
      float fold=sin(weave*11.+v*2.3)+.31*sin(weave*22.+v*3.8)+.153*sin(weave*39.+v*1.7);
      float width=.246+.223*v+.057*sin(3.4*v);
      float strain=pow(v,1.64);
      vec3 p=vec3(s*width,.047-1.44*v,.015+.275*v);
      p.z+=.064*fold*(.54+.62*v)+strain*(.179+.27*gust.y+.103*billow)+.144*sin(v*3.);
      p.x+=strain*(.104*wind+.067*billow+gust.z*.175);
      p.y+=strain*(.124*wind+.076*billow+.09*s+.116*gust.y+.077*sin(9.*s+2.*t));
      pleat=fold;
      return p;
    }
    void main(){
      float unused;
      vec3 p=drape(uv,patina);
      // Differentiate the continuous drape, then interpolate normals instead
      // of highlighting the broad triangles of the laptop mesh.
      vec3 tangent=drape(uv+vec2(.004,0.),unused)-p;
      vec3 fall=drape(uv-vec2(0.,.004),unused)-p;
      clothNormal=normalize(cross(mat3(modelMatrix)*fall,mat3(modelMatrix)*tangent));
      // Ragged hems affect the silhouette, not the sheen of the cloth.
      float s=2.*uv.x-1.;
      p.y+=pow(1.-uv.y,4.)*(.017*sin(37.*s)+.009*sin(79.*s));
      fabric=uv;
      vec4 w=modelMatrix*vec4(p,1.);
      point=w.xyz;
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader: `
    varying float patina;varying vec3 point;varying vec2 fabric;
    varying vec3 clothNormal;
    uniform sampler2D velvet,insignia;uniform vec3 dye;
    uniform vec2 cell;
    #if NUM_POINT_LIGHTS > 0
      struct PointLight {vec3 position;vec3 color;float distance;float decay;};
      uniform PointLight pointLights[NUM_POINT_LIGHTS];
    #endif
    void main(){
      vec3 tex=texture2D(velvet,fabric).rgb;
      float age=fract(sin(dot(floor(fabric*vec2(256.,55.)),vec2(71.,49.)))*2475.);
      float notch=pow(abs(sin(46.*fabric.x+2.*sin(fabric.x*11.))),32.);
      if(fabric.y<.004*age+.028*notch*(.4+age))discard;
      float stitch=smoothstep(.025,.145,tex.r-tex.b);
      vec3 base=mix((dye*.93+vec3(.012,.011,.009))*(.14+3.18*tex.g),tex*.893,stitch);
      vec2 crest=(fabric-vec2(.5,.598))*vec2(2.05,3.22)+.5;
      float gold=texture2D(insignia,(cell+clamp(crest,.01,.99))/vec2(4.,2.)).r;
      gold*=.53+.34*age;
      stitch=max(stitch,gold);
      base=mix(base,vec3(.554,.333,.114)*(.3+2.1*tex.r),gold);
      vec3 n=normalize(clothNormal);
      vec3 v=normalize(cameraPosition-point);
      vec3 L=normalize(vec3(.1,.42,-1.));
      float rim=pow(max(0.,1.-abs(dot(n,v))),3.);
      float fold=clamp(.704+.27*patina,.27,1.)*mix(.51,1.,smoothstep(.065,.4,fabric.y));
      float glow=pow(abs(dot(n,L)),2.);
      float grazing=pow(max(0.,dot(reflect(-v,n),L)),9.);
      vec3 c=base*(vec3(.41,.53,.72)+vec3(.89,.95,1.26)*(glow*.79+rim))*fold;
      c+=vec3(1.,.66,.31)*(.057*rim+.18*stitch*grazing)*fold;
      c+=dye*(.058*rim+.028*glow)*smoothstep(.48,1.,1.-fabric.y);
      c+=stitch*vec3(.1,.075,.046)*fold;
      #if NUM_POINT_LIGHTS > 0
        vec3 p=(viewMatrix*vec4(point,1.)).xyz;
        vec3 eyeNormal=mat3(viewMatrix)*n;
        for(int i=0;i<NUM_POINT_LIGHTS;i++){
          vec3 delta=pointLights[i].position-p;
          float dist=length(delta);
          float fade=1.-smoothstep(0.,pointLights[i].distance,dist);
          float scattering=.24+.71*abs(dot(eyeNormal,delta/max(.001,dist)));
          vec3 energy=pointLights[i].color*fade*scattering/(1.4+dist*dist);
          c+=min(vec3(1.8),energy)*(.52*base+.036+stitch*.073);
        }
      #endif
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  return { geo, fabric };
}
