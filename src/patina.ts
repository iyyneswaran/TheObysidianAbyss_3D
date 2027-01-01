import * as T from "three";
import { entry, braziers } from "./kingdom";
import { palette } from "./actors";
import type { Expedition3D } from "./game";

import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
export async function cityMaps(loader: GLTFLoader) {
  const { scene: kit } = await loader.loadAsync("/assets/descent/lethara.glb");
  return {
    kit,
    dispose() {
      kit.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    },
  };
}
export type CityMaps = Awaited<ReturnType<typeof cityMaps>>;

// Each channel is a ground-space field. Static occlusion, wet earth and fire
// pools can be evaluated once for the whole kingdom instead of per pixel.
export function bakeCourt() {
  const w = 384,
    h = 2048,
    ppm = 6;
  const values = new Uint8Array(w * h * 4);
  const sheet = new T.DataTexture(values, w, h);
  sheet.minFilter = sheet.magFilter = T.LinearFilter;
  sheet.needsUpdate = true;
  function stain(
    x: number,
    z: number,
    rx: number,
    rz: number,
    channel: number,
    strength: number,
  ) {
    const a = (x + 32) * ppm,
      b = (entry + 10 - z) * ppm;
    rx *= ppm;
    rz *= ppm;
    for (
      let j = Math.max(0, Math.floor(b - rz));
      j < Math.min(h, b + rz + 1);
      j++
    ) {
      const t = ((j - b) / rz) ** 2;
      for (
        let i = Math.max(0, Math.floor(a - rx));
        i < Math.min(w, a + rx + 1);
        i++
      ) {
        const v = 1 - t - ((i - a) / rx) ** 2;
        if (v <= 0) continue;
        const p = 4 * (i + w * j) + channel;
        values[p] = Math.max(values[p], Math.min(255, 255 * v * v * strength));
      }
    }
  }
  return { sheet, stain };
}

