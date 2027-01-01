import { hangers, lanterns } from "./lanterns";
import init from "jolt-physics";
import {
  districts,
  spans,
  entry,
  piers,
  houses,
  cloisters,
  braziers,
} from "./kingdom";
import * as T from "three";
import { randomStream, elevation, type Point } from "./game";

// Cosmetic fragments run locally. The server owns destruction.
export async function debris(scene: T.Scene) {
  const J = await init();
  const cfg = new J.JoltSettings(),
    pairs = new J.ObjectLayerPairFilterTable(2);
  pairs.EnableCollision(0, 1);
  pairs.EnableCollision(1, 1);
  const layers = new J.BroadPhaseLayerInterfaceTable(2, 2);
  for (let i = 0; i < 2; i++) {
    const bp = new J.BroadPhaseLayer(i);
    layers.MapObjectToBroadPhaseLayer(i, bp);
    J.destroy(bp);
  }
  cfg.mObjectLayerPairFilter = pairs;
  cfg.mBroadPhaseLayerInterface = layers;
  cfg.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(
    layers,
    2,
    pairs,
    2,
  );
  const physics = new J.JoltInterface(cfg);
  J.destroy(cfg);
  const bodies = physics.GetPhysicsSystem().GetBodyInterface();
  function body(
    x: number,
    y: number,
    z: number,
    size: number,
    moving: boolean,
    depth = size,
    halfHeight = moving ? size : 0.5,
  ) {
    const extent = new J.Vec3(size, halfHeight, depth);
    const shape = new J.BoxShape(extent, 0.02),
      rot = new J.Quat(0, 0, 0, 1),
      pos = new J.RVec3(x, y, z);
    const settings = new J.BodyCreationSettings(
      shape,
      pos,
      rot,
      moving ? J.EMotionType_Dynamic : J.EMotionType_Static,
      +moving,
    );
    settings.mFriction = moving ? 0.683 : 0.82;
    settings.mRestitution = moving ? 0.194 : 0.08;
    const b = bodies.CreateBody(settings);
    if (!b) throw new Error("Fragment body allocation failed");
    bodies.AddBody(
      b.GetID(),
      moving ? J.EActivation_Activate : J.EActivation_DontActivate,
    );
    J.destroy(extent);
    J.destroy(rot);
    J.destroy(pos);
    J.destroy(settings);
    return b;
  }
  const floor = body(0, -0.5, 17, 20, false);
  const rift = body(0, 3.1, -586, 62, false);
  const stone = [
    ...districts.map(([a, b, r]) =>
      body(0, 3.1, entry - (a + b) / 2, r, false, (b - a) / 2),
    ),
    ...spans.flatMap(([a, b]) =>
      [-14, 0, 14].map((x) =>
        body(x, 3.1, entry - (a + b) / 2, x ? 2.57 : 4.5, false, (b - a) / 2),
      ),
    ),
  ];
  const simulation = physics.GetPhysicsSystem();
  let display: ReturnType<typeof lanterns> | undefined;
  // Anchors use the same world-space datum as the Recast walkable surface.
  // The district slab is static, so one body serves all ten anchors.
  function suspend(a: (typeof hangers)[number], i: number) {
    const cage = body(a.x, a.y, a.z, a.radius, true, a.radius, 1.19 * a.radius);
    const settings = new J.DistanceConstraintSettings();
    settings.mSpace = J.EConstraintSpace_WorldSpace;
    settings.mPoint1.Set(a.x, a.top, a.z);
    settings.mPoint2.Set(a.x, a.y, a.z);
    settings.mMinDistance = a.top - a.y;
    settings.mMaxDistance = a.top - a.y;
    const joint = settings.Create(stone[0], cage);
    simulation.AddConstraint(joint);
    J.destroy(settings);
    const v = new J.Vec3(
      0.2 * Math.cos(i * 4),
      0,
      Math.sin(i * 2.4 + 0.6) * 1.18,
    );
    cage.SetLinearVelocity(v);
    J.destroy(v);
    return {
      cage,
      joint,
      previous: new T.Vector3(a.x, a.y, a.z),
      current: new T.Vector3(a.x, a.y, a.z),
    };
  }
  let rig: ReturnType<typeof suspend>[] = [];
  function enter() {
    // Only allocate the additional collision set on this floor.
    for (const p of houses)
      stone.push(body(p.x, 7.28, p.z, 3.1, false, 3.16, 3.68));
    for (const p of [...piers, ...cloisters])
      stone.push(body(p.x, 6.83, p.z, 0.95, false, 0.95, 3.23));
    for (const p of braziers)
      stone.push(body(p.x, 4.34, p.z, 0.41, false, 0.41, 0.74));
    for (const [a, b] of spans)
      for (const x of [-14, 0, 14])
        for (const s of [-1, 1]) {
          const r = x ? 2.57 : 4.5;
          stone.push(
            body(
              x + s * (r - 0.135),
              3.89,
              entry - (a + b) / 2,
              0.19,
              false,
              (b - a) * 0.5,
              0.29,
            ),
          );
        }
    display = lanterns(scene);
    rig = hangers.map(suspend);
  }
  const shown = new T.Vector3();
  const parts: { body: typeof floor; obj: T.Mesh; life: number }[] = [];
  const remove = (b: typeof floor) => {
    const id = b.GetID();
    bodies.RemoveBody(id);
    bodies.DestroyBody(id);
  };
  const rng = randomStream(137);
  const geom = new T.IcosahedronGeometry(1.29, 1);
  const verts = geom.getAttribute("position");
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i),
      y = verts.getY(i),
      z = verts.getZ(i);
    const cut = 0.84 + 0.21 * Math.cos(x * 17 + z * 31 - y * 8);
    verts.setXYZ(i, x * 0.84 * cut, y * 1.23 * cut, z * 0.77 * cut);
  }
  geom.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    color: 0x4f3831,
    metalness: 0.44,
    emissive: 0x1b0b03,
    roughness: 0.34,
  });
  let debt = 0;
  return {
    burst(at: Point, count = 18, height = 0.8) {
      for (let j = 0; j < count && parts.length < 36; j++) {
        const a = j * 2.4,
          r = count < 10 ? 0.037 + 0.046 * rng() : 0.066 + 0.108 * rng(),
          obj = new T.Mesh(geom, mat);
        obj.scale.setScalar(r);
        scene.add(obj);
        const b = body(
          at.x + 0.51 * Math.cos(a),
          elevation(at.z) + Math.max(0.16, height) + 0.13 * j,
          at.z + 0.51 * Math.sin(a),
          r,
          true,
        );
        const impulse = new J.Vec3(
          Math.cos(a) * 3,
          1 + 5 * rng(),
          Math.sin(a) * 3,
        );
        b.SetLinearVelocity(impulse);
        b.SetAngularVelocity(impulse);
        J.destroy(impulse);
        parts.push({ body: b, obj, life: 4 + rng() });
      }
    },
    gust(at: Point, strength: number) {
      for (const { current, cage } of rig) {
        const x = current.x - at.x,
          z = current.z - at.z,
          dist = Math.hypot(x, z);
        if (dist > 15) continue;
        const v = cage.GetLinearVelocity();
        const scale = (strength * (1 - dist / 15) ** 2) / Math.max(1, dist);
        const vel = new J.Vec3(
          T.MathUtils.clamp(v.GetX() + x * scale, -2.25, 2.25),
          v.GetY(),
          T.MathUtils.clamp(v.GetZ() + z * scale, -2.25, 2.25),
        );
        bodies.SetLinearVelocity(cage.GetID(), vel);
        J.destroy(vel);
      }
    },
    step(dt: number, kingdom = false, nearLanterns = kingdom) {
      if (kingdom && !rig.length) enter();
      const visible = kingdom && nearLanterns;
      if (display) display.group.visible = visible;
      if (!parts.length && !visible) return;
      debt += Math.min(dt, 0.1);
      while (debt >= 1 / 60) {
        physics.Step(1 / 60, 1);
        for (const { cage, previous, current } of rig) {
          previous.copy(current);
          const pos = cage.GetPosition();
          current.set(pos.GetX(), pos.GetY(), pos.GetZ());
        }
        debt -= 1 / 60;
      }
      const lamps = display;
      if (visible && lamps) {
        rig.forEach(({ previous, current }, i) =>
          lamps.position(i, shown.lerpVectors(previous, current, debt * 60)),
        );
        lamps.upload();
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const part = parts[i],
          p = part.body.GetPosition(),
          q = part.body.GetRotation();
        part.obj.position.set(p.GetX(), p.GetY(), p.GetZ());
        part.obj.quaternion.set(q.GetX(), q.GetY(), q.GetZ(), q.GetW());
        part.life -= dt;
        if (part.life < 0.6) part.obj.scale.multiplyScalar(Math.exp(-dt * 5));
        if (part.life <= 0) {
          remove(part.body);
          scene.remove(part.obj);
          parts.splice(i, 1);
        }
      }
    },
    dispose() {
      for (const part of parts) {
        remove(part.body);
        scene.remove(part.obj);
      }
      display?.dispose();
      for (const { cage, joint } of rig) {
        simulation.RemoveConstraint(joint);
        remove(cage);
      }
      for (const base of stone) remove(base);
      remove(floor);
      remove(rift);
      geom.dispose();
      mat.dispose();
      J.destroy(physics);
    },
  };
}
