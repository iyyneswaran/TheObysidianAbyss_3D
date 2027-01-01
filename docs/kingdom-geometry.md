# Walking through Lethara

Choose **Begin Descent**, select **The Forgotten Kingdom**, then enter the dungeon. Walk to the side of the first row of columns and look back across the road. The bronze collars, ivy, fluted stone, suspended cages, rooftops and the distant belfries change alignment as the camera moves. Cast a spell near a hanging lantern, then watch the moving cage lose speed.

## Where the detail lives

- [Lethara.blend](../tools/Lethara.blend) holds the reusable architecture at metre scale. The centre row contains detailed models. The back row holds lighter versions. The remaining modules include vault ribs, window tracery, an aqueduct, paving and distant spires. The game places them from the [district layout](../src/kingdom.ts).
- [Lethara.glb](../public/assets/descent/lethara.glb) contains 19 meshes and 73,010 triangles across all variants. The 1,526,608-byte file contains no images. The number of triangles submitted during gameplay depends on placement, distance and shadows.
- [The city renderer](../src/lethara.ts) groups instances by mesh, tests the camera frustum and switches between near and distant models. The paving stones have clipped corners and raised faces near the camera. Farther away, the floor shader computes courses and grout over the district slab. Distant structures use a shorter lighting calculation. The same camera transform and detail tier reuse the last instance lists.
- The ridges use FastNoise Lite with seed 602109, frequency 0.052 per metre and four octaves of fractal Brownian motion. Cross sections are two metres apart along the river. Gameplay collision stays independent of the distant cliffs.
- [Surface shading](../src/patina.ts) uses the existing rock and masonry texture maps, vertex material IDs and per-stone colour variation. The chapter constructs a ground field for static occlusion, dampness and brazier light. Contributions from party members, enemies and nearby spell impacts update during play. Wet stone reflects highlights from the closest two fire bowls.
- [The sky and river](../src/capital.ts) use shader calculations. A seeded lattice drives moving cloud layers. The river has displaced vertices, two moving surface normal samples, light glints and wake foam tied to the ferry. It has no fluid or buoyancy simulation. [Leaves and grass](../src/undergrowth.ts) use bent triangles that sway above fixed roots.
- The four earlier scene images are unused in the playable Kingdom. The game still uses its shared stone maps, character materials, menus and other existing artwork. The screenshots in this directory are test outputs.

## Simulation

The server owns damage, cover, walkable ground, gates and progression. The Queen's east hall sits clear of the bridge approach. All three crossings at each river use the same coordinates in the world layout, collision checks and navigation.

[Local Jolt physics](../src/debris.ts) advances in 1/60-second steps. Ten bodies hang from fixed-length distance constraints in the first district. Nearby spell impacts change their velocities, and the renderer interpolates between physics steps. The rigid bodies approximate each cage with a box. The visible metal suspension follows the anchor and cage. There is no separate simulation of each link.

Debris is limited to 36 pieces. Simplified static shapes represent the floors, buildings, piers, fire bowls and bridge rails. Decorative physics can pause when the party leaves Gallows End and loose fragments have expired. These objects have no effect on another player's movement or damage.

## Rebuilding and checking

The distributed game can run with the packed file. To regenerate the architecture from source, use a fresh Blender 5.3 project. The generator writes a new copy of `tools/Lethara.blend` and two intermediate files in `.cache`. Save independent Blender edits under another name first.

```python
from pathlib import Path
import runpy
project = Path(r"C:\Users\pdee5\OneDrive\Desktop\TheObysidianAbyss_3D")
runpy.run_path(str(project / "tools" / "lethara.py"), init_globals={"ROOT": str(project)})
```

From the project directory, run `npm.cmd run pack:lethara`. The [packer](../tools/pack-lethara.mjs) reorders and compresses the mesh streams and checks the decoded data. It reads the generator's intermediate files. Edits made only in the saved Blender scene will not be picked up by the packer.

- `npm.cmd test` covers the packed asset, bridge paths, lantern motion, cleanup and game rules.
- `npm.cmd run build` type-checks the client and builds the distribution.
- `npm.cmd run test:scenes` renders fixed gameplay states in Chrome and checks that the former scene images stay unloaded. It also measures continuous dragon fire. Fixed states make angle and lighting comparisons repeatable.
- For a live fight, run `npm.cmd run profile` against an isolated test server with `CHAPTER=kingdom` and `PRESET=1`. The profile drives the game through its menus and samples frame intervals, submitted triangles and internal canvas width. Medium changes resolution and shadow cost under load. High and Ultra retain their higher rendering budgets.

## Laptop measurements

The final local Chrome run used Intel Iris Xe graphics, Medium and a 1440 × 900 browser viewport. Each interval covers about 3.3 seconds. The first three samples come from an active room on the production build. The fourth holds the dragon in its breath attack with the normal client renderer and animation loop.

| Sample | Average FPS | Internal width | 95th percentile frame interval |
| --- | ---: | ---: | ---: |
| [Prologue](kingdom-intro.jpg) | 35.3 | 912 px | 67 ms |
| [Executioner fight](kingdom-battle.jpg) | 55.8 | 810 px | 19 ms |
| Continued spell fire | 57.6 | 810 px | 17 ms |
| [Dragon fire, fixed encounter](kingdom-inferno.jpg) | 33.8 | 912 px | Unmeasured |

Earlier runs during development fell below these rates. Power state, background load and shader warm-up varied between runs. These samples do not guarantee sustained frame rates. [The entrance](kingdom-gate.jpg) and [the bridge](kingdom-aqueduct.jpg) use the High preset for a closer inspection of the masonry.
