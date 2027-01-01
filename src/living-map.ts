import type { DescentView } from "./game";
import { center, plan, curses, hunts, accessible, origin } from "./living";
import { tones } from "./vault";

export function drawRift(el: HTMLElement, { world: w, slot }: DescentView) {
  const l = w.living;
  if (!l) {
    el.hidden = true;
    el.classList.remove("open");
    return;
  }
  el.hidden = false;
  const m = plan(l.seed),
    curse = curses[m.curse],
    hunt = w.foes.find((f) => f.aspect === "pilgrim");
  const id = [
    l.seed,
    slot,
    ...l.bridges,
    ...l.walls,
    ...l.chests,
    ...w.foes.slice(0, 3).map((f) => +!!f.hp),
    +!!hunt?.hp,
  ].join("/");
  if (el.dataset.id !== id) {
    el.dataset.id = id;
    let paths = "",
      rooms = "";
    for (const e of m.links) {
      if (!accessible(l, e)) continue;
      const { x, z } = center(e.a),
        end = center(e.b);
      const color =
        e.fragile < 0
          ? "#c6ad91"
          : l.bridges[e.fragile]
            ? "#ff4934"
            : "#ffaf35";
      paths += `<path d="M${x} ${z}L${end.x} ${end.z}" stroke="${color}" stroke-width="2.7" ${e.fragile >= 0 ? 'stroke-dasharray="2 1"' : ""}/>`;
    }
    for (const n of [...m.rooms, ...m.secret.filter((_, i) => !l.walls[i])]) {
      const p = center(n),
        key = m.keys.indexOf(n),
        exit = m.finish === n;
      const gold = m.chests.some((c, i) => c.room === n && l.chests[i] !== -1);
      const icon = exit
        ? w.foes[2].hp
          ? "♛"
          : "✧"
        : key >= 0
          ? w.foes[key].hp
            ? "◆"
            : "✓"
          : gold
            ? "▣"
            : "";
      const ink = exit ? "#f6baff" : key === 1 ? "#68ddff" : "#ffce77";
      rooms += `<g transform="translate(${p.x} ${p.z})"><rect x="-7" y="-7" width="14" height="14" rx="2" fill="#262644" stroke="${exit || key >= 0 ? ink : "#a09396"}" stroke-width=".65"/><text y="2.6" fill="${ink}" font-size="8" text-anchor="middle">${icon}</text></g>`;
    }
    el.innerHTML = `<header>Living Abyss <small>№ ${l.seed}</small></header>
   <svg viewBox="-59 ${origin - 82} 118 92" role="img" aria-label="Party map, north is up">${paths}${rooms}
   ${w.party.map((_, i) => `<circle data-hero="${i}" fill="${slot === i ? "white" : "#" + tones[i].toString(16)}" r="${slot === i ? 2.35 : 1.7}" stroke="#130e26" stroke-width=".65"/>`).join("")}<polygon points="0,-5.4 -1.8,-2.65 1.8,-2.65" fill="white" stroke="#130e26" stroke-width=".43"/></svg>
   <div><b>◆</b> Seals &nbsp; ♛ Keeper &nbsp; <b>▣</b> ${l.chests.filter((v) => v === -1).length}/6</div>
   <section><b>●</b> You in white &nbsp; · &nbsp; <em>┄ Fragile</em><br>${curse.name} · ${curse.hint}<br>Cast at glowing cracks to reveal hidden paths.${hunt?.hp ? `<br><em>${hunts[m.hunt]} is roaming.</em>` : ""}</section>
   <footer>Tab · Map</footer>`;
    const you = el.querySelector('[data-hero="' + slot + '"]')!;
    you.parentElement!.append(you);
  }
  const player = w.party[slot];
  el.querySelector("polygon")!.setAttribute(
    "transform",
    "translate(" +
      player.x +
      " " +
      player.z +
      ") rotate(" +
      (player.yaw * 180) / Math.PI +
      ")",
  );
  for (const marker of el.querySelectorAll("circle")) {
    const p = w.party[Number(marker.dataset.hero)];
    marker.setAttribute("cx", String(p.x));
    marker.setAttribute("cy", String(p.z));
    marker.setAttribute("opacity", p.hp ? "1" : ".4");
  }
}
