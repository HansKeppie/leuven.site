# Browser checks

Use the [release map](../README.md#run-locally), npm dependencies and desktop Chrome with WebGL 2. Run the commands from the repository root. Start a production server on loopback with live feeds disabled and a disposable database.

```sh
npm run build
mkdir -p shots/local
HOST=127.0.0.1 PORT=8787 DISABLE_ADAPTERS=. DATA_DIR=shots/local npm start
```

## Check an interaction

In a second terminal, set the URL and run the relevant checks. The scripts use Playwright and write their captures to the specified directories. The chat tests create an isolated room. Keep multiplayer tests on the local server.

```sh
url=http://127.0.0.1:8787
node --import tsx cities/leuven/bake/verify-roam.mjs "$url" shots/roam
node --import tsx cities/leuven/bake/verify-cycling.mjs "$url" shots/cycling
node --import tsx cities/leuven/bake/verify-multiplayer.mjs "$url" shots/multiplayer
node --import tsx cities/leuven/bake/verify-chat.mjs "$url" shots/chat
node --import tsx cities/leuven/bake/verify-optional-data.mjs "$url" shots/optional
node --import tsx cities/leuven/bake/verify-screen-reader.mjs "$url" shots/speech
node --import tsx cities/leuven/bake/verify-street-cleanup.mjs "$url" shots/return
```

For a particular street or activity, find its [verification script](../cities/leuven/bake) and check its arguments before running it. Some scripts take a port, a filter or a quality setting instead of a URL. For example, to find the station walks, run `ls cities/leuven/bake/verify-*station*.mjs`.

When changing a model, inspect the approach at walking height and from the map. Check that the player can use nearby doors and stops. Repeat the walk on a narrow screen and at minimum resolution. Keep the camera and lighting consistent when comparing builds.

## Links and performance

- `node --import tsx cities/leuven/bake/verify-saved-links.mjs 8787 shots/saved-links.md` replays the [original destinations](../cities/leuven/bake/saved-street-links.json), then checks new or changed entries in Explore. Inspect the relocation distances and available actions.
- `node --import tsx cities/leuven/bake/verify-first-step.mjs http://127.0.0.1:8787 shots/first-step 5` measures startup and the first walk. Compare repeated runs with the same renderer, viewport and resolution.
- See [aerial views](AERIAL_VIEW.md), [rider geometry](CYCLISTS.md), [terrain and bus clearance](../cities/leuven/TERRAIN.md) and [street placement](../cities/leuven/STREET_DETAILS.md) for focused checks.

## Checks that start their own server

Run one at a time with the release tiles installed. The touch check needs the production build. The rollback test also needs full Git history and tests committed code.

```sh
sh tools/check-touch.sh
node --import tsx cities/leuven/bake/verify-navigation-release.mjs 8797
node --import tsx cities/leuven/bake/verify-rollback.mjs 8798 shots/rollback
```

The touch check covers walking, two organ keys held together, and glider lift and release. It deliberately drops release events in its final negative test. The map check pairs an earlier version descriptor with the current navigation assets, verifies rejection before listening, then walks in the matching city. The rollback check switches a single browser between two builds. It checks cached assets, station visits, shop stamps and postcards in both directions. Inspect `shots/rollback/result.json` for the hashes and saved state.
