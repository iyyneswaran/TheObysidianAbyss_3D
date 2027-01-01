// Examine game rigs at portrait scale, and exercise the locomotion blend
// on a simple floor with a repeatable three-light setup.
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer/decoder";
import { vestments } from "../src/foundry";
import { figure } from "../src/actors";
import { royal } from "../src/royals";

export async function turntable() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [suits, { scene: cast }] = await Promise.all([
    vestments(loader),
    loader.loadAsync("/assets/descent/kingdom.glb"),
  ]);
  const canvas = document.createElement("canvas");
  canvas.style.cssText =
    "position:fixed;z-index:99999;inset:0;width:100%;height:100%;background:radial-gradient(ellipse at 50% 40%,#536072 0,#192434 47%,#080d13 78%)";
  document.body.append(canvas);
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    canvas,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(1536, 816, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xffe2bf, 3.76),
    rim = new T.DirectionalLight(0x8dc5ff, 5.31),
    fill = new T.DirectionalLight(0xff833e, 2.65);
  key.position.set(-2.7, 3.75, 1.66);
  rim.position.set(1.34, 1.31, -2.2);
  fill.position.set(-1, 0.48, -0.9);
  key.castShadow = true;
  key.shadow.normalBias = 0.003;
  key.shadow.mapSize.set(1536, 1536);
  Object.assign(key.shadow.camera, {
    left: -1.64,
    right: 1.64,
    top: 2.3,
    bottom: -1.64,
    near: 0.05,
    far: 10,
  });
  scene.add(new T.HemisphereLight(0xc6dafa, 0x78604d, 0.84), key, rim, fill);
  const plane = new T.Mesh(
    new T.PlaneGeometry(18, 18),
    new T.ShadowMaterial({ opacity: 0.82 }),
  );
  plane.receiveShadow = true;
  plane.rotation.x = -Math.PI / 2;
  scene.add(plane);
  const camera = new T.PerspectiveCamera(31, 512 / 816, 0.025, 25);
  renderer.setScissorTest(true);
  function pose(
    model: ReturnType<typeof figure> | ReturnType<typeof royal>,
    panel: number,
    angle: number,
    zoom: number,
    y: number,
    size = 1,
    run = 0,
    startTime = 1.13,
  ) {
    const holder = new T.Group();
    scene.add(holder);
    holder.scale.setScalar(size);
    holder.add(model.root);
    const walker = {
      x: 0,
      y: 0,
      z: 0,
      yaw: Math.PI + angle,
      hp: 100,
      max: 100,
      cast: 0,
      hit: 0,
      moving: false,
      speed: 0,
    };
    for (let i = 0; i < 60; i++) {
      if (run === 1) {
        walker.speed = 7;
        walker.moving = true;
        walker.x += 0.03 * Math.sin(walker.yaw);
        walker.z -= 0.03 * Math.cos(walker.yaw);
      }
      if (run === 2 && i === 48) walker.cast = 0.4;
      walker.cast = Math.max(0, walker.cast - 1 / 60);
      model.animate(walker, startTime + i / 60, 1 / 60, false);
    }
    holder.position.set(
      -size * model.root.position.x,
      0,
      -size * model.root.position.z,
    );
    renderer.setViewport(panel * 512, 0, 512, 816);
    renderer.setScissor(panel * 512, 0, 512, 816);
    camera.position.set(0, y - 0.072, zoom);
    camera.lookAt(0, y, 0);
    renderer.render(scene, camera);
    scene.remove(holder);
  }
  return (name: string) => {
    if (name === "armory") {
      pose(figure(suits, "ice"), 0, -0.41, 1.76, 1.586);
      pose(figure(suits, "fire"), 1, 0.23, 1.722, 1.562);
      pose(figure(suits, "lightning"), 2, 0.48, 1.77, 1.566);
    } else if (name === "orders") {
      pose(figure(suits, "wind"), 0, -0.22, 1.82, 1.59);
      pose(figure(suits, "healer"), 1, 0.13, 1.7, 1.58);
      pose(figure(suits, "earth"), 2, 0.59, 1.95, 1.603);
    } else if (name === "field") {
      pose(figure(suits, "defense"), 0, -0.54, 2.43, 1.45);
      // Check the folds and embroidery with a half-hour-old animation clock.
      pose(figure(suits, "fire"), 1, 3.27, 3.88, 1.1, 1, 0, 1800);
      pose(figure(suits, "wind"), 2, -1.25, 2.1, 1.51);
    } else if (name === "undead") {
      pose(figure(suits, "guard"), 0, -0.39, 1.94, 1.538, 1 / 1.32);
      pose(figure(suits, "overlord"), 1, 0.29, 2.283, 1.594, 1 / 2.04);
      pose(royal(cast, "Wraith"), 2, 0.25, 2.27, 1.707, 0.785);
    } else if (name === "artisans") {
      pose(
        figure(suits, "earth", undefined, true, "Mira"),
        0,
        -0.32,
        2.18,
        1.586,
      );
      pose(figure(suits, "ice", undefined, true, "Ilyra"), 1, 0.24, 2.31, 1.66);
      pose(
        figure(suits, "fire", undefined, true, "Kael"),
        2,
        0.59,
        2.26,
        1.494,
      );
    } else if (name === "visors") {
      pose(figure(suits, "earth"), 0, -0.23, 1.485, 1.661);
      pose(figure(suits, "defense"), 1, 0.17, 1.385, 1.668);
      pose(royal(cast, "Ferrier"), 2, -0.42, 2.15, 1.51, 0.794);
    } else if (name === "foes") {
      pose(royal(cast, "Headsman"), 0, 0.31, 2.526, 1.846, 0.5);
      pose(royal(cast, "Queen"), 1, -0.195, 2.424, 1.729, 0.497);
      pose(royal(cast, "Magus"), 2, -0.41, 2.37, 1.752, 0.49);
    } else if (name === "guards") {
      pose(figure(suits, "guard"), 0, -0.22, 4.67, 1.161, 1 / 1.32);
      pose(figure(suits, "overlord"), 1, 0.28, 5.526, 1.383, 1 / 2.04);
      pose(royal(cast, "Wraith"), 2, 0.34, 4.66, 1.106, 0.785);
    } else {
      pose(figure(suits, "ice"), 0, -0.49, 4.44, 1.11);
      pose(figure(suits, "fire"), 1, 1.23, 4.83, 1.173, 1, 1);
      pose(figure(suits, "lightning"), 2, -0.34, 4.96, 1.247, 1, 2);
    }
    return renderer.info.render.triangles;
  };
}
