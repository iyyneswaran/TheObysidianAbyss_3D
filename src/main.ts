import { halls, station, progress, type Personal } from "./legacy";
import { ledger } from "./armory";
import "./legacy.css";
import { objective, lords, isLord, inChoir, inCourt } from "./depths";
import { atlas, renderVault } from "./atlas";
import { numerals, tones, vaultNames, isKeeper } from "./vault";
import "./style.css";
import "./hud.css";
import "./workshop.css";
import "./living.css";
import "./kingdom.css";
import { story } from "./kingdom-hud";
import { guidance, names, provinces, stages, entry } from "./kingdom";
import { breach, plan, riftHint, hunts, curses, finalName } from "./living";
import { drawRift } from "./living-map";
import { isResident, quests, residents, status, known, recipes } from "./guild";
import { badge } from "./workshop";
import { icon } from "./icons";
import { audio } from "./audio";
import {
  orders,
  talents,
  distance,
  type DescentView,
  type CombatClass,
} from "./game";
import type { Room } from "@colyseus/sdk";
import type { dungeonView } from "./view";

const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const dialog = $<HTMLDialogElement>("dialog"),
  world = $<HTMLDivElement>("world");
let role: CombatClass = "fire",
  joining = false;
let q = Number(localStorage.getItem("quality") ?? 1),
  sensitivity = Number(localStorage.getItem("sensitivity") ?? 1);
let room: Room | undefined,
  view: ReturnType<typeof dungeonView> | undefined,
  state: DescentView | undefined;
let yaw = 0,
  pitch = -0.028,
  screen = "",
  fire = false,
  running = false;
const keys = new Set<string>();
const levels = ["Low", "Medium", "High", "Ultra"];
const colors: Record<CombatClass, string> = {
  fire: "#ff9249",
  ice: "#82d4ff",
  lightning: "#c996ff",
  earth: "#d2ba70",
  wind: "#80e5d3",
  healer: "#8aec9c",
  defense: "#909eff",
};
const press = (id: string, fn: () => void) => ($(id).onclick = fn);
const nameField = $<HTMLInputElement>("name"),
  codeField = $<HTMLInputElement>("code");
nameField.value = localStorage.getItem("wizardName") || "";
for (const el of document.querySelectorAll<HTMLElement>("[data-icon]"))
  el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon!));
for (let i = 0; i < 76; i++) {
  const e = document.createElement("i");
  e.style.cssText =
    "left:" +
    Math.random() * 97 +
    "%;animation-duration:" +
    (5 + Math.random() * 11) +
    "s;animation-delay:-" +
    Math.random() * 16 +
    "s";
  $("embers").append(e);
}
document.addEventListener(
  "click",
  (e) => {
    if ((e.target as Element).closest("button")) {
      audio.start();
      audio.cue("select");
    }
  },
  true,
);
function volume() {
  const enabled = !audio.muted && (audio.music || audio.effects);
  $("sound").innerHTML = icon(enabled ? "sound" : "mute");
  $("sound").setAttribute(
    "aria-label",
    enabled ? "Mute audio" : "Enable audio",
  );
  const mute = $("muteMix");
  if (mute) mute.textContent = audio.muted ? "Unmute all" : "Mute all";
}
function toggleMute() {
  if (!audio.music && !audio.effects) {
    audio.set("music", 0.48);
    audio.set("effects", 0.48);
    if (screen === "Settings") panel("Settings");
  } else audio.mute(!audio.muted);
  volume();
}
volume();
press("sound", toggleMute);
press("full", () => {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen();
});
press("begin", () => select(false));
press("haven", () => select(false, true));
press("join", () => select(true));
press("controls", () => panel("Controls"));
press("settings", () => panel("Settings"));
press("back", home);

let preview: Promise<() => void> | undefined;
let chapter: "citadel" | "vault" | "depths" | "living" | "kingdom" = "citadel";
for (const [id, name] of [
  ["whole", "citadel"],
  ["quick", "vault"],
  ["depths", "depths"],
  ["living", "living"],
  ["kingdom", "kingdom"],
] as const)
  press(id, () => {
    chapter = name;
    for (const el of $("chambers").querySelectorAll("button"))
      el.setAttribute("aria-pressed", String(el.id === id));
  });
let haven = false;
let personal: Personal | undefined,
  chosen = "",
  noticeTimer = 0;
