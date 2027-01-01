// The locomotion tracks are authored at 24 Hz in Blender. The last sample of
// each looping track duplicates its first. Each actor owns its pose buffer.
export interface MotionLibrary {
  walk: number[][];
  run: number[][];
  cast: number[][];
}
// Forward kinematics at the sole of the boot, in metres relative to
// the hip rig. The longer toe and shorter heel have different arcs.
export function soleHeight(hip: number, knee: number, pitch: number) {
  return (
    0.93 -
    0.46 * Math.cos(hip) -
    0.377 * Math.cos(hip + knee) -
    0.091 * Math.cos(pitch) -
    Math.abs(Math.sin(pitch)) * (pitch > 0 ? 0.104 : 0.218)
  );
}
const checked = new WeakSet<MotionLibrary>();
export function validateMotion(library: MotionLibrary) {
  if (!library) throw Error("Missing character animation");
  if (checked.has(library)) return;
  for (const key of ["walk", "run", "cast"] as const) {
    const frames = library[key];
    const n = key === "cast" ? 3 : 5;
    if (
      frames?.length !== 25 ||
      !frames.every((row) => row.length === n && row.every(Number.isFinite)) ||
      frames[0].some((x, i) => Math.abs(x - frames[24][i]) > 0.00001)
    )
      throw Error("Invalid motion clip " + key);
  }
  checked.add(library);
}

export type BossClips = {
  strike: number[][];
  invoke: number[][];
  flight: number[][];
};
// Clamp one-shots to their last sample instead of restarting the swing.
// Use a fixed buffer so playing a clip doesn't allocate on every frame.
export function sampleClip(clip: number[][], ratio: number, out: Float32Array) {
  const frame = 24 * Math.max(0, Math.min(1, ratio)),
    i = Math.min(23, Math.floor(frame));
  for (let j = 0; j < out.length; j++)
    out[j] = clip[i][j] + (frame - i) * (clip[i + 1][j] - clip[i][j]);
  return out;
}
export function poseStream(library: MotionLibrary) {
  validateMotion(library);
  const { walk, run, cast } = library;
  const pose = {
    left: new Float32Array(5),
    right: new Float32Array(5),
    cast: new Float32Array(3),
  };
  function stride(out: Float32Array, cycle: number, sprint: number) {
    const frame = 24 * (cycle - Math.floor(cycle)),
      i = Math.min(23, Math.floor(frame)),
      u = frame - i;
    for (let j = 0; j < out.length; j++) {
      const a = walk[i][j] + u * (walk[i + 1][j] - walk[i][j]);
      const b = run[i][j] + u * (run[i + 1][j] - run[i][j]);
      out[j] = a + (b - a) * sprint;
    }
  }
  return {
    sample(cycle: number, rush: number, release: number) {
      const sprint = Math.max(0, Math.min(1, rush));
      stride(pose.left, cycle, sprint);
      stride(pose.right, cycle + 0.5, sprint);
      sampleClip(cast, release, pose.cast);
      return pose;
    },
  };
}
