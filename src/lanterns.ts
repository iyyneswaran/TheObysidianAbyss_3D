import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { entry } from "./kingdom";

export const hangers = [-1, 1].flatMap((s) => [
  ...[2.68, 3.92, 5.12].map((u, j) => ({
    x: s * u,
    z: entry - 48.66,
    top: 11.29 + Math.sqrt(8.45 ** 2 - (u + 2.33) ** 2),
    y: 9.85 - 0.84 * j + (s < 0 ? 0.68 : 0),
    radius: 0.485,
  })),
  ...[3.76, 14.8].map((d, j) => ({
    x: s * 9.24,
    z: entry - d,
    top: 14.43,
    y: 7.36 + j * 0.81,
    radius: 0.34,
  })),
]);

// One fixed-length suspension per dynamic body. Each visible chain,
// including the moving cup, uses the same sampled transform.
export function lanterns(scene: T.Scene) {
  const n = hangers.length;
  const up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3(),
    size = new T.Vector3(),
    q = new T.Quaternion(),
    m = new T.Matrix4();
  const pieces: T.BufferGeometry[] = [];
  for (const sign of [-1, 1]) {
    const flare = new T.LatheGeometry(
      [
        [0, 1.42],
        [0.46, 1.37],
        [0.91, 1.15],
        [1.14, 1.08],
        [1.15, 0.93],
        [0.92, 0.965],
        [0, 0.91],
      ].map(([r, h]) => new T.Vector2(r, h)),
      12,
    );
    if (sign < 0) flare.rotateZ(Math.PI);
    pieces.push(flare);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    pieces.push(
      new T.CylinderGeometry(0.058, 0.073, 2.08, 5, 1, true).translate(
        Math.sin(a) * 0.92,
        0,
        Math.cos(a) * 0.92,
      ),
    );
  }
  // The bail overlaps the suspension and keeps it attached as the cage tilts.
  pieces.push(new T.TorusGeometry(0.23, 0.062, 5, 12).translate(0, 1.47, 0));
  const geometry = mergeGeometries(pieces);
  const bronze = new T.MeshStandardMaterial({
    color: 0x875336,
    emissive: 0x421600,
    metalness: 0.64,
    roughness: 0.51,
  });
  const shell = new T.InstancedMesh(geometry, bronze, n);
  const chain = new T.InstancedMesh(
    new T.CylinderGeometry(0.042, 0.046, 1, 6, 1, true),
    bronze,
    n,
  );
  const soul = new T.InstancedMesh(
    new T.OctahedronGeometry(0.679, 1),
    new T.MeshBasicMaterial({ color: new T.Color(4.77, 1.12, 0.108) }),
    n,
  );
  // Integrate a short luminous path through a sphere centred on each
  // moving flame, even when the HDR bloom pass is switched off.
  const glow = new T.InstancedMesh(
    new T.SphereGeometry(3.85, 10, 7),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec3 center,point;
      void main(){
        mat4 mv=modelViewMatrix*instanceMatrix;
        center=mv[3].xyz;
        point=(mv*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*vec4(point,1.);
      }`,
      fragmentShader: `
      varying vec3 center,point;
      void main(){
        vec3 normal=normalize(point-center);
        float path=max(0.,dot(normal,normalize(-point)));
        float d=1.-path*path;
        float scattering=.32*exp(-4.6*d)+.55*exp(-12.5*d);
        gl_FragColor=vec4(1.,.269,.036,scattering*path);
      }`,
    }),
    n,
  );
  const group = new T.Group();
  shell.name = "Hanging lanterns";
  group.add(chain, shell, soul, glow);
  group.visible = false;
  scene.add(group);
  const meshes = [shell, soul, chain, glow];
  for (const mesh of meshes) mesh.frustumCulled = false;
  return {
    group,
    position(i: number, p: T.Vector3) {
      const a = hangers[i];
      dir.set(a.x, a.top, a.z).sub(p);
      const len = dir.length();
      q.setFromUnitVectors(up, dir.normalize());
      m.compose(p, q, size.setScalar(a.radius));
      shell.setMatrixAt(i, m);
      soul.setMatrixAt(i, m);
      glow.setMatrixAt(i, m);
      m.compose(p, q, size.set(1, len, 1));
      m.setPosition(
        p.x + dir.x * len * 0.5,
        p.y + dir.y * len * 0.5,
        p.z + dir.z * len * 0.5,
      );
      chain.setMatrixAt(i, m);
    },
    upload() {
      for (const obj of meshes) obj.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      group.removeFromParent();
      for (const obj of meshes) {
        obj.dispose();
        obj.geometry.dispose();
      }
      bronze.dispose();
      glow.material.dispose();
      soul.material.dispose();
    },
  };
}
