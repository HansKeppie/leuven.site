# Browser checks

Use the [release map](../README.md#run-locally), npm dependencies and desktop Chrome with WebGL 2. Run the commands from the repository root. Start a production server on loopback with live feeds disabled and a disposable database.

```sh
npm run build
mkdir -p shots/local
HOST=127.0.0.1 PORT=8787 DISABLE_ADAPTERS=. DATA_DIR=shots/local npm start
```

## Check street shaders

Before a longer walk, [check the built programs](../cities/leuven/bake/verify-street-shaders.mjs) in a second terminal. The test visits Taste on Naamsestraat in clear weather, starts a shower and waits for the first visible rain. It checks every shader and link requested during that visit, including background preparation. A failure reports the weather, shader, stage and compiler output. If the driver supplies a line number, the report includes that line from the expanded shader.

```sh
node cities/leuven/bake/verify-street-shaders.mjs http://127.0.0.1:8787 shots/street-shaders
```

On success, inspect the cumulative counts in `shots/street-shaders/programs.json`. Counts depend on which assets finish loading first. The test browser waits for compiler results, so use a separate run for frame timing.

To check the failure path, run the command below on loopback. Expect a nonzero exit, `rain · Street rain · vertex`, and the line containing the second declaration of `duplicateDrop`. The test changes the vertex source in that browser only.

```sh
node cities/leuven/bake/verify-street-shaders.mjs http://127.0.0.1:8787 shots/broken-rain --broken-rain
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

The [touch check](../tools/check-touch.sh) runs the street shader check first, then covers [phone buttons and gestures](../cities/leuven/bake/verify-phone-buttons.mjs), walking, two organ keys held together, and glider lift and release. Run the phone check alone with `node cities/leuven/bake/verify-phone-buttons.mjs http://127.0.0.1:8787`. It connects to local chat, leaves a draft unsent and deliberately restores pinch zoom in its last step. A reported zoom above 1.05 in that negative control is expected. Set `LEUVEN_VULKAN=1` on a Linux host with a working Vulkan driver to exercise hardware WebGL. It deliberately drops release events in its final negative test. The map check pairs an earlier version descriptor with the current navigation assets, verifies rejection before listening, then walks in the matching city. The rollback check switches a single browser between two builds. It checks cached assets, station visits, shop stamps and postcards in both directions. Inspect `shots/rollback/result.json` for the hashes and saved state.

## Trace a slow turn

Open [the station approach](http://127.0.0.1:8787/?turnTrace&roam=966.16,-152.60,-1.151&camera=third&pitch=-0.16&light=day&torch=off) in the local build. Use the arrow keys to turn and reverse twice. Repeat while driving with E and W. In Chrome DevTools run `copy(JSON.stringify(window.turnTrace.snapshot()))` after each run and save the clipboard under `shots/`. Reload without `turnTrace` to disable recording. The last 50,000 samples stay in memory. The trace stores event types and timing only for input.

Each sample covers `start` through `start + ms` in milliseconds on the page performance clock. Sort by start time when comparing threads. For a long `interval` between animation callbacks, inspect the `frame` starting at its left edge and overlapping input events. Input duration measures time to the capture listener. Match tiles by `tile` across the request queue, worker dispatch, fetch including body read, decode including geometry preparation, delivery to the main thread, ready queue and scene build. Each object's `firstDraw` measures CPU submission between Three.js render hooks. GPU completion and work before those hooks are outside that measurement. Worker and queue times can overlap frames and each other.

Record the machine, RAM, browser version, viewport, display refresh rate and quality alongside each capture. Follow the [turn comparison protocol](../TODO.md#smooth-turns-on-everyday-desktops) for cache resets and repetitions.

### Station baseline in Linux Chrome

On 19 December 2026 the local production build of `caf7392` ran on a MacBookPro11,4 with an i7-4770HQ, 15.5 GiB RAM and Intel Iris Pro P5200 via ANGLE Vulkan. Headless Chrome 159.0.8154.58 used a 640 × 420 viewport, DPR 1 and Mini quality. Idle animation callbacks ran at 60 Hz. Each of five fresh browser contexts per mode loaded the station link above twice, first cold and then warm. The stationary test held left, right and left arrow for 18 animation callbacks each. The driving test entered the station car with E, held W and steered A, D, A for the same counts. Input timing followed real frames, so distances varied. These are station corner samples, not a replay of the entire avenue. The last two pairs overlapped some phone testing.

| Mode | Cache | Intervals | Median ms | p95 ms | p99 ms | Worst ms | >33 ms | >50 ms | >100 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | Cold | 265 | 66.1 | 124.3 | 196.2 | 249.7 | 256 | 245 | 26 |
| Stationary | Warm | 265 | 66.6 | 93.3 | 181.4 | 390.1 | 251 | 235 | 11 |
| Driving | Cold | 265 | 70.2 | 199.2 | 229.5 | 246.4 | 246 | 220 | 46 |
| Driving | Warm | 265 | 71.2 | 191.7 | 243.5 | 255.1 | 244 | 226 | 36 |

The largest measured delay was the 389.2 ms synchronous frame in `shots/perf01/still-4-warm.json`. Its only tile build took 3 ms. In `drive-3-warm.json`, 248 ms of the worst 255.1 ms driving interval elapsed inside the frame without a build over 1 ms. The trace cannot separate game logic from GPU waits inside that call. Profile those separately before attributing the freezes to tile loading. Tile work did exceed budget elsewhere, including 72 ms building `m0_-1` during loading. Ground and detailed building tiles at the sampled positions were ready across all 1,080 samples. Synthetic keyboard dispatch measures handler timing only.

### Station turns after moving roof work

The twenty PERF02 captures in `shots/perf02/` repeated the [station baseline](#station-baseline-in-linux-chrome) on the same host, build settings and map. The runs finished before the test suite started. Including loading, medium building builds exceeding 2 ms fell from 61/180 to 2/180, with the maximum falling from 86.9 to 2.2 ms. The worker now edits coarse geometry before its one block sort. Ground builds took a median 4.5 ms, down from 7.05 ms. Decorative paving ran in 100 separate passes, at most one per frame. The slowest still took 16.7 ms. The queue checks the budget between jobs and cannot interrupt a running job.

| Mode | Cache | Intervals | Median ms | p95 ms | p99 ms | Worst ms | >33 ms | >50 ms | >100 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | Cold | 265 | 65.5 | 93.1 | 189.3 | 196.0 | 249 | 236 | 10 |
| Stationary | Warm | 265 | 66.0 | 93.1 | 184.1 | 196.2 | 250 | 230 | 10 |
| Driving | Cold | 265 | 70.8 | 175.7 | 246.8 | 252.8 | 247 | 229 | 23 |
| Driving | Warm | 265 | 70.8 | 204.4 | 260.0 | 281.6 | 243 | 217 | 30 |

All 1,080 position samples had ground and detailed buildings ready. The [queue test](../tests/tileBuildQueue.test.ts) checks that new ground jobs take precedence over outstanding decoration. The phone check also exercised movement and cancellation. The 100 ms stall count fell, but warm driving p95 and both driving maxima rose. The frame-time goals remain open. Real-time inputs, concurrent activity in some baseline runs and the short route limit comparisons.

### Throttled turn comparison

Run `node cities/leuven/bake/profile-turn-loading.mjs http://127.0.0.1:8787 shots/turn-loading` against a fresh local production server. Set `LEUVEN_VULKAN=1` for the station baseline GPU. Each of five pairs uses a new browser context for each direction, delays tile requests by 350 ms, holds the arrow for 15 animation callbacks and waits for the first subsequent callback with zero city pending work. Times include the turn. Bytes sum tile response Content-Length headers from navigation until that callback. This is a conservative readiness proxy because pending work can include offscreen meshes. The JSON includes the initial byte count and per-frame queue sizes.

The first Linux Chrome run on 19 December compared four local variants against PERF02. All timings and byte counts below are medians. The same unchanged scheduler was measured again after the experiments.

| Variant | Left ms | Left bytes | Right ms | Right bytes |
| --- | ---: | ---: | ---: | ---: |
| PERF02 | 1,575 | 4,166,033 | 1,561 | 4,350,794 |
| Reserve two slots during side-street loading | 1,636 | 4,164,488 | 1,600 | 4,343,111 |
| Delay trees behind visible geometry | 1,700 | 4,458,293 | 1,578 | 4,350,794 |
| Allow four extra visible requests | 1,710 | 4,623,629 | 1,524 | 4,350,794 |
| Drop stale requests before dispatch | 1,710 | 4,613,347 | 1,900 | 4,353,612 |
| PERF02 repeat | 1,899 | 4,615,946 | 1,827 | 4,361,603 |

None consistently improved both directions. Keep the current scheduler. Frame-dependent steering and differences in how much was already loaded at first control limit this comparison. For the next trial, alternate builds, start from the same outstanding requests and use a fixed simulation step to reach the same heading.

### Close portrait uploads on the station turn

On 19 December 2026 three fresh driving traces in local Chrome recorded peak synchronous WebGL texture submissions of 122.7, 120.4 and 130 ms during the turn. No observed compile or link submission took 1 ms. The longest observed program query took 1 ms. No buffer upload reached the 0.25 ms logging threshold on those driving turns. A separate capture identified a 115 ms upload of a 1376 × 1472 portrait bitmap. These measurements include driver waits and do not measure asynchronous GPU completion. The experiment wrapped the browser's existing calls without issuing new status queries.

[Close portraits](../web/src/game/portraitMaps.ts) now use separate idle callbacks to upload colour and normal maps before swapping them together. The same near-camera condition starts decoding. Each callback requests a 100 ms timeout to avoid waiting indefinitely under load. Browsers without idle callbacks retain on-demand uploads. In three fresh driving trials the peak synchronous texture submissions were 12.5, 40.6 and 41.9 ms. [The close-view check](../cities/leuven/bake/verify-portrait-maps.mjs) confirmed the original images for all four shared skins and eight retired small bitmaps on both desktop and Mini.

The following separate twenty runs used the [same settings and turn sequence](#station-baseline-in-linux-chrome) as [PERF02](#station-turns-after-moving-roof-work). Raw files are in `shots/perf04b/`.

| Mode | Cache | Intervals | Median ms | p95 ms | p99 ms | Worst ms | >33 ms | >50 ms | >100 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | Cold | 265 | 67.5 | 98.9 | 131.0 | 233.4 | 254 | 244 | 11 |
| Stationary | Warm | 265 | 66.5 | 94.9 | 211.8 | 221.8 | 248 | 231 | 12 |
| Driving | Cold | 265 | 73.1 | 117.8 | 224.2 | 259.1 | 253 | 239 | 28 |
| Driving | Warm | 265 | 75.0 | 125.9 | 220.6 | 260.7 | 254 | 243 | 34 |

Driving p95 improved in both cache states while stalls over 100 ms rose from 53 to 62 across the ten drives. Every position sample had local ground and detailed buildings. Median navigation to first stationary turn changed from 3,898 to 4,027 ms cold and 3,731 to 3,684 ms warm. This proxy includes browser automation time. A separate first-input measurement is needed to establish whether first control changed.

### Reversing around the station

Run `node cities/leuven/bake/profile-tile-laps.mjs http://127.0.0.1:8787 shots/tile-laps` against the local production server. Set `LEUVEN_VULKAN=1` for the same Linux GPU. A camera circles a 128 × 104 m ellipse crossing the station tile boundary ten times, reversing every 120 frames. The player and simulation stay still to isolate tile demand. The lens can cross buildings. Use this check for cache behaviour only.

The 19 December 2026 run on the station baseline host made 42 new render tile requests during the first lap and none thereafter. No eviction, repeat request or repeat build occurred. The recorder saw 209 buffer submissions backed by newly built tile arrays in lap one and none in later laps. It excludes previously resident buffers and generated meshes. City statistics stayed at 80 tiles and 49 MB after each lap. Near tiles accounted for 44,654,989 bytes against the active 480,000,000 byte cap. Renderer geometry counts rose from 1,857 to 1,941 on lap two, then stayed constant. These counters do not measure total GPU or process memory.

The longest interval in the first five frames after each reversal ranged from 61.3 to 80.6 ms. Whole-lap p95 ranged from 97.0 to 118.1 ms after lap one. Reversals had no extra tile work but the renderer still missed 60 Hz. Keep the existing eviction policy on this evidence. Retest on a longer route if its working set approaches the cap.

### Replay the station turn

With the production server on loopback and adapters disabled, run the [station replay](../cities/leuven/bake/replay-station.mjs). Set `LEUVEN_VULKAN=1` for the Linux reference GPU. Keep these timing trials out of shared CI.

```sh
node cities/leuven/bake/replay-station.mjs http://127.0.0.1:8787 shots/replay
node cities/leuven/bake/replay-station.mjs http://127.0.0.1:8787 shots/injected --inject
```

The normal run opens five fresh contexts for each mode and reloads each for a warm trial. It uses Mini at 640 × 420 and advances the game by 1/15 second per real animation callback. Three consecutive 18-step inputs turn left, right and left. The driver also holds W. Browser scheduling and traffic can still vary. Each raw JSON contains the position, readiness, frame interval and tile trace. Use the rows for intervals because manual stepping bypasses the engine loop's normal frame samples. The per-turn `report.json` includes the corresponding pooled PERF01 p95 for context. In an 18-sample turn the nearest-rank p95 equals the maximum.

The negative control adds 150 ms of main-thread work at step nine of the middle turn. It verifies the delayed interval appears in the report. On 19 December the four delayed intervals ranged from 194.4 to 251.1 ms. The unmodified replay below had no missing local ground or building tiles in 1,080 samples. These fixed-step results are a new comparison point, since PERF01 used variable simulation steps.

| Mode | Cache | Intervals | Median ms | p95 ms | p99 ms | Worst ms | >33 ms | >50 ms | >100 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | Cold | 270 | 66.9 | 118.8 | 150.8 | 165.5 | 261 | 250 | 23 |
| Stationary | Warm | 270 | 66.5 | 96.4 | 149.5 | 155.8 | 263 | 251 | 11 |
| Driving | Cold | 270 | 72.6 | 134.9 | 227.4 | 260.3 | 260 | 246 | 21 |
| Driving | Warm | 270 | 73.1 | 120.7 | 234.8 | 246.1 | 258 | 246 | 20 |

### Paired first-control check

After PERF06, the same browser alternated the previous and staged portrait builds for five trials per mode, each with a fresh context and a warm reload. Each run pressed W for one animation callback immediately after the Free roam indicator appeared, measured the torch position change, then used the [fixed replay](#replay-the-station-turn). All 40 runs moved on the first input. The median time from navigation to measured movement fell from 5,449 to 5,382 ms cold and from 4,984 to 4,982 ms warm. The latter difference is negligible. Raw captures are in `shots/pair04/`.

| Mode | Cache | Version | Median ms | p95 ms | p99 ms | Worst ms | >33 ms | >50 ms | >100 ms |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | Cold | Previous | 66.3 | 107.0 | 190.0 | 213.3 | 260 | 247 | 15 |
| Stationary | Cold | Staged | 66.8 | 84.2 | 159.5 | 181.2 | 264 | 250 | 7 |
| Stationary | Warm | Previous | 67.0 | 97.9 | 190.9 | 195.9 | 259 | 247 | 11 |
| Stationary | Warm | Staged | 67.2 | 91.6 | 184.2 | 204.1 | 261 | 252 | 11 |
| Driving | Cold | Previous | 72.4 | 178.5 | 228.2 | 234.8 | 255 | 239 | 25 |
| Driving | Cold | Staged | 72.8 | 125.1 | 224.1 | 253.6 | 259 | 248 | 23 |
| Driving | Warm | Previous | 72.2 | 183.8 | 224.3 | 231.6 | 254 | 231 | 23 |
| Driving | Warm | Staged | 74.3 | 121.6 | 217.1 | 256.5 | 260 | 250 | 24 |

Each row covers 270 intervals. Across modes the first cold turn had 22 intervals over 100 ms versus 30 previously. Warm first turns went from 24 to 28. Overall p95 improved in all four comparisons but median frame times rose slightly and worst driving intervals increased. The change addresses a cold texture stall. Further work is needed to meet the overall frame targets.

### Controlled tile demand

Repeat the [throttled comparison](#throttled-turn-comparison) with `node cities/leuven/bake/profile-turn-loading.mjs http://127.0.0.1:8787 shots/controlled --controlled`. This isolates the scheduler in a disposable browser page. Wait for the initial requests to settle, pause play, empty the tile lookup and rotate the real station lens by six degrees for each of 15 callbacks. The script compares the initial tile keys across trials. It measures time to zero pending work and tile response bytes, excluding initial page load. The [real street replay](#replay-the-station-turn) checks rendering and input separately.

Five paired trials per direction on the same host alternated the previous and candidate builds with 350 ms of added request latency. The candidate ranks completed work by the latest view, lets visible geometry use up to 14 network slots and keeps vegetation and side streets at ten. Workers, queue time limits and aerial streaming are unchanged. Identical initial demand made a difference to the earlier variable-heading experiment.

| View | Previous median ms | New median ms | Previous bytes | New bytes |
| --- | ---: | ---: | ---: | ---: |
| Left | 2,698 | 2,212 | 3,632,473 | 3,665,585 |
| Right | 2,222 | 1,955 | 2,911,422 | 2,822,172 |

A repeat of the fixed station replay on the candidate had no missing ground or building tiles at the sampled positions. Compare with [the preceding build](#replay-the-station-turn). Warm p95 increased in both modes. The measured gain is in filling a view under delayed loading.

| Mode | Cache | Intervals | Median ms | p95 ms | p99 ms | Worst ms | >33 ms | >50 ms | >100 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Stationary | Cold | 270 | 65.5 | 112.0 | 170.0 | 186.0 | 263 | 254 | 18 |
| Stationary | Warm | 270 | 66.3 | 101.5 | 154.6 | 212.5 | 261 | 250 | 14 |
| Driving | Cold | 270 | 73.3 | 128.5 | 236.7 | 243.6 | 258 | 244 | 20 |
| Driving | Warm | 270 | 71.9 | 130.9 | 233.9 | 242.3 | 259 | 242 | 20 |