const bookModes = [
  "Fellowship",
  "Inventory",
  "Archive",
  "Emporium",
  "Journal",
  "Sunforge",
];
function saveKey() {
  try {
    let key = localStorage.getItem("abyss.wizard");
    if (!key || !/^[a-f0-9]{48}$/.test(key)) {
      key = Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join("");
      localStorage.setItem("abyss.wizard", key);
    }
    return key;
  } catch {
    return "guest";
  }
}
function select(join: boolean, safe = false) {
  haven = safe;
  $("chambers").hidden = join || haven;
  joining = join;
  $("home").hidden = true;
  $("select").hidden = false;
  $("mode").textContent = join
    ? "Join a party"
    : haven
      ? "Wizard Sanctuary  /  1–4 players"
      : "New party  /  1–4 players";
  $("joinCode").hidden = !join;
  $("status").textContent = "";
  $("enter").textContent = join
    ? "Join party"
    : haven
      ? "Enter Sanctuary"
      : "Enter dungeon";
  choose(role);
  preview ??= import("./preview")
    .then((m) => m.preview($("preview"), () => role))
    .catch(() => {
      $("status").textContent = "Preview requires WebGL 2.";
      return () => {};
    });
}
function choose(id: CombatClass) {
  role = id;
  const a = orders[id];
  $("orders").innerHTML = (Object.keys(orders) as CombatClass[])
    .map(
      (k) =>
        `<button style="--hue:${colors[k]}" title="${orders[k][0]}" aria-label="${orders[k][0]}" aria-pressed="${role === k}" data-role="${k}">${icon(k)}</button>`,
    )
    .join("");
  const saved = localStorage.getItem("wizardLevel." + id);
  $("className").textContent =
    a[0] + " · " + a[1] + (saved ? " · Lv. " + saved : "");
  $("info").innerHTML =
    "<b>" + a[2] + "</b> — " + a[3] + "<br><b>Ultimate</b> · " + a[4];
}
$("orders").onclick = (e) => {
  const id = (e.target as HTMLElement).closest("button")?.dataset.role;
  if (id) choose(id as CombatClass);
};
function reset() {
  fire = false;
  keys.clear();
}
function home() {
  screen = "";
  audio.score("ashes-of-dawn");
  running = false;
  reset();
  document.exitPointerLock?.();
  dialog.close();
  const old = room;
  room = undefined;
  void old?.leave();
  state = undefined;
  personal = undefined;
  clearTimeout(noticeTimer);
  dialog.classList.remove("ledger");
  view?.dispose();
  view = undefined;
  world.innerHTML = "";
  for (const id of ["world", "select", "loading"]) $(id).hidden = true;
  $("home").hidden = false;
}
function close() {
  dialog.classList.remove("ledger");
  if (running && ["Settings", "Controls"].includes(screen)) {
    panel("Party");
    return;
  }
  dialog.close();
  screen = "";
  if (running && !state?.world.result) capture();
}
function capture() {
  try {
    void world
      .querySelector("canvas")
      ?.requestPointerLock()
      ?.catch(() => {});
  } catch {}
}
function notice(text: string) {
  clearTimeout(noticeTimer);
  const line = dialog.querySelector(".news");
  if (line && bookModes.includes(screen)) line.textContent = text;
  else if ($("reward")) {
    $("reward").textContent = text;
    noticeTimer = window.setTimeout(() => {
      if ($("reward")) $("reward").textContent = "";
    }, 3700);
  }
}
function drawLedger() {
  if (!personal) return;
  const scroll = dialog.scrollTop;
  const here =
    state?.world.zone === "sanctuary"
      ? station(state.world.party[state.slot])?.kind
      : undefined;
  dialog.innerHTML = ledger(
    personal,
    screen,
    chosen,
    isResident(here) ? here : undefined,
  );
  dialog
    .querySelectorAll<HTMLElement>("[data-mode]")
    .forEach((el) => (el.onclick = () => panel(el.dataset.mode!)));
  dialog.querySelectorAll<HTMLElement>("[data-item]").forEach(
    (el) =>
      (el.onclick = () => {
        chosen = el.dataset.item!;
        personal!.message = "";
        drawLedger();
      }),
  );
  dialog.querySelectorAll<HTMLElement>("[data-action]").forEach(
    (el) =>
      (el.onclick = () => {
        if (screen === "Journal" || screen === "Sunforge")
          chosen = el.dataset.id!;
        room?.send("gear", { op: el.dataset.action, id: el.dataset.id });
      }),
  );
  press("close", close);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = scroll;
}
function panel(title: string) {
  dialog.classList.toggle("ledger", bookModes.includes(title));
  document.exitPointerLock?.();
  reset();
  screen = title;
  if (running) send();
  const content = (html: string, label = "Back") => {
    dialog.innerHTML =
      "<h2>" +
      title +
      "</h2>" +
      html +
      '<button class="primary" id="close">' +
      label +
      "</button>";
    press("close", close);
    if (!dialog.open) dialog.showModal();
  };
  if (bookModes.includes(title)) {
    chosen = "";
    if (personal) {
      personal.message = "";
      drawLedger();
    } else {
      content("<p>Waiting for your wizard record. Please try again.</p>");
    }
    return;
  }
  if (title === "Travel" && state) {
    const w = state.world,
      go = w.zone === "sanctuary",
      at = station(w.party[state.slot]);
    const name = go ? at?.name : "Wizard Sanctuary";
    if (
      go &&
      (!at ||
        !["citadel", "vault", "depths", "living", "kingdom"].includes(at.kind))
    ) {
      close();
      return;
    }
    content(
      "<p>" +
        (go
          ? "Take the party to the " + name + "?"
          : "Return the party to the Wizard Sanctuary? The current run will end. Your gear, gold and experience are saved.") +
        '</p><button id="confirmTravel">Travel together</button>',
      "Cancel",
    );
    press("confirmTravel", () => {
      room?.send("travel", go ? at!.kind : "sanctuary");
      close();
    });
    return;
  }
  if (title === "Settings") {
    content(`<label>Graphics preset</label><div class="levels">${levels.map((l, i) => '<button data-q="' + i + '" aria-pressed="' + (q === i) + '">' + l + "</button>").join("")}</div>
 <p>Medium adjusts resolution, shadows and bloom during play.</p>
 <div class="mix"><button class="plain" id="muteMix"></button>
 ${(["music", "effects"] as const).map((bus) => `<label for="${bus}">${bus === "music" ? "Music" : "Sound effects"} <output id="${bus}Level">${Math.round(audio[bus] * 100)}%</output></label><input id="${bus}" type="range" min="0" max="100" value="${Math.round(audio[bus] * 100)}">`).join("")}</div>
 <label>Mouse sensitivity<input id="sense" type="range" min=".25" max="2" step=".05" value="${sensitivity}"></label>`);
    dialog.querySelectorAll<HTMLElement>("[data-q]").forEach(
      (el) =>
        (el.onclick = () => {
          q = Number(el.dataset.q);
          localStorage.setItem("quality", String(q));
          view?.quality(q);
          panel("Settings");
        }),
    );
    press("muteMix", toggleMute);
    volume();
    for (const bus of ["music", "effects"] as const) {
      const slider = $<HTMLInputElement>(bus);
      slider.oninput = () => {
        audio.set(bus, +slider.value / 100);
        $(bus + "Level").textContent = slider.value + "%";
        volume();
      };
      if (bus === "effects") slider.onchange = () => audio.cue("select");
    }
    $("sense").oninput = () => {
      sensitivity = +$<HTMLInputElement>("sense").value;
      localStorage.setItem("sensitivity", String(sensitivity));
    };
  } else if (title === "Controls") {
    content(`<dl>${[
      ["Move · sprint", "WASD · Shift"],
      ["Look", "Mouse or arrows"],
      ["Arcane bolt", "Hold click or 1"],
      ["Jump · dodge roll", "Space · Ctrl or C"],
      ["Class spell · blink", "Q · E"],
      ["Aegis & heal · ultimate", "R · F"],
      ["Revive, ring chime, open chest or claim relic", "G"],
      ["Inventory · quests · map", "I · J · Tab"],
      ["Talk, craft, trade, study or travel", "G"],
      ["Talents · party", "T · P"],
      ["Release mouse · menu", "Esc · M"],
    ]
      .map(([a, b]) => "<dt>" + a + "</dt><dd>" + b + "</dd>")
      .join("")}</dl>
 <p><b>Q · ${orders[role][2]}</b> (16 mana) · Blink (8) · Aegis (18) · <b>F · ${orders[role][4]}</b> (32)</p>
 <p>${state?.world.kingdom ? "Press Tab for the river map. Find three lost names before the dragon falls. Walk to evade the Executioner, turn away from the Queen and bait the Archmage with a bolt. Aim high as the dragon takes flight. The party leader can press G to skip a scene." : state?.world.living ? "The Living Abyss changes each expedition. Press Tab for the map. Defeat the amber and azure guardians, then the Riftkeeper. Watch for mimics, dodge chest explosions and cast spells at glowing cracks. Gold bridges collapse four seconds after you step on them. Use G at the open rift to leave." : "Click the world to capture the mouse. Break the gold and blue seals, clear the bridge and cross into the Starvault. Stand on your numbered circle together, claim both keys and play the chimes in the shown order. Defeat the Shadow Overlord to reach the Drowned Cathedral. Press G beside your mirror or spring. Carry your flame across the causeway before time runs out. Combine different elements within 2.4 seconds for bonus damage."}</p>`);
  } else if (title === "Talents" && state) {
    const p = state.world.party[state.slot];
    content(
      `<small>${p.points} points available</small><p>Earn points from both seals, the gate and the Hall of Accord. Learn the first talent of a path to unlock the second.</p>` +
        [0, 1]
          .map(
            (n) =>
              '<div class="branch">' +
              [n, n + 2]
                .map((j) => {
                  const has = p.talents.includes(j);
                  return `<button class="${has ? "learned" : ""}" id="talent${j}" ${has || !p.points || (j > 1 && !p.talents.includes(n)) ? "disabled" : ""}>${has ? "✓ " : ""}${talents[j][0]}<span>${talents[j][1]}</span></button>`;
                })
                .join("") +
              "</div>",
          )
          .join(""),
      "Return",
    );
    talents.forEach((_, n) =>
      press("talent" + n, () => {
        room?.send("learn", n);
      }),
    );
  } else if (title === "Party" && state) {
    content(
      '<small>Share this party code</small><h3 class="invite">' +
        state.code +
        '</h3><p>Friends on the same server can use Join Party. AI companions fill empty slots. Combat stays live.</p><div id="roster"></div><button id="copy">Copy code</button><button id="opts">Settings</button><button id="guide">Controls</button><button id="leave">Leave party</button>',
      "Return",
    );
    if (state.world.zone !== "sanctuary" && state.world.leader === state.slot) {
      $("leave").insertAdjacentHTML(
        "beforebegin",
        '<button id="retreat">Return to Sanctuary</button>',
      );
      press("retreat", () => panel("Travel"));
    }
    roster();
    press("copy", async () => {
      try {
        await navigator.clipboard.writeText(state!.code);
        $("copy").textContent = "Copied";
      } catch {
        $("copy").textContent = state!.code;
      }
    });
    press("opts", () => panel("Settings"));
    press("guide", () => panel("Controls"));
    press("leave", home);
  }
}
function roster() {
  const el = $("roster");
  if (el && state)
    el.textContent = state.world.party
      .map((a) => a.name + (a.bot ? " (AI)" : ""))
      .join(" · ");
}
dialog.oncancel = (e) => {
  e.preventDefault();
  if (!state?.world.result) close();
};

