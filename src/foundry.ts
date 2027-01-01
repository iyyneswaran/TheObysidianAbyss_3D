import * as T from "three";
import { validateMotion } from "./motion";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

// Share immutable sRGB sheets across the preview, party and enemies.
// Each vertex holds a 4-bit finish and 4-bit occlusion in COLOR_0.a.
let swatches: T.Texture, faces: T.Texture, wild: T.Texture, allies: T.Texture;
let loading: Promise<void> | undefined;
async function castMaps() {
  const loader = new T.TextureLoader();
  const maps = await Promise.all(
    ["foundry.jpg", "visages.webp", "wyrm.webp", "allies.webp"].map((file) =>
      loader.loadAsync("/assets/descent/" + file),
    ),
  );
  for (const map of maps) {
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 2;
  }
  [swatches, faces, wild, allies] = maps;
}
export async function vestments(loader: GLTFLoader) {
  loading ??= castMaps().catch((e) => {
    loading = undefined;
    throw e;
  });
  const [glb] = await Promise.all([
    loader.loadAsync("/assets/descent/vestments.glb"),
    loading,
  ]);
  validateMotion(glb.scene.userData.tracks);
  return glb.scene;
}

// Match hand-built metalwork on the animated orrery, reliquaries and
// crown to the armor without adding extra draws or separate textures.
export function burnished(options: T.MeshStandardMaterialParameters) {
  const mat = new T.MeshStandardMaterial(options);
  mat.customProgramCacheKey = () => "burnished";
  mat.onBeforeCompile = (s) => {
    s.uniforms.patinaMap = { value: swatches };
    s.vertexShader =
      "varying vec3 localPoint;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
    #include <begin_vertex>
    localPoint=position;
    #ifdef USE_INSTANCING
      localPoint=(instanceMatrix*vec4(position,1.)).xyz;
    #endif
  `,
      );
    s.fragmentShader =
      "varying vec3 localPoint; uniform sampler2D patinaMap;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
    #include <color_fragment>
    vec2 coordinates=localPoint.xy+localPoint.z*vec2(.51,-.71);
    vec2 mapUV=1.-abs(mod(coordinates*1.47,2.)-1.);
    float pits=texture2D(patinaMap,vec2(.006,.506)+mapUV*.488).r;
    float gilt=texture2D(patinaMap,vec2(.506,.006)+mapUV*.488).r;
    float hammer=smoothstep(.08,.3,pits);
    diffuseColor.rgb=diffuseColor.rgb*(.56+2.76*pits)+gilt*vec3(.159,.085,.038);
  `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.193-.219*hammer,.19,.79);
  `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
    float graze=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=vec3(.158,.201,.274)*(.13+.4*hammer+graze)*metalnessFactor;
    #include <opaque_fragment>
  `,
        );
  };
  return mat;
}

