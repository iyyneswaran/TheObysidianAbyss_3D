import {
  catalog,
  describe,
  disciplines,
  loadout,
  progress,
  rarities,
  rarityColors,
  slotIcons,
  slots,
  upgradeCost,
  value,
  type Personal,
} from "./legacy";
import { orders } from "./game";
import { icon } from "./icons";
import { invitation, journal, workshop, pouch, fellowship } from "./workshop";
import { fellowshipSet, recipes, type Resident } from "./guild";

// Fellowship pieces each carry their own silhouette, also used on the forge pedestal.
const insignia: Record<string, string> = {
  pact: '<path d="M29 43C6 86 71 114 81 61Q84 43 69 32L64 43C93 90 11 100 37 43Z" fill="#954525"/><path d="M37 45Q18 60 38 78M63 45Q83 60 62 78M20 55l7 3m46 0 7-3"/><path d="M50 7 58 25 77 16 73 38 85 32 65 54 50 62 35 54 15 32 27 38 23 16 42 25Z" fill="#82361b"/><path d="M50 13 66 37 50 56 34 37Z" fill="currentColor"/><path d="M50 26 55 40 50 47 45 40Z" fill="#fffada"/><path d="M50 78l5 8-5 7-5-7Z" fill="currentColor"/>',
  aurora:
    '<path d="M7 94 47 39 59 52Z" fill="#66311d"/><path d="M19 77l6 5M28 65l6 6M37 55l7 7M34 43q-7-9-5-21l16 8 15 24 8 16Q48 67 34 43Z" fill="#e38921"/><path d="M68 3 74 19 98 7 85 29 98 35 82 42 91 61 69 50 61 64 54 47 35 57 46 37 32 29 49 24 43 8 60 19Z" fill="#b1531b"/><circle cx="65" cy="33" r="17" fill="currentColor"/><path d="M65 16 69 29 82 33 69 37 65 50 61 37 48 33 61 29Z" fill="#fffde3"/>',
  surge:
    '<path d="M17 29 36 15 50 33 64 15 83 29 91 89 71 81 67 94 50 88 33 94 29 81 9 89Z" fill="#124255"/><path d="M16 26 3 47 21 44 10 60 28 53 23 65 39 51 50 89 61 51 77 65 72 53 90 60 79 44 97 47 84 26 64 19 50 34 36 19Z" fill="currentColor"/><path d="M16 76Q36 69 38 42L50 86 62 42Q65 69 84 76M13 37l22-6m52 6-22-6M25 12l16 8 9 12 9-12 16-8-8 20-17 18-17-18Z" fill="#276077"/><path d="M50 24Q23 51 50 55 77 51 50 24Z" fill="#7bffea"/>',
  covenant:
    '<path d="M5 22Q28 16 50 31 72 16 95 22L91 79Q71 74 50 89 29 74 9 79Z" fill="#37173e"/><path d="M10 14Q31 13 50 29 69 13 90 14L86 72Q63 72 50 83 37 72 14 72Z" fill="currentColor"/><path d="M19 25Q39 23 50 37 61 23 81 25L78 62 50 74 22 62Z" fill="#20162b"/><path d="M50 29V83M26 36l12 6m-11 5 12 6m34-17-12 6m11 5-12 6"/><path d="M50 9 56 32 76 43 56 48 50 72 44 48 24 43 44 32Z" fill="#8c42c9"/><path d="M50 26l7 14-7 14-7-14Z" fill="#fff4b2"/>',
};
// Faceted gem, brass trim and an ink silhouette, rendered at either icon or inspection size.
function artwork(id: string) {
  const t = catalog[id],
    n = t.tier;
  const cut =
    insignia[id] ??
    [
      '<path d="M20 87L70 29M17 85l6 5m-2-9 6 5M53 39l8 8m-2-15 9 8"/><path d="M78 41C54 42 51 19 65 12L64 29 83 36ZM65 12L76 6 94 5 92 18 86 29 73 29 68 24Z" fill="currentColor"/><path d="M73 12L87 7 75 25Z" fill="#fff8ce"/>',
      '<path d="M39 13Q50 3 61 13L84 26 94 58 80 64 67 39Q68 66 82 87 50 98 18 87 30 63 32 39L20 64 6 58 16 26Z" fill="currentColor"/><path d="M34 16Q50 40 65 16L55 46 65 89 36 89 45 46Z" fill="#261829"/><path d="M30 21L39 48 27 83M70 21L61 48 73 83M35 47H65M14 51L24 56M76 56L86 51"/><path d="M50 22l7 11-7 9-7-9z" fill="currentColor"/>',
      '<circle cx="48" cy="58" r="29" fill="none" stroke-width="9"/><circle cx="48" cy="58" r="29" stroke="#885125" fill="none"/><path d="M27 23L36 13H60L69 23 48 47Z" fill="currentColor"/><path d="M28 24H68L48 45 39 24 44 13M53 13L57 24 48 45M19 50l10 5m48-5-10 5"/><path d="M37 18h8l-4 5h-9Z" fill="#fff"/>',
      '<path d="M18 21L77 10 86 73 28 91 20 86Z" fill="#513020"/><path d="M24 74L80 61 84 72 27 86Z" fill="#f5d490"/><path d="M18 20L76 8 83 66 24 81Z" fill="currentColor"/><path d="M27 19L33 77M37 27L65 21 74 55 43 64ZM54 27L61 39 69 40 60 45 57 58 52 47 44 43 51 38Z" fill="#241327"/><path d="M60 75L64 91 69 85 76 89 71 72" fill="#b1352b"/>',
    ][t.slot];
  return `<svg class="artefact" viewBox="0 0 100 100" style="color:#${t.color.toString(16).padStart(6, "0")}" aria-hidden="true"><g stroke="#f3c881" stroke-width="${t.slot ? 2.3 : 3}" stroke-linecap="round" stroke-linejoin="round">${cut}</g>${Array.from({ length: n }, (_, j) => `<path fill="#ffe7a5" stroke="none" d="M10 6l1.5 4L16 12l-4.5 1.5L10 18l-1-4.5L5 12l4-2Z" transform="translate(${j * 9} 0)"/>`).join("")}</svg>`;
}
const tales = [
  [
    "The last refuge",
    "Above a sea of cloud, seven orders laid their quarrels aside. The first arch they built led home. The other three led down.",
  ],
  [
    "The shattered sun",
    "Varos once forged bells for a city without a dawn. Each strike of his hammer bought its people one more morning.",
    "kiln",
  ],
  [
    "A borrowed sky",
    "Selene hid the last stars in the lining of her cloak. Hold the silk against the light to see the sky as it was.",
    "moon",
  ],
  [
    "A king’s debt",
    "Behind the shadow throne, the tide still rises. It follows the name inscribed inside the king’s stolen book.",
    "dusk",
  ],
  [
    "The silent choir",
    "Mora rang the final bell alone. Four wandering flames still wait for the signal to cross.",
    "echo",
  ],
  [
    "The drowned crown",
    "Beneath Nereth’s crown lay a single grain of sand. Mira keeps it in a crystal vial beside her scales.",
    "crown",
  ],
];
export function ledger(
  data: Personal,
  mode: string,
  selected: string,
  near?: Resident,
) {
  const { profile: p, role } = data,
    store = mode === "Emporium",
    archive = mode === "Archive";
  const kit = loadout(p),
    xp = progress(p.xp);
  const id = Object.hasOwn(catalog, selected)
    ? selected
    : store
      ? "dawn"
      : p.equipment[0] || "ash";
  const item = catalog[id],
    rank = p.owned[id],
    owned = rank !== undefined,
    current = p.equipment[item.slot],
    equipped = id === current;
  const cost = upgradeCost(id, rank || 0);
  const tile = (k: string) => {
    if (!k) return "";
    const t = catalog[k],
      level = p.owned[k];
    return `<button data-item="${k}" aria-label="${t.name}" aria-pressed="${k === id}" title="${t.name} · ${rarities[t.tier]}" style="--rarity:${rarityColors[t.tier]}" class="tile ${level === undefined && !store ? "unfound" : ""}">${artwork(k)}${p.equipment.includes(k) ? "<em>✓</em>" : ""}<span>${level ? "+" + level : store && level === undefined ? t.price + " g" : ""}</span></button>`;
  };
  const title = archive
    ? "Grand Archive"
    : store
      ? "Mira’s Emporium"
      : "Inventory";
  const header = `<div class="bookhead"><div><small>${orders[role][1]} &nbsp; / &nbsp; ${xp.title}</small><h2>${title}</h2></div><div class="xp"><strong>Level ${xp.level}</strong> <span>${xp.level === 12 ? "Max level" : xp.now + " / " + xp.goal + " XP"}</span><div><i style="width:${100 * xp.ratio}%"></i></div></div><div class="coin">${icon("coins")}${p.gold} <small>Gold</small></div></div>`;
  const footer = `<footer><span class="news" role="status">${data.message || (!data.saved ? "Guest · Progress will not be saved" : mode === "Fellowship" ? "Learned blueprints are permanent. Craft them at the Sunforge." : mode === "Journal" ? "Visit the giver in the Sanctuary to accept a quest or collect a reward." : mode === "Sunforge" ? "Each wizard keeps their own materials and blueprints." : archive ? "Change your discipline here at any time." : store ? "Select owned gear to temper it up to +3." : "Gear and levels are saved automatically for this order.")}</span><button id="close">Return</button></footer>`;
  if (mode === "Fellowship") return fellowship(p, artwork) + footer;
  if (mode === "Journal") return journal(data, selected, near) + footer;
  if (mode === "Sunforge") return workshop(data, selected, artwork) + footer;
  if (archive)
    return (
      header +
      invitation(p, "archive") +
      `<div class="archives"><section><h3>Disciplines</h3><p>${xp.level < 2 ? "Reach level 2 to choose a discipline." : "Choose one blessing to carry into every descent."}</p>${disciplines.map((v, j) => `<button data-action="path" data-id="${j}" ${xp.level < 2 || p.path === j ? "disabled" : ""}>${icon(v.icon)}<div>${v.name}${p.path === j ? " ✓" : ""}<span>${v.text}</span></div></button>`).join("")}</section><section><h3>The chronicles</h3>${tales.map(([name, text, key], j) => `<details ${j === 0 ? "open" : ""}><summary>${name}</summary><p>${!key || p.discoveries.includes(key) ? text : "Defeat the bearer of " + catalog[key].name + " to uncover this memory."}</p></details>`).join("")}</section></div>` +
      footer
    );
  const count = Object.keys(p.owned).length;
  const ids = Object.keys(catalog).filter(
    (k) => !store || catalog[k].price || Object.hasOwn(p.owned, k),
  );
  const diff =
    value(id, rank) - (current ? value(current, p.owned[current]) : 0);
  return (
    header +
    (store ? invitation(p, "shop") : pouch(p.materials)) +
    `<div class="bookgrid">
  <section><small>Equipped</small>${slots
    .map((s, i) => {
      const k = p.equipment[i];
      return `<div class="worn">${k ? tile(k) : icon(slotIcons[i])}<div><small>${s}</small>${k ? catalog[k].name : "Empty"}</div></div>`;
    })
    .join("")}
 <div class="totals"><span>Health<b>${160 + kit.life}</b></span><span>Spell power<b>+${kit.power}%</b></span><span>Cooldowns<b>−${kit.haste}%</b></span><span>Mana / sec<b>${(6 * (1 + kit.mana / 100) + Number(kit.insight) * 2).toFixed(1)}</b></span></div></section>
 <section><small>${store ? "Merchant & forge" : "Collection"} &nbsp; · &nbsp; ${count} / ${Object.keys(catalog).length}</small>
 <div class="bag">${ids.map(tile).join("")}</div><p>${store ? "Select an item to buy it or upgrade an item you own." : "Select a dim item to see where it drops."}</p>
 </section>
 <section class="inspect" style="--rarity:${rarityColors[item.tier]}"><small>${rarities[item.tier]} · ${slots[item.slot]}</small><div class="reveal">${artwork(id)}</div><h3>${item.name}${rank ? " +" + rank : ""}</h3>
 <p>+${describe(item.slot, value(id, rank))}</p>
 ${recipes.some((r) => r.trial && r.id === id) ? `<small>Fellowship · ${fellowshipSet(p)} / 4</small>` : ""}
 <div class="compare">${equipped ? "Equipped" : (diff >= 0 ? "+" : "−") + describe(item.slot, Math.abs(diff)) + " vs. equipped"}</div>
 ${owned ? `<button data-action="equip" data-id="${id}" class="${equipped ? "" : "primary"}">${equipped ? "Unequip" : "Equip"}</button>${store ? (rank < 3 ? `<button data-action="upgrade" data-id="${id}" ${p.gold < cost ? "disabled" : ""}>Temper · ${cost} gold</button><p>Next &nbsp;+ ${describe(item.slot, value(id, rank + 1))}</p>` : "<p>Fully tempered</p>") : ""}` : store && item.price ? `<button data-action="buy" data-id="${id}" class="primary" ${p.gold < item.price ? "disabled" : ""}>Buy · ${item.price} gold</button>` : `<p>${item.source}</p>`}
 </section></div>` +
    footer
  );
}