function hud() {
  world.innerHTML = `<div id="hud"><div id="party">${Array.from({ length: 4 }, (_, i) => '<div id="ally' + i + '"><i></i><section><span></span><b><u></u></b></section></div>').join("")}</div>
 <div id="goal"><small>The Ashen Citadel</small><span></span><div id="runes"></div><button id="invite" class="plain"></button></div>
 <div id="sight"></div><div id="toast"></div><div id="boss"><small>Shadow Overlord</small><b><u></u></b></div>
 <div id="bars">${["Health", "Mana", "Stamina"].map((a, i) => "<div>" + a + " <output></output><b><u></u></b></div>").join("")}</div>
 <div id="skills">${["bolt", role, "blink", "defense", "star"].map((k, j) => '<div style="--tone:' + colors[([role, role, "wind", "defense", role] as CombatClass[])[j]] + '">' + icon(k) + "<output></output><kbd>" + ["1", "Q", "E", "R", "F"][j] + "</kbd></div>").join("")}</div>
 <div id="reputation"></div><div id="reward" role="status"></div>
 ${halls.map((a, j) => `<div hidden class="hallmark" data-hall="${j}" style="--gem:#${a.color.toString(16)}">${a.name}</div>`).join("")}
 <aside id="lethara" hidden></aside><aside id="riftmap" hidden></aside><div id="safemap" hidden><strong>Wizard Sanctuary</strong>${halls.map((a, j) => `<span data-station="${j}" style="left:${50 + a.x * 2.45}%;top:${54 + (a.z + 479) * 2.35}%;--gem:#${a.color.toString(16)}">${icon(a.icon)}${a.name}</span>`).join("")}<i></i><small>● You &nbsp; · &nbsp; G to interact</small></div>
 <div id="tools"><button class="plain" id="quests">J · Quests</button><button class="plain" id="pack">I · Inventory</button><button class="plain" id="tree"></button><button class="plain" id="help">M · Menu</button></div>
 ${atlas()} ${Array.from({ length: 24 }, (_, j) => '<b data-foe="' + j + '"><u></u></b>').join("")}
 <small data-seal="0"></small><small data-seal="1"></small></div><div id="film" hidden>Shadow Overlord</div>`;
  press("quests", () => panel("Journal"));
  press("pack", () => panel("Inventory"));
  press("tree", () => panel("Talents"));
  press("help", () => panel("Party"));
  press("invite", () => panel("Party"));
}
function label(el: Element, text: string) {
  if (el.textContent !== text) el.textContent = text;
}
function update(next: DescentView) {
  const { world: w, slot, code } = next,
    p = w.party[slot],
    old = state;
  if (old && w.props.some((x, i) => !x && old.world.props[i]))
    audio.cue("relic");
  state = next;
  view?.set(next);
  if (!view) return;
  if (old && old.world.zone !== w.zone) {
    dialog.close();
    screen = "";
    dialog.classList.remove("ledger");
    $("safemap").hidden = true;
    yaw = 0;
    pitch = -0.046;
    view.camera(yaw, pitch);
    reset();
  }
  if (old?.world.result && !w.result) {
    dialog.close();
    yaw = 0;
    pitch = -0.028;
    reset();
  }
  $("hud").hidden = !!w.cinematic;
  $("film").hidden = !w.cinematic;
  if (w.kingdom && w.cinematic && !old?.world.cinematic) reset();
  story(next);
  const safe = w.zone === "sanctuary";
  world.classList.toggle("haven", safe);
  $("tree").hidden = safe;
  if (personal) {
    const { level, now, goal } = progress(personal.profile.xp);
    label(
      $("reputation"),
      (personal.saved ? "" : "Guest  ·  ") +
        "Lv. " +
        level +
        "  ·  " +
        (level < 12 ? now + "/" + goal + " XP  ·  " : "") +
        personal.profile.gold +
        " gold",
    );
  }
  const depths = w.zone === "depths";
  const below = w.zone === "vault" || depths;
  let prompt = renderVault(next);
  drawRift($("riftmap"), next);
  const k = w.kingdom;
  if (k) {
    const distance = Math.max(0, Math.ceil(stages[k.act] + p.z - entry));
    label($("goal").querySelector("small")!, provinces[k.act]);
    label(
      $("goal").querySelector("span")!,
      k.active
        ? k.act === 3
          ? "Dragon · Phase " + (k.flight + 1) + " / 3"
          : "Break the curse"
        : "North  ·  " + distance + " m",
    );
    label(
      $("runes"),
      "Names " + k.memories.filter(Boolean).length + "/3  ·  Tab · Map",
    );
    prompt = guidance(w, slot);
  }
  if (w.living) {
    const curse = curses[plan(w.living.seed).curse],
      keys = +!w.foes[0].hp + +!w.foes[1].hp;
    label($("goal").querySelector("small")!, "The Living Abyss");
    label(
      $("goal").querySelector("span")!,
      keys < 2
        ? "Defeat the seal guardians  ·  " + keys + "/2"
        : w.foes[2].hp
          ? "Defeat " + finalName
          : "Gather at the open rift",
    );
    label($("runes"), curse.name + "  ·  " + curse.hint);
    prompt = riftHint(w, slot);
  } else if (w.zone === "citadel" && w.gate && distance(p, breach) < 3.5)
    prompt =
      slot === w.leader
        ? "G · Enter the Living Abyss   /   Walk ahead for Starvault"
        : "Optional rift  ·  Leader can enter";

  if (depths) {
    const { title, goal, sub, hint } = objective(w, slot);
    prompt = hint;
    label($("goal").querySelector("small")!, title);
    label($("goal").querySelector("span")!, goal);
    label($("runes"), sub);
  }
  $("runes").hidden = !below && !safe && !w.living && !k;
  if (safe) {
    const at = station(p),
      host = w.leader === slot;
    const player = $("safemap").querySelector("i")!;
    player.style.left = 50 + p.x * 2.45 + "%";
    player.style.top = 54 + (p.z + 479) * 2.35 + "%";
    label($("goal").querySelector("small")!, "Wizard Sanctuary");
    label(
      $("goal").querySelector("span")!,
      host ? "Choose a portal" : "Travel with the party leader",
    );
    label($("runes"), "Tab · Map   /   G · Interact");
    prompt =
      w.cueUntil > w.time
        ? w.cue
        : at
          ? at.kind === "practice"
            ? "Cast at the sentinel to test your spells"
            : isResident(at.kind)
              ? "G · " + residents[at.kind].name + "  /  " + at.name
              : !host
                ? at.name + "  ·  Waiting for the leader"
                : "G · " + at.name
          : !w.engaged
            ? "WASD · Explore    /    J · Quests    /    Tab · Map"
            : "";
  }
  if (!below && !safe && !w.living && !k) {
    label(
      $("goal").querySelector("small")!,
      w.zone === "throne" ? "Throne of the Eclipse" : "The Ashen Citadel",
    );
    label(
      $("goal").querySelector("span")!,
      !w.seals.every(Boolean)
        ? "Shatter the two seals  ·  " + (w.seals[0] + w.seals[1]) + "/2"
        : !w.gate
          ? "Defeat the bridge guard and wisps"
          : w.phase
            ? "Defeat the Shadow Overlord"
            : "Cross the gate to the Starvault",
    );
  }
  label($("invite"), "P  ·  Party  " + code);
  label($("tree"), "T · Talents" + (p.points ? "  (+" + p.points + ")" : ""));
  const fill = (b: HTMLElement, n: number) => (b.style.width = 100 * n + "%");
  w.party.forEach((a, i) => {
    const row = $("ally" + i);
    label(
      row.querySelector("span")!,
      (below ? numerals[i] + " · " : "") +
        a.name +
        (slot === i ? "  ·  You" : a.bot ? "  ·  AI" : ""),
    );
    row.querySelector("span")!.style.color = below
      ? "#" + tones[i].toString(16)
      : "";
    const badge = row.querySelector("i")!;
    if (badge.dataset.role !== a.wizard) {
      badge.dataset.role = a.wizard;
      badge.innerHTML = icon(a.wizard);
      badge.style.color = colors[a.wizard];
    }
    fill(row.querySelector("u")!, a.hp / a.max);
  });
  world.querySelectorAll<HTMLElement>("[data-foe] u").forEach((el, i) => {
    const f = w.foes[i];
    if (f) fill(el, f.hp / f.max);
    else el.parentElement!.hidden = true;
  });
  const keeper = k
    ? k.active
      ? w.foes[k.act]
      : undefined
    : w.living
      ? w.foes.find(
          (f) =>
            f.aspect && f.aspect !== "mimic" && f.hp && distance(p, f) < 17,
        )
      : depths
        ? w.foes.find(
            (f) =>
              isLord(f) && f.hp && (f.kind === "maw" ? inChoir(p) : inCourt(p)),
          )
        : below
          ? w.foes.find((f) => isKeeper(f) && f.hp && distance(p, f) < 19)
          : undefined;
  const boss = keeper ?? w.foes[3] ?? w.foes[0];
  audio.score(
    !w.result && (keeper || w.phase)
      ? "iron-procession"
      : depths || k
        ? "lanterns-below"
        : "ashes-of-dawn",
  );
  $("boss").hidden = !keeper && !w.phase;
  fill($("boss").querySelector("u")!, boss.hp / boss.max);
  label(
    $("boss").querySelector("small")!,
    k
      ? names[k.act]
      : boss.aspect === "pilgrim"
        ? hunts[plan(w.living!.seed).hunt]
        : boss.aspect === "riftkeeper"
          ? finalName +
            (w.foes[0].hp || w.foes[1].hp
              ? " · Sealed"
              : boss.hp < boss.max * 0.5
                ? " · Enraged"
                : "")
          : boss.kind === "king" || boss.kind === "maw"
            ? lords[boss.kind] +
              (w.tide.wards
                ? " · Shielded"
                : boss.hp <= boss.max / 2
                  ? " · Enraged"
                  : "")
            : boss.kind === "forge" || boss.kind === "oracle"
              ? vaultNames[boss.kind] +
                (boss.hp < boss.max / 2 ? " · Enraged" : "")
              : "Shadow Overlord" + (w.phase === 2 ? " · Eclipse" : ""),
  );
  $("bars")
    .querySelectorAll("div")
    .forEach((el, i) => {
      const n = [p.hp, p.mana, p.stamina][i],
        max = i === 0 ? p.max : 100;
      label(el.querySelector("output")!, Math.ceil(n) + " / " + max);
      fill(el.querySelector("u")!, n / max);
    });
  $("skills")
    .querySelectorAll("output")
    .forEach((el, i) =>
      label(el, p.cool[i] > 0.05 ? String(Math.ceil(p.cool[i])) : ""),
    );
  const combo = w.effects.find((e) => /^[A-Z]/.test(e.kind));
  label(
    $("toast"),
    !p.hp
      ? "Downed · Wait for an ally"
      : w.party.some((a) => !a.hp && distance(p, a) < 3)
        ? "G · Revive ally"
        : prompt
          ? prompt
          : w.cueUntil > w.time
            ? w.cue
            : combo
              ? combo.kind
              : !w.engaged
                ? "Click to aim  ·  WASD to move  ·  M for controls"
                : "",
  );
  world.classList.toggle("hit", p.hit > 0);
  if (screen === "Party") roster();
  if (
    screen === "Talents" &&
    dialog.open &&
    old?.world.party[slot].points !== p.points
  )
    panel("Talents");
  if (w.result && (!old?.world.result || old.world.leader !== w.leader)) {
    reset();
    document.exitPointerLock?.();
    dialog.classList.remove("ledger");
    screen = "result";
    dialog.innerHTML =
      "<h2>" +
      (w.result === "victory"
        ? k
          ? k.memories.every(Boolean)
            ? "Lethara remembers"
            : "The last ferry"
          : w.living
            ? "Rift conquered"
            : "The abyss falls silent"
        : "Party fallen") +
      "</h2><p>" +
      Math.floor(w.time / 60) +
      "m " +
      Math.floor(w.time % 60) +
      "s · " +
      (k
        ? w.foes.slice(0, 4).filter((f) => !f.hp).length +
          "/4 bosses · " +
          k.memories.filter(Boolean).length +
          "/3 names recovered</p>"
        : w.living
          ? curses[plan(w.living.seed).curse].name +
            " · " +
            w.living.chests.filter((n) => n === -1).length +
            "/6 caches · " +
            w.living.walls.filter((n) => !n).length +
            "/2 secret rooms</p>"
          : w.seals.reduce((a, b) => a + b, 0) +
            ` of 2 seals broken · ${w.vault.keys.filter(Boolean).length}/2 keys · ${w.vault.loot.filter(Boolean).length}/2 relics · ${w.tide.taken.filter(Boolean).length}/2 treasures</p>`) +
      (personal && !w.living && !k && w.result === "victory"
        ? `<div class="forge-result">${icon("hammer")} Legendary blueprints &nbsp; ${recipes.filter((r) => r.trial && known(personal!.profile, r)).length} / 4<br> Return to the Sunforge to craft learned designs.</div>`
        : "") +
      '<button id="again" class="primary">Play again</button><button id="quit">Leave party</button>';
    if (w.leader === slot) {
      if (w.living)
        $("again").textContent = w.living.campaign
          ? "Restart full descent"
          : "New expedition";
      $("again").insertAdjacentHTML(
        "beforebegin",
        '<button id="returnSafe">Return to Sanctuary</button>',
      );
      if (depths && w.result === "victory") {
        $("returnSafe").insertAdjacentHTML(
          "beforebegin",
          '<button id="continueKingdom" class="primary">Enter the Forgotten Kingdom</button>',
        );
        press("continueKingdom", () => room?.send("travel", "kingdom"));
      }
      press("returnSafe", () => room?.send("travel", "sanctuary"));
      press("again", () => room?.send("restart"));
    } else {
      $("again").textContent = "Waiting for the party leader";
      $<HTMLButtonElement>("again").disabled = true;
    }
    press("quit", home);
    if (!dialog.open) dialog.showModal();
  }
}
press("enter", async () => {
  const code = codeField.value.toUpperCase().trim();
  if (joining && !/^[A-Z0-9]{6}$/.test(code)) {
    $("status").textContent = "Enter a six-character party code.";
    return;
  }
  const opts = {
    wizard: role,
    name: nameField.value.trim(),
    start: joining ? "citadel" : haven ? "sanctuary" : chapter,
    key: saveKey(),
  };
  $("loading").querySelector("h2")!.textContent = joining
    ? "Joining party"
    : haven
      ? "Wizard Sanctuary"
      : chapter === "kingdom"
        ? "The Forgotten Kingdom"
        : chapter === "living"
          ? "The Living Abyss"
          : chapter === "depths"
            ? "The Drowned Cathedral"
            : chapter === "vault"
              ? "The Starvault"
              : "The Ashen Citadel";
  localStorage.setItem("wizardName", opts.name);
  $("loading").hidden = false;
  let entered = false;
  try {
    const [{ Client }, { dungeonView }] = await Promise.all([
      import("@colyseus/sdk"),
      import("./view"),
    ]);
    const client = new Client(location.origin.replace(/^http/, "ws"));
    const connection = joining
      ? await client.joinById(code, opts)
      : await client.create("abyss", opts);
    entered = true;
    room = connection;
    yaw = 0;
    pitch = -0.028;
    world.hidden = false;
    hud();
    const fail = () => {
      if (room !== connection) return;
      home();
      select(joining, haven);
      $("status").textContent =
        "Dungeon graphics could not load. Check WebGL 2 and retry.";
    };
    view = dungeonView(
      world,
      fail,
      () => {
        running = true;
        $("select").hidden = $("loading").hidden = true;
        void preview?.then((dispose) => dispose());
        preview = undefined;
      },
      q,
      () => connection.send("reel"),
    );
    connection.onMessage("notice", (message: string) => notice(message));
    connection.onMessage("personal", (data: Personal) => {
      if (room !== connection) return;
      personal = data;
      const ready = quests.filter(
        (q) => status(data.profile, q) === "Return",
      ).length;
      const active = quests.filter(
        (q) => status(data.profile, q) === "Active",
      ).length;
      label(
        $("quests"),
        "J · Quests" +
          (ready
            ? " · " + ready + " ready"
            : active
              ? " · " + active + " active"
              : ""),
      );
      halls.forEach(({ kind }, i) => {
        if (!isResident(kind)) return;
        for (const node of world.querySelectorAll<HTMLElement>(
          '[data-hall="' + i + '"],[data-station="' + i + '"]',
        ))
          node.dataset.task = badge(data.profile, kind);
      });
      if (data.saved)
        localStorage.setItem(
          "wizardLevel." + data.role,
          String(progress(data.profile.xp).level),
        );
      if (bookModes.includes(screen) && dialog.open) drawLedger();
      else if (data.message) notice(data.message);
      if (data.message && data.saved) audio.cue("relic");
    });
    connection.onMessage("world", (v: DescentView) => {
      if (room === connection) update(v);
    });
    connection.onLeave(() => {
      if (room === connection) {
        home();
        select(joining, haven);
        $("status").textContent =
          "Party connection closed. Rejoin with your code.";
      }
    });
  } catch (e) {
    console.warn(e);
    if (entered) {
      home();
      select(joining, haven);
    }
    $("loading").hidden = true;
    $("status").textContent = entered
      ? "WebGL 2 is required to enter the dungeon."
      : joining
        ? "Party unavailable. Check the code or ask if the party is full."
        : "Could not reach the dungeon server. Please retry.";
  }
});
function send(skill = -1, action = "") {
  if (!running || !room || state?.world.result) return;
  const dir = (k: string) => Number(keys.has(k));
  room.send("input", {
    forward: dir("KeyW") - dir("KeyS"),
    side: dir("KeyD") - dir("KeyA"),
    yaw,
    pitch,
    skill: skill >= 0 ? skill : fire || dir("Digit1") ? 0 : -1,
    run: !!(dir("ShiftLeft") || dir("ShiftRight")),
    jump: action === "jump",
    roll: action === "roll",
    interact: action === "revive",
  });
}
window.onkeydown = (e) => {
  if (!running) {
    if (
      e.key === "Escape" &&
      !dialog.open &&
      !$("select").hidden &&
      $("loading").hidden
    )
      home();
    return;
  }
  if (
    dialog.open &&
    bookModes.includes(screen) &&
    (e.code === "KeyI" || e.code === "KeyJ") &&
    !e.repeat
  ) {
    close();
    return;
  }
  if (dialog.open || state?.world.result) return;
  if (state?.world.kingdom && state.world.cinematic) {
    if (!e.repeat && e.code === "KeyG" && state.slot === state.world.leader)
      send(-1, "revive");
    if (e.code === "Tab") e.preventDefault();
    return;
  }
  if (state?.world.kingdom && e.code === "Tab") {
    if (!e.repeat) {
      $("lethara").hidden = !$("lethara").hidden;
      story(state);
    }
    e.preventDefault();
    return;
  }
  if (!e.repeat && e.code === "KeyJ") {
    panel("Journal");
    return;
  }
  if (!e.repeat && e.code === "KeyI") {
    panel("Inventory");
    return;
  }
  if (state?.world.living && e.code === "Tab") {
    e.preventDefault();
    if (!e.repeat) $("riftmap").classList.toggle("open");
    return;
  }
  if (state?.world.zone === "sanctuary") {
    if (e.code === "Tab") {
      e.preventDefault();
      if (!e.repeat) $("safemap").hidden = !$("safemap").hidden;
      return;
    }
    if (e.code === "KeyT") return;
    if (e.code === "KeyG" && !e.repeat) {
      const at = station(state.world.party[state.slot]);
      if (at && at.kind !== "practice") {
        if (isResident(at.kind)) panel(residents[at.kind].mode);
        else if (state.world.leader === state.slot) panel("Travel");
      }
      return;
    }
  }
  if (e.key === "Escape") {
    reset();
    return;
  }
  if (
    e.code === "Tab" &&
    (state?.world.zone === "vault" || state?.world.zone === "depths")
  ) {
    e.preventDefault();
    if (!e.repeat) $("atlas").classList.toggle("open");
    return;
  }
  if (e.repeat) return;
  if (["KeyM", "KeyP", "KeyT", "KeyH"].includes(e.code)) {
    panel(
      e.code === "KeyT" ? "Talents" : e.code === "KeyH" ? "Controls" : "Party",
    );
    return;
  }
  keys.add(e.code);
  if (e.code === "Space") e.preventDefault();
  const k = ["Digit1", "KeyQ", "KeyE", "KeyR", "KeyF"].indexOf(e.code);
  send(
    k,
    e.code === "Space"
      ? "jump"
      : ["KeyC", "ControlLeft"].includes(e.code)
        ? "roll"
        : e.code === "KeyG"
          ? "revive"
          : "",
  );
};
window.onkeyup = (e) => {
  keys.delete(e.code);
  send();
};
window.onblur = reset;
world.onmousedown = (e) => {
  if (
    e.button !== 0 ||
    dialog.open ||
    !running ||
    (e.target as HTMLElement).closest("button")
  )
    return;
  if (!document.pointerLockElement) {
    capture();
    return;
  }
  fire = true;
  send();
};
window.onmouseup = () => {
  fire = false;
};
function look(x: number, y: number) {
  yaw += x;
  pitch = Math.min(1.12, Math.max(-1.14, pitch - y));
  view?.camera(yaw, pitch);
}
document.onpointerlockchange = () => {
  if (!document.pointerLockElement) reset();
};
document.onmousemove = (e) => {
  if (document.pointerLockElement && !dialog.open && !state?.world.cinematic)
    look(
      e.movementX * 0.0023 * sensitivity,
      e.movementY * 0.0023 * sensitivity,
    );
};
setInterval(() => {
  if (!running || dialog.open) return;
  const d = (k: string) => Number(keys.has("Arrow" + k));
  look((d("Right") - d("Left")) * 0.073, (d("Down") - d("Up")) * 0.048);
  send();
}, 40);