// Model space projections stay fixed to the plate while it turns. Mirroring
// at each repeat prevents a visible jump in the leather grain at seams.
export function foundry(
  options: {
    dye?: number;
    trim?: number;
    gem?: number;
    stone?: boolean;
    role?: string;
    companion?: boolean;
  } = {},
) {
  const {
    dye = 0x344562,
    trim = 0xcfa268,
    gem = 0xff6412,
    stone = false,
    role = "",
    companion = role === "Ferrier",
  } = options;
  const flying = role === "Dragon";
  const robes = !!role && !stone && !flying && role !== "Headsman";
  const time = { value: 0 },
    hit = { value: 0 },
    pulse = { value: 2 },
    beat = { value: 0 };
  const folds = { value: new T.Vector2() };
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  material.customProgramCacheKey = () =>
    stone
      ? "sculpture"
      : flying
        ? "wyrm"
        : robes
          ? "brocade"
          : role
            ? "headsman"
            : "harness";
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      samples: { value: swatches },
      likeness: { value: companion ? allies : faces },
      creatures: { value: wild },
      // The characters share a shader, with the eye weights in head space.
      blinkScale: {
        value: stone
          ? 0
          : role === "Queen"
            ? 2.2984
            : role === "Magus"
              ? 2.3868
              : role === "Ferrier"
                ? 1.41
                : 1,
      },
      enamel: { value: new T.Color(dye) },
      inlay: { value: new T.Color(trim) },
      lightGem: { value: new T.Color(gem) },
      clockwork: time,
      wound: hit,
      soul: pulse,
      stroke: beat,
      pleating: folds,
    });
    const channels = `
      varying vec3 cut, axis;
      varying vec2 paintedUV;
      flat varying float finishID;
      varying float contact;
      uniform float clockwork,stroke;
    `;
    s.vertexShader =
      channels +
      "attribute vec4 _dress; uniform vec2 pleating; uniform float blinkScale;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      cut=position;
      paintedUV=uv;
      axis=normal;
      float code=floor(color.a*255.+.5);
      finishID=floor(code/16.);
      contact=(code-finishID*16.)/15.;
      if(finishID==13. && color.r>0.){
        // The red vertex channel stores local eyelid travel from Blender.
        float identity=dot(floor(uv*vec2(3.,6.)),vec2(.67,.385));
        float phase=mod(clockwork+identity,4.31);
        float closeEye=smoothstep(.625,.697,phase)*(1.-smoothstep(.721,.826,phase));
        transformed.y-=.01*color.r*closeEye*blinkScale;
      }
      ${
        role
          ? ""
          : `
      if(_dress.w>0.){
        float lift=mix(pleating.x,pleating.y,smoothstep(-.15,.15,position.x));
        float front=smoothstep(.0,.15,-position.z);
        float angle=lift*_dress.w*front;
        vec2 seam=position.yz+vec2(.07,.119);
        transformed.yz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*seam-vec2(.07,.119);
        transformed.z+=_dress.w*.013*sin(5.*clockwork+position.x*19.);
      }
      `
      }
      ${
        robes
          ? `
      float hem=_dress.w*(1.-smoothstep(.24,1.56,position.y))*step(0.,position.y)*smoothstep(.39,.65,length(position.xz));
      transformed.x+=.08*hem*sin(2.16*clockwork+position.y*5.+position.z*4.);
      transformed.z+=.074*hem*cos(1.7*clockwork+position.x*6.+position.y);
      `
          : ""
      }
      ${
        flying
          ? `
      float sail=step(9.5,finishID)*(1.-step(10.5,finishID));
      float flex=smoothstep(1.7,8.,abs(position.x));
      transformed.y+=flex*(.63*sin(stroke-.28*abs(position.x))+.18*sail*sin(position.z*2.5+stroke*1.9));
      `
          : ""
      }
    `,
      );
    s.fragmentShader =
      channels +
      `
      uniform sampler2D samples,likeness,creatures;
      uniform vec3 enamel,inlay,lightGem;
      uniform float wound,soul;
      vec3 swatch(vec2 p,vec2 panel){
        vec2 uv=1.-abs(mod(p,2.)-1.);
        return texture2D(samples,panel*.5+.006+.488*uv).rgb;
      }
      vec3 surfaceGrain(vec3 N,vec3 p,float h){
        vec3 dx=dFdx(p),dy=dFdy(p);
        vec3 x=cross(dy,N),y=cross(N,dx);
        float det=dot(dx,x);
        vec3 grad=(x*dFdx(h)+y*dFdy(h))*sign(det)/max(abs(det),.00000001);
        return normalize(N-grad/(1.+length(grad)*1.9));
      }
    ` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      float f=finishID;
      vec3 dye=pow(vColor.rgb,vec3(2.16));
      float steel=step(2.5,f)*(1.-step(5.5,f));
      float fire=step(10.5,f)*(1.-step(12.5,f));
      float brass=step(3.5,f)*(1.-step(4.5,f));
      float chased=step(4.5,f)*(1.-step(5.5,f));
      float textile=1.-step(1.5,f)+step(5.5,f)*(1.-step(6.5,f));
      vec3 w=abs(normalize(axis));
      w*=w;w*=w;w/=max(.0001,w.x+w.y+w.z);
      vec2 tile=f==2.||f==9.||f==10.?vec2(1.,1.):textile>.5||f==8.?vec2(0.):vec2(0.,1.);
      float rate=(flyingScale)*(textile>.5?2.47:f==2.?2.33:1.17);
      vec3 p=cut*rate;
      vec3 sampleRGB=swatch(p.zy,tile)*w.x+swatch(p.xz,tile)*w.y+swatch(p.xy,tile)*w.z;
      float value=dot(sampleRGB,vec3(.31,.55,.14));
      vec2 pattern=vec2(cut.x+.49*cut.z,cut.y)*2.68;
      vec3 engraving=swatch(pattern,vec2(1.,0.));
      float scroll=smoothstep(.044,.325,engraving.r);
      float nick=smoothstep(.073,.315,value);
      float roughSkin=.694;
      if(f==1.)dye=mix(enamel,vec3(.044,.034,.028),.143)*.754;
      if(f==2.){dye=mix(dye,sampleRGB,.62)*(.5+4.9*value);roughSkin=.54;}
      if(textile>.5){dye*=.31+4.32*value;roughSkin=.82;}
      if(f==6.)dye+=engraving*scroll*.36;
      if(f==7.)dye*=vec3(.41,.398,.376)*(.58+2.52*value);
      if(f==8.)dye*=.36+4.6*value;
      if(steel>.5){
        vec3 alloy=mix(dye,vec3(.337,.37,.41),.192);
        if(f==4.)alloy=mix(dye,inlay,.47);
        if(f==5.)alloy=mix(vec3(.055,.064,.078),inlay*(.4+engraving.r),scroll);
        dye=alloy*(.33+3.72*value);
        dye=mix(dye,vec3(.45,.448,.414),nick*.28);
        roughSkin=clamp(.58-.28*nick-.094*brass-.046*scroll*chased,.26,.67);
      }
      if(f==12.)dye=lightGem;
      float relief=value*(steel>.5?.0028:.0023)+chased*scroll*.00046;
      // Use explicit derivatives for the projection within each material.
      // The same joints include plain metal, organic surfaces and trim.
      vec2 dx=dFdx(paintedUV),dy=dFdy(paintedUV);
      float dermis=0.,silkHair=0.,wetEye=0.;
      if(f==13.){
        vec3 base=textureGrad(likeness,paintedUV,dx,dy).rgb;
        float bone=vColor.g;
        dermis=1.-bone;
        dye=base*mix(vec3(.935,.929,.925),vec3(.71,.663,.61),bone);
        roughSkin=mix(.563,.735,bone);
        relief=(dot(base,vec3(.33,.56,.11))-.21)*(.000155+.00063*bone);
      }else if(f==14.){
        vec3 lock=textureGrad(creatures,paintedUV,dx,dy).rgb;
        dye=dye*(.14+3.59*lock.g)+.043*lock;
        roughSkin=.498;
        relief=.00059*lock.g;
        silkHair=1.;
      }else if(f==15.){
        dye=textureGrad(creatures,paintedUV,dx,dy).rgb;
        roughSkin=.156;
        relief=0.;
        wetEye=1.;
        totalEmissiveRadiance+=dye*(.29+.37*soul);
      }else if(f==8.){
        vec2 pelage=1.-abs(mod((cut.xy+cut.z*vec2(.61,.11))*vec2(4.1,2.21),2.)-1.);
        vec3 tuft=texture2D(creatures,vec2(.006)+.488*pelage).rgb;
        dye=mix(dye,tuft*.59,.7);
        relief=.0013*tuft.g;
        silkHair=.64;
      }
      ${
        flying
          ? `
        if(f==9.||f==10.){
          bool wing=f==10.;
          vec2 tileOrigin=vec2(wing?.506:.006,.506);
          vec3 local=cut*(wing?.307:.685);
          vec3 repeatUV=1.-abs(mod(local,2.)-1.);
          vec3 hide=texture2D(creatures,tileOrigin+repeatUV.zy*.488).rgb*w.x
                   +texture2D(creatures,tileOrigin+repeatUV.xz*.488).rgb*w.y
                   +texture2D(creatures,tileOrigin+repeatUV.xy*.488).rgb*w.z;
          float ridge=dot(hide,vec3(.48,.39,.13));
          dye=hide*(wing?vec3(.91,.61,.48):vec3(.99,1.06,1.23))+.171*dye;
          roughSkin=wing?.68:clamp(.62-ridge,.316,.67);
          relief=wing?.019*ridge:.052*ridge;
          if(wing)totalEmissiveRadiance+=dye*vec3(.32,.045,.01);
        }
      `
          : ""
      }
      ${
        stone
          ? `
        steel=0.;brass=0.;fire=0.;
        dermis=0.;silkHair=0.;wetEye=0.;totalEmissiveRadiance=vec3(0.);
        dye=vec3(.182,.194,.213)*(.47+value*2.94);
        roughSkin=.94;relief=value*.012;
      `
          : ""
      }
      diffuseColor=vec4(dye,1.);
      totalEmissiveRadiance+=dye*(.032+fire*soul);
    `.replace("flyingScale", flying ? ".47" : "1."),
        )
        .replace(
          "#include <metalnessmap_fragment>",
          "float metalnessFactor=.79*steel;",
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor=roughSkin;",
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
      #include <normal_fragment_maps>
      normal=surfaceGrain(normal,-vViewPosition,relief);
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      vec3 Veye=normalize(vViewPosition);
      float graze=pow(1.-clamp(dot(normal,Veye),0.,1.),3.);
      vec3 dir=reflect(-Veye,normal)*mat3(viewMatrix);
      vec3 facet=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      if(fire>.5){
        // Let the stone keep a saturated interior beneath a moving white glint.
        float glint=pow(abs(dot(facet,normalize(vec3(.43,.53,.77)))),9.);
        float inner=pow(abs(dot(Veye,facet)),2.);
        float ember=.32+.47*inner+.72*glint;
        outgoingLight=dye*ember*(.54+.46*soul)+glint*.83+graze*dye*.38;
      }
      float zenith=smoothstep(-.12,.49,dir.y);
      vec3 reflected=mix(vec3(.033,.019,.011),vec3(.36,.425,.55),zenith);
      reflected+=vec3(1.,.48,.188)*pow(max(0.,dot(dir,normalize(vec3(-.7,.45,.69)))),21.);
      float strip=exp(-abs(dir.y-.26)*8.);
      outgoingLight+=steel*reflected*(.081+.28*strip+.45*graze)*(.48+2.1*dye)*(.76+nick*.65);
      outgoingLight+=graze*(.022+.082*textile)*vec3(.58,.68,.94)*(1.-fire);
      // Cool skylight and a warm ground bounce reach shaded areas of the
      // armor. Contact darkening remains local to folds and overlaps.
      outgoingLight+=dye*vec3(.136,.168,.241)*(.62+.38*zenith)*(1.-fire);
      outgoingLight+=steel*vec3(.027,.022,.019)*(.54+nick);
      outgoingLight+=dermis*(dye*vec3(.175,.093,.062)+graze*vec3(.1,.049,.028));
      outgoingLight+=silkHair*graze*vec3(.11,.127,.16);
      outgoingLight+=wetEye*(.25*graze+.52*pow(max(0.,dot(dir,normalize(vec3(.42,.62,.84)))),61.));
      // A hit catches worn edges and reflects off the metal. Leave enough
      // contrast in the diffuse response to see the face during rapid fire.
      vec3 strikeLight=vec3(1.,.237,.053)*wound*(1.-fire);
      outgoingLight+=strikeLight*(.015+.36*dye+.104*steel*strip+(.57+.62*steel)*graze);
      float occluded=mix(.235+.765*contact*contact,1.,max(fire,wetEye*.74));
      outgoingLight*=mix(occluded,.53+.47*contact,dermis);
      #include <opaque_fragment>
    `,
        );
  };
  return { material, time, hit, pulse, beat, folds };
}
