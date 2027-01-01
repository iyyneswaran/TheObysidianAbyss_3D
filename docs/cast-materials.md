# The Obsidian Abyss · Character materials

Open **Begin Descent → Inspect wizard** and drag on the character to examine the face, side profile and back of the cape. **Full outfit** restores the wider view. The [close-up](wizard-close.jpg) uses the actual selection camera. The [wizards](cast-armory.jpg), [undead](cast-undead.jpg), [artisans](cast-artisans.jpg), [royal court](cast-foes.jpg) and [motion reel](obsidian-cast.mp4) use the game meshes and shaders under studio lighting. For dungeon lighting, see the [Queen](kingdom-queen-close.jpg) and [Gallows End](kingdom-battle.jpg).

## From Blender to the game

The [Blender scene](../tools/ForgottenKingdom.blend) was built through Blender MCP. [Visages](../tools/visages.py) shapes the features, fits the eyes and hair, and sets up the facial UVs and eyelid travel. [Companions](../tools/companions.py) supplies the Sanctuary costumes. [Atelier](../tools/atelier.py) and [Kingdom](../tools/kingdom.py) assemble and articulate the rest of the cast.

[Meshoptimizer packing](../tools/pack-kingdom.mjs) preserves head texture coordinates and the clothing and material channels. Low and Medium use simplified meshes for companions, guards and wraiths. The selected wizard retains the detailed mesh. The shared [material shader](../src/foundry.ts) handles skin, eyes, hair, horn, cloth, leather and metal. It applies eyelid motion using the weights from Blender. The [cape shader](../src/regalia.ts) combines the shared embroidery with the order's dye and crest.

