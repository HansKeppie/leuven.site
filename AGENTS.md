# Working on Leuven

Start with [DEVELOPMENT.md](DEVELOPMENT.md) for the code layout, checks and asset workflows. Follow [Run locally](README.md#run-locally) for setup. Run commands from the repository root.

## Making changes

- Use the same map release for the browser, server and tests. If the tiles are missing, run `sh tools/get-city.sh`. This replaces the installed city, so keep custom bakes in a separate `TILES_DIR`.
- Keep shared movement and geometry in `shared/`. Check both the browser and server when changing those rules.
- When changing generated scenery, update the generator and asset together. Record sources and reuse terms in the [city source guide](cities/leuven/SOURCES.md).

## Verification

- Run the focused test first. For code changes, run `npm run typecheck`, `npm test` and `npm run build`. Keep automated tests independent of live providers.
- For gameplay or visual changes, follow the [browser checks](docs/STREET_VIEW.md) against a local build. Try keyboard and touch, and verify existing saved progress and location links.
- For documentation changes, check local links and verify commands against the current scripts.

## Before committing

Keep credentials, personal task lists, downloaded datasets and local databases out of Git. Put screenshots, recordings and test output in `shots/`. Review the staged diff carefully. Pushing to `main` [deploys the game](docs/DEPLOY.md) to leuven.site.
