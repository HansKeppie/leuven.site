# Leuven street life

[Free roam](ROAM.md) uses the same terrain and city tiles as the aerial view. The camera loads street details and nearby actors as you walk. Changes in the scene reflect a simulated day. The game opens on a clear summer afternoon.

## Moving through the city

- The [street population](../../web/src/game/population.ts) samples mapped walking, cycling, pedestrian-zone and road segments around the player. It suppresses cars on pedestrian streets, uses the street collision grid, and limits nearby vehicles when the path is occupied.
- At [Martelarenplein](https://leuven.site/?roam=985,-160,-2.25), both turns between Bondgenotenlaan and southern Tiensevest follow separate curves. The north approach feeds southbound traffic. These movements use the game's road directions. Run `node cities/leuven/bake/verify-station-traffic.mjs https://leuven.site` to follow the same car through each movement.
- [Twenty walking paths](../../web/src/game/squareWalks.ts) cross Martelarenplein, Ladeuzeplein, Grote Markt, Oude Markt, Provincieplein and the entrance to Den Dreef. Pedestrians can step aside or wait when a [rider](../../web/src/game/cycling.ts) approaches. Ringing the bell gives them more warning.
- The [buses](../../web/src/game/buses.ts) use route and stop data from De Lijn. They slow down, stop to take passengers and resume their route. The [station trains](TRANSIT.md) use the local timetable with recent updates where available.
- [Street details](STREET_DETAILS.md), [market terraces](SOURCES.md#oude-markt-café-furniture) and [shopfronts](CENTRAL_STOREFRONTS.md) add furniture and painted signs. Walking surfaces account for walls, bridge decks, shrub planters, shelters and other solid fixtures.
- [Living sound](../../web/src/game/livingSound.ts) places bells, water, birds and café sound around the player. Local weather controls wet paving and footprints.

## Boundaries of the simulation

The nearby crowd is generated on demand, with a smaller population at night. People do not have persistent daily schedules. Cars and bicycles use local paths and simple yielding rules. They can pause or overlap at intersections. The street fleet runs on a simulated schedule. Station boards use operator timetables and live updates. Buildings outside the surveyed core rely more heavily on mapped outlines and procedural façades. See the [art references](ROAM.md#photo-studies) for examples.

### Regenerate the layout

Use the release map with its overlay, the Belgium extract from [Geofabrik](https://download.geofabrik.de/europe/belgium.html) and Python with osmium installed. The original layout used the 12 December download (SHA-256 `d40dd5778b0c3d771bcd0ffe36ea642fc47fd4a35c35b0cf5ac3b569496b3f17`). Roads and exclusion points © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). Generated furniture is fictional. See [map attribution](SOURCES.md).

```sh
python3 cities/leuven/bake/living_roads.py belgium-latest.osm.pbf web/public/city .geo/roads.json
CITY=leuven node --import tsx cities/leuven/bake/living.ts web/public/city .geo/roads.json
CITY=leuven npm test -- cities/leuven/tests/living.test.ts
```

Restart Vite and the server after changing the baked layout.