The renderer samples the color maps in sRGB. Keep the PNG masters in `tools` for authoring and deploy the WebP copies in `public/assets/descent`. The embroidered cape is a runtime texture. The steel, leather, wool and gold use the existing [foundry source sheet](../tools/foundry.png). Mesh and clip regeneration instructions are in the [README](../README.md#character-art-and-animation).

### Laptop settings

Start on **Medium** with Chrome hardware acceleration enabled. The game adjusts the 3D resolution independently of the HUD. The following counts are for each packed rig before adding runtime cloth, optional crests, equipment or effects.

| Rig | Full detail triangles | Reduced detail triangles | Reduction |
| --- | ---: | ---: | ---: |
| Wizard | 42,086 | 11,106 | 74% |
| Guard | 33,492 | 8,979 | 73% |
| Wraith | 26,054 | 8,822 | 66% |

Run `npm.cmd test` after any new export to check the joint hierarchy, clip timing, vertex attributes and reduced triangle counts. The two compressed cast files together total 4.83 MB. The game fetches the Kingdom file on entry to that chapter.

## Preview and motion checks

Use `npm.cmd run test:portraits` to refresh the studio views. The center panel of [the costume study](cast-field.jpg) samples 30 minutes into the cape animation to check that the pleats stay broad and the embroidered sun remains readable. Use `npm.cmd run test:scenes` for the in-game lighting checks.

Compare the Executioner [under firelight](kingdom-impact.jpg) and [during the hit flash](kingdom-hit.jpg). The second view uses the maximum hit timer, with a warm glint along the armor edges to keep the face, chains and chest plate visible.

Run `node tools/reel.mjs` from the project folder with Chrome and FFmpeg available to render the silent [18-second preview](obsidian-cast.mp4) at 1280 × 720 and 24 frames per second. The [shot sequence](../tools/reel-stage.js) shows the Ice and Fire wizards, an undead guard, the Shadow Overlord and the four Forgotten Kingdom bosses. Running `node tools/reel.mjs --test` writes only sample frames to `.cache`.

## Generated source artwork

These four original texture sheets were created with ImageGen. Only the allies sheet used an input image, the game's existing [Sanctuary portraits](../public/keepers.webp). The prompts below record the art direction. The dimensions in the prompts are targets. The linked files are the actual source and game assets.

### Wizard and enemy faces

[PNG master](../tools/visages.png) · [WebP game texture](../public/assets/descent/visages.webp) · FFmpeg WebP quality 95

The nine cells supply five wizards, the Executioner, Queen, Archmage and an aged skull used by the undead.

<details>
<summary>Generation prompt</summary>

```text
Use case: photorealistic-natural. Create a single square 2048x2048 nine-tile facial texture atlas for original dark-fantasy RPG 3D meshes, with three equal-width columns and three equal-height rows and exactly nine faces. Realistic scanning rig reference photography. NO borders, type, text, marks, dividing lines, rim lights or scene. Each square cell is an identically framed, straight-on, close-up orthographic head scan. All nine faces look straight into the camera with absolutely no tilt. Both ears visible, hair entirely brushed back away from face, full bare forehead, complete chin and jaw. Center of face EXACTLY centered in each cell. Each head as tall as possible, fill square top to bottom from hair to tip of chin, all eyes level halfway down each tile. Uniform neutral mid brown background. Natural stern composed expressions with closed lips. Flat bright diffuse neutral cross-polarized light, both sides of each face evenly lit for texture projection. Ultra sharp high-frequency skin texture, lifelike eyes and brows, pores, freckles, minor imperfections, period grittiness. Live action quality. No costumes, hats or jewelry.
TOP ROW left to right: 1. intense athletic rugged Mediterranean man 34, olive skin, very short dark beard stubble, dark eyebrows, one fine healed scar down left eyebrow and cheek. 2. pale Northern woman 30 with icy blue eyes, fine blond eyebrows, faint freckles and a strong jawline. 3. beautiful brown-skinned woman of South Asian ancestry 36 with hazel eyes and strong arched brows, tiny golden ornamental dot on forehead.
MIDDLE ROW left to right: 4. handsome dark-skinned African man 38, striking amber eyes, short black beard, a narrow vertical streak of worn gold war paint down the center of his forehead. 5. lean East Asian man 28, slight windburn, dark eyes, short sideburns, clean shaven. 6. the blind executioner, massive burly 53 year old man, weather-beaten ruddy skin, broken nose, rough short greying beard, cloudy white eyes, old healed scars.
BOTTOM ROW left to right: 7. immortal haunting queen, beautiful regal mature woman with pallid grey ivory skin, pale silver irises, sophisticated dark charcoal eye makeup, delicate thin vertical black tear markings under each eye, gold filigree on her forehead and dark wine lips. 8. gaunt elderly fallen wizard, sunken eye sockets, ancient weathered skin, white brows, silver moustache and neatly trimmed short grey beard, piercing light violet eyes. 9. a real aged ochre human SKULL in the same position with all teeth and jaw intact, completely black empty eye sockets, fine cracks in ancient bone. No gore.
Candid realistic high definition photographic detail on all nine original fictional subjects.
```

</details>

### Sanctuary, ferry and helmed wizards

[PNG master](../tools/allies.png) · [WebP game texture](../public/assets/descent/allies.webp) · FFmpeg WebP quality 91, resized to 960 × 640

The six cells supply Mira, Ilyra, Kael, the ferrywoman Ilya and the warriors behind two visors.

<details>
<summary>Generation prompt</summary>

```text
Use case: photorealistic-natural. Create a 3:2 LANDSCAPE contact sheet PBR facial albedo atlas of six realistic actors from an original dark fantasy game, skin textures for projecting on a mesh. Three equal-width columns and two equal-height rows, six square cells in a 3x2 grid, absolutely no margins, no separators or labels. Strict front facing orthographic scan. First image is our reference for identity ONLY for the three characters in the top row. Remove all hats and period costuming for the texture scan. Each distinct adult has neutral, composed expression, lips fully closed, eyes open looking forward unblinkingly. All six heads are perfectly straight-on, no tilt whatsoever, identical scale with tip of chin near bottom of square and forehead at very top, crop top hairline, pupil height about 36 percent down in each square. Both ears visible, all hair pulled back. Frame very tightly from just above brows to just under chin. Mid-brown neutral background. No shoulders, no hats, no ornaments or clothing in frame, face fills its cell. Very flat, even neutral daylight, diffuse cross-polarized texture capture for a digital double. Natural freckles, realistic pores, epidermal variation, eyebrows and sharp eyelashes. All are extremely lifelike photographs.
Top row (preserve the three characters' facial features of the reference in the same order) left: Mira, a glamorous mature alchemist, warm tan complexion with slight smile, hazel eyes, silvery grey hair pulled entirely back. Middle: Ilyra, a dignified young adult woman with platinum blond hair tightly pulled back, delicate pale features and ice blue eyes. Right: Kael a proud muscular middle-aged blacksmith with weathered bronze skin, strong black eyebrows and dark close-cropped graying beard and mustache.
Second row three new faces, left: Ancient spectral ferrywoman Ilya, 52 years old, elegant, sorrowful, gaunt blue-grey complexion with delicate traces of dark blue veins at the temples, icy light cyan irises, white hair pulled tightly back. Middle: mature warrior of West African ancestry age 42, intense brown eyes, short greying beard, dark brows and ashy brown complexion. Right: Breton female warrior 38, emerald green eyes, strong brow, ginger freckles and a little healed scar over left eyebrow.
Very crisp true photographic detail. No type, lettering or logos.
```

</details>

### Scales, wings, hair and eyes

[PNG master](../tools/wyrm.png) · [WebP game texture](../public/assets/descent/wyrm.webp) · FFmpeg WebP quality 89

The four quadrants store scale, membrane, hair and iris detail. They share one texture binding.

<details>
<summary>Generation prompt</summary>

```text
Use case: photorealistic-natural. One square PBR color map texture atlas, four equal square swatches, seamlessly adjoining in a 2x2 arrangement. Each square fills the exact whole quadrant. Cut precisely at the center vertical and center horizontal axes. Orthographic, perfectly flat cross-polarized photorealistic macro photography of real materials. Neutral ambient diffuse light, full bleed, no direct lighting, no background spaces, flat lay. No writing or letters, no frame or borders.
TOP LEFT: lifelike charcoal blue-black alligator scales like the scales of an ancient dragon, organic cracked pebbled ridged overlapping scutes, subtle touches of muted rust and bronze on the rough edges, about 11 large overlapping scales in a row, no gradients. 
TOP RIGHT: close-up of a taut dark ruddy mahogany bat wing membrane, stretched, intricate subtle branching ultra thin sinuous veins, soft flexible translucency, wrinkled leathery grain similar to thin wrinkled lambskin parchment, beautifully realistic macro.
BOTTOM LEFT: mass of loose long flowing hair strands with gentle wave, combed mostly vertically from top to bottom in small thick wavy locks, full bleed, a silvery brown old wolf pelt macro, fine wisps of ivory over taupe and charcoal gray. 
BOTTOM RIGHT: a real detailed circular iris of a dragon's eye that fills its entire square, with a narrow black vertical slit pupil centered perfectly, brilliantly detailed radial amber orange and metallic yellow iris fibers, intricate radial striations, dark umber limbal ring. No eyelids, no reflections, unlit raw color map. Only one eye.
Every tile should be fully filled, edge-to-edge with the specified material. No separators, labels or margin, no marks, NO swatch edges.
```

</details>

### Embroidered cape

[PNG master](../tools/cope.png) · [WebP game texture](../public/assets/descent/cope.webp) · FFmpeg WebP quality 88

The gold border follows the drape of the cloth. The game adds the crest and cloth color separately.

<details>
<summary>Generation prompt</summary>

```text
Photorealistic-natural. Create ONE full-bleed portrait 2:3 UV material albedo map for the back of an original dark fantasy wizard's cape. Exact flat orthographic textile scan. The entire rectangle edge to edge is filled by the fabric with parallel side borders along left and right edges, no background. No mannequin, no silhouette. The base fabric is neutral MEDIUM GREY silver-grey dyed heavy wool (the artist recolors this grey digitally). Highly detailed fine real woven fibers, subtle vertical streams of tonal grey-on-grey gothic damask, understated water and soot stains and battle wear, subtle hand-repaired tears, dirt mainly at bottom. Extremely fine goldwork embroidery, authentic warm ochre antique GOLD threads, narrow twin piping with interlaced illuminated manuscript knotwork and little rows of stitched crosses just inside both sides and the bottom with ornately tangled curling oak branches, medieval acanthus leaves, thorns. The upper 15 percent across the width is a much denser striking embroidered gold gothic tracery yoke with gold pointed arches dipping like an architectural collar and a tiny centered sunburst over mid-grey wool. At bottom two corners scrolls of intricately branching gold filigree spread inward and the threads are disturbed and fraying along the bottom. Luxurious museum exhibit, age-worn threadbare patina. Leave the central 60 percent clear of all gold details for a separate emblem to be added later. No writing, no symbols in the center. Evenly lit, no shadows, no illumination gradients, perfectly flat, no large folds, no perspective. The GOLD is the ONLY colored part, every other thread is grey. No text, no letters, no labels, no margins.
```

</details>
