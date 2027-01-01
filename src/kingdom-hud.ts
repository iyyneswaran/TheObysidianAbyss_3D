import {
  beatLength,
  scripts,
  provinces,
  stages,
  gates,
  entry,
  shrines,
  houses,
  piers,
  spans,
  districts,
} from "./kingdom";
import type { DescentView } from "./game";
import { tones } from "./vault";
export function story({ world: w, slot }: DescentView) {
  const reel = document.getElementById("film")!,
    chart = document.getElementById("lethara")!,
    k = w.kingdom;
  if (!k) {
    chart.hidden = true;
    if (reel.dataset.shot) {
      delete reel.dataset.shot;
      reel.classList.remove("story");
      reel.textContent = "Shadow Overlord";
    }
    return;
  }
  if (w.cinematic && k.scene >= 0) {
    chart.hidden = true;
    const shots = scripts[k.scene],
      time = shots.length * beatLength - w.cinematic;
    const j = Math.min(shots.length - 1, Math.floor(time / beatLength)),
      [title, text] = shots[j],
      id = k.scene + "." + j + "." + w.leader;
    if (reel.dataset.shot !== id) {
      reel.classList.add("story");
      reel.dataset.shot = id;
      reel.innerHTML = `<div class="line"><span>${k.scene === 0 ? "Prologue" : k.scene < 5 ? "Chapter " + ["", "I", "II", "III", "IV"][k.scene] : "Epilogue"} &nbsp; ✦ &nbsp; Lethara</span><small>${slot === w.leader ? "G · Skip scene" : "Party story"}</small></div><div class="subtitles ${j === 0 ? "chapter-title" : ""}"><strong>${title}</strong><p>${text}</p></div><div class="meter"></div>`;
    }
    reel.style.setProperty(
      "--roll",
      String(time / (shots.length * beatLength)),
    );
    return;
  }
  if (reel.dataset.shot) {
    delete reel.dataset.shot;
    reel.classList.remove("story");
    reel.textContent = "Shadow Overlord";
  }
  if (chart.hidden) return;
  const key = [k.act, ...k.memories, slot].join("/");
  if (chart.dataset.id !== key) {
    chart.dataset.id = key;
    const svg = `<svg viewBox="-26 -245 52 254" aria-label="Kingdom, north up">
   ${districts.map(([a, b, r]) => `<rect x="${-r}" y="${-b}" height="${b - a}" width="${r * 2}" rx="3" stroke="#ba9569" fill="#272436" stroke-width=".45"/>`).join("")}
   ${spans.map(([a, b]) => [-14, 0, 14].map((x) => `<rect x="${x - (x ? 2 : 4)}" y="${-b}" width="${x ? 4 : 8}" height="${b - a}" fill="#786452"/>`).join("")).join("")}
   ${gates.map((d, i) => (i >= k.act ? `<path d="M -18 ${-d} h36" stroke="#f06058" stroke-width="1" stroke-dasharray="1 1"/>` : "")).join("")}
   ${houses.map((p) => `<rect x="${p.x - 3.3}" y="${p.z - entry - 3.4}" width="6.6" height="6.8" fill="#090d1c"/>`).join("")}
   ${piers.map((p) => `<circle cx="${p.x}" cy="${p.z - entry}" r="1.4" fill="#9c805f"/>`).join("")}
   ${stages.map((d, i) => `<text x="0" y="${2 - d}" fill="#ffdb92" font-size="7" text-anchor="middle">${i < k.act ? "✓" : "♛"}</text>`).join("")}
   ${shrines.map((p, i) => (k.memories[i] ? "" : `<text x="${p.x}" y="${2 + p.z - entry}" font-size="6" fill="#66fff1" text-anchor="middle">◆</text>`)).join("")}
   ${w.party.map((p, i) => `<circle data-seat="${i}" r="${slot === i ? 2.16 : 1.67}" fill="${slot === i ? "white" : "#" + tones[i].toString(16)}" stroke="#10121e" stroke-width=".4"/>`).join("")}
   </svg>`;
    chart.innerHTML = `${svg}<div><strong>The Forgotten Kingdom</strong><small>From the river mouth to the last crossing</small>${[
      ...provinces,
    ]
      .reverse()
      .map(
        (s, i) =>
          `<p class="${3 - i === k.act ? "here" : ""}">${3 - i < k.act ? "✓" : ["IV", "III", "II", "I"][i]} &nbsp; ${s}</p>`,
      )
      .join(
        "",
      )}<section>◆ &nbsp; Names recovered &nbsp; ${k.memories.filter(Boolean).length} / 3</section><small>Follow the turquoise lanterns. Press G to gather each memory. Lost names change the last crossing.</small><small>White marks your position · Tab to close</small></div>`;
  }
  for (const o of chart.querySelectorAll<SVGCircleElement>("[data-seat]")) {
    const p = w.party[Number(o.dataset.seat)];
    o.setAttribute("cx", String(p.x));
    o.setAttribute("cy", String(p.z - entry));
  }
}
