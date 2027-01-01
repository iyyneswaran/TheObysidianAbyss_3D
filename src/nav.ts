import { init, NavMeshQuery } from "recast-navigation";
import { generateSoloNavMesh } from "recast-navigation/generators";
import { garden } from "./legacy";
import { ground } from "./kingdom";
import { modularFloor } from "./living";
import { dry } from "./depths";
import { vaultClear } from "./vault";
import { clear, distance, elevation, type Point, type Route } from "./game";

// Bake once per process. Store projected paths briefly to avoid querying every tick.
export async function navigation(): Promise<Route> {
  await init();
  const vertices: number[] = [],
    indices: number[] = [];
  for (const [from, to, half, walkable] of [
    [-53, 33, 19, clear],
    [-220, -116, 44, vaultClear],
    [-402, -258, 35, dry],
    [-496, -462, 18, garden],
    [-630, -542, 56, modularFloor],
    [-922, -674, 24, ground],
  ] as const)
    for (let z = from; z < to; z += 0.5)
      for (let x = -half; x < half; x += 0.5) {
        if (!walkable(x + 0.25, z + 0.25)) continue;
        const n = vertices.length / 3;
        vertices.push(
          x,
          elevation(z),
          z,
          x,
          elevation(z + 0.5),
          z + 0.5,
          x + 0.5,
          elevation(z),
          z,
          x + 0.5,
          elevation(z + 0.5),
          z + 0.5,
        );
        indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
      }
  const result = generateSoloNavMesh(vertices, indices, {
    cs: 0.2,
    ch: 0.12,
    walkableHeight: 16,
    walkableClimb: 4,
    walkableRadius: 2,
    walkableSlopeAngle: 46,
    maxSimplificationError: 0.7,
  });
  if (!result.success) throw Error(result.error);
  const query = new NavMeshQuery(result.navMesh);
  const point = (a: Point) => ({ x: a.x, y: elevation(a.z), z: a.z });
  const cache = new WeakMap<Point, { dest: Point; next: Point; ttl: number }>();
  return (from, to) => {
    const prev = cache.get(from);
    if (
      prev &&
      prev.ttl-- > 0 &&
      distance(prev.dest, to) < 0.85 &&
      distance(from, prev.next) < 24 &&
      distance(from, prev.next) > 0.55
    )
      return prev.next;
    const route = query.computePath(point(from), point(to), {
      halfExtents: { x: 2, y: 3, z: 2 },
    });
    const next = route.success
      ? (route.path.find((p) => distance(p, from) > 0.5) ?? to)
      : to;
    cache.set(from, { dest: { x: to.x, z: to.z }, next, ttl: 4 });
    return next;
  };
}
