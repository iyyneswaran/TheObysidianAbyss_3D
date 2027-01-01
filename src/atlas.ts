import {
  district,
  terraces,
  plates,
  bells,
  exit,
  coffers,
  onRune,
  near,
  numerals,
  tones,
  gates,
  unlocked,
} from "./vault";
import {
  decks,
  secrets,
  treasure,
  locks,
  mirrors,
  springs,
  lamps,
  pass,
} from "./depths";
import type { DescentView } from "./game";

const tint = (i: number) => "#" + tones[i].toString(16).padStart(6, "0");
const deck = ([x, z, w, d]: readonly number[]) =>
  `<rect x="${x - w / 2}" y="${z - d / 2}" width="${w}" height="${d}" fill="#18313a" stroke="#937f59" stroke-width=".5"/>`;
function chart() {
  return `<g id="sunken">
 ${decks.map(deck).join("")}
 ${secrets.map((path, i) => `<g id="path${i}">${path.map(deck).join("")}<circle id="pearl${i}" cx="${treasure[i].x}" cy="${treasure[i].z}" fill="#ffcf71" r="2.4"/></g>`).join("")}
 ${locks.map((z, i) => `<path id="sluice${i}" d="M-4 ${z}h8" stroke="#ff7853" stroke-width="2"/>`).join("")}
 ${[...mirrors, ...springs, ...lamps].map((p, i) => `<circle id="fire${i}" cx="${p.x}" cy="${p.z}" stroke="${tint(i % 4)}" stroke-width=".85" r="1.9"/>`).join("")}
 <g transform="translate(-43 -391)" fill="#eed292"><text text-anchor="middle" y="-6" font-size="6">N</text><path d="M0 -4L2.4 4L0 2L-2.4 4Z"/></g>
 <g class="key" fill="#f6ddad" font-size="4.4" text-anchor="middle">
 <text x="0" y="-393">Throne</text><text x="0" y="-343">Crossing</text>
 <text x="0" y="-315">Nave</text><text x="0" y="-273">Mirrors</text>
 </g>${[0, 1].map((j) => `<path id="lord${j}" transform="translate(0,${j ? -386 : -307})" fill="#fb976f" d="M-4 -3L-2 0L0 -4L2 0L4 -3L3 2H-3Z"/>`).join("")}</g>`;
}
export function atlas() {
  return `<aside id="atlas" hidden>
  <div class="cartouche">
    <small>The Starvault</small>
    <svg viewBox="-58 -228 116 120" aria-label="North-up dungeon map with party positions">
     ${chart()}<g id="vaultChart"><g fill="#243143" stroke="#997e54" stroke-width=".39">
      ${terraces.map(([x, z, w, d]) => '<rect x="' + (x - w / 2) + '" y="' + (z - d / 2) + '" width="' + w + '" height="' + d + '"/>').join("")}
     </g>
     <path fill="none" stroke="#ac956f" stroke-width=".32" stroke-dasharray="1 1" d="M0 -121 V-215 M-32 -186 V-159 H32 V-186"/>
     ${gates.map((z, i) => '<path id="port' + i + '" d="M-4 ' + z + 'h8" stroke="#ff775e" stroke-width="1.75"/>').join("")}
     ${[...plates, ...bells].map(({ x, z }, i) => '<circle cx="' + x + '" cy="' + z + '" r="1.45" stroke="' + tint(i % 4) + '" fill="#0d0f13" stroke-width=".66"/>').join("")}
     <circle cx="0" cy="-215" r="3.4" fill="none" stroke="#ffd681" stroke-width=".65"/>
     ${coffers.map(({ x, z }, i) => '<path id="gem' + i + '" transform="translate(' + x + "," + z + ')" fill="#ffdf96" d="M0 -3L2 0L0 3L-2 0Z"/>').join("")}
     ${[-32, 32].map((x, i) => '<path id="warden' + i + '" transform="translate(' + x + ',-159)" fill="' + (i ? "#95dcff" : "#fc925a") + '" d="M-4 -3L-2 0L0 -4L2 0L4 -3L3 2H-3Z"/>').join("")}
     <g class="key" font-size="3.46" text-anchor="middle" fill="#efd5a1">
       <text x="0" y="-222">Throne</text>
       <text x="0" y="-187.3">Echoes</text>
       <text x="-32" y="-195">Ember crown</text><text x="32" y="-195">Sapphire heart</text>
       <text x="-32" y="-151">Foundry</text><text x="32" y="-151">Choir</text>
       <text x="0" y="-111">Accord</text>
       <text x="0" y="-163">Meridian</text>
     </g>
     <g transform="translate(-46 -211)" fill="#f4d79c"><text text-anchor="middle" y="-6" font-size="5.2">N</text><path d="M0 -4L2.4 4L0 2L-2.4 4Z"/></g>
     </g>${tones.map((_, i) => '<g id="dot' + i + '" stroke="#0e0f15" stroke-width=".42" fill="' + tint(i) + '"><path d="M0 -3.35L2.08 2.25L0 1.3L-2.08 2.25Z"/></g>').join("")}
    </svg>
    <small id="relics"></small>
    <div>Tab · Map</div>
  </div></aside>`;
}
export function renderVault(v: DescentView) {
  const { world: w, slot } = v,
    p = w.party[slot],
    u = w.vault;
  const el = (id: string) => document.getElementById(id)!;
  const map = el("atlas");
  const deep = w.zone === "depths";
  map.hidden = w.zone !== "vault" && !deep;
  if (map.hidden) {
    map.classList.remove("open");
    return "";
  }
  if (map.dataset.zone !== w.zone) {
    map.dataset.zone = w.zone;
    map.querySelector("small")!.textContent = deep
      ? "Drowned Cathedral"
      : "The Starvault";
    map
      .querySelector("svg")!
      .setAttribute("viewBox", deep ? "-74 -407 148 154" : "-58 -228 116 120");
    el("vaultChart").style.display = deep ? "none" : "";
    el("sunken").style.display = deep ? "" : "none";
  }
  if (deep) {
    const d = w.tide;
    d.found.forEach((found, j) => {
      el("path" + j).style.display = found ? "" : "none";
      el("pearl" + j).style.display = d.taken[j] ? "none" : "";
      el("lord" + j).style.display = (j ? !w.foes[3].hp : d.widow)
        ? "none"
        : "";
    });
    locks.forEach(
      (_, i) => (el("sluice" + i).style.display = pass(d, i) ? "none" : ""),
    );
    d.turns.forEach((turn, i) => {
      el("fire" + i).style.fill = turn ? "#08191d" : tint(i);
      el("fire" + (i + 4)).style.fill = d.flames[i] ? "#08191d" : tint(i);
      el("fire" + (i + 8)).style.fill = d.flames[i] === 2 ? tint(i) : "#08191d";
    });
  } else {
    for (let i = 0; i < 3; i++)
      el("port" + i).style.display = unlocked(u, i) ? "none" : "";
    for (let i = 0; i < 2; i++) {
      el("gem" + i).style.display = u.loot[i] ? "none" : "";
      el("warden" + i).style.display = u.keys[i] ? "none" : "";
    }
  }
  w.party.forEach((a, i) => {
    const dot = el("dot" + i);
    const transform =
      "translate(" +
      a.x.toFixed(2) +
      "," +
      a.z.toFixed(2) +
      ") rotate(" +
      (57.296 * a.yaw).toFixed(0) +
      ")";
    if (dot.getAttribute("transform") !== transform)
      dot.setAttribute("transform", transform);
    const fill = a.hp ? tint(i) : "#9a6262",
      stroke = slot === i ? "white" : "#080b12";
    if (dot.getAttribute("fill") !== fill) dot.setAttribute("fill", fill);
    if (dot.getAttribute("stroke") !== stroke)
      dot.setAttribute("stroke", stroke);
  });
  if (deep) {
    const rewards = [
      w.tide.taken[0] ? "+40 health" : "",
      w.tide.taken[1] ? "20% faster recharge" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    if (el("relics").textContent !== rewards)
      el("relics").textContent = rewards;
    return "";
  }
  const loot = [u.loot[0] ? "+20% damage" : "", u.loot[1] ? "+30 health" : ""]
    .filter(Boolean)
    .join(" · ");
  if (el("relics").textContent !== loot) el("relics").textContent = loot;
  const n = numerals[slot],
    circle = onRune(p, plates[slot]);
  const voice = u.sequence[u.played],
    tuned = u.sequence.slice(0, u.played).includes(slot);
  const stage =
    u.charge < 1
      ? "Hold circle " + n + "  ·  " + u.held.filter(Boolean).length + "/4"
      : !u.keys.every(Boolean)
        ? "Win both keys  ·  " + u.keys.filter(Boolean).length + "/2"
        : u.played < 4
          ? "Ring the chimes  ·  " + u.played + "/4"
          : "Use the throne portal";
  const head = el("goal").querySelector("small")!;
  const task = el("goal").querySelector("span")!;
  const sub = el("runes");
  const seq =
    u.charge < 1
      ? "Hold for 2s  ·  " + Math.round(u.charge * 100) + "%"
      : !u.keys.every(Boolean)
        ? (u.keys[0] ? "Foundry ✓" : "Foundry") +
          "   /   " +
          (u.keys[1] ? "Choir ✓" : "Choir")
        : u.played < 4
          ? u.sequence
              .map((s, j) =>
                j < u.played
                  ? "✓"
                  : j === u.played
                    ? "[ " + numerals[s] + " ]"
                    : numerals[s],
              )
              .join("  ›  ")
          : "Four voices in accord";
  if (sub.textContent !== seq) sub.textContent = seq;
  const title = district(p);
  if (head.textContent !== title) head.textContent = title;
  if (task.textContent !== stage) task.textContent = stage;
  const coffer = coffers.findIndex((c) => near(p, c, 3));
  if (coffer >= 0 && !u.loot[coffer])
    return u.keys[coffer]
      ? "G · Claim the " + (coffer ? "Sapphire heart" : "Ember crown")
      : "Defeat this wing’s keeper first";
  if (u.charge < 1)
    return circle
      ? "Hold your ground  ·  " +
          (u.held.every(Boolean) ? "Charging" : "Waiting for the party")
      : "Stand on circle " + n + " with your party";
  if (
    u.keys.every(Boolean) &&
    u.played < 4 &&
    p.z < -174 &&
    Math.abs(p.x) < 12
  ) {
    if (tuned) return "Next voice  ·  " + numerals[voice];
    return onRune(p, bells[slot])
      ? voice === slot
        ? "G · Ring chime " + n
        : "Wait for chime " + numerals[voice]
      : "Move to chime " + n;
  }
  if (u.played === 4 && near(p, exit, 3.3))
    return "G · Bring everyone to the throne";
  if (!u.keys.every(Boolean) && Math.abs(p.x) < 5 && p.z < -168)
    return "Both keepers must fall";
  return "";
}
