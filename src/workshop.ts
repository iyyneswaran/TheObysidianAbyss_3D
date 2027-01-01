import {
  nextQuest,
  quests,
  residents,
  status,
  tasks,
  reagents,
  recipes,
  trials,
  known,
  affordable,
  fellowshipSet,
  type Materials,
  type Resident,
} from "./guild";
import {
  type Profile,
  type Personal,
  describe,
  rarityColors,
  rarities,
  slots,
  value,
} from "./legacy";
import { icon } from "./icons";

export function badge(p: Profile, id: Resident) {
  const list = quests.filter((q) => q.npc === id).map((q) => status(p, q));
  return list.includes("Return")
    ? "✓"
    : list.includes("Available")
      ? "!"
      : list.includes("Active")
        ? "…"
        : "";
}
function portrait(id: Resident) {
  const r = residents[id];
  return `<div class="portrait" style="--face:${r.face};--glint:${r.hue}"><div class="painting"></div><div class="caption"><small>${r.title}</small><h3>${r.name}</h3></div></div>`;
}
export function invitation(p: Profile, id: Resident) {
  const npc = residents[id];
  const n = quests.filter(
    (q) => q.npc === id && status(p, q) === "Return",
  ).length;
  return `<button class="meet" data-mode="Journal" style="--glint:${npc.hue};--face:${npc.face}"><i></i><span>${npc.name} &nbsp; · &nbsp; ${npc.title}</span><strong>${icon("scroll")} ${n ? "Claim rewards" : "Quests"} ${badge(p, id)}</strong></button>`;
}
export function pouch(amounts: Materials) {
  return `<div class="pouch">${reagents.map((r, i) => `<span style="--mineral:${r.hue}" title="${r.name}">${icon(r.icon)} ${amounts[i]} <em>${r.name}</em></span>`).join("")}</div>`;
}
function checklist(steps: readonly string[], done: string[]) {
  return `<ul>${steps.map((step) => `<li class="${done.includes(step) ? "done" : ""}"><i>${done.includes(step) ? "✓" : ""}</i>${tasks[step]}</li>`).join("")}</ul>`;
}
export function fellowship(p: Profile, art: (id: string) => string) {
  const pieces = recipes.filter((r) => r.trial);
  return `<section class="worktop"><h2>Fellowship</h2>${pouch(p.materials)}<button class="plain" data-mode="Journal">${icon("scroll")} Quest journal</button></section>
  <p class="bond-intro">Clear each chapter with at least one friend. Stay together for every listed objective in a single run. Your group can change between chapters.</p>
  <section class="bonds">${pieces
    .map((r) => {
      const t = trials.find((t) => t.name === r.trial);
      const has = Object.hasOwn(p.owned, r.id),
        unlocked = known(p, r);
      return `<article class="${unlocked ? "learned-design" : ""}">
    <div class="crest">${art(r.id)}</div>
    <div><small>${t?.name ?? "All three co-op clears"}</small><h3>${r.name}</h3>
    <p>${t ? t.steps.map((k) => tasks[k]).join(" · ") : trials.map((k) => (p.clears.includes(k.name) ? "✓ " : "") + k.name).join(" · ")}</p></div>
    <span>${icon(has ? "bag" : unlocked ? "hammer" : "lock")}${has ? "Forged" : unlocked ? "Learned" : "Locked"}</span></article>`;
    })
    .join("")}</section>
  <div class="set-summary"><small>${fellowshipSet(p)} / 4 equipped</small><p>Two pieces add 12% mana recovery. Four also grant 10% spell power and 20 health.</p></div>`;
}
export function journal(data: Personal, selected: string, near?: Resident) {
  const p = data.profile;
  const local = nextQuest(p, near);
  const q = quests.find((q) => q.id === selected) ?? local;
  const entry = p.contracts[q.id],
    phase = status(p, q),
    npc = residents[q.npc];
  const available = phase === "Available",
    ready = phase === "Return",
    finished = phase === "Complete";
  const action = near === q.npc;
  const list = quests
    .map((k) => {
      const st = status(p, k),
        r = residents[k.npc];
      return `<button data-item="${k.id}" class="entry" aria-pressed="${k.id === q.id}" style="--glint:${r.hue}"><span>${k.name}<em>${r.name} · ${st === "Return" ? "Ready to claim" : st}</em></span><i>${st === "Active" ? p.contracts[k.id].done.length + "/" + k.steps.length : st === "Available" ? "!" : st === "Return" ? "✦" : "✓"}</i></button>`;
    })
    .join("");
  const gift = q.gift
    .map((n, i) => (n ? n + " " + reagents[i].name.toLowerCase() : ""))
    .filter(Boolean);
  return `<section class="worktop"><h2>Quest journal</h2>${pouch(p.materials)}<button class="plain" data-mode="Fellowship">${icon("party")} Co-op gear</button></section>
  <div class="guildgrid" style="--glint:${npc.hue}">
  <nav>${list}</nav>
  ${portrait(q.npc)}
  <section class="task">
    <small>${q.chapter}</small>
    <h3>${q.name}</h3>
    <blockquote>“${ready || finished ? q.end : q.text}”</blockquote>
    ${checklist(q.steps, entry?.done ?? [])}
    <div class="bounty"><small>${finished ? "Received" : "Reward"}</small><div>${q.xp} XP &nbsp; · &nbsp; ${q.gold} gold</div>${gift.join(" · ")}</div>
    <div class="taskfoot">
    ${
      action && (available || ready)
        ? `<button class="primary" data-action="${ready ? "claim" : "accept"}" data-id="${q.id}">${ready ? "Claim reward" : "Accept quest"}</button>`
        : finished
          ? `<strong>✓ &nbsp; Quest complete</strong>`
          : !action && (available || ready || q.id === "apprentice")
            ? `<p>Visit ${npc.name} &nbsp; · &nbsp; ${npc.place}</p>`
            : `<strong>Quest in progress</strong>`
    }
    ${near ? `<button data-mode="${residents[near].mode}">${icon(near === "forge" ? "hammer" : near === "shop" ? "coins" : "book")} ${residents[near].mode}</button>` : ""}
    </div>
  </section></div>`;
}
export function workshop(
  data: Personal,
  selected: string,
  art: (id: string) => string,
) {
  const p = data.profile;
  const r =
    recipes.find((k) => k.id === selected) ??
    recipes.find(
      (k) => known(p, k) && affordable(p, k) && !Object.hasOwn(p.owned, k.id),
    ) ??
    recipes[0];
  const rank = p.owned[r.id],
    owned = rank !== undefined,
    locked = !known(p, r),
    can = affordable(p, r),
    equipped = p.equipment.includes(r.id);
  const trial = trials.find((k) => k.name === r.trial);
  const made = data.message.startsWith(r.name + " forged");
  function group(legend: boolean) {
    return recipes
      .filter((k) => !!k.trial === legend)
      .map((k) => {
        const has = Object.hasOwn(p.owned, k.id);
        return `<button class="tile" aria-label="${k.name}" title="${k.name}" data-item="${k.id}" aria-pressed="${r.id === k.id}" style="--rarity:${rarityColors[k.tier]}">${art(k.id)}<span>${has ? "✓" : !known(p, k) ? icon("lock") : affordable(p, k) ? "✦" : ""}</span></button>`;
      })
      .join("");
  }
  return `<section class="worktop"><h2>Sunforge</h2>${pouch(p.materials)}<span>${p.gold} gold</span></section>
  <div class="forgegrid">
  <section class="patterns"><small>Smith’s recipes</small><div>${group(false)}</div>
  <small>Legendary &nbsp; · &nbsp; Co-op</small><div>${group(true)}</div>
  <p>Gather ore in the Citadel, starglass in the Starvault and pearls in the Cathedral.</p></section>
  <section class="blueprint ${made ? "crafted" : ""}" style="--rarity:${rarityColors[r.tier]}">
  <small>${rarities[r.tier]} · ${slots[r.slot]}</small>
  <div class="orbit">${art(r.id)}<i></i>${made ? Array.from({ length: 20 }, (_, j) => `<b style="--angle:${j * 18}deg"></b>`).join("") : ""}</div>
  <h3>${r.name}${rank ? " +" + rank : ""}</h3>
  <p>+${describe(r.slot, value(r.id, rank))}</p>
  ${!owned ? `<div class="ingredients">${r.cost.map((n, i) => (n ? `<div class="${p.materials[i] < n ? "short" : ""}" style="--mineral:${reagents[i].hue}">${icon(reagents[i].icon)} ${reagents[i].name}<strong>${p.materials[i]} / ${n}</strong></div>` : "")).join("")}</div>` : ""}
  ${locked ? `<strong>${icon("lock")} Co-op clear · ${r.trial}</strong>` : owned ? `<button class="primary" data-action="equip" data-id="${r.id}">${equipped ? "Unequip" : "Equip"}</button>` : `<button class="primary" data-action="craft" data-id="${r.id}" ${!can ? "disabled" : ""}>${icon("hammer")} ${can ? "Craft item" : "Missing materials"}</button>`}
  </section>
  <section class="instructions">
  ${invitation(p, "forge")}
  <small>${locked ? "Unlock the blueprint" : r.trial ? "Blueprint learned" : "At the anvil"}</small>
  ${
    locked
      ? `<p>Complete these objectives with the same friend in one run per chapter. AI can fill the other seats.</p>
  ${trial ? checklist(trial.steps, []) : `<ul>${trials.map((t) => `<li class="${p.clears.includes(t.name) ? "done" : ""}"><i>${p.clears.includes(t.name) ? "✓" : ""}</i>${t.name}</li>`).join("")}</ul>`}`
      : `<p>${owned ? "This piece is in your inventory. Take it to Mira to temper it up to +3." : r.trial ? "Your fellowship has earned this design. Spend the materials at the anvil to claim your piece." : "Forge each design once. Equip it here or open your inventory to compare it with your current gear."}</p>`
  }
  <div class="bounty"><small>Fellowship set · ${fellowshipSet(p)} / 4</small>
  <p>2 pieces &nbsp; +12% mana recovery</p><p>4 pieces &nbsp; +10% spell power and 20 health</p></div>
  </section></div>`;
}
