# The Obsidian Abyss · The Forgotten Kingdom

A standalone desktop browser game for one to four wizards. The party explores two shrines in either order, clears the bridge, descends through the Starvault and confronts the Shadow Overlord. Defeat him to open the Drowned Cathedral. After its victory scene, the leader can take the party down to the Forgotten Kingdom. One Node process serves both the client and the authoritative 20 Hz Colyseus simulation. A run lives in memory until the last player leaves.

## Play

Use Chrome with hardware acceleration, WebGL 2, a keyboard, and a mouse. Open [the local game](http://127.0.0.1:5192/). For a fresh installation use Node 22 and npm from this folder.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd start
```

After the first build, use `npm.cmd start` to relaunch. Use `npm.cmd run dev` for the development server. Both use the same default port. Set `PORT` to override it.

Choose **Begin Descent**, select an order, then choose **Full descent** for the whole campaign, **The Starvault** for three starting talent points, or either **Drowned Cathedral** or **The Forgotten Kingdom** for four. Direct starts skip earlier optional relics. The host chooses the starting chapter for the room. Press **P** for a six-character party code. Other players choose **Join Party** on the same server. Up to three AI companions fill open seats. A friend taking a seat can spend the companion's earned points. Leaving a live room hands that seat to the AI. Menus keep the simulation running.

By default only this computer can connect. To host a separate instance on a trusted home network, set `HOST` to this PC's private LAN address and `PORT` to a free port before starting the built server. Share that address and port with the other players. The room code identifies a party on that server. The game has no public matchmaking or cloud accounts.

## The Forgotten Kingdom

Nine hundred years after the river swallowed Lethara, Ilya is still waiting at the ferry. Three names are missing from her passenger book.

Enter from **Begin Descent → The Forgotten Kingdom**, take the turquoise portal in the Wizard Sanctuary north of the violet rift, or continue from the Drowned Cathedral victory screen. The leader can press **G** to skip an in-engine scene for everyone. The simulation pauses for the prologue, four boss reveals and epilogue.

**Tab** opens a north-up map. Look for turquoise diamonds at the edges of the first three districts. Near each lantern, press **G** to recover a child's name and heal your party. You can backtrack before the dragon falls. The names your party remembers determine the ending.

| District | Encounter | Survival tip |
| --- | --- | --- |
| Gallows End | The Blind Executioner | He follows the last sound he heard. Sprint or cast to lure him, then leave the strike circle. Only in-game sounds count. |
| Palace of Witnesses | The Thousand-Eyed Queen | Turn your wizard away or move behind a pillar until the gaze countdown ends. |
| Ashen Lyceum | The Fallen Archmage | Bait his theft with a bolt. Save powerful spells for the moment his spellbook closes. |
| Heart of Lethara | The Abyssal Dragon | Sidestep the breath line, aim high when it takes flight and spread out for the final blaze. |

[Prologue](docs/kingdom-intro.jpg) · [River crossing](docs/kingdom-river.jpg) · [Map](docs/kingdom-map.jpg) · [Queen](docs/kingdom-queen.jpg) · [Archmage](docs/kingdom-archmage.jpg) · [Dragon](docs/kingdom-dragon.jpg)

[Through the village](docs/kingdom-road.jpg) · [Cloisters](docs/kingdom-street.jpg) · [Fire impact](docs/kingdom-impact.jpg) · [Lightning](docs/kingdom-thunder.jpg)

### Kingdom assets and checks

The [Lethara Blender scene](tools/Lethara.blend) contains the cathedral, halls, arches, bell towers, stone courses, paving and their reusable details. The client loads the [compressed geometry](public/assets/descent/lethara.glb) on entry. Walk sideways under the cloisters to see the depth of the windows and the towers beyond the river. The skyline, ivy, grass and paving use 3D meshes. The sky and water move procedurally. Existing stone maps supply surface detail. See [how the city is built and tested](docs/kingdom-geometry.md).

The server and Recast share movement obstacles. Spells check their height against cover. Try casting a nova under the hanging lanterns at Gallows End. Jolt simulates ten suspended bodies and up to 36 loose fragments locally. The lanterns react to nearby magic. The debris collides with the courts, halls, piers, bridge decks and rails. Use `npm.cmd run test:scenes` to exercise the game cameras and check for accidental requests to the old scene images.

### Character art and animation

In **Begin Descent**, choose an order and press **Inspect wizard**. Drag across the model to turn it and press **Full outfit** to zoom back out. The game uses the same faces, armor and embroidered cloaks in character selection and in combat.

[Wizards](docs/cast-armory.jpg) · [Helmets](docs/cast-visors.jpg) · [Sanctuary](docs/cast-artisans.jpg) · [Undead](docs/cast-undead.jpg) · [Bosses](docs/cast-foes.jpg) · [Motion preview](docs/obsidian-cast.mp4) · [Gameplay](docs/kingdom-impact.jpg)

The [character material guide](docs/cast-materials.md) includes the Blender scripts, original texture sheets, prompts and runtime maps for the faces, armor, clothing and dragon. The facial profiles, eyelids and hair are part of the 3D models. Each helmet frames the eyes of the wizard wearing it.

[ForgottenKingdom.blend](tools/ForgottenKingdom.blend) contains the articulated armor, helmet variations, flying sentries, court and dragon, with the material sheet packed into the file. The Blender timeline shows walking at frames 1–25, running at 26–50 and attacks at 51–75. The web renderer blends these curves with steering, ankle pitch, cast recovery and hit reactions. The Executioner's axe reaches the ground 0.89 seconds into the swing. Attack damage and movement remain server controlled.

The browser loads [vestments.glb](public/assets/descent/vestments.glb) for the wizard selection and base game. The [royal cast](public/assets/descent/kingdom.glb) loads when the party enters the Forgotten Kingdom. The game uses the shared [material sheet](public/assets/descent/foundry.jpg) for steel, leather, wool and gilding. The source image [foundry.png](tools/foundry.png) was generated for this project. Metal, cloth and light are shaded in 3D. Robe hems and capes use vertex motion, with no per-thread cloth simulation. On Low and Medium, the viewed wizard keeps full detail and companions, guards and wraiths use lighter meshes.

To regenerate the rigs, create a `.cache` folder and run [kingdom.py](tools/kingdom.py) in a fresh Blender 5.3 session with the global `ROOT` set to this project's absolute path. It runs the pattern, material, occlusion and animation scripts in `tools/` and overwrites the source scene and intermediate files. Save any independent Blender edits under a different name first. Then run `npm.cmd run pack:kingdom` to simplify the meshes, encode both GLBs with Meshoptimizer and verify the compressed data. Run `npm.cmd run build` to update the playable version.

`npm.cmd run test:portraits` captures the browser-rendered models with studio lighting. `npm.cmd run test:scenes` checks the dungeon cameras under gameplay lighting. The silent motion preview also uses studio lighting and a fixed frame step. Use `npm.cmd run profile` for live performance.

With a test server running, `npm.cmd run test:kingdom` takes four connected clients through the raid. Set `$env:CHAPTER='kingdom'` and `$env:RUN='kingdom'` before `npm.cmd run profile` to sample the prologue and first fight. Use an isolated `ABYSS_SAVES` folder on the server. The offline simulation tests cover both endings, spell theft, cover, sound targeting, progression and a run with companions.

## The Living Abyss

Choose **Begin Descent → Living Abyss** or press **G** beside the violet crystal in the center of the Wizard Sanctuary. During a full descent the leader can also take the optional rift on the ramp after clearing the Citadel bridge. Continue through the gate to skip it.

- Press **Tab** to enlarge the party map. The server chooses a fresh layout for the room. All four players share the same routes and curse, including players who join mid-run. Your white dot shows your position. North is up.
- Defeat both seal guardians (diamonds) to unseal **Iscar, the Riftkeeper** (crown). Standalone expeditions grant one talent per seal. After defeating Iscar the leader presses **G** at the exit to finish the expedition or continue the campaign in the Starvault.
- Dashed gold shortcuts collapse four seconds after a player steps onto them. Anyone caught on the span is swept to the nearer side and takes up to 35 damage. Solid stone routes always connect every main room.
- Open chests with **G**. Dodge the blast or use Aegis against trapped treasure. A mimic only yields its reward when killed. Look for two walls with glowing cracks and use bolts, **Q** or **F** to break them. The newly revealed vaults have richer rewards.
- Each expedition has one curse. **Starfall** targets each living player, **Ash Rain** drops a line of fire, **Hollow Moon** halves mana regeneration, and **Blood Tide** doubles the cost of sprinting. Check the map for a wandering boss. One in four expeditions attracts either Veyra or Thorn.
- The party earns XP, gold and crafting materials together. Choose **New expedition** after a standalone run to roll another map. The room code stays the same.

[Entrance](docs/living-landing.jpg) · [Party map](docs/living-map.jpg) · [Fragile bridge](docs/living-shortcut.jpg) · [Mimic](docs/living-mimic.jpg)

## Wizard Sanctuary

Choose **Wizard Sanctuary** on the title screen and pick an order. The Sanctuary is a shared courtyard for the whole party. Press **Tab** to find your way around and **G** to interact up close.

- Visit **Mira’s Emporium** on the west side. New wizards have 80 gold and four starter items. Buy gear or temper a piece you own up to +3. Try your spells against the practice guard in the southwest corner.
- Press **I** anywhere to compare, equip or remove staffs, robes, rings and grimoires. Select a dimmed item to learn where to find it. The 28 pieces range from Common to Mythic. Repeat drops award 25 gold.
- Earn XP and gold together from seals, puzzles, bosses and treasures. Each level up to 12 adds 4 health and 2% spell power. At level 2 visit the **Grand Archive** to choose Destruction, Protection or Insight. Switch freely here and read the stories you unlock by defeating bosses.
- The leader can take the party through any of the three northern portals. The middle northern portal starts a full descent. The separate violet crystal in the courtyard opens the Living Abyss. Use **M → Return to Sanctuary** to end a run together. This clears dungeon talents, temporary relic bonuses and room objectives. XP, gold, equipment, disciplines and discoveries carry over. The party code stays the same.

**Keeping your characters** — Each of the seven orders has a separate save. The server writes changes to `saves/` (override with `ABYSS_SAVES`). The browser stores a random key that links you to those files. Use the same browser profile and exact server address, including the port. Keep both the site data and the server files. Changing your display name is safe. Clearing site data loses the link. A second session using the same character plays as a guest.

[Courtyard](docs/guild-landing.jpg) · [Inventory](docs/guild-inventory.jpg) · [Emporium](docs/guild-shop.jpg) · [Grand Archive](docs/guild-archive.jpg) · [Sanctuary map](docs/guild-map.jpg)

## Quests and the Sunforge

Start at **Kael’s Sunforge** under the blossoms southeast of the courtyard. Walk right from spawn and press **G**, then choose **Quests → First fire → Accept quest**. Return to the Sunforge panel and craft the Hearthband with your two ember ore and one starglass. Equip it and reopen Kael’s quests to claim your reward. Every wizard, including an existing save, receives this starter pouch once.

Press **J** to read all six quests or see the legendary requirements under **Co-op gear**. Each player accepts their own quests and collects rewards at the giver. An exclamation mark shows available work and a check mark indicates a reward. You can carry multiple quests between runs. AI companions can help with all six.

| Giver | Where | Quests |
| --- | --- | --- |
| Mira | West · Emporium | Between two suns · A heart of ash |
| Ilyra | East · Grand Archive | Ink of accord · The missing verse |
| Kael | Southeast · Sunforge | First fire · Salt in the steel |

Gather ember ore, starglass and tide pearls from objectives, boss fights, treasures and quest rewards. The forge has four standard designs and four legendary designs. Materials, learned blueprints and crafted gear belong to your wizard. Each design can be made once, then tempered at Mira’s.

### Legendary Fellowship gear

For each chapter, stay connected with at least one other human wizard for all of its listed milestones in one run. AI can fill the remaining seats. Everyone who meets the conditions learns the blueprint, even without an active quest. The chapters can be cleared on separate runs and with different groups. A chapter shortcut gives no credit for skipped milestones. Previous runs did not record co-op participation, so the new blueprints start locked.

| Blueprint | Co-op objectives | Forge cost |
| --- | --- | --- |
| Oath of Embers · ring | Break both seals and clear the Citadel bridge | 4 ore, 2 glass |
| Sunfall · staff | Hold the four circles, solve the chimes and defeat the Shadow Overlord | 3 ore, 5 glass |
| Mantle of Tides · robe | Align the mirrors, complete the lantern crossing and defeat Nereth | 1 ore, 2 glass, 5 pearls |
| Book of Bonds · grimoire | Earn all three chapter clears | 2 ore, 3 glass, 2 pearls |

Equip two Fellowship pieces for 12% more mana recovery. Equip all four to also gain 10% spell power and 20 health.

[Quest journal](docs/guild-kael.jpg) · [Sunforge](docs/guild-hearth.jpg) · [Co-op gear](docs/guild-fellowship.jpg) · [Portrait art](docs/keepers-art.md)

## Music and effects

Open **Settings** on the title screen or press **M → Settings** in a run. Music and sound effects have separate sliders with saved levels. Set either to zero to silence it. **Mute all** silences both and restores the mix on unmute. The soundtrack begins with a button press.

The original score crossfades between [Ashes of Dawn](public/music/ashes-of-dawn.ogg) during exploration, [Lanterns Below](public/music/lanterns-below.ogg) in the Cathedral and [Iron Procession](public/music/iron-procession.ogg) during boss encounters. The web build streams the rendered stereo loops from disk. To regenerate them offline, run `python tools/score.py` with NumPy, SciPy and FFmpeg installed.

## Exploring the Starvault

Once you have both seals and the bridge is clear, step through the citadel gate to bring the party to the **Hall of Accord**. Press **Tab** to expand the live map. North is up. The arrows show each player’s position and direction. Match your number and color to the party list.

1. **Hall of Accord** — Each wizard stands on the matching numbered circle. Hold all four for two seconds. Moving off a circle interrupts the charge. The lock awards the party a fourth talent point.
2. **The Meridian** — Clear the bridge, then split up or travel together. A crowned warden casts twin eruptions, and green seekers fire a spread of three bolts.
3. **Ember Foundry** — Travel west. Dodge Varos’s advancing line of eruptions. At half health he also creates a blast around himself.
4. **Crystal Choir** — Travel east. Selene fires fans of ice. Below half health she marks the ground under each nearby player.
5. **Optional relics** — After each keeper falls, follow the narrow northern bridge in that wing. Press **G** near the relic. The Ember crown adds 20% spell damage for everyone. The Sapphire heart grants each wizard 30 extra maximum health. Both bonuses last for the run.
6. **Gallery of Echoes** — Return to the Meridian and head north with both keys. Each wizard stands by their numbered chime and presses **G** when their number is highlighted. The first keeper you defeated determines the order. AI companions handle their own circles and chimes.
7. **Astral Crossing** — Continue north. Claim any remaining relics before pressing **G** beside the glowing portal. It transports the entire party to the Shadow Overlord.

[Hall of Accord](docs/vault-landing.jpg) · [Map](docs/vault-map.jpg) · [Varos](docs/foundry.jpg) · [Selene](docs/choir.jpg) · [Gallery of Echoes](docs/echoes.jpg)

## The Drowned Cathedral

After the Shadow Overlord falls, the party regroups with full health and mana. Earned talents and relics carry over. Press **Tab** to see the floor plan. Secret passages appear on the map as the party discovers them.

1. **Hall of Reflections** — Find your numbered mirror and press **G** to turn the beam toward the pearl. Stay beside it until all four players focus their beams together.
2. **Bell Nave** — Mora, the Bell Widow marks the players, then echoes the attack on both sides of her target. Watch for the short-range blast below half health.
3. **Vigil Crossing** — Gather at your four springs before collecting the flames with **G**. The first pickup starts a shared 14-second timer. Cross the central bridge and step onto your matching lantern. The order reverses on the far bank. If you miss the timer, the springs refill for another attempt.
4. **Sunken Throne** — Dodge Nereth’s cross-shaped eruptions and fire volleys. At 60% health he raises two coral wards. Break both before attacking him again.

<details><summary>Hidden treasures and rewards</summary>

Find three gold lights on the west waterfall in the Bell Nave and the east waterfall by the springs. Walk through the water and press **G** beside each treasure. The Pearl of Mercy gives every wizard 40 extra maximum health. The Starless Opal shortens spell cooldowns by 20%. Each reward lasts for that run.

</details>

[Audio controls](docs/sound-settings.jpg) · [Mirrors](docs/mirrors.jpg) · [Mora](docs/tide-battle.jpg) · [Nereth](docs/nereth.jpg)

## Graphics

Medium is the default for laptops. It keeps the HUD at display resolution and adjusts the 3D canvas up to 1216 × 760. In the Forgotten Kingdom, Medium starts at 75% of that budget to avoid switching shader programs during the prologue. It can step down to 60% if performance stays below 25 FPS. When there is enough headroom for four seconds, Medium can restore HDR and the Kingdom's live shadow map. Close-range contact shading, wet stone, spell lighting, fire and the lantern glow remain active at the lower steps. Low uses a fixed, reduced resolution without HDR. High and Ultra use larger shadow maps and higher fixed resolution limits. Open Settings from the title screen or press M and choose Settings during play.

[Courtyard](docs/court-medium.jpg) · [Fire spell](docs/descent-magic.jpg) · [Bridge](docs/descent-bridge.jpg) · [Throne room render test](docs/throne.jpg)

## Controls

| Input | Action |
| --- | --- |
| Click, move mouse, Esc | Capture, aim, release mouse |
| WASD, Shift, Space | Move, sprint, jump |
| Arrow keys | Aim without pointer lock |
| Left click while captured or hold 1 | Arcane bolt |
| Q | Class spell |
| E | Blink forward |
| R | Shield and nearby healing |
| F | Class ultimate |
| C or left Ctrl | Dodge roll |
| G | Visit a station, revive, claim treasure, play a chime, use a portal, turn a mirror or take a flame |
| I | Open or close inventory |
| J | Open the quest journal and co-op gear requirements |
| Tab | Expand or close the current floor map |
| T | Spend talent points |
| P or M, H | Party menu, controls |

Attack the gold and blue seals with spells. Green soulstones replenish health and mana. Combine different elemental hits within 2.4 seconds to trigger extra damage. Breaking a seal or opening the gate awards one point and restores the party. The two paths in the talent tree favor damage or endurance. In the throne room, avoid red circles before they erupt. The boss adds a close-range blast in the second phase.

## Verification

```powershell
npm.cmd test
npm.cmd run check
npm.cmd run test:sanctuary
npm.cmd run test:scenes
npm.cmd run test:party
npm.cmd run test:browser
npm.cmd run profile
```

The last three checks expect a running server and use `URL` if set. The browser checks use installed Chrome and save captures in [docs](docs). The simulation suite runs from spawn to victory using movement and combat inputs. The Sanctuary test runs four clients on a temporary server. They complete the Hall of Accord and the Citadel, forge and equip a legendary ring, turn in a quest and verify individual progress after a restart. The scene test starts its own temporary Vite server and uses fixed render states to exercise all seven orders, the four presets and the boss encounter.

Set `$env:CHAPTER='living'` and `$env:RUN='living'` before `npm.cmd run profile` to capture the entrance, party map and first bridge collapse. The route and curse change on each launch.

For the Sunforge route set `$env:CHAPTER='guild'` and `$env:RUN='guild'` before `npm.cmd run profile`. It checks all three residents, crafting, equipment, journal, 1280 × 720 menu layouts and reloads. Use a test server with `ABYSS_SAVES` pointing to a separate folder.

Set `$env:CHAPTER='sanctuary'` and `$env:RUN='sanctuary'` before `npm.cmd run profile` to capture the garden, staff purchase, archive and portal route in Chrome. The test uses a new browser profile and buys a staff. Use a separate server save folder for these test characters.

The profiler samples the courtyard and a sprint while casting bolts at a 1440 × 900 viewport. It logs animation frames per second, the 95th percentile frame interval, draw calls, submitted triangles and final canvas width. Set `PRESET` to 0, 1, 2 or 3 to select Low through Ultra. The default is Medium. Set `RUN` to a capture name to change the output prefix. Set `CHAPTER` to `vault` for the Starvault route or `depths` for the mirror puzzle, Bell Widow and music transitions. Use `RUN=tide` for the latter’s screenshot names.

## Implementation

- The earlier game's Descent module supplied the fortress, shader foundations and combat starting point. Models and surface maps are copied locally. The original project is independent. The rock, dark rock and stone wall maps were identified in the original source as Poly Haven CC0. The title illustration, storm sky and cloak embroidery texture were generated for this edition.
- Three.js renders the world with WebGL 2. The four presets change render resolution, shadow budgets, draw distance and postprocessing. Medium through Ultra use HDR bloom, contrast-sensitive edge smoothing and depth shading on supporting hardware. Flagstone sectors switch to a simpler mesh in the distance. The masonry shader combines the rock maps with directional light, brazier falloff and colored flashes from spells.
- Meshoptimizer decodes the compressed GLB files. FastNoise Lite shapes the surrounding ridges. Recast builds a navigation mesh on the server. A failed Jolt WebAssembly load disables the local fragments and swinging lanterns. Raid progression still runs on the server.
- The new floor uses one shared layout for movement, navigation, map and world geometry. Its static geometry is batched by location, material and shape. Inactive chapter geometry is hidden. The server tracks circle occupancy, chime order, portal locks, bosses and relics for the whole party.
- The character motion, material, lighting, terrain and effect workflows use native Three.js shaders and joint animation. Wicked Engine, Terrain3D, Material Maker, Effekseer and ozz are not runtime dependencies. The seven orders share a fitted suit of armor. Each has a different headpiece and embroidered crest. The game samples Blender animation data directly from the scene extras in each compressed model. Spell bursts use a pool of animated glyphs, instanced particles, and turbulent flame or lightning. The title illustration stays on the menu. The dungeon is rendered in real time.
