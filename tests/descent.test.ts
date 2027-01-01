import { mirrors, springs, lamps, aligned, lit, treasure } from "../src/depths";
import { plates, bells, coffers, exit } from "../src/vault";
import test from "node:test";
import assert from "node:assert/strict";
import { Descent, distance, type Point } from "../src/game";
import { navigation } from "../src/nav";

test("the campaign can be completed with normal inputs from courtyard to both wings and beyond the throne", async () => {
  const g = new Descent(await navigation());
  g.join(0, "fire", "Ash");
  const w = g.world,
    p = w.party[0];
  const tick = (target: Point, walk: boolean, skill = -1, interact = false) => {
    const yaw = Math.atan2(target.x - p.x, p.z - target.z);
    g.input(0, {
      forward: walk ? 1 : 0,
      side: 0,
      skill,
      yaw,
      pitch: 0,
      run: true,
      jump: false,
      roll: false,
      interact,
    });
    g.step();
  };
  const go = (x: number, z: number) => {
    const at = { x, z };
    for (let j = 0; j < 300 && distance(p, at) > 0.41; j++)
      tick(at, true, p.hp < 90 && !p.cool[3] ? 3 : -1);
    assert.ok(
      distance(p, at) < 0.45,
      JSON.stringify({ at, x: p.x, z: p.z, hp: p.hp, gate: w.gate }),
    );
  };
  const fight = (end: () => boolean, fallback?: Point) => {
    for (let j = 0; j < 700 && !end(); j++) {
      const f = w.foes
        .filter((f) => f.hp && (f.kind !== "overlord" || w.phase))
        .sort((a, b) => distance(p, a) - distance(p, b))[0];
      const aim = f && distance(f, p) < 9 ? f : fallback || f;
      if (!aim) break;
      tick(
        aim,
        false,
        p.hp < 125 && !p.cool[3]
          ? 3
          : !p.cool[4]
            ? 4
            : !p.cool[1] && distance(p, aim) < 6
              ? 1
              : 0,
      );
    }
    assert.ok(
      end(),
      JSON.stringify({
        x: p.x,
        z: p.z,
        hp: p.hp,
        stage: w.stage,
        props: w.props,
        foes: w.foes.map((f) => f.hp),
      }),
    );
  };
  go(-13, 26);
  go(-13, 18);
  fight(() => !!w.seals[0], { x: -14, z: 14 });
  g.learn(0, 0);
  go(-13, 26);
  go(13, 26);
  go(13, 18);
  fight(() => !!w.seals[1], { x: 14, z: 14 });
  g.learn(0, 2);
  go(13, 26);
  go(2, 26);
  go(2, -5);
  fight(() => w.gate);
  go(0, -27);
  for (let i = 0; i < 100 && w.zone === "citadel"; i++)
    tick({ x: 0, z: -35 }, true);
  assert.equal(w.zone, "vault");
  const use = () => tick({ x: p.x, z: p.z - 1 }, false, -1, true);
  const wait = (end: () => boolean) => {
    for (let i = 0; i < 160 && !end(); i++) tick({ x: p.x, z: p.z - 1 }, false);
    assert.ok(end(), JSON.stringify(w.vault));
  };
  go(plates[0].x, plates[0].z);
  wait(() => w.vault.charge === 1);
  go(0, -139);
  go(0, -155);
  fight(() => !w.foes.slice(8, 11).some((f) => f.hp));
  go(0, -159);
  for (const s of [-1, 1]) {
    const j = +(s > 0);
    go(s * 24, -159);
    fight(() => w.vault.keys[j]);
    go(s * 32, -159);
    go(s * 32, -174);
    fight(() => !w.foes.some((f) => f.hp && s * f.x > 19 && f.z < -171));
    go(coffers[j].x, coffers[j].z);
    use();
    assert.ok(w.vault.loot[j]);
    go(s * 32, -159);
    go(0, -159);
  }
  go(0, -181);
  fight(() => !w.foes.some((f) => f.hp && Math.abs(f.x) < 12 && f.z < -170));
  go(bells[0].x, bells[0].z);
  wait(() => w.vault.sequence[w.vault.played] === 0);
  use();
  wait(() => w.vault.played === 4);
  go(0, -194);
  go(exit.x, exit.z);
  use();
  assert.equal(w.zone, "throne");
  tick({ x: 0, z: -42 }, false);
  fight(() => w.zone === "depths");
  assert.equal(w.result, "");
  g.learn(0, 1);
  g.learn(0, 3);
  go(mirrors[0].x, mirrors[0].z);
  use();
  wait(() => aligned(w.tide));
  go(0, -283);
  go(0, -302);
  fight(() => w.tide.widow);
  go(0, -308);
  go(treasure[0].x, -308);
  use();
  go(0, -308);
  go(0, -334);
  go(treasure[1].x, -334);
  use();
  assert.deepEqual(w.tide.taken, [true, true]);
  go(springs[0].x, -334);
  use();
  go(0, -338);
  go(0, -352);
  go(lamps[0].x, -356);
  wait(() => lit(w.tide));
  go(0, -359);
  go(0, -379);
  fight(() => w.tide.wards);
  for (const s of [-1, 1]) {
    go(s * 7, -382);
    fight(() => !w.foes.some((f) => f.kind === "eye" && s * f.x > 0 && f.hp));
  }
  go(0, -383);
  fight(() => w.result === "victory");
});
