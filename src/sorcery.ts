import * as T from "three";
import { randomStream, type CombatClass } from "./game";
import { halo } from "./citadel";

// Shared, repeating density field for fBm. Avoid evaluating eight hashes per
// octave on every fragment of the overlapping wisps.
export function turbulence() {
  const random = randomStream(2513);
  const bytes = Uint8Array.from({ length: 128 * 128 }, () => random() * 256);
  const tex = new T.DataTexture(bytes, 128, 128, T.RedFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
export const density = `
uniform sampler2D field;
float cloud(vec2 q){
 return .54*texture2D(field,q).r+.29*texture2D(field,q*2.13+.31).r+.17*texture2D(field,q*5.27-.18).r;
}`;

function quads(count: number) {
  const geo = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry();
  geo.index = quad.index;
  geo.attributes = quad.attributes;
  geo.instanceCount = count;
  return geo;
}
const additive = {
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
};
const end = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const random = `
float seed(float n){return fract(sin(n*117.6+2.2)*13897.25);}
`;
const types: Record<CombatClass, number> = {
  fire: 0,
  ice: 1,
  earth: 2,
  lightning: 3,
  wind: 4,
  healer: 5,
  defense: 6,
};
export function burst(field: T.Texture) {
  const root = new T.Group();
  const uniforms = {
    field: { value: field },
    magic: { value: new T.Color() },
    phase: { value: 0 },
    kind: { value: 0 },
    size: { value: 1 },
    power: { value: 1 },
    salt: { value: 0 },
    small: { value: 0 },
  };
  const sigil = new T.Mesh(
    new T.PlaneGeometry(2.22, 2.22),
    new T.ShaderMaterial({
      ...additive,
      uniforms,
      side: T.DoubleSide,
      vertexShader: `varying vec2 st;void main(){st=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        density +
        `
      uniform vec3 magic;uniform float phase,power,kind;
      varying vec2 st;
      void main(){
       float r=length(st);
       float a=atan(st.y,st.x)+phase*.38;
       float grit=cloud(st*.16+phase*.038);
       float u=abs(fract(a*4.4563384)-.5);
       float arrow=abs(abs(r-.876)*8.2+u-.31);
       float rune=min(arrow*.104,abs(r-.893)+abs(u-.374)*.16);
       float seal=min(abs(r-.952),min(abs(r-.968),abs(r-.815)));
       float petal=abs(r-.622-.176*cos(a*7.));
       float line=min(seal,min(rune,petal));
       float aa=max(fwidth(r)*.72,.0027);
       float ink=1.-smoothstep(.0015,aa+.002,line);
       float rim=exp(-abs(r-.96+.083*(grit-.5))*23.);
       float sparks=smoothstep(.56,.85,grit)*rim;
       vec3 hot=mix(magic,vec3(1.),.29);
       vec3 col=magic*(rim*.8+.16*exp(-r*3.)+1.65*sparks)+hot*ink*(.24+.87*grit);
       float fade=smoothstep(.005,.11,phase)*(1.-smoothstep(.28,.98,phase));
       gl_FragColor=vec4(col*power,fade*(1.-smoothstep(.994,1.1,r)));
      ` +
        end,
    }),
  );
  sigil.rotation.x = -Math.PI / 2;
  // Quads are oriented along their instantaneous velocity in eye space. Their
  // bases drift with the wave front, then separate into ballistic embers.
  const filaments = new T.Mesh(
    quads(292),
    new T.ShaderMaterial({
      ...additive,
      uniforms,
      vertexShader:
        random +
        `
   uniform float size,phase,kind,power,salt,small;
   varying vec2 st;varying vec3 data;
   void main(){
     float id=float(gl_InstanceID)+salt;
     float s=seed(id),k=seed(id+754.4),h=seed(id+133.5);
     float u=clamp((phase-.12*h)*(1.+.42*k),0.,1.);
     float reach=1.-pow(1.-u,3.);
     float angle=id*2.39996+u*(kind==4.?4.6:.62);
     float dist=size*(.21+.85*sqrt(s))*reach;
     vec2 ray=vec2(cos(angle),sin(angle));
     float rise=(.5+3.*k)*power;
     float y=u*rise*2.46-u*u*5.;
     float v=rise*2.46-10.*u;
     if(kind>=4.) {y=u*rise;v=rise;}
     y+=.09;
     if(small>.5){y-=1.72*u;dist*=1.34;}
     vec4 p=modelViewMatrix*vec4(dist*ray.x,y,dist*ray.y,1.);
     vec3 velocity=vec3(ray.x*size*(1.-u),v,ray.y*size*(1.-u));
     vec2 axis=normalize((modelViewMatrix*vec4(velocity,0.)).xy+vec2(.001));
     float width=.014+.032*h;
     float len=.046+.019*length(velocity)*h;
     float shard=(kind==1.||kind==2.)&&k>.73 ? 1.:0.;
     if(shard>.5){len*=4.;width*=4.5;}
     float alpha=step(.0001,u)*(1.-smoothstep(.32,1.,u))*smoothstep(.25,2.,-p.z);
     if(alpha<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
     st=uv*2.-1.;
     data=vec3(k,alpha,shard);
     p.xy+=mat2(axis.y,-axis.x,axis.x,axis.y)*(position.xy*vec2(width,len))*power;
     gl_Position=projectionMatrix*p;
   }`,
      fragmentShader:
        `
   uniform vec3 magic;
   varying vec2 st;varying vec3 data;
   void main(){
     float spark=exp(-dot(st,st)*3.6);
     float ice=(1.-smoothstep(.71,.96,abs(st.x)+abs(st.y)))*(.54+.44*sign(st.x+.23*st.y));
     float v=mix(spark,ice,data.z);
     gl_FragColor=vec4((magic*2.75+vec3(.77,.64,.49)*v)*(.49+data.x),v*data.y);
   ` + end,
    }),
  );
  const wisps = new T.Mesh(
    quads(67),
    new T.ShaderMaterial({
      ...additive,
      uniforms,
      vertexShader:
        random +
        `
    uniform float phase,size,kind,power,salt,small;
    varying vec2 st;varying vec3 attr;
    void main(){
      float id=float(gl_InstanceID)+salt;
      float a=seed(id),b=seed(id+23.),c=seed(id+150.);
      float u=clamp((phase-.15*b)*(1.+.43*c),0.,1.);
      float theta=id*2.39996+u*(kind==4.?4.:.44);
      float r=size*(.53+.456*a)*(1.-pow(1.-u,3.));
      float height=(.68+2.1*b)*power;
      float width=(.58+.76*b)*power;
      if(kind==3.){height*=3.;width*=1.61;}
      if(kind==4.){height*=.63;width*=1.71;}
      if(small>.5){height*=.37;width*=.49;}
      if(kind==3.&&mod(id,4.)>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
      float y=height*(.44+.47*u);
      vec4 p=modelViewMatrix*vec4(r*cos(theta),y-.18,r*sin(theta),1.);
      float fade=smoothstep(.0,.11,u)*(1.-smoothstep(.17,.94,u))*smoothstep(1.51,4.,-p.z);
      if(fade<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
      attr=vec3(c,u,fade);
      st=uv;
      p.xy+=position.xy*vec2(width,height);
      gl_Position=projectionMatrix*p;
    }`,
      fragmentShader:
        density +
        `
    varying vec2 st;varying vec3 attr;
    uniform float kind;
    uniform vec3 magic;
    void main(){
      vec2 q=st+attr.x*27.;
      float n=cloud(q*vec2(.046,.057)-vec2(.008,.094)*attr.y);
      float s=abs(2.*st.x-1.+(n-.5)*st.y*1.6);
      float flame=1.-st.y*.92-s*.86+(n-.55)*1.54;
      float core=smoothstep(.12,.94,flame);
      float edge=smoothstep(.0,.19,st.y)*(1.-smoothstep(.75,1.,st.y))*(1.-smoothstep(.32,.50,abs(st.x-.5)));
      vec3 col=magic*(.4+core*1.9);
      if(kind==0.){col=mix(vec3(.76,.026,.002),vec3(2.22,.56,.043),core*core)+vec3(.92,.82,.31)*pow(core,8.);}
      if(kind==3.){
        float arc=st.x-.5+(n-.5)*1.06;
        float branch=arc+max(0.,.72-st.y)*(.48+attr.x*.37)+.18*(cloud(q*.123)-.5);
        float d=abs(arc);
        core=.23*exp(-17.*d)+1.09*exp(-186.*d)+.74*exp(-210.*abs(branch));
        col=magic*1.84+core*vec3(.93);
      }
      if(kind==4.)core*=.56;
      if(kind==5.||kind==6.)core*=.41;
      if(kind==0.)core*=.72;
      gl_FragColor=vec4(col,edge*core*attr.z);
    ` +
        end,
    }),
  );
  wisps.frustumCulled = filaments.frustumCulled = false;
  const flash = halo(0xffffff, 1, 1);
  // A narrow core and a soft shoulder on each trail. The 3D paths are
  // regenerated from the cast ID so all clients see the same impact.
  const strips = new T.InstancedBufferGeometry();
  const grid = new T.PlaneGeometry(1, 1, 1, 96);
  strips.index = grid.index;
  strips.attributes = grid.attributes;
  const traces = new T.Mesh(
    strips,
    new T.ShaderMaterial({
      ...additive,
      uniforms,
      side: T.DoubleSide,
      vertexShader:
        random +
        `
      uniform float kind,power,phase,size,small,salt;
      varying vec2 tex;
      varying vec3 data;
      void main(){
        float index=float(gl_InstanceID);
        float id=index+salt*15.;
        float a=seed(id+8.),k=seed(id),q=seed(id+51.);
        float t=clamp((phase-.083*q)*(1.+a*.71),0.,1.);
        float lengthRatio=uv.y;
        float theta=id*2.39996;
        vec3 ray=vec3(cos(theta),.36+k*1.83,sin(theta));
        float stretch=min(2.,size*.31)+.7;
        float reach=(.35+.94*q)*stretch*power;
        vec3 p; vec3 axis;
        float width=0.;
        float alpha=smoothstep(.0,.034,t)*(1.-smoothstep(.13,.61,t));
        if(kind==3.){
          float v=uv.y;
          vec2 bolt=vec2(sin(theta),cos(theta));
          float event=floor(phase*18.+q*2.);
          float r=small>.5?.23:size*(.14+.71*a);
          float h=(small>.5?2.:12.)*(.51+.83*q);
          float noise=seed(id+event+v*173.);
          float zig=(.015*(noise-.5)+sin(v*24.+event)*.009+.024*sin(v*8.+id)+.004*sin(v*111.+k*8.))*h*min(1.,v*6.);
          p=vec3(bolt.x*r+zig,v*h+.086,bolt.y*r+zig*.38)+ray*v*1.26;
          axis=vec3(.0,1.,.0);
          alpha*=1.-smoothstep(.3,1.,v);
          alpha*=.36+.62*seed(event+id);
          width=(.045+.15*(1.-v))*power*(.46+.78*noise);
        }else{
          float tip=1.-pow(1.-t,3.);
          float u=max(0.,tip-(1.-uv.y)*(.12+.31*k));
          p=ray*u*reach;
          p.y+=.1-u*u*reach*.57;
          axis=ray;
          width=(.042+.082*k)*power;
          if(mod(index,5.)<.5&&small<.5){
            float arc=theta+phase*7.+uv.y*1.86;
            float r=reach*(.4+tip*.99);
            p=vec3(sin(arc)*r,.24+.22*sin(arc+id)+uv.y*.46,cos(arc)*r);
            axis=vec3(cos(arc),.08,-sin(arc));
            width*=1.42;
          }
        }
        vec4 v=modelViewMatrix*vec4(p,1.);
        vec2 tangent=normalize((modelViewMatrix*vec4(axis,0.)).xy+vec2(.00001));
        float taper=sin(3.14159*lengthRatio);
        v.xy+=vec2(-tangent.y,tangent.x)*position.x*width*(kind==3.?1.:.16+.87*taper);
        tex=uv*2.-1.;
        data=vec3(alpha*smoothstep(.8,3.4,-v.z),k,taper);
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader:
        `
      varying vec2 tex;
      varying vec3 data;
      uniform vec3 magic;
      uniform float kind;
      void main(){
        float h=abs(tex.x);
        float line=exp(-h*6.)+.41*exp(-h*2.8);
        vec3 c=kind==3.?vec3(.14,.44,1.):magic;
        vec3 core=mix(c,vec3(1.,.94,.85),.81);
        gl_FragColor=vec4((3.+2.*data.y)*c+core*line*4.,line*data.x*(kind==3.?1.:data.z));
      ` + end,
    }),
  );
  traces.frustumCulled = false;
  root.add(filaments, sigil, wisps, flash, traces);
  root.visible = false;
  return {
    root,
    show(
      color: number,
      role: CombatClass,
      id: number,
      u: number,
      radius: number,
      hit: boolean,
      ult: boolean,
      reduced: boolean,
    ) {
      uniforms.magic.value.set(color);
      uniforms.kind.value = types[role];
      uniforms.salt.value = id % 317;
      uniforms.phase.value = u;
      uniforms.size.value = radius;
      uniforms.power.value = ult ? 1.57 : hit ? 0.72 : 1;
      uniforms.small.value = +hit;
      filaments.geometry.instanceCount = hit ? 62 : ult ? 292 : 167;
      wisps.geometry.instanceCount = hit ? 11 : ult ? 66 : 52;
      if (role === "lightning") wisps.geometry.instanceCount = hit ? 4 : 24;
      if (reduced) {
        filaments.geometry.instanceCount = Math.ceil(
          filaments.geometry.instanceCount * 0.67,
        );
        if (role !== "lightning")
          wisps.geometry.instanceCount = Math.ceil(
            wisps.geometry.instanceCount * 0.64,
          );
      }
      const r = radius * (1 - (1 - u) ** 3);
      traces.visible =
        u < 0.59 &&
        (role === "lightning" ||
          role === "fire" ||
          role === "earth" ||
          role === "ice");
      strips.instanceCount =
        role === "lightning"
          ? hit
            ? 2
            : ult
              ? 10
              : 5
          : hit
            ? 7
            : ult
              ? 23
              : 15;
      if (reduced && role !== "lightning")
        strips.instanceCount = Math.ceil(strips.instanceCount * 0.65);
      sigil.visible = !hit;
      sigil.scale.setScalar(r);
      flash.position.y = hit ? 0 : 0.45;
      flash.scale.setScalar(Math.min(6, radius * 2.6) * (1 - u));
      flash.material.uniforms.tint.value.copy(uniforms.magic.value);
      flash.material.uniforms.power.value = (1 - u) ** 4 * (hit ? 3.7 : 1.25);
    },
  };
}

// The tail follows positive local Z, opposite the direction of travel.
export function trail(tint: T.Color, clock: { value: number }, staff = false) {
  const sparks = new T.Mesh(
    quads(staff ? 41 : 104),
    new T.ShaderMaterial({
      ...additive,
      uniforms: { tint: { value: tint }, clock, staff: { value: staff } },
      vertexShader:
        random +
        `
      uniform float clock;uniform bool staff;varying vec2 st; varying float fade;
      void main(){
        float id=float(gl_InstanceID),k=seed(id),h=seed(id+211.);
        float u=fract(k+clock*(staff?.75+h*.69:2.8+h));
        float a=id*2.4+u*(staff?2.8:4.);
        float r=.046+h*.104+u*(staff?.062:.236);
        vec3 q=vec3(r*cos(a),r*sin(a),2.67*u);
        if(staff) q=vec3(r*cos(a)+.074*u,.63*u-.07,r*sin(a));
        vec4 p=modelViewMatrix*vec4(q,1.);
        vec2 axis=staff?vec2(.23,.98):normalize(modelViewMatrix[2].xy+.001);
        float wide=(.019+.045*k)*(1.-u)*(staff?.68:1.);
        p.xy+=mat2(axis.y,-axis.x,axis.x,axis.y)*position.xy*vec2(wide,wide*(staff?2.:4.35));
        fade=(1.-u)*smoothstep(.15,.7,-p.z);st=uv*2.-1.;
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader:
        `
     uniform vec3 tint;varying float fade;varying vec2 st;
     void main(){
       float k=exp(-dot(st,st)*3.9);
       gl_FragColor=vec4(tint*4.+k*vec3(.7,.55,.24),k*fade);
     ` + end,
    }),
  );
  sparks.frustumCulled = false;
  return sparks;
}
