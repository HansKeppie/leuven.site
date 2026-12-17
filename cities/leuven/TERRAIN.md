# Terrain and navigation checks

## What the probes measure

* **Regular ground.** The [bake](bake/terrain-grid.mjs) finds the diagonal shared by each pair of terrain triangles. The [sampler](../../shared/streetGround.ts) reads two bits per cell and uses the original heights at its corners.
* **Cut cells.** Water and other openings leave 78,233 irregular land faces. Each cell stores its own indexed vertices at the original 1/16 m precision. The game decodes these when first needed. The [survey](bake/terrainSurvey.ts) casts a vertical ray against the source faces. At 743 face centres another triangle overlapped the sample, so the first surface hit from above determined the expected height.
* **Water edges.** The survey probes 10 cm to either side of shared water and land edges, 128,784 points in total. Over open water 67,394 additional water triangle centres retained the original interpolation. All 608 cells with no land keep the fallback. A fallback height does not make water walkable.
* **City edges.** The survey checks 16,896 positions 1 cm inside the internal tile seams. It checks 1,536 pairs on the outer perimeter, once on the exact edge and once 1 cm inside. At the final row and column, the sampler uses the last available cell with full weight on its outside vertices.
* **Walking surfaces.** The final street height can include a station ramp, bridge, underpass, skate ramp or another local feature. The report counts 932 land face centres where the final walking surface differs from the underlying terrain by more than 0.1 mm. The terrain comparison leaves these replacements in place.
* **Bridge landings.** The [separate crossing tests](tests/bridgeApproaches.test.ts) cover 486 ramps and 18 joints at 5 cm intervals. The largest height change between consecutive probes was 14.11 mm, below the 15 mm limit. [Two pond approaches](bake/verify-pond-landings.mjs) now end on the narrow strip of land between the water edges. The southern crossing opens a 1.12 m walking strip over the supported deck. [Vaartstraat](tests/vaartstraatBridge.test.ts) has its own check across both pavements and the road.

## Reproduce locally

Use the installed Leuven tiles. The first two commands compare the generated files byte for byte. Omit `--check` to regenerate the respective terrain table and reports. The last four commands use a local production build.

```sh
node --import tsx cities/leuven/bake/terrain-grid.mjs --check
node --import tsx cities/leuven/bake/terrain-survey.mjs --check
npx vitest run cities/leuven/tests/{terrainGrid,wilsele,bridgeApproaches,vaartstraatBridge,busMotion,stadsbus,sportpleinpark}.test.ts
node --import tsx cities/leuven/bake/verify-terrain.mjs http://localhost:8787 /tmp/leuven-terrain
node --import tsx cities/leuven/bake/verify-pond-landings.mjs http://localhost:8787 /tmp/leuven-ponds
node --import tsx cities/leuven/bake/verify-vaartstraat.mjs http://localhost:8787 /tmp/leuven-vaartstraat
node --import tsx cities/leuven/bake/verify-wilsele.mjs http://localhost:8787 /tmp/leuven-wilsele
```

## Bridges and boundaries

Run `npm test -- cities/leuven/tests/bridgeApproaches.test.ts cities/leuven/tests/vaartstraatBridge.test.ts cities/leuven/tests/boundarySurvey.test.ts` against the installed tiles. The boundary survey writes a map under `shots/`. The bridge generator replaces `shared/bridgeSurvey.ts` using the baked road and water layers. Run it after rebuilding those layers and review the diff.

```sh
node --import tsx cities/leuven/bake/boundary-survey.mjs
.geo/venv-world/bin/python cities/leuven/bake/water_crossings.py | node --import tsx cities/leuven/bake/bridge-survey.mjs
```

## Bus clearance

With the production build running, check each exit against the ground, walking surface and neighbouring fixtures. Save local measurements outside the source tree.

```sh
mkdir -p shots
node --import tsx cities/leuven/bake/bus-clearance.mjs > shots/bus-clearance.csv
node --import tsx cities/leuven/bake/verify-bus-clearance.mjs http://localhost:8787 shots/bus-clearance
```

The [market access rules](MARKET_ACCESS.md) cover road permissions and the [street placements](STREET_DETAILS.md) document stops and waiting areas. See [map sources](SOURCES.md) for dataset credits.