// Instance red values outside the colour gamut identify carved courses,
// timber, iron, recessed leaded glass and thin blades of vegetation.
export function mineral(
  floor: T.ShaderMaterial,
  wall: T.ShaderMaterial,
  clock: { value: number },
  sheet: T.Texture,
) {
  const strikes = Array.from({ length: 3 }, () => new T.Vector4(0, 0, 0, 0));
  const colors = strikes.map(() => new T.Color());
  const contact = Array.from({ length: 8 }, () => new T.Vector3(0, 0, 0));
  const bowls = [new T.Vector3(), new T.Vector3()];
  const uniform = {
    flames: { value: bowls },
    ...T.UniformsUtils.clone(T.UniformsLib.lights),
    clock,
    albedo: floor.uniforms.albedo,
    micro: floor.uniforms.normalTex,
    stone: wall.uniforms.albedo,
    ashlar: wall.uniforms.normalTex,
    mask: { value: sheet },
    sunset: { value: 0 },
    reduced: { value: false },
    packedMap: wall.uniforms.finish,
    flash: floor.uniforms.pulseOrigin,
    hue: floor.uniforms.hue,
    strikes: { value: strikes },
    colors: { value: colors },
    contact: { value: contact },
  };
  const mat = new T.ShaderMaterial({
    uniforms: uniform,
    lights: true,
    vertexColors: true,
    vertexShader: `
 varying vec3 w,n,tint;
 uniform float clock;
 #ifdef USE_SHADOWMAP
   uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
   varying vec4 shadowUV;
 #endif
 void main(){
    mat3 m=mat3(instanceMatrix);
    vec3 d=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
    n=normalize(mat3(modelMatrix)*m*(normal/max(vec3(.000001),d)));
    w=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    #ifdef USE_INSTANCING_COLOR
       tint=instanceColor;
    #else
       tint=vec3(floor(color.r*255.+.5),color.g,color.b);
    #endif
    #ifdef USE_SHADOWMAP
      shadowUV=directionalShadowMatrix[0]*vec4(w+.022*n,1.);
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 }`,
    fragmentShader: `
 #include <common>
 #include <packing>
 varying vec3 w,n,tint;
 uniform sampler2D stone,micro,albedo,mask,ashlar,packedMap;
 uniform float sunset;
 uniform bool reduced;
 uniform vec3 flash,hue,colors[3],contact[8],flames[2];
 uniform vec4 strikes[3];
 uniform float clock;
 #ifdef USE_SHADOWMAP
  uniform sampler2D directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
  varying vec4 shadowUV;
 #endif
 float shade(){
 #ifdef USE_SHADOWMAP
   vec3 q=shadowUV.xyz/shadowUV.w;
   float dist=max(abs(q.x-.5),abs(q.y-.5));
   if(dist>.5||q.z>1.||q.z<0.)return 1.;
   vec2 px=1./vec2(textureSize(directionalShadowMap[0],0));
   vec2 base=floor(q.xy/px-.5)+.5;
   vec2 t=q.xy/px-base;
   vec4 z=vec4(
    unpackRGBAToDepth(texture2D(directionalShadowMap[0],px*base)),
    unpackRGBAToDepth(texture2D(directionalShadowMap[0],px*(base+vec2(1.,0.)))),
    unpackRGBAToDepth(texture2D(directionalShadowMap[0],px*(base+vec2(0.,1.)))),
    unpackRGBAToDepth(texture2D(directionalShadowMap[0],px*(base+1.))));
   vec4 shadow=step(vec4(q.z-.00076),z);
   return mix(mix(mix(shadow.x,shadow.y,t.x),mix(shadow.z,shadow.w,t.x),t.y),1.,smoothstep(.39,.5,dist));
 #else
   return 1.;
 #endif
 }
 float sat(float a){return clamp(a,0.,1.);}
 vec3 air(vec3 c,float d,float y,vec3 v,float cloud,vec3 L){
    float haze=1.-exp(-max(0.,d-6.)*(.0079+.011*exp(-abs(y)*.596)));
    haze=mix(haze,1.,smoothstep(58.,117.,d));
    vec3 fog=mix(vec3(.048,.085,.149),vec3(.128,.092,.099),sunset)+vec3(.081,.139,.214)*pow(sat(dot(-v,L)),15.);
    float halo=pow(sat(dot(-v,normalize(vec3(-.211,.288,-1.)))),8.);
    fog+=vec3(.061,.092,.145)*halo;
    // Towers break the light above the low-lying river fog.
    fog*=mix(1.,.44,smoothstep(4.,29.,y));
    fog+=vec3(.097,.158,.185)*exp(-abs(y-.56)*1.19)*smoothstep(.18,.34,cloud);
    return mix(c,fog,haze);
 }
  vec3 localLight(vec3 delta,vec3 energy,vec3 N,vec3 R,vec3 color,float wet){
    float d2=dot(delta,delta);
    vec3 dir=delta*inversesqrt(.001+d2);
    float gloss=pow(sat(dot(dir,R)),18.);
    return energy*(color*(.13+sat(dot(N,dir)))+wet*gloss*.25)/(1.+d2*.56);
 }
 void main(){
    vec3 v=cameraPosition-w; float d=length(v);v/=max(.001,d);
    vec3 N=normalize(n);
    float y=w.y-3.6;
    vec3 a=abs(N);
    bool top=a.y>.68;
    float kind=floor(tint.r+.01);
    bool road=kind==18.||(N.y>.92&&abs(y+.029)<.005);
    vec2 p=top?w.xz:vec2(a.z>a.x?w.x:w.z,w.y);
    vec2 uv=p*.246;
    vec3 L=normalize(vec3(-14.,18.,-15.));
    float cloud=texture2D(albedo,w.xz*.022+vec2(.017,0.)).g;
    // At this distance a fired glass pane is only a few pixels wide.
    // Keep its emission and masonry, skip normal maps and dynamic lights.
    if(d>(reduced?24.:38.)&&!road){
       float value=texture2D(stone,uv).g;
       vec3 base=vec3(value*(.36+1.19*tint.g));
       if(kind==10.) base=texture2D(albedo,p*.154).rgb*.76;
       if(kind==12.||kind==7.) base=vec3(.044,.054,.072);
       vec3 c=base*(vec3(.166,.253,.395)*(.65+.35*N.y)+vec3(.87,1.14,1.58)*sat(dot(L,N))*(.45+.55*smoothstep(.038,.237,cloud)));
       if(kind==8.||kind==16.){
         vec2 pane=p*vec2(2.68,1.914);
         vec2 lead=abs(fract(vec2(pane.x+pane.y,pane.x-pane.y))-.5);
         float glass=.27+.73*smoothstep(.015,.129,min(lead.x,lead.y));
         glass=mix(glass,.56,smoothstep(39.,65.,d));
         c+=glass*tint.g*(kind==8.?vec3(2.02,.642,.111):vec3(.182,.926,1.61))*(.51+1.8*value);
       }
       gl_FragColor=vec4(air(c,d,y,v,cloud,L),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       return;
    }
    vec4 fields=texture2D(mask,vec2(w.x+32.,-670.-w.z)*vec2(6./384.,6./2048.));
    float distFade=1.-smoothstep(10.,34.,d);
    vec3 fleck=texture2D(albedo,p*.11+vec2(.6,.05)*y).rgb;
    float stain=sat(fleck.g*2.6);
    vec3 grit=texture2D(micro,p*.41).xyz*2.-1.;
    float ao=1.,wet=.18,metal=0.;
    vec3 C, glow=vec3(0.);
    float light=shade();
    if(road){
      // The top surfaces are individual clipped flagstones. Only their
      // sub-centimetre grit comes from the existing rock PBR surface.
      vec2 q=w.xz*.37;
      vec3 tile=texture2D(albedo,q).rgb;
      vec3 rough=texture2D(micro,q).rgb*2.-1.;
      // Continue the same six courses per four metres into the distance.
      // Filter sub-pixel joins to avoid sparkle under camera motion.
      vec2 block=w.xz*vec2(1.25,1.5)+.016*grit.xy;
      block.x+=.471*mod(floor(block.y),2.)+.069*sin(21.41*floor(block.y));
      vec2 edge=abs(fract(block)-.5);
      float bevel=.5-max(edge.x,edge.y);
      float grout=smoothstep(.011,.058+min(.034,.001*d),bevel);
      float gap=kind==18.?smoothstep(-.033,.006,y):mix(.036+.89*grout,.813,smoothstep(30.,52.,d));
      float tone=kind==18.?tint.g:.354+.266*fract(sin(dot(floor(block),vec2(71.14,11.32)))*837.4);
      float mud=sat(fields.g*1.18+.51-stain);
      float pool=smoothstep(.481,.85,stain+fleck.b*.32-.27*tile.g)*(1.-mud);
      float crack=1.-smoothstep(.038,.142,tile.g);
      float water=pool*sat(.9-.66*crack);
      vec2 bump=(rough.xy*.56+grit.xy*.14)*(1.-.84*water)*(.55+.45*distFade);
      if(kind!=18.)bump+=(fract(block)-.5)*(.59*(1.-grout));
      N=normalize(N+vec3(bump.x,0.,bump.y));
      vec3 limestone=mix(tile,vec3(tile.g),.71)*vec3(.954,.98,1.058);
      float dirt=texture2D(albedo,p*.88+fleck.rb*.061).r;
      C=limestone*(.17+.803*tone)*(.457+.67*stain)*(1.-.49*water)*(.51+2.19*dirt);
      C*=.59+.42*smoothstep(.092,.24,tile.g+.15*stain);
      C=mix(C,vec3(.096,.091,.056)*(.18+stain),mud*.71);
      ao=(.14+.86*gap)*(1.-.89*fields.r)*(.99-.44*crack);
      wet=(.07+.86*water+.18*stain)*(1.-.87*mud)*gap;
      for(int i=0;i<8;i++){
        vec2 off=w.xz-contact[i].xy;
        ao*=1.-.86*sat(1.-dot(off,off)*contact[i].z)*step(.001,contact[i].z);
      }
    }else{
      vec3 tex=texture2D(stone,uv).rgb;
      vec3 norm=texture2D(ashlar,uv).rgb*2.-1.;
      float stoneAO=texture2D(packedMap,uv).r;
      float lum=dot(tex,vec3(.26,.65,.09));
      vec3 col=kind<1.&&tint.b>0.?tint:vec3(.44*tint.g);
      vec3 rockColor=mix(tex,vec3(lum),.67);
      C=rockColor*(.32+2.65*col);
      ao=(.13+.87*stoneAO)*(.43+.57*smoothstep(-.14,1.46,y));
      if(kind==9.||kind==14.||(kind>1.5&&kind<5.)){
        // The relief comes from mouldings and carved voussoirs.
        C=mix(vec3(.124,.114,.093),tex,.43)*(.27+1.17*tint.g)*(.62+.62*stain);
        norm*=.43;ao=.55+.41*stoneAO;
        float damp=smoothstep(.23,.74,1.-stain)*(.45+.54*(1.-smoothstep(.24,2.42,y)));
        C=mix(C,vec3(.047,.063,.032)*(.57+stain),damp*.48);
        if(kind==14.){
           C=mix(vec3(.324,.141,.045),vec3(.056,.114,.104),smoothstep(.55,.98,stain));
           metal=.83;wet=.45;
        }
      }else if(kind==6.||kind==7.||kind==5.){
        vec2 grainUV=top?p*vec2(.14,1.91):p*vec2(1.7,.097);
        float grain=texture2D(albedo,grainUV).g;
        C=(kind!=7.?vec3(.132,.059,.021):vec3(.048,.055,.066))*(.3+grain*3.1+stain*.51)*(.34+tint.g*2.43);
        norm*=.18;ao=.78;metal=kind==7.?.76:0.;
      }else if(kind==8.||kind==16.||kind==15.||kind==17.){
        vec2 uv2=p*vec2(2.68,1.914);
        vec2 lead=abs(fract(vec2(uv2.x+uv2.y,uv2.x-uv2.y))-.5);
        float grill=smoothstep(.018,.115,min(lead.x,lead.y));
        vec3 glass=kind==16.?vec3(.22,1.62,2.55):vec3(3.38,1.04,.206);
        glow=glass*grill*tint.g*(.53+.64*stain)*(.94+.06*sin(clock*3.6+w.x*23.));
        if(kind==15.)glow=vec3(0.);
        if(kind==17.)glow=vec3(5.,.92,.052)*(.27+stain);
        C=vec3(.011,.016,.023);ao=.79;norm*=.03;
      }else if(kind==10.){
        // Outcrops use fractured rock instead of mortar. Compress the
        // projection vertically to follow the eroded strata.
        vec2 layers=p*vec2(.135,.291)+fleck.gb*.12;
        vec3 basalt=texture2D(albedo,layers).rgb;
        C=mix(basalt,vec3(basalt.g),.65)*vec3(.74,.83,.91)*(.56+1.18*stain);
        norm=texture2D(micro,layers).rgb*2.-1.;
        ao=.47+.49*smoothstep(-2.,4.,y);
      }else if(kind==12.){
        vec2 slate=p*vec2(3.17,3.05);
        slate.x+=.5*mod(floor(slate.y),2.);
        float lip=fract(slate.y);
        C=vec3(.078,.088,.109)*(.47+.86*stain)*(.48+.57*lip)*(.64+.42*smoothstep(.0,.1,fract(slate.x)));
        norm*=.34;
      }
      vec2 ts=norm.xy*.63+grit.xy*.21;
      N=normalize(N+(top?vec3(ts.x,0.,ts.y):a.z>a.x?vec3(ts.x,ts.y,0.):vec3(0.,ts.y,ts.x)));
      C*=.54+.62*stain;
      wet*=.31+stain;
    }
    vec3 R=reflect(-v,N);
    float shine=sat(dot(L,R));
    float sun=light*(.41+.59*smoothstep(.038,.237,cloud));
    vec3 sky=vec3(.216,.318,.491)*(.68+.32*N.y);
    vec3 key=mix(vec3(1.23,1.56,2.18),vec3(2.85,1.59,.79),sunset)*(sun*sat(dot(L,N)));
    vec3 c=C*(sky+key)*ao;
    c+=wet*ao*sun*vec3(.47,.65,.92)*(.32*pow(shine,12.)+1.4*pow(shine,93.));
    c+=wet*ao*vec3(.18,.26,.34)*pow(1.-sat(dot(N,v)),4.);
    float glancing=pow(1.-sat(dot(N,v)),4.);
    c+=metal*(C*1.68+.21)*(.028+.49*glancing+sun*pow(shine,51.));
    float torch=fields.b*max(.0,1.-abs(y-1.05)*.29);
    torch*=road?.78:(.36+.37*sat(N.y));
    c+=vec3(1.,.32,.062)*torch*(.93+.061*sin(clock*7.+w.z))*(C*3.66+.124*wet);
    if(road&&d<22.){
       // Specular lobes from the two nearest actual fire bowls. Each point
       // on the road gets a moving reflection at the angle of incidence.
       for(int i=0;i<2;i++){
          vec3 delta=flames[i]-w;
          float len=length(delta);
          float mirror=sat(dot(delta/max(.01,len),R));
          c+=vec3(1.,.293,.048)*wet*(.46+glancing)*(.79+.17*sin(clock*7.13+float(i)))*(7.2*pow(mirror,37.)+15.*pow(mirror,183.))/(1.+len*.19);
       }
    }
    if(d<35.){
      c+=localLight(flash-w,hue,N,R,C,wet);
      for(int i=0;i<3;i++){
        if(strikes[i].w>.0)c+=localLight(strikes[i].xyz-w,colors[i]*strikes[i].w,N,R,C,wet);
      }
    }
    c+=glow;
    if(!road)c*=.77+.64*stain;
    if(kind==10.)c+=C*(.11+.21*sat(N.y+.2));
    vec2 worldRay=w.xz+vec2(.78,.83)*y;
    float shaft=texture2D(albedo,worldRay*.027).g;
    c+=vec3(.031,.043,.066)*smoothstep(.22,.49,shaft)*sun*smoothstep(0.,16.,d);
    gl_FragColor=vec4(air(c,d,y,v,cloud,L),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
 }`,
  });
  return {
    mat,
    update(w: Expedition3D, camera: T.Camera, reduced: boolean) {
      uniform.reduced.value = reduced;
      const k = w.kingdom!;
      uniform.sunset.value = k.scene === 5 ? 1 : k.act === 3 ? 0.18 : 0;
      let near1 = Infinity,
        near2 = Infinity;
      for (const p of braziers) {
        const dx = camera.position.x - p.x,
          dz = camera.position.z - 5 - p.z;
        const distance = dx * dx + dz * dz;
        if (distance < near1) {
          near2 = near1;
          bowls[1].copy(bowls[0]);
          near1 = distance;
          bowls[0].set(p.x, 5.45, p.z);
        } else if (distance < near2) {
          near2 = distance;
          bowls[1].set(p.x, 5.45, p.z);
        }
      }
      contact.forEach((v) => v.set(0, 0, 0));
      let count = 0;
      if (!w.cinematic)
        for (const p of w.party)
          if (p.hp && p.y < 4.65) contact[count++].set(p.x, p.z, 1.54);
      for (const f of w.foes)
        if (
          f.hp &&
          count < 8 &&
          f.y < 6.1 &&
          Math.hypot(f.x - camera.position.x, f.z - camera.position.z) < 32
        )
          contact[count++].set(f.x, f.z, f.castRole === "Wraith" ? 0.91 : 0.23);
      for (const v of strikes) v.w = 0;
      let i = 0;
      const b = w.foes[3];
      if (k.active && k.act === 3 && k.beat % 2 && b.cast > 0) {
        for (const t of [7, 14]) {
          strikes[i].set(
            b.x + t * Math.sin(b.yaw),
            t === 7 ? b.y : 5.2,
            b.z - t * Math.cos(b.yaw),
            55,
          );
          colors[i++].set(0xff5b12);
        }
      }
      for (let j = w.effects.length - 1; j >= 0 && i < 3; j--) {
        const e = w.effects[j];
        if (e.age > 0.54) continue;
        colors[i].set(palette[e.color]);
        strikes[i++].set(
          e.x,
          3.6 + (e.height ?? 1.24),
          e.z,
          (e.kind === "hit" || e.kind === "impact" ? 9 : 42) *
            (1 - e.age / 0.54) ** 2,
        );
      }
    },
  };
}
