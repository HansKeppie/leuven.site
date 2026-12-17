# Leuven

[Explore Leuven](https://leuven.site) from the rooftops or walk its streets with friends. The browser renders a 3D city from open map data, Flemish elevation surveys and hand-built landmarks. Weather and departure boards use live feeds. Pedestrians, traffic and activities run in the simulation.

Drag to pan, right-drag to rotate and scroll to zoom. Double-click or double-tap the map to start walking, or [start at Grote Markt](https://leuven.site/?roam=40.459,83.932,1.39452).

| Action | Default controls |
| --- | --- |
| Move, run, jump | WASD, Shift, Space |
| Look around or change camera | Drag or arrow keys, V |
| Explore activities and places | M |
| Interact | E, F or Z as shown nearby |
| Ride a bicycle or longboard | C or B |
| Save a postcard | P |
| Chat, leave chat | Enter, Esc |
| Return to the aerial map | Map or Esc |

Multiplayer is enabled by default. Other players see your character’s in-game position, movement and jacket colour. Chat goes to everyone in free roam. Turn off **Settings → Multiplayer** to play solo. The game does not request your device’s location.

## Run locally

Use Node.js 22.12 or newer, npm and a browser with WebGL 2. Run these commands from the repository root.

```sh
npm ci
cp -n .env.example .env
sh tools/get-city.sh
npm run dev
```

Open [localhost:5173](http://localhost:5173). The API runs on port 8787. The installer verifies the [map archive and overlay](cities/leuven/tiles.env) and replaces the local tiles under `web/public/city`. Keep local edits to a custom bake elsewhere.

The installer uses GitHub CLI when authenticated and falls back to a direct download when the CLI is unavailable. For a restricted release, authenticate with GitHub CLI before installation. To fetch and install the archive explicitly, run the following.

```sh
mkdir -p release
gh release download leuven-demo-v1 --repo bart6114/leuven.site --pattern leuven-city.tar --dir release --clobber
sh tools/get-city.sh release/leuven-city.tar
npm run dev
```

For a production build, stop the dev server, run `npm run build` and then `npm start`. Open [localhost:8787](http://localhost:8787). Set `DISABLE_ADAPTERS=.` to work without polling live providers.

## Rebuild and verify

```sh
npm run typecheck
npm test
npm run build
```

Install the map before running the full suite. For browser tests, build first and follow the [walkthroughs](docs/STREET_VIEW.md). To regenerate the map from source, install [uv](https://docs.astral.sh/uv/) and follow the [bake instructions](DEVELOPMENT.md#rebuild-the-city).

- [Development guide](DEVELOPMENT.md) covers the project layout, tests and asset workflow.
- [Architecture](ARCHITECTURE.md) explains the renderer, live feeds and server.
- [Street simulation](cities/leuven/LIVING_CITY.md) and [free-roam assets](cities/leuven/ROAM.md) cover movement, scenery and model generation.
- [Data sources](DATA_SOURCES.md) links to the surveys, live feeds and transit snapshots.

## Cloudflare deployment

A push to `main` triggers the [production workflow](.github/workflows/deploy.yml) for [leuven.site](https://leuven.site). It installs the verified city, runs the test suite, deploys the container and checks the deployed build in a browser. See the [deployment guide](docs/DEPLOY.md) for configuration, verification and self-hosting.

## Credits and licensing

Leuven is based on Philip Anderson’s [Living Boston](https://github.com/RealMithrandir/living-boston/tree/6fc969f0311c2255ae47eb99ddd7a726f25cdbc4), part of [Living World](https://world.pja.fyi). The code uses the [MIT licence](LICENSE). See [data licences](DATA_LICENSES.md) and [artwork and sound credits](cities/leuven/static/game/LICENSES.md) for the separate terms that apply to map data, provider feeds and assets.
