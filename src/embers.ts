import * as T from "three";
import { turbulence, density } from "./sorcery";

// Smoke and hot gases separate as each parcel rises. All hearths share a
// draw call. The breath uses the same flow field in a moving local frame.
export function combustion(hearths: T.Vector3[], clock: { value: number }) {
  const field = turbulence();
  const random = `
    float rnd(float x){return fract(sin(x*9.819+1.733)*47373.51);}
    varying vec2 st;
    varying vec4 data;
    uniform float clock,energy;
  `;
  const frag =
    density +
    random +
    `
    void main(){
      vec2 p=st*2.-1.;
      float age=data.x;
      vec2 sampleUV=vec2(p.x*.047,p.y*.054-clock*.074)+data.z*13.15;
      float warp=texture2D(field,sampleUV*.61).r;
      float f=cloud(sampleUV+vec2(.079*warp,.007*age));
      p.x+=.52*(f-.5)+.37*(warp-.49);
      float r=length(p);
      float heat=clamp(.91-.76*r+1.64*(f-.5)-.6*age,.0,1.);
      vec3 c=mix(vec3(.47,.016,.0004),vec3(3.1,.46,.014),smoothstep(.06,.48,heat));
      c+=vec3(3.36,2.58,.87)*smoothstep(.43,.84,heat);
      float alpha=(1.-smoothstep(.59,1.,r))*(1.-smoothstep(.68,1.,age))*smoothstep(.01,.27,heat);
      if(data.w>.5){
        alpha=exp(-dot(st*2.-1.,st*2.-1.)*4.)*(1.-age);
        c=vec3(6.7,2.8,.51);
      }
      gl_FragColor=vec4(c,alpha*data.y);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  function mesh(count: number, flame: boolean) {
    const mat = new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { field: { value: field }, clock, energy: { value: 1 } },
      vertexShader:
        random +
        `
        void main(){
          st=uv;
          float id=float(gl_InstanceID)+1.;
          float k=rnd(id),q=rnd(id+3.),f=rnd(id+11.);
          float spark=step(.57,k);
          vec3 p=instanceMatrix[3].xyz;
          float u=fract(clock*(1.32+q*.83)+f);
          float a=id*2.4+u*2.72;
          vec2 radius=vec2(cos(a),sin(a));
          ${
            flame
              ? `
            u=fract(k+clock*(.95+.39*f));
            vec4 A=modelViewMatrix*vec4(0.,.5,0.,1.);
            vec4 B=modelViewMatrix*vec4(0.,-.5,0.,1.);
            vec4 v=mix(A,B,u);
            v.xy+=radius*(.04+u*1.76)*q*(1.+spark*.72);
            float size=(.51+2.31*u)*(.67+.57*f);
            vec2 along=normalize(B.xy-A.xy+.00001);
            v.xy+=mat2(along.y,-along.x,along.x,along.y)*position.xy*
             mix(vec2(size,1.72*size),vec2(.044,.47),spark);
            data=vec4(u*.71,.19*smoothstep(3.,8.5,-v.z)*(.32+.68*u)*mix(.39,1.,smoothstep(.08,.38,length(A.xy/A.z-B.xy/B.z)))*smoothstep(.0,.047,u)*(1.-smoothstep(.8,1.,u)),k,spark);
          `
              : `
            p.xz+=radius*(.14+.21*f+spark*.36)*(.97-.55*u)+vec2(.28,.12)*u;
            p.y+=.13+u*(.72+.43*k+spark*.92);
            vec4 v=modelViewMatrix*vec4(p,1.);
            v.xy+=position.xy*mix(vec2(.72,1.13)*(.62+q*.47),vec2(.016,.083),spark);
            data=vec4(u,.36*smoothstep(.5,2.3,-v.z)*(1.-smoothstep(35.,47.,-v.z)),k,spark);
          `
          }
          // Retire faded particles before rasterization. A card passing
          // through the lens can otherwise cover the whole frame.
          if(data.y<.002){gl_Position=vec4(2.,2.,2.,1.);return;}
          data.y*=energy;
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader: frag,
    });
    const m = new T.InstancedMesh(new T.PlaneGeometry(), mat, count);
    m.frustumCulled = false;
    return m;
  }
  const torches = mesh(hearths.length * 24, false),
    plume = mesh(132, true);
  const trans = new T.Matrix4();
  for (let j = 0; j < torches.count; j++)
    torches.setMatrixAt(
      j,
      trans.makeTranslation(...hearths[Math.floor(j / 24)].toArray()),
    );
  return {
    torches,
    plume,
    budget(reduced: boolean, adaptive: boolean) {
      plume.count = reduced ? 48 : adaptive ? 80 : 132;
      plume.material.uniforms.energy.value = 132 / plume.count;
    },
    dispose: () => field.dispose(),
  };
}
