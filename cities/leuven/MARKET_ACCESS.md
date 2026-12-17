# Through traffic at Oude Markt and Diestsestraat

This audit covers generated street traffic in the Leuven game. The rider's controls, free roam and scheduled bus routes are unchanged. The source is the [7 December 2026 Belgium extract](SOURCES.md) © OpenStreetMap contributors, ODbL 1.0. It describes the local game snapshot. Signs and current real-world rules may differ.

## Coverage

The [survey](bake/market_access.py) takes the 15 named highway ways and all 47 additional ways sharing an OSM node with them. It includes pedestrian areas, private drives, steps, short links and cycleways. It checks both carriageways of the ring junction as well. This adds 21 ways. A crossing at a different level with no shared node does not count as a junction.

The [fixture](tests/market-access.json) keeps the source tags, way IDs, vertices in local metres and corresponding generated route IDs. A null route means that the bake omits the way as a centre line. The [checks](tests/marketAccess.test.ts) cover 768 directly connected source segments plus 40 more on the ring. They check why a way was omitted, or project each segment midpoint onto a generated route and test both directions. The 27 routes use the same [permissions](../../web/src/game/marketTraffic.ts) for new arrivals and for turns onto a different road.

| Location | Generated traffic |
| --- | --- |
| Oude Markt | Pedestrians and cyclists can use the two central routes in both directions. Only walkers follow the outline behind the terraces. Ordinary cars stay out, including on the pedestrian approaches. |
| Diestsestraat and side streets | Four mapped pedestrian areas and the northern leg of Leopold Vanderkelenstraat restrict riding daily from 11:00 until 18:30. The street clock controls this interval. At 11:00 riders already present can finish their current trip. New riders cannot start, turn into a closed street or reverse onto it. |
| East of Jan-Pieter Minckelersstraat | The route combines ways 8055708, 319454045 and 125835527 whose compulsory travel directions oppose each other. No through cyclist can complete this merged route in either direction. Walkers continue throughout. |
| Margarethaplein | Way 3991635 permits scheduled buses and taxis but excludes ordinary motorcars. Buses retain their own paths. No generated taxis or private cars use the through route. |
| Ring at Diestsestraat | The two Diestsevest carriageways include sections tagged for a separate path or closed to walkers and cyclists. Through walkers and cyclists avoid both carriageways. The cycle track and two short Tiensevest approaches retain their mapped direction. Vital Decosterstraat retains its cycle contraflow. |

The game generates complete trips. If any part of a merged route is restricted, the whole trip is excluded during that interval. This also covers the short overlaps on Vaartstraat, Lepelstraat, Puttegang and Sint-Maartenstraat. A legal local trip on a shorter section may therefore be absent. Routes crossing the zone at a single point remain open.

## Service exceptions

Mapped delivery access between 06:00 and 11:00 and between 18:30 and 20:30 does not authorise ordinary through traffic. The generator creates no delivery-only journeys, private driveway entries or parking-aisle shortcuts. The same applies to public-service permissions on Oude Markt, Krakenstraat and Zeelstraat. The only active exception here is scheduled bus service on its own route through Margarethaplein.

## Repeat the audit

Run the following from the repository root with the local map extract and built game. The Python check reads the PBF and compares it with the fixture. Add `--write` only when intentionally refreshing the fixture after review.

```sh
.geo/venv-world/bin/python cities/leuven/bake/market_access.py .geo/leuven/osm/region.osm.pbf
npm test -- cities/leuven/tests/marketAccess.test.ts
node --import tsx cities/leuven/bake/verify-market-access.mjs http://127.0.0.1:8787 shots/market-access
```

The [built replay](bake/verify-market-access.mjs) observes route IDs for 100 frames in each of eight views. The western street had cyclists at 10:00 and none at noon. Central Diestsestraat had none at noon and riders again at 19:00. Oude Markt retained its cyclists at noon. Bikes used the separate ring path, and no ordinary cars started on the bus route. These samples cover arrivals. The route and segment tests also cover the permission checks at junctions.
