# Developing Leuven

Follow [Run locally](README.md#run-locally) first. Use the same map release for the server, browser and tests. When working on a change, pick one route or interaction and check it in the built game as well as in development.

## Where changes belong

| Area | Start here |
| --- | --- |
| Map, camera and rendering | [Engine](web/src/engine), [aerial views](docs/AERIAL_VIEW.md), [city configuration](cities/leuven/city.json) |
| Walking, activities and controls | [Street runtime](web/src/game/street.ts), [guide](web/src/game/guide.ts), [navigation translations](web/src/game/navigation.nl.json) |
| Shared geometry, physics and movement | [Shared code](shared), [street life](cities/leuven/LIVING_CITY.md) |
| Multiplayer and chat | [Server presence](server/src/game/presence.ts), [presence tests](tests/presence.test.ts) |
| Live data | [Adapter guide](docs/ADAPTERS.md), [registry](registry/engine.json), [transit](cities/leuven/TRANSIT.md) |
| Terrain, landmarks and assets | [Source recipes](cities/leuven/SOURCES.md), [generators](cities/leuven/bake), [models](cities/leuven/static/game), [character artwork](cities/leuven/bake/characters/README.md) |
| Packaging and hosting | [Map installer](tools/get-city.sh), [deployment guide](docs/DEPLOY.md) |

Use the [architecture overview](ARCHITECTURE.md) to trace data between these components. The map uses metres east and south of the city origin for x and z. Elevation is y. Bake scripts that use north-positive coordinates reverse the sign of z.

## Check a change

1. Reproduce the behaviour with a local URL. Add a focused test in [engine tests](tests) or [Leuven tests](cities/leuven/tests). Keep provider calls out of automated tests.
2. Run the relevant test first. For example, `npm test -- tests/presence.test.ts` checks multiplayer and chat. Run `npm run typecheck`, `npm test` and `npm run build` before submitting a change.
3. For visual or interaction changes, run the matching [browser check](docs/STREET_VIEW.md). Try keyboard and touch, check the lowest resolution, and verify that existing location links and saves still work.
4. Keep screenshots, recordings, local reports and test databases under `shots/`. Include concise reproduction steps in a pull request. Merging into `main` deploys the game.

## Rebuild the city

The release archive is sufficient for ordinary game development. A source rebuild downloads large datasets, creates a Python environment using [uv](https://docs.astral.sh/uv/) and regenerates some tracked assets. Start with a clean checkout and review the resulting diff. To keep the installed release intact, write the map to another directory.

```sh
export TILES_DIR="$PWD/.geo/rebuilt"
npm run bake
.geo/venv-world/bin/python cities/leuven/tests/test_roof_profiles.py
npm test
npm run build
```

Keep `TILES_DIR` exported when starting the server for that build. Unset it to use the usual map again. New upstream data can change geometry, schedules and coverage. See [source selection and overlay generation](cities/leuven/SOURCES.md), [terrain checks](cities/leuven/TERRAIN.md) and [timetable refresh](cities/leuven/TRANSIT.md#checking-a-timetable-refresh).

## Package a map

Run `sh tools/pack-city.sh` with Python 3 installed to archive the selected tiles in `release/`. The command prints the SHA-256 digest and leaves the published release configuration unchanged. Package a clean tile directory because all its non-hidden files are included.

For a new base release, update `cities/leuven/tiles.env`, the workflow downloads and the install instructions together. Only use an overlay built for that base. When repacking identical files with different archive metadata, update both `CITY_SHA256` and `CITY_OVERLAY_BASE`. For changes to map contents, regenerate and verify the overlay and navigation checksums as described in [the source recipe](cities/leuven/SOURCES.md#market-shopfronts). Test an installation in a separate `TILES_DIR` before publishing.

## Change scenery or artwork

Keep the editable generator and the updated asset together. Record source links, dates, reuse terms and any estimated dimensions. Use [the model recipes](cities/leuven/ROAM.md#data-and-rebuilding) and [cyclist guide](docs/CYCLISTS.md) for Blender exports. Check the model at street level from both approaches and from the map. Verify entrances, collision boundaries, ground contact and nearby transit.

The [Explore artwork](cities/leuven/bake/explore) supplies the menu thumbnails. Keep the keys in [discover.ts](web/src/game/discover.ts) aligned with the JPEG filenames. With ImageMagick installed, run `node --import tsx cities/leuven/bake/explore.mjs` to regenerate the atlas.

## Live feeds and local data

Configure optional provider keys in `.env`. Use `npm run probe -- '^weather-now$' 5` for a deliberate live request. With the server running, `npm run registry` creates a local report from the registry and latest measurements. Keep credentials, downloaded source caches, SQLite data and reports outside commits.
