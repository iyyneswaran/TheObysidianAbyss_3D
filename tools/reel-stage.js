import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer/decoder";
import { vestments } from "../src/foundry";
import { figure } from "../src/actors";
import { royal } from "../src/royals";
import { halo } from "../src/citadel";

export async function reel() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const tl = new T.TextureLoader();
  const [suits, { scene: cast }, pav, weather] = await Promise.all([
    vestments(loader),
    loader.loadAsync("/assets/descent/kingdom.glb"),
    tl.loadAsync("/assets/descent/abyssPav.jpg"),
    tl.loadAsync("/assets/descent/rock_surface_nor_gl_1k.jpg"),
  ]);
  const canvas = document.createElement("canvas");
  const renderer = new T.WebGLRenderer({
    antialias: true,
    canvas,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(1280, 720, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xffdfbc, 3.76),
    rim = new T.DirectionalLight(0x8dc5ff, 5.31),
    fill = new T.DirectionalLight(0xff833e, 2.65),
    pulse = new T.PointLight(0xff7a28, 0, 4.5);
  key.position.set(-2.7, 3.75, 1.66);
  rim.position.set(1.34, 1.31, -2.2);
  fill.position.set(-1, 0.48, -0.9);
  key.castShadow = true;
  key.shadow.normalBias = 0.004;
  key.shadow.mapSize.set(1536, 1536);
  Object.assign(key.shadow.camera, {
    left: -3,
    right: 3,
    top: 3,
    bottom: -3,
    near: 0.05,
    far: 11,
  });
  scene.add(
    new T.HemisphereLight(0xc6dafa, 0x78604d, 0.84),
    key,
    rim,
    fill,
    pulse,
  );
  pav.colorSpace = T.SRGBColorSpace;
  for (const map of [pav, weather]) {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.setScalar(10);
    map.anisotropy = 4;
  }
  const floor = new T.Mesh(
    new T.PlaneGeometry(51, 51),
    new T.MeshStandardMaterial({
      map: pav,
      normalMap: weather,
      normalScale: new T.Vector2(0.39, 0.39),
      color: 0x474e62,
      roughness: 0.73,
    }),
  );
  floor.receiveShadow = true;
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.006;
  const sky = document.createElement("canvas");
  sky.width = 1280;
  sky.height = 720;
  const pen = sky.getContext("2d");
  const grad = pen.createRadialGradient(605, 249, 19, 630, 355, 715);
  grad.addColorStop(0, "#627993");
  grad.addColorStop(0.39, "#29394e");
  grad.addColorStop(0.85, "#0e121b");
  grad.addColorStop(1, "#05090f");
  pen.fillStyle = grad;
  pen.fillRect(0, 0, 1280, 720);
  const bg = new T.CanvasTexture(sky);
  bg.colorSpace = T.SRGBColorSpace;
  scene.background = bg;
  scene.fog = new T.FogExp2(0x1a2536, 0.084);
  const camera = new T.PerspectiveCamera(31, 1280 / 720, 0.025, 80);
  const models = [
    figure(suits, "ice"),
    figure(suits, "fire"),
    figure(suits, "guard"),
    figure(suits, "overlord"),
    royal(cast, "Headsman"),
    royal(cast, "Queen"),
    royal(cast, "Magus"),
    royal(cast, "Dragon"),
  ];
  const pivot = new T.Group();
  scene.add(floor, pivot);
  const aura = halo(0xff8924, 2.65, 1);
  scene.add(aura);
  models.forEach((m, i) => {
    m.root.visible = false;
    m.root.scale.multiplyScalar(
      [1, 1, 1 / 1.32, 1 / 2.04, 0.486, 0.51, 0.51, 0.277][i],
    );
    pivot.add(m.root);
  });
  const embers = new T.BufferGeometry(),
    pos = new Float32Array(150 * 3);
  embers.setAttribute("position", new T.BufferAttribute(pos, 3));
  const dust = new T.Points(
    embers,
    new T.PointsMaterial({
      color: 0xffc475,
      size: 0.011,
      transparent: true,
      blending: T.AdditiveBlending,
      opacity: 0.61,
      depthWrite: false,
    }),
  );
  dust.frustumCulled = false;
  scene.add(dust);
  let prior = -1;
  return (frame, save = true) => {
    const starts = [0, 60, 120, 168, 216, 270, 318, 366];
    const shot = starts.findLastIndex((v) => v <= frame);
    const local = frame - starts[shot],
      t = local / 24,
      total = frame / 24;
    if (prior !== shot) {
      models.forEach((m, i) => {
        m.root.visible = i === shot;
      });
      prior = shot;
    }
    const p = {
      x: 0,
      y: 0,
      z: 0,
      yaw: Math.PI,
      hp: 100,
      max: 100,
      cast: 0,
      hit: 0,
      moving: false,
      speed: 0,
    };
    const model = models[shot];
    let theta = 0,
      look = 1.13,
      d = 4.7,
      h = 1.06;
    pulse.intensity = 0;
    aura.visible = false;
    floor.position.z = 0;
    const fire = (x, y, z, tint, power) => {
      pulse.color.set(tint);
      pulse.position.set(x, y, z);
      pulse.intensity = power;
      aura.position.copy(pulse.position);
      aura.visible = power > 0.1;
      aura.material.uniforms.tint.value.set(tint);
      aura.material.uniforms.power.value = Math.min(0.54, power * 0.24);
    };
    if (shot === 0) {
      d = 1.916 + t * 0.72;
      look = 1.529 - 0.09 * t;
      h = 1.47 - t * 0.26;
      theta = 0.78 - 0.466 * t;
      p.cast = Math.max(0, t > 1.52 ? 0.43 - (t - 1.52) : 0);
      if (t > 1.52 && t < 2.23)
        fire(
          -0.447,
          1.4,
          0.72 + 2.32 * (t - 1.52),
          0x479dff,
          3.8 * Math.sin((Math.PI * (t - 1.52)) / 0.71),
        );
    } else if (shot === 1) {
      p.z = t * 3.75;
      p.speed = 7.4;
      p.moving = true;
      theta = -2.98 + t * 0.905;
      h = 0.77 + t * 0.185;
      look = 1.108;
      d = 4.681 - 0.127 * t;
    } else if (shot === 2) {
      theta = -0.71 + t * 0.54;
      h = 1.62 - t * 0.124;
      look = 1.56 - 0.11 * t;
      d = 1.71 + 0.65 * t;
      p.cast = Math.max(0, t > 0.99 ? 0.44 - (t - 0.99) : 0);
      if (t > 1.09)
        fire(-0.51, 1.18, 0.73, 0xff5222, 2.53 * Math.sin((t - 1.09) * 3.55));
    } else if (shot === 3) {
      theta = 0.48 - 0.48 * t;
      h = 0.87 - 0.19 * t;
      look = 1.41 + 0.054 * t;
      d = 3.79 - 0.778 * t;
      p.cast = Math.max(0, t > 0.79 ? 0.6 - (t - 0.79) : 0);
      fire(0.39, 1.02, 0.92, 0xa743ff, 0.46 + 3.35 * p.cast);
    } else if (shot === 4) {
      p.cast = Math.max(0, t >= 0.458 ? 0.86 - (t - 0.458) : 0);
      const stamp = Math.max(0, t - 1.34);
      d = 5.67 - 0.21 * t;
      h =
        0.814 -
        0.064 * t +
        Math.sin(77 * stamp) * 0.063 * Math.exp(-11 * stamp);
      theta = 0.56 - 0.46 * t;
      look = 1.227 - 0.041 * t;
      if (t >= 1.334)
        fire(0.26, 0.138, 1.76, 0xff6411, 11 * Math.exp(-6.1 * stamp));
    } else if (shot === 5) {
      p.cast = t > 0.375 ? Math.max(0, 0.85 - (t - 0.375)) : 0;
      theta = -0.7 + 0.47 * t;
      h = 1.24 - t * 0.28;
      look = 1.783 - 0.14 * t;
      d = 2.82 + t * 0.923;
      fire(0, 1.59, 1, 0xff8427, 0.11 + 0.9 * p.cast);
    } else if (shot === 6) {
      p.cast = t > 0.51 ? Math.max(0, 0.85 - (t - 0.51)) : 0;
      theta = 0.56 - 0.59 * t;
      h = 1.078 + t * 0.17;
      look = 1.54 + 0.071 * t;
      d = 4.31 - 0.71 * t;
      fire(-0.56, 1.71, 0.94, 0x9b26ff, 0.35 + 1.83 * p.cast);
    } else {
      p.y = 1.021;
      p.cast = t > 0.83 ? Math.max(0, 1.08 - (t - 0.83)) : 0;
      d = 8.49 - 1.66 * t;
      h = 1.93 - 0.157 * t;
      look = 1.53 + 0.084 * t;
      theta = -0.82 + t * 0.443;
      if (p.cast > 0)
        fire(
          0,
          1.741,
          1.54,
          0xff651e,
          4.08 * Math.sin((Math.PI * p.cast) / 1.08),
        );
    }
    model.animate(p, total, 1 / 24, false);
    pivot.position.z = -model.root.position.z;
    floor.position.z = pivot.position.z;
    camera.position.set(Math.sin(theta) * d, h, Math.cos(theta) * d);
    camera.lookAt(0, look, 0);
    for (let i = 0; i < 150; i++) {
      pos[i * 3] =
        4.26 * Math.cos(137 * i) + 0.263 * Math.sin(i + total * 0.89);
      pos[i * 3 + 1] = ((i * 0.7567 + total * 0.284) % 4.7) - 0.36;
      pos[i * 3 + 2] = 2.72 * Math.sin(i * 7.3);
    }
    embers.attributes.position.needsUpdate = true;
    if (!save) return null;
    renderer.toneMappingExposure =
      1.24 * Math.min(1, (frame + 1) / 8, (432 - frame) / 13);
    renderer.render(scene, camera);
    return canvas.toDataURL("image/jpeg", 0.94).slice(23);
  };
}
