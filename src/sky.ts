import { turbulence, density } from "./sorcery";
import * as T from "three";
import { randomStream } from "./game";

// Infinite-distance storm layer. Its horizon tracks the camera direction only.
// The castle, bridge, crags and sparks are all in world space.
export function sky(scene: T.Scene) {
  const map = new T.TextureLoader().load("/storm.png");
  map.colorSpace = T.SRGBColorSpace;
  const dome = new T.Mesh(
    new T.SphereGeometry(1, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { storm: { value: map } },
      vertexShader: `varying vec3 ray;
   void main(){
     ray=position;
     gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*ray,1.)).xyww;
   }`,
      fragmentShader: `uniform sampler2D storm;varying vec3 ray;
   void main(){
     vec3 d=normalize(ray);
     vec3 sun=normalize(vec3(.059,.411,-1.));
     vec3 right=normalize(cross(sun,vec3(0,1,0)));
     vec3 up=cross(right,sun);
     vec2 uv=vec2(.50,.664)+vec2(dot(d,right)*.382,dot(d,up)*.68)/max(.32,dot(d,sun));
     vec2 mirrored=1.-abs(mod(uv,2.)-1.);
     vec3 c=texture2D(storm,mirrored).rgb;
     vec3 outer=texture2D(storm,vec2(.07+.08*sin(5.*d.x+3.*d.z),clamp(.43+.58*d.y,.04,.98))).rgb;
     float edge=smoothstep(.41,.65,max(abs(uv.x-.5),abs(uv.y-.5)));
     c=mix(c,outer,max(edge,1.-smoothstep(.43,.66,dot(d,sun))));
     c*=vec3(1.01,1.12,1.41)+c*c*.87;
     float edgeDist=distance(sun,d);
     float corona=exp(-abs(edgeDist-.089)*286.);
     c+=vec3(.56,.207,.046)*corona;
     float bank=1.-smoothstep(-.21,.19,d.y);
     c=mix(c,vec3(.18,.19,.205),bank*.68);
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = 10;
  scene.add(dome);
  const rand = randomStream(527);
  // Banks of moving ash at the cliff edge catch the backlight. The lit haze
  // uses one instanced pass. The near-camera fade keeps the reticle readable.
  const wind = { value: 0 },
    field = turbulence();
  const banks = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms: { time: wind, field: { value: field } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 st;varying vec3 shade;varying float seed;
    void main(){
     seed=float(gl_InstanceID);
     st=uv;
     vec4 center=viewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
     float lit=abs(instanceMatrix[3].x);
     float heat=1.-smoothstep(-16.,18.,instanceMatrix[3].z);
     float alpha=smoothstep(2.,10.,-center.z);
     if(alpha<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
     shade=vec3(heat,alpha,lit);
     center.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
     gl_Position=projectionMatrix*center;
    }`,
      fragmentShader:
        density +
        `
      uniform float time;
      varying vec2 st;varying vec3 shade;varying float seed;
      void main(){
        vec2 q=st*2.-1.;
        float f=1.-smoothstep(.04,.98,dot(q,q));
        vec2 p=st*vec2(.094,.032)+seed*.183-vec2(.003,.0006)*time;
        float v=cloud(p+.009*cloud(p*1.75+.004*time));
        float d=smoothstep(.28,.73,v)*f*shade.y;
        vec3 c=mix(vec3(.106,.139,.195),vec3(.39,.29,.216),shade.x*.61);
        c+=vec3(.31,.103,.019)*smoothstep(8.,14.,shade.z)*shade.x;
        gl_FragColor=vec4(c,d*(.26+.27*shade.x));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
    42,
  );
  for (let i = 0; i < banks.count; i++) {
    const off = i < 28,
      high = i < 10;
    const x = (i % 2 ? 1 : -1) * (off ? 7.9 + rand() * 10 : rand() * 11);
    const z = off
      ? -32 + rand() * 38
      : i > 38
        ? -50 + rand() * 9
        : rand() * 26 + 4;
    const y = high
      ? 3 + rand() * 6
      : off
        ? rand() * 3 - 0.54
        : rand() * 0.67 + (i > 38 ? 4.1 : 0);
    banks.setMatrixAt(
      i,
      new T.Matrix4()
        .makeScale(
          off ? 17 + rand() * 11 : 9 + rand() * 8,
          high ? 7 + rand() * 5 : off ? 3 + rand() * 4 : 0.95 + rand() * 1.28,
          1,
        )
        .setPosition(x, y, z),
    );
  }
  banks.frustumCulled = false;
  banks.renderOrder = -3;
  scene.add(banks);
  const points = new Float32Array(1900 * 3);
  for (let i = 0; i < points.length; i++) points[i] = rand();
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.BufferAttribute(points, 3));
  const ash = new T.Points(
    geom,
    new T.ShaderMaterial({
      uniforms: { time: wind },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float time;varying float power;
   void main(){
     vec3 span=vec3(34.,14.,38.);
     vec3 offset=vec3(.44*time+sin(time+position.x*56.),time*(.42+position.y*.71),.4*cos(1.2*time+position.z*81.));
     vec3 p=mod(position*span+offset-cameraPosition,span)-span*.5;
     vec4 v=viewMatrix*vec4(cameraPosition+p,1.);
     float seed=fract(311.5*position.z);
     power=(1.-smoothstep(10.,17.,length(p)))*smoothstep(.5,2.,-v.z)*(.42+.4*sin(seed*65.+time*2.3));
     gl_PointSize=clamp((6.+seed*seed*24.)/max(.2,-v.z),1.,12.);
     gl_Position=projectionMatrix*v;
   }`,
      fragmentShader: `varying float power;
   void main(){
     vec2 p=gl_PointCoord-.5;p.x+=p.y*.32;
     float r=dot(p,p*vec2(2.,1.));
     gl_FragColor=vec4(vec3(3.,.69,.065)*(exp(-r*54.)+.19*exp(-r*12.)),power);
   }`,
    }),
  );
  ash.frustumCulled = false;
  scene.add(ash);
  return {
    update(t: number) {
      wind.value = t;
    },
    dispose() {
      field.dispose();
      map.dispose();
      geom.dispose();
      ash.material.dispose();
    },
  };
}
