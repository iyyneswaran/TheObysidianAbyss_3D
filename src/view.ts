import { foundry, vestments } from "./foundry";
import { labyrinth, riftPortal } from "./labyrinth";
import { coffer } from "./coffer";
import { cracked, center, cell, plan } from "./living";
import { capital, direct } from "./capital";
import { cityMaps, type CityMaps } from "./patina";
import { royal } from "./royals";
import { braziers, threshold, solid } from "./kingdom";
import { sanctuary } from "./sanctuary";
import { halls, forge } from "./legacy";
import { cathedral } from "./cathedral";
import { sovereign } from "./sovereigns";
import { destination, isLord, sealed } from "./depths";
import { starvault } from "./starvault";
import { oracle, ironbound } from "./keepers";
import { destinations, locked, vaultPiers, isKeeper } from "./vault";
import { trail } from "./sorcery";
import { sky } from "./sky";
import { enchant } from "./effects";
import { pillars, seals } from "./game";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  elevation,
  shoulderCamera,
  widthAt,
  type DescentView,
  type Walker,
} from "./game";
import { audio } from "./audio";
import { citadel, halo } from "./citadel";

import { noise } from "./surfaces";
import { optics } from "./optics";
import { figure, palette } from "./actors";
import { MeshoptDecoder } from "meshoptimizer/decoder";

