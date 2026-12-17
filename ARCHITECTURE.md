# Architecture

```
 public sources ──► adapters ──► store ──► SSE (1 Hz deltas) ──► browser
                       │           ├──► intelligence rules ──► observations
                       │           └──► SQLite: frames, events, env, health
 OSM · Overture · Flemish surveys ──► bake ──► map tiles ──► browser
 OSM · GTFS · Blender ──────────► free-roam assets ────► browser
```

## Leuven

[The city configuration](cities/leuven/city.json) defines the map bounds, local coordinate frame, Brussels time zone and saved views. Vite embeds it in the browser build. The server reads the same file. Every build and test targets Leuven.

The [presence server](server/src/game/presence.ts) handles multiplayer movement and chat over WebSockets. The live feed stream and its SQLite history operate separately from player sessions. See [free roam](cities/leuven/ROAM.md#multiplayer) for the controls and session behaviour.

## Map and street data

The [map recipe](cities/leuven/bake.sh) combines OpenStreetMap and Overture with Digitaal Vlaanderen surveys. See the [map sources](cities/leuven/SOURCES.md) for attribution and regeneration. The [release installation](README.md#run-locally) verifies the archive and overlay.

[Free roam](cities/leuven/ROAM.md) runs in the browser. The walking grid has 1.5 m cells, separate finer clearance data in the centre and explicit furniture footprints. The game loads detailed geometry around the current location. Walking, the board and both tower activities share a camera and movement state. Bus routes follow clipped GTFS shapes and pedestrians, bicycles and cars move on OSM paths. The server supplies [train estimates](cities/leuven/TRANSIT.md) and the existing aerial feeds.

## Renderer (`web/src/engine`)

- **tiles**: distance-based LOD. Far 4 km tiles stay until near tiles have loaded; a per-tile 16-bit mask discards covered cells
  (integer bit tests, since floating-point powers of two are not exact on every GPU). All far terrain and skyline is fetched in the background after the first
  view, so no flight outruns the ground. Mid and far building tiles carry the real, vertex-clustered form of every tower, so the
  skyline never collapses to boxes. LRU eviction under a byte budget.
- **ground**: one shader for all surfaces. Overlays use painter's order with no depth writes. Lane markings, a hierarchy of street
  light (arterials bright, side streets dim, park paths dark) and representative cars are procedural.
- Building geometry follows the baked footprints and elevations. Windows and light patterns are procedural.
- **water**: drawn after the land, so hidden water costs nothing. The city is rendered a second time, mirrored about the waterline
  at half resolution on alternate frames, and the water reflects it: once as a wave-broken mirror, and again as long columns that
  only true light sources throw toward the viewer. No shader features that depend on `flat` interpolation: Direct3D emulates them
  with geometry shaders.
- **sky**: solar and lunar ephemeris drive light; observed cloud, visibility, precipitation, snow depth, wind and tide bend it.
  City lights come up through sunset.
- **post**: HDR scene → AO → bloom → grade (AgX) at an internal resolution, then a contrast-adaptive sharpening pass resamples to
  the display's full resolution. The canvas always matches the display; a pixel budget per tier decides the internal size.
- **device**: all resolution settings use the same draw distance, asset budget and scene density. Pixel count, antialiasing and shadow texture resolution vary. The frame loop sheds internal resolution in small steps before
  it ever drops a tier, and climbs back after a calm spell. Software rendering, missing WebGL 2 and repeated context loss get a film.
- The shadow map is fixed in the world and redrawn only when the view, the sun or the loaded city changes.

## Live client (`web/src/live`)

- **fleet**: each fix is projected onto its route; the displayed position chases the latest fix over one reporting interval, so motion is
  smooth and lags by about that much. Aircraft and vessels dead-reckon from reported velocity for at most 25 s.
  Nothing is extrapolated along a route beyond the last report. Underground trains are drawn translucent.
- **world**: glyphs with zoom thresholds and screen-space de-collision; venue light when an event is on.
- **Exaggeration:** models grow as you zoom out so they stay legible. Aircraft altitude is compressed above 250 m.

## Server (`server/src`)

- **Adapter** = `{ id, intervalMs, poll | stream }`, discovered from the file system. It gets a context, never the store.
- **Runner** schedules with jitter, backs off exponentially from at most a minute, honours `Retry-After`, uses conditional requests,
  tracks latency and newest observation, and marks quiet sources stale. A failing adapter cannot affect another.
- Sources slower than five minutes keep their last good result in SQLite, so a restart neither blanks the city nor re-polls everyone.
- **Streams**: each delta is deflated once with a full flush and the same bytes go to every viewer, so cost barely grows with the audience.
- **Guard**: per-visitor token buckets (IPv6 by /64), stream caps, a small gate around history and image work, body caches, header and
  request timeouts. History is served in aligned five-minute blocks that a CDN can cache. A watchdog thread restarts a stalled process.
- **Store** holds the normalized entity, event, env and observation maps, a grid spatial index, and coalesced per-field patches.
- **History**: a gzipped frame of every moving thing each 15 s (about 100 MB a day), events, env, observations. Limits in `.env`.
- **Intelligence** (`intel/engine.ts`, shared observation rules): rules run every 20 s and emit short sentences marked *observed*, *correlation* or *inferred*, with
  evidence ids. Baselines are running means kept in SQLite. No LLM is involved.
- **On demand**: departures for one station and camera or radar images are fetched through a shared cache. The image relay serves only
  URLs that live data currently references.

## What is not observed

Aerial traffic, window lighting, foliage and street props are simulated. The street train display estimates positions from published service times and fresh delay updates.

## Failure behaviour

Provider down: last good data stays, marked stale, then expires. Server down: the city keeps rendering, the status line says so, and the client reconnects
with backoff to a fresh snapshot. Slow client: dropped and resynchronized. SQLite unavailable: live view continues without history.
