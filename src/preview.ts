import { vestments } from "./foundry";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "meshoptimizer/decoder";
import { figure, palette } from "./actors";
import type { CombatClass } from "./game";
export async function preview(host: HTMLElement, selected: () => CombatClass) {
  const asset = await vestments(
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
  );
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.1, 30);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  host.append(renderer.domElement);
  const toggle = document.createElement("button");
  toggle.id = "inspect-robe";
  toggle.type = "button";
  toggle.textContent = "Inspect wizard";
  toggle.title =
    "Switch between portrait and full outfit. Drag the wizard to rotate.";
  host.append(toggle);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const key = new T.DirectionalLight(0xffe2c4, 3.66),
    rim = new T.DirectionalLight(0xff7333, 5);
  key.position.set(-3, 4, 2);
  rim.position.set(2, 1, -2);
  const edge = new T.DirectionalLight(0x92c5ff, 3.1);
  edge.position.set(-2, 2, -2);
  scene.add(new T.HemisphereLight(0xcbdfff, 0xb79680, 0.9), key, rim, edge);
  const cache = new Map<CombatClass, ReturnType<typeof figure>>();
  let angle = 0,
    zoom = 0,
    target = 0,
    last = 0;
  toggle.onclick = () => {
    target = 1 - target;
    toggle.textContent = target ? "Full outfit" : "Inspect wizard";
    if (target) angle = 0.16;
  };
  const amber = new T.Color(0xffdbad);
  const canvas = renderer.domElement;
  canvas.style.touchAction = "none";
  canvas.onpointerdown = (e) => {
    if (e.button === 0) canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (e.buttons && canvas.hasPointerCapture(e.pointerId))
      angle += e.movementX * 0.014;
  };
  renderer.setAnimationLoop((ms) => {
    if (!host.offsetWidth) return;
    const role = selected();
    if (!cache.has(role)) {
      const f = figure(asset, role);
      cache.set(role, f);
      scene.add(f.root);
    }
    for (const [id, f] of cache) f.root.visible = role === id;
    const w = host.clientWidth,
      h = host.clientHeight;
    if (
      camera.aspect !== w / h ||
      renderer.domElement.style.height !== h + "px"
    ) {
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const t = ms / 1000;
    const dt = Math.min(0.08, t - last);
    last = t;
    zoom = reduced.matches ? target : T.MathUtils.damp(zoom, target, 8, dt);
    const distance = T.MathUtils.lerp(
      Math.max(4.536, 2.829 / camera.aspect),
      Math.max(1.49, 0.974 / camera.aspect),
      zoom,
    );
    camera.position.set(0, 1.33 + 0.263 * zoom, distance);
    camera.lookAt(0, 1.125 + 0.49 * zoom, 0);
    rim.color.set(palette[role]).lerp(amber, 0.24);
    cache.get(role)!.animate(
      {
        x: 0,
        y: 0,
        z: 0,
        hp: 100,
        max: 100,
        yaw: Math.PI + 0.4 + 0.14 * Math.sin(t * 0.66) - angle,
        moving: false,
        hit: 0,
        cast: 0,
      },
      t,
      dt,
      false,
    );
    renderer.render(scene, camera);
  });
  return () => {
    renderer.setAnimationLoop(null);
    toggle.remove();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