function obstructed(
  l: NonNullable<DescentView["world"]["living"]>,
  x: number,
  z: number,
) {
  const p = { x, z },
    c = center(cell(p));
  return (
    cracked(l, p) >= 0 ||
    Math.hypot(Math.abs(x - c.x) - 5.6, Math.abs(z - c.z) - 5.6) < 0.85
  );
}
function warning() {
  // The outside ring stays fixed at the server radius. A second wave expands
  // toward it until detonation, making the remaining time visible at a glance.
  const seal = new T.Mesh(
    new T.PlaneGeometry(2.18, 2.18),
    new T.ShaderMaterial({
      uniforms: { delay: { value: 0 }, tint: { value: new T.Color() } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `varying vec2 st;
    void main(){st=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;
    uniform float delay;uniform vec3 tint;
    void main(){
      float r=length(st);
      float a=atan(st.y,st.x)+delay*.28;
      float progress=1.-clamp(delay*.79,0.,1.);
      float sweep=1.-smoothstep(progress-.02,progress+.01,r);
      float v=abs(fract(a*4.45634)-.5);
      float stroke=abs(abs(.855-r)+v*.236-.076);
      float rim=min(abs(.995-r),abs(.96-r));
      float rune=min(rim,stroke);
      float core=1.-smoothstep(.004,.009+fwidth(r),rune);
      float heat=exp(-21.*abs(progress-r));
      vec3 glow=tint*(.051+.21*sweep+.56*heat+1.16*core+.42*exp(-36.*rim));
      glow+=core*vec3(.247,.151,.04);
      gl_FragColor=vec4(glow,1.-smoothstep(1.,1.08,r));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  seal.rotation.x = -Math.PI / 2;
  return seal;
}
function wisp(models: T.Group, seeker = false) {
  const root = new T.Group();
  const clock = { value: 0 };
  const fireflies = trail(
    new T.Color(seeker ? 0x31ffd9 : 0xca4aff),
    clock,
    true,
  );
  fireflies.position.y = -0.28;
  fireflies.scale.setScalar(1.59);
  root.add(fireflies);
  const metal = foundry({
    gem: seeker ? 0x5fffd3 : 0xd38bff,
    trim: seeker ? 0x9a8042 : 0x83639a,
  });
  const mask = (
    models.getObjectByName("Lanterns_" + (seeker ? "Seeker" : "Wisp")) as T.Mesh
  ).clone();
  mask.material = metal.material;
  mask.position.set(0, 0.076, 0);
  root.add(mask, halo(seeker ? 0x3eeac9 : 0xa92bff, 1.57, 0.73));
  if (seeker) {
    root.scale.setScalar(1.22);
    const cage = new T.Mesh(
      new T.TorusGeometry(0.38, 0.024, 5, 17),
      new T.MeshBasicMaterial({ color: 0xb39d51 }),
    );
    cage.rotation.x = 0.54;
    root.add(cage);
  }
  const trails = new T.Group();
  root.add(trails);
  const path = new T.CubicBezierCurve3(
    new T.Vector3(0.046, -0.64, 0.14),
    new T.Vector3(0.091, -0.27, 0.33),
    new T.Vector3(0.547, 0.17, 0.019),
    new T.Vector3(0.103, 0.438, -0.124),
  );
  const ribbon = new T.TubeGeometry(path, 21, 0.051, 5);
  const points = ribbon.getAttribute("position");
  const center = new T.Vector3(),
    point = new T.Vector3();
  for (let j = 0; j < points.count; j++) {
    const u = ribbon.getAttribute("uv").getX(j);
    path.getPointAt(u, center);
    point
      .fromBufferAttribute(points, j)
      .lerp(center, 1 - Math.sin(u * Math.PI));
    points.setXYZ(j, point.x, point.y, point.z);
  }
  for (let i = 0; i < 5; i++) {
    const strand = new T.Mesh(
      ribbon,
      new T.MeshBasicMaterial({
        color: seeker ? 0x2bffc7 : i % 2 ? 0xd75fff : 0x8b29f4,
      }),
    );
    strand.rotation.y = (i * Math.PI * 2) / 5;
    trails.add(strand);
  }
  return {
    root,
    animate(p: Walker, t: number) {
      root.visible = p.hp > 0;
      root.position.set(p.x, p.y + 1.32 + Math.sin(2 * t + p.x) * 0.14, p.z);
      root.rotation.set(0.09 * Math.sin(t), -p.yaw, 0.13 * Math.sin(2 * t));
      clock.value = t;
      trails.rotation.y = t * 2.5;
      trails.rotation.z = 0.234 * Math.sin(t * 3.4 + p.x);
      trails.scale.y = 1 + 0.127 * Math.cos(t * 4.2 + p.z) + 0.73 * p.cast;
      metal.hit.value = p.hit * 1.84;
      metal.pulse.value = 2.71 + p.cast * 3.47 + 0.367 * Math.sin(t * 2.28);
    },
  };
}
function teardown(root: T.Object3D, retainRig = false) {
  root.removeFromParent();
  root.traverse((o) => {
    if (o instanceof T.InstancedMesh) o.dispose();
    if (o instanceof T.Mesh) {
      o.customDepthMaterial?.dispose();
      // Clones share their Blender geometry with the loader's template.
      // Replacing one costume must leave the other party members resident.
      if (
        !retainRig ||
        !o.userData.joint ||
        o.userData.ownsGeometry ||
        o.userData.joint === "Train"
      )
        o.geometry.dispose();
      o.material.dispose();
    }
  });
}
function comet(color: number, clock: { value: number }) {
  const root = new T.Group(),
    tint = new T.Color(color);
  const heart = new T.Mesh(
    new T.IcosahedronGeometry(0.128, 2),
    new T.MeshBasicMaterial({
      color: tint.clone().multiplyScalar(3).addScalar(1.44),
    }),
  );
  // The tail runs along positive Z, opposite the authoritative velocity.
  const flare = new T.Mesh(
    new T.SphereGeometry(1, 14, 14),
    new T.ShaderMaterial({
      uniforms: { tint: { value: tint }, clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `varying vec3 point;
    void main(){
      float t=.5+.5*position.y;
      vec2 axis=position.xz*(.33-.14*t);
      point=vec3(axis,t);
      vec3 p=vec3(axis*(1.-.61*t),2.28*t*t-.163);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader:
        noise +
        `
       varying vec3 point;uniform vec3 tint;uniform float clock;
       void main(){
         vec3 field=point-vec3(0.,0.,clock*1.96);float n=rock(field*7.)+.539*rock(field*19.);
         float w=atan(point.y,point.x)*4.+point.z*13.+3.*n;
         float spark=pow(abs(cos(w)),4.);
         vec3 heat=tint*(.58+spark)+vec3(.42,.37,.21)*pow(1.-point.z,5.);
         gl_FragColor=vec4(heat,(1.-point.z)*smoothstep(.28,1.,spark+n-point.z*.27));
       }`,
    }),
  );
  root.add(halo(color, 1.94, 1.09), halo(color, 0.81, 1.76), heart, flare);
  root.add(trail(tint, clock));
  root.userData.tint = color;
  return root;
}
export function dungeonView(
  element: HTMLDivElement,
  fail: () => void,
  ready: () => void,
  quality = 2,
  reelReady = () => {},
) {
  const canvas = document.createElement("canvas");
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: "high-performance",
  });
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "3D dungeon");
  element.prepend(canvas);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 1, 0.055, 126);
  const key = new T.DirectionalLight(0xffd7a3, 3.38);
  key.position.set(-5, 9, 5);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -11,
    right: 11,
    bottom: -12,
    top: 12,
    near: 0.1,
    far: 49,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.00045;
  key.shadow.normalBias = 0.019;
  scene.add(key.target);
  const rim = new T.DirectionalLight(0xadc4db, 0.81);
  rim.position.set(-3.7, 5, 4);
  const firelight = new T.PointLight(0xff6825, 0, 7.2);
  const bounce = new T.PointLight(0xff904a, 0, 8);
  scene.add(firelight, bounce);
  const flash = new T.PointLight(0xff8125, 0, 5.2);
  scene.add(new T.HemisphereLight(0xd9e8ff, 0x82513a, 0.68), key, rim, flash);
  const court = new T.Scene();
  scene.add(court);
  const atmosphere = sky(court);
  const fx = enchant(scene);
  const world = citadel(court, fail),
    post = optics(renderer, scene, camera);
  const deep = new T.Color(0x0d1732),
    mist = new T.FogExp2(0x172746, 0.019);
  let refuge: ReturnType<typeof sanctuary> | undefined;
  let maze: ReturnType<typeof labyrinth> | undefined;
  const twilight = new T.FogExp2(0x211641, 0.021);
  let snapshotTime = 0;
  let city: ReturnType<typeof capital> | undefined,
    cast: T.Group | undefined,
    textures: CityMaps | undefined,
    fetching = false,
    lastReel = -1,
    called = false;
  const cryptFog = new T.FogExp2(0x344563, 0.021);
  const door = riftPortal(true);
  door.root.position.set(threshold.x, 3.69, threshold.z);
  door.root.traverse((o) => {
    if (o instanceof T.Mesh && o.material instanceof T.MeshBasicMaterial)
      o.material.color.set(0x55ffcc).multiplyScalar(2);
  });
  scene.add(door.root);
  const portals = [riftPortal(false), riftPortal(true)];
  scene.add(...portals.map((p) => p.root));
  const roseFog = new T.FogExp2(0x906583, 0.018);
  const signs = halls.map((_, i) =>
    element.querySelector<HTMLElement>('[data-hall="' + i + '"]'),
  );
  let vault: ReturnType<typeof starvault> | undefined;
  let flooded: ReturnType<typeof cathedral> | undefined;
  const tideFog = new T.FogExp2(0x0d4749, 0.022),
    dusk = new T.Color(0x103439);

  let scale = 1,
    elapsed = 0,
    frames = 0,
    headroom = 0,
    start = 0;
  // Give bloom and shadow programs a longer recovery interval to avoid
  // alternating shader sets after a single frame spike or a short spell.
  function adapt(delta: number) {
    if (quality !== 1 || document.hidden || delta <= 0 || delta > 0.55) return;
    // Include sustained slow frames but bound the weight of a one-off stall.
    delta = Math.min(0.16, delta);
    start += delta;
    if (start < 1.2) return;
    elapsed += delta;
    frames++;
    if (elapsed < 2.05) return;
    const fps = frames / elapsed;
    let target = scale;
    headroom = fps > 55 ? headroom + 1 : 0;
    if (state?.world.kingdom && scale <= 2 / 3 && fps < 25) target = 0.6;
    else if (scale < 2 / 3) target = fps > 40 ? 2 / 3 : scale;
    else if (fps < 28 && scale <= 0.75) target = 2 / 3;
    else if (fps < 32 && scale > 0.75) target = 0.75;
    else if (fps < 43 && scale > 0.75) target = scale - 0.125;
    else if (headroom >= (scale <= 0.75 ? 2 : 1))
      target = scale < 0.75 ? 0.75 : Math.min(1, scale + 0.125);
    frames = elapsed = 0;
    if (scale !== target) {
      scale = target;
      headroom = 0;
      resize();
    }
  }
  function resize() {
    const w = element.clientWidth,
      h = element.clientHeight;
    if (!w || !h) return;
    const max = [808, 1216, 1600, 2240][quality] * scale;
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio * (quality === 3 ? 1.3 : 1),
        max / w,
        (max * 0.625) / h,
      ),
    );
    renderer.shadowMap.enabled = quality > 1;
    const mapSize = [512, 768, 1280, 2048][quality];
    if (key.shadow.mapSize.x !== mapSize) {
      key.shadow.map?.dispose();
      key.shadow.map = null;
      key.shadow.mapSize.set(mapSize, mapSize);
    }
    renderer.setSize(w, h, false);
    post.resize();
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 73 : 64;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(element);
  resize();
  const lens = new T.Vector3(),
    aim = new T.Vector3();
  const actors = new Map<
    number,
    { model: ReturnType<typeof figure> | ReturnType<typeof wisp>; type: string }
  >();
  const projectiles = new Map<number, T.Group>();
  const spare: T.Group[] = [];
  const clock = { value: 0 };
  let live = true,
    models: T.Group[] | null = null,
    last = 0,
    state: DescentView | undefined,
    yaw = 0,
    pitch = 0,
    previous: DescentView | undefined;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  void Promise.all([
    vestments(loader),
    loader.loadAsync("/assets/descent/vigil.glb").then((asset) => asset.scene),
  ])
    .then((loaded) => {
      if (live) {
        models = loaded;
        const marble = new T.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.79,
        });
        marble.onBeforeCompile = (shader) => {
          shader.fragmentShader =
            noise +
            shader.fragmentShader.replace(
              "#include <color_fragment>",
              `
            #include <color_fragment>
            vec3 p=(vec4(-vViewPosition,1.)*viewMatrix).xyz+cameraPosition;
            diffuseColor.rgb*=.44+.636*rock(p*3.)+.664*rock(p*27.);
          `,
            );
        };
        for (const side of [-1, 1]) {
          for (const z of [-26.67, -51.85]) {
            const monk = loaded[1]!.clone();
            monk.position.set(side * 5.7, 5.59, z);
            monk.scale.setScalar(2.8);
            monk.rotation.y = -side * 0.184;
            monk.traverse((o) => {
              if (o instanceof T.Mesh) {
                o.material = marble;
                o.castShadow = o.receiveShadow = true;
              }
            });
            court.add(monk);
          }
        }
      } else loaded.forEach((item) => teardown(item));
    })
    .catch(() => {
      if (live) fail();
    });
  const markers = Array.from({ length: 18 }, () => {
    const band = warning(),
      column = new T.Mesh(
        new T.CylinderGeometry(0.066, 0.963, 13, 36, 1, true),
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          uniforms: { tint: { value: new T.Color() }, phase: { value: 0 } },
          vertexShader: `varying vec2 coords;void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader:
            noise +
            `varying vec2 coords;uniform vec3 tint; uniform float phase;
          void main(){
            float arc=rock(vec3(coords.x*28.,coords.y*3.-phase*7.,.29));
            float v=pow(1.-coords.y,6.)*(.17+1.46*smoothstep(.59,.824,arc));
            gl_FragColor=vec4(tint,v*(1.-smoothstep(.03,.38,phase)));
          }`,
        }),
      );
    const root = new T.Group();
    column.position.y = 6.5;
    root.add(band, column);
    scene.add(root);
    return { root, band, column };
  });
  let nextShadow = 0;
  renderer.shadowMap.autoUpdate = false;
  function render(ms: number) {
    if (!live || !state || !models || !world.ready()) return;
    const time = ms / 1000,
      dt = Math.min(0.1, time - last);
    adapt(time - last);
    last = time;
    const { world: w, slot } = state,
      p = w.party[slot]!;
    const ally = p.hp ? -1 : w.party.findIndex((a) => !a.bot && a.hp);
    const viewing = ally < 0 ? slot : ally;
    const observed = w.party[viewing]!;
    const k = w.kingdom;
    if (k && !cast) {
      if (!fetching) {
        fetching = true;
        void Promise.all([
          loader.loadAsync("/assets/descent/kingdom.glb"),
          cityMaps(loader),
        ])
          .then(([{ scene: asset }, texturesForCity]) => {
            if (live) {
              cast = asset;
              textures = texturesForCity;
            } else {
              teardown(asset);
              texturesForCity.dispose();
            }
          })
          .catch(() => {
            if (live) fail();
          });
      }
      return;
    }
    if (k && !city) {
      city = capital(scene, world.floor, world.wall, cast!, textures!);
      // Start Medium in one shader configuration. Only compile the more
      // expensive shadow/HDR path once sustained headroom warrants it.
      if (quality === 1) {
        scale = Math.min(scale, 0.75);
        headroom = frames = elapsed = start = 0;
        resize();
      }
    }
    renderer.shadowMap.enabled =
      quality > 1 || (!!k && quality === 1 && scale > 0.75);
    if (city) city.root.visible = !!k;
    if (!k?.waiting || slot !== w.leader) called = false;
    else if (!called) {
      called = true;
      reelReady();
    }
    const range = [18, 24, 36, 64][quality];
    const safe = w.zone === "sanctuary";
    const depths = w.zone === "depths",
      below = w.zone === "vault" || depths;
    if (w.zone === "vault" && !vault) vault = starvault(scene, world.floor);
    if (depths && !flooded) flooded = cathedral(scene, world.floor);
    if (flooded) flooded.root.visible = depths;
    if (safe && !refuge) refuge = sanctuary(scene, world.floor, models[0]);
    if (refuge) refuge.root.visible = safe;
    door.root.visible = safe;
    if (safe) door.update(time);
    court.visible = !below && !safe && !w.living && !k;
    portals.forEach((portal, i) => {
      portal.root.visible = i ? safe : w.zone === "citadel" && w.gate;
      if (portal.root.visible) portal.update(time);
    });
    if (maze && maze.seed !== w.living?.seed) {
      teardown(maze.root);
      maze = undefined;
    }
    if (w.living && !maze) maze = labyrinth(scene, world.floor, w.living);

    if (vault) vault.root.visible = w.zone === "vault";
    scene.background = depths ? dusk : below ? deep : court.background;
    scene.fog = safe ? roseFog : depths ? tideFog : below ? mist : court.fog;
    key.color.set(
      depths
        ? observed.z < -370
          ? 0xff7871
          : 0x65ffda
        : !below
          ? 0xffd7a3
          : observed.x < -16
            ? 0xff9a4d
            : 0xa2cfff,
    );
    rim.color.set(
      depths
        ? 0xffd6a8
        : !below
          ? 0xadc4db
          : observed.x < -16
            ? 0xffbf9d
            : 0x82b9ff,
    );
    if (safe) {
      key.color.set(0xffbd88);
      rim.color.set(0xccabff);
      refuge!.update(time, dt, observed);
    }
    if (w.living) {
      key.color.set(0xe6bbff);
      rim.color.set(0x70eeff);
      scene.fog = twilight;
      scene.background = deep;
    }
    if (k) {
      key.color.set(k.act === 3 ? 0xffd1b0 : 0xc9dcff);
      rim.color.set(0x92aada);
      scene.fog = cryptFog;
      scene.background = deep;
    }
    if (court.visible) {
      atmosphere.update(time);
      world.update(time, w.gate);
    }
    for (const [i, o] of actors)
      if (i >= w.party.length + w.foes.length) o.model.root.visible = false;
    fx.update(w, time, dt, quality === 0 || scale <= 0.75);
    [...w.party, ...w.foes].forEach((b, i) => {
      const type = "wizard" in b ? b.wizard : b.kind;
      let obj = actors.get(i);
      const character = "kind" in b ? b.castRole : undefined;
      const limit =
        character && character !== "Wraith" ? Math.max(43, range) : range;
      const distant =
        k && w.cinematic
          ? !(character && i === w.party.length + k.scene - 1)
          : (b.x - observed.x) ** 2 + (b.z - observed.z) ** 2 > limit * limit;
      if (i >= w.party.length && (!b.hp || distant)) {
        if (obj) obj.model.root.visible = false;
        return;
      }
      const kit = "wizard" in b ? b.kit : undefined;
      const simplified =
        quality <= 1 &&
        i !== viewing &&
        ("wizard" in b || type === "guard" || character === "Wraith");
      const aspect = "kind" in b ? b.aspect : undefined;
      const hunt =
        aspect === "pilgrim" && w.living ? plan(w.living.seed).hunt : -1;
      const look =
        (character ?? aspect ?? "") +
        hunt +
        (kit ? type + "_" + kit.robe + "_" + kit.staff : type) +
        (simplified ? "_lite" : "");
      if (!obj || obj.type !== look) {
        if (obj) teardown(obj.model.root, true);
        const model = character
          ? royal(cast!, character, false, simplified)
          : aspect === "mimic"
            ? coffer(true)
            : aspect === "riftkeeper"
              ? sovereign(models![0], true, 0xcc78ff)
              : aspect === "pilgrim"
                ? sovereign(models![0], false, hunt ? 0xff762e : 0x72ebff)
                : type === "king" || type === "maw"
                  ? sovereign(models![0], type === "king")
                  : type === "eye" || type === "oracle"
                    ? oracle()
                    : type === "warden" || type === "forge"
                      ? ironbound(models![0], type === "forge")
                      : type === "seeker" || type === "wisp"
                        ? wisp(models![0], type === "seeker")
                        : figure(models![0], type, kit, simplified);
        obj = { model, type: look };
        actors.set(i, obj);
        scene.add(model.root);
      }
      if (distant) obj.model.root.visible = false;
      else
        obj.model.animate(
          b,
          time,
          dt,
          aspect === "riftkeeper"
            ? !!(w.foes[0].hp || w.foes[1].hp)
            : type === "king"
              ? w.tide.wards
              : "ward" in b && b.ward > 0,
        );
    });
    const focus = actors.get(viewing)!.model.root;
    focus.rotation.y = -yaw;
    const co = Math.cos(yaw),
      si = Math.sin(yaw);
    const distance = camera.aspect < 1 ? 4.4 : shoulderCamera.distance,
      offset = Math.min(shoulderCamera.offset, camera.aspect * 0.815);
    lens.copy(focus.position);
    lens.y += shoulderCamera.height;
    aim.set(
      offset * co - distance * si,
      -distance * Math.sin(pitch),
      offset * si + distance * co,
    );
    for (let j = 1; j <= 20; j++) {
      const z = lens.z + (aim.z * j) / 20,
        x = lens.x + (aim.x * j) / 20;
      if (
        k
          ? solid(x, z, Math.max(0, lens.y + (aim.y * j) / 20 - 3.6))
          : w.living
            ? obstructed(w.living, x, z)
            : safe
              ? Math.abs(x) > 17.8 ||
                z < -495.3 ||
                Math.hypot(x - forge.x, z - forge.z) < 1.64 ||
                (Math.abs(x) > 14 && Math.abs(z + 478) < 4.2)
              : depths
                ? sealed(w.tide, x, z)
                : below
                  ? locked(w.vault, x, z) ||
                    vaultPiers.some((a) => Math.hypot(a.x - x, a.z - z) < 1.12)
                  : z < -53 ||
                    pillars.some(
                      ([a, b, r]) => Math.hypot(a - x, b - z) < r + 0.16,
                    ) ||
                    (z > 6 && Math.abs(x) > 18.8) ||
                    (!w.gate && z < -29.6) ||
                    (z < -27 && z > -33 && Math.abs(x) > widthAt(z) - 0.12) ||
                    (z <= -33 && Math.abs(x) > 8.95)
      ) {
        aim.multiplyScalar((j - 1) / 20);
        break;
      }
    }
    camera.position.copy(lens).add(aim);
    camera.position.y = Math.max(
      camera.position.y,
      elevation(camera.position.z) + 0.29,
    );
    camera.rotation.set(pitch, -yaw, 0, "YXZ");
    if (k && w.cinematic > 0) {
      if (lastReel !== k.scene) {
        lastReel = k.scene;
        audio.scene(k.scene);
      }
      direct(
        camera,
        w,
        Math.max(
          0.001,
          w.cinematic - (k.waiting ? 0 : Math.min(0.05, time - snapshotTime)),
        ),
      );
    } else if (w.cinematic > 0) {
      camera.position.set(
        w.cinematic * 1.55 - 2,
        5.01 + 0.35 * w.cinematic,
        -40.5 + w.cinematic * 1.45,
      );
      camera.lookAt(0, 6.01, -47);
    }
    camera.updateMatrixWorld();
    if (court.visible)
      world.cull(camera, quality === 1 && scale <= 0.75 ? 0 : quality);
    if (k) city!.update(w, camera, time, dt, quality, scale);
    const visible: { x: number; y: number }[] = [];
    for (const [j, label] of signs.entries()) {
      if (!label) continue;
      label.hidden = true;
      if (!safe) continue;
      const a = halls[j],
        d = Math.hypot(a.x - p.x, a.z - p.z);
      if (d < 3.6) continue;
      lens
        .set(
          a.x,
          3.6 +
            (a.kind === "forge"
              ? 4.2
              : j === 0
                ? 6.4
                : j <= 2
                  ? 6.15
                  : j === 5
                    ? 3
                    : 3.25),
          a.z,
        )
        .project(camera);
      if (
        lens.z < 0 ||
        lens.z > 1 ||
        Math.abs(lens.x) > 0.89 ||
        Math.abs(lens.y) > 0.58 ||
        visible.some(
          ({ x, y }) =>
            Math.abs(x - lens.x) < 0.28 && Math.abs(y - lens.y) < 0.128,
        )
      )
        continue;
      visible.push({ x: lens.x, y: lens.y });
      label.hidden = false;
      label.style.left = (0.5 + 0.5 * lens.x) * 100 + "%";
      label.style.top = (0.5 - 0.5 * lens.y) * 100 + "%";
    }
    if (maze) maze.update(w, time, dt, camera);
    else if (depths) flooded!.update(time, w, camera);
    else if (below) vault!.update(time, w, camera);
    const waypoints = depths
      ? destination(w, slot)
      : below
        ? destinations(w, slot)
        : undefined;
    seals.forEach((original, j) => {
      const seal = waypoints?.[j] ?? original;
      const el = element.querySelector<HTMLElement>('[data-seal="' + j + '"]');
      if (!el) return;
      el.hidden =
        safe ||
        !!w.living ||
        !!k ||
        (below
          ? !waypoints?.[j] || Math.hypot(p.x - seal.x, p.z - seal.z) < 1.8
          : !!w.seals[j] || w.cinematic > 0);
      if (el.hidden) return;
      lens.set(seal.x, below ? 7.34 : 4, seal.z).project(camera);
      const visible = lens.z < 1 && lens.z >= 0;
      el.style.left =
        100 *
          T.MathUtils.clamp(
            visible ? 0.5 + lens.x * 0.5 : lens.x > 0 ? 0 : 1,
            0.07,
            0.93,
          ) +
        "%";
      el.style.top =
        100 *
          T.MathUtils.clamp(visible ? 0.5 - lens.y * 0.5 : 0.5, 0.23, 0.72) +
        "%";
      const label =
        (waypoints?.[j]?.name ?? (j ? "Dusk" : "Dawn")) +
        "  " +
        Math.ceil(Math.hypot(seal.x - p.x, seal.z - p.z)) +
        " m";
      if (el.textContent !== label) el.textContent = label;
    });
    // Allies trailing the party should never fill the shoulder camera.
    for (let i = 0; i < w.party.length; i++) {
      if (i === viewing) continue;
      const ally = actors.get(i)!.model.root;
      const z = lens
        .copy(ally.position)
        .applyMatrix4(camera.matrixWorldInverse).z;
      if (
        z > -2.43 ||
        (w.living && ally.position.distanceToSquared(focus.position) < 1.45)
      )
        ally.visible = false;
    }
    focus.visible =
      w.party[viewing].hp > 0 && aim.length() > 1.25 && !w.cinematic;
    key.target.position.set(
      focus.position.x,
      focus.position.y,
      focus.position.z - 4,
    );
    key.intensity = k ? 3.82 : 3.38;
    rim.intensity = k ? 0.53 : 0.81;
    if (k) {
      if (w.cinematic)
        key.target.position
          .copy(camera.position)
          .add(camera.getWorldDirection(lens).multiplyScalar(10));
      key.position.copy(key.target.position).add(lens.set(-14, 18, -15));
    } else key.position.copy(key.target.position).add(lens.set(5, 13, -21));
    flash.position.copy(focus.position);
    flash.position.y += shoulderCamera.height;
    flash.position.y += 0.42;
    flash.intensity = 0.095 + p.cast * 3;
    flash.color.set(palette[p.wizard]);
    for (const [id, o] of projectiles)
      if (!w.bolts.some((b) => b.id === id)) {
        if (spare.length >= 20) teardown(o);
        else {
          o.visible = false;
          spare.push(o);
        }
        projectiles.delete(id);
      }
    clock.value = time;
    firelight.intensity = 0;
    bounce.intensity = 0;
    for (let i = w.effects.length - 1; i >= 0; i--) {
      const e = w.effects[i];
      if (e.age > 0.53) continue;
      bounce.color.set(palette[e.color]);
      bounce.position.set(e.x, elevation(e.z) + (e.height ?? 1.72), e.z);
      bounce.intensity =
        (e.kind === "hit" || e.kind === "impact" ? 18 : 63) *
        (1 - e.age / 0.53) ** 2;
      break;
    }
    if (k && k.active && k.act === 3 && k.beat % 2 && w.foes[3].cast > 0.1) {
      const b = w.foes[3];
      bounce.position.set(
        b.x + Math.sin(b.yaw) * 6,
        b.y + 2,
        b.z - Math.cos(b.yaw) * 6,
      );
      bounce.color.set(0xff6926);
      bounce.intensity = 97;
    } else if (k && bounce.intensity < 0.6) {
      let distance = 36;
      for (const fire of braziers) {
        const d = (observed.x - fire.x) ** 2 + (observed.z - fire.z) ** 2;
        if (d >= distance) continue;
        distance = d;
        bounce.position.set(fire.x, 5.6, fire.z);
        bounce.color.set(0xff7826);
        bounce.intensity = (1 - d / 36) * 14;
      }
    }
    for (const b of w.bolts) {
      let o = projectiles.get(b.id);
      if (!o) {
        const tint = b.element
          ? palette[b.element]
          : b.owner < 0
            ? 0xa51cff
            : palette[w.party[b.owner]!.wizard];
        const found = spare.findIndex((node) => node.userData.tint === tint);
        o = found < 0 ? comet(tint, clock) : spare.splice(found, 1)[0];
        if (!o.parent) scene.add(o);
        o.visible = true;
        o.position.set(b.x, b.y, b.z);
        projectiles.set(b.id, o);
      }
      aim.set(b.x, b.y, b.z);
      o.position.lerp(aim, 1 - Math.exp(-dt * 39));
      if (b.owner === viewing) {
        firelight.position.copy(o.position);
        firelight.color.set(palette[observed.wizard]);
        firelight.intensity = 10.4;
      }
      o.lookAt(o.position.x - b.vx, o.position.y - b.vy, o.position.z - b.vz);
      o.rotateZ(time * 8);
    }
    markers.forEach(({ root, band, column }, i) => {
      const m = w.marks[i];
      root.visible = !!m;
      if (!m) return;
      root.position.set(m.x, elevation(m.z) + 0.071, m.z);
      root.scale.set(m.radius, 1, m.radius);
      const c = m.element
        ? palette[m.element]
        : m.owner < 0
          ? 0xff1852
          : 0xffac34;
      band.material.uniforms.tint.value.set(c);
      band.material.uniforms.delay.value = m.delay;
      column.material.uniforms.tint!.value.set(c);
      column.material.uniforms.phase!.value = -m.delay;

      column.visible = m.delay <= 0;
    });
    w.foes.forEach((b, i) => {
      const el = element.querySelector<HTMLElement>('[data-foe="' + i + '"]');
      if (!el) return;
      lens
        .set(
          b.x,
          b.y +
            (b.kind === "overlord" || b.kind === "eye"
              ? 5.23
              : b.kind === "guard" || b.kind === "warden"
                ? 3.17
                : 1.95),
          b.z,
        )
        .project(camera);
      el.hidden =
        safe ||
        (!!b.castRole && b.castRole !== "Wraith") ||
        b.aspect === "riftkeeper" ||
        b.aspect === "pilgrim" ||
        !b.hp ||
        !!w.cinematic ||
        b.kind === "overlord" ||
        isKeeper(b) ||
        isLord(b) ||
        Math.hypot(p.x - b.x, p.z - b.z) > 16 ||
        lens.z > 1 ||
        lens.z < 0;
      el.style.left = (0.5 + lens.x * 0.5) * 100 + "%";
      el.style.top = (0.5 - lens.y * 0.5) * 100 + "%";
    });
    // Limit shadow refresh cost on integrated GPUs. Static masonry dominates the map.
    if (renderer.shadowMap.enabled && (!key.shadow.map || ms >= nextShadow)) {
      renderer.shadowMap.needsUpdate = true;
      nextShadow = ms + [0, 115, 48, 0][quality];
    }
    world.illuminate(
      firelight.intensity ? firelight.position : flash.position,
      firelight.intensity ? firelight.color : flash.color,
      firelight.intensity ? 10 : flash.intensity * 5,
    );
    // Keep the in-world fire, contact shading and impact lights on
    // slower devices. Drop the extra HDR passes when the GPU is saturated.
    if (quality && scale > 0.75) post.render(quality);
    else renderer.render(scene, camera);

    if (!canvas.dataset.ready) {
      canvas.dataset.ready = "true";
      ready();
    }
  }
  renderer.setAnimationLoop(render);
  return {
    quality(q: number) {
      quality = q;
      scale = q === 1 && state?.world.kingdom ? 0.75 : 1;
      headroom = frames = elapsed = start = 0;
      resize();
    },
    set(v: DescentView) {
      previous = state;
      snapshotTime = performance.now() / 1000;
      state = v;
      const p = v.world.party[v.slot]!,
        old = previous?.world.party[v.slot];
      if (!old || v.code !== previous?.code) return;
      if (v.world.result && v.world.result !== previous.world.result)
        audio.cue("isle:" + v.world.result);
      if (p.cast > old.cast)
        audio.cue(
          "isle:" +
            (p.ward > old.ward
              ? "ward"
              : p.wizard === "ice"
                ? "frost"
                : "flare"),
        );
      const { played, sequence } = v.world.vault;
      if (played > previous.world.vault.played)
        audio.cue("isle:chime" + sequence[played - 1]);
      if (v.world.zone === "depths") {
        const now = v.world.tide,
          last = previous.world.tide;
        if (
          now.turns[v.slot] !== last.turns[v.slot] ||
          now.flames[v.slot] > last.flames[v.slot]
        )
          audio.cue("chime" + v.slot);
        if (
          now.taken.some((x, i) => x && !last.taken[i]) ||
          (now.widow && !last.widow)
        )
          audio.cue("relic");
        if (now.waves !== last.waves) audio.cue("bell");
      }
      const current = v.world.kingdom,
        priorRealm = previous.world.kingdom;
      if (current && priorRealm) {
        if (
          (current.gaze && !priorRealm.gaze) ||
          (current.copy >= 0 && priorRealm.copy < 0)
        )
          audio.cue("bell");
        if (current.memories.some((n, i) => n && !priorRealm.memories[i]))
          audio.cue("relic");
        if (current.flight > priorRealm.flight) audio.scene(4);
        if (
          current.active &&
          current.act === 0 &&
          current.hunt &&
          !priorRealm.hunt
        )
          audio.cue("hit");
      }
      const cur = v.world.living,
        prior = previous.world.living;
      if (cur && prior && cur.seed === prior.seed) {
        if (
          cur.bridges.some((d, i) => d !== prior.bridges[i]) ||
          cur.walls.some((hp, i) => hp !== prior.walls[i])
        )
          audio.cue("isle:crash");
        if (cur.chests.some((d, i) => d !== prior.chests[i] && d !== -1))
          audio.cue("bell");
        if (cur.chests.some((d, i) => d === -1 && d !== prior.chests[i]))
          audio.cue("relic");
      }
      if (p.hp < old.hp) audio.cue("isle:hit");
      if (p.vy > old.vy && p.vy > 3) audio.cue("isle:jump");
      if (
        (v.world.gate && !previous.world.gate) ||
        v.world.zone !== previous.world.zone ||
        (v.world.vault.held[v.slot] && !previous.world.vault.held[v.slot]) ||
        v.world.vault.keys.some((a, i) => a && !previous!.world.vault.keys[i])
      )
        audio.cue("isle:relic");
      if (
        v.world.foes.some((b, i) => b.hit > (previous?.world.foes[i]?.hit ?? 0))
      )
        audio.cue("isle:crash", "sfx", 4);
      if (
        p.moving &&
        Math.floor(v.world.time * 3) !== Math.floor(previous.world.time * 3)
      )
        audio.cue("isle:step");
    },
    camera(a: number, b: number) {
      yaw = a;
      pitch = b;
    },
    dispose() {
      live = false;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      city?.dispose();
      textures?.dispose();
      refuge?.dispose();
      vault?.dispose();
      flooded?.dispose();
      atmosphere.dispose();
      fx.dispose();
      post.dispose();
      world.dispose();
      key.shadow.dispose();
      teardown(scene);
      models?.forEach((item) => teardown(item));
      if (cast) teardown(cast);
      renderer.dispose();
      canvas.remove();
    },
  };
}
