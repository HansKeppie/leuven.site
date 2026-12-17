# Leuven departures

Select a bus stop or train platform in the Stations layer to see the next predicted departures. A marker sits at the operator’s published stop coordinates. The board keeps up to nine departures within the next hour and shows the line and destination where the static trip matches. Skipped stops, cancelled trips, missing departure times and updates older than five minutes are excluded.

The server polls each operator once a minute through the Belgian Mobility Open Data Portal. Operator trip updates carry departure estimates and a source timestamp. The local timetable supplies stop coordinates, platform labels, route numbers and destinations. NMBS-SNCB sometimes assigns the same coordinates to adjacent platforms. The app preserves the separate platform boards.

## Sources and reuse

Source: De Lijn – Open Data – 2026-12-08. Source: NMBS-SNCB – Open Data – 2026-12-08. The project filtered the static archives to the city bounds and joined them with trip updates. The [current timetable sample](tests/fixtures/timetable-current.txt) records both bundled versions. The server attaches the live dataset date to each station record. [Belgian Mobility data catalog](https://data.belgianmobility.io/en/data.html) · [Portal terms](https://data.belgianmobility.io/en/terms.html) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Rebuild and verify

The city bake downloads the two daily static archives listed in `bake.json` into `.geo/leuven/misc/`. After downloading updated archives, regenerate the stop lookup and both schedules together, then restart the server. Pass the De Lijn archive first and the NMBS-SNCB archive second.

```sh
python3 cities/leuven/bake/transit.py .geo/leuven/misc/gtfs_0.zip .geo/leuven/misc/gtfs_1.zip
python3 cities/leuven/bake/timetable.py .geo/leuven/misc/gtfs_0.zip .geo/leuven/misc/gtfs_1.zip
CITY=leuven npm run probe -- '^transit-(delijn|nmbssncb)$' 30
CITY=leuven npx vitest run cities/leuven/tests/transit.test.ts
```

## Street vehicles

[Free roam](ROAM.md) runs a simulated bus fleet on selected De Lijn shapes from GTFS version `20261207_20270215_003000`. The shape, route number, destination and stops come from that snapshot. Vehicles start at staggered positions and dwell for seven simulated seconds. The station tour joins line 1 near the exit to Martelarenplein. These movements are independent of live departure boards.

Train positions use the local service day in Europe/Brussels. NMBS-SNCB has no shapes in this snapshot. Nine OSM tracks ordered west to east represent the numbered platforms. The inferred direction, 75-second rail approaches, consist lengths, and station dwell are visual estimates. Adjacent platforms may share a published point. The station building mesh can obscure the platforms. Try the northern approach from IJzerenwegstraat.

The API at `/api/street-transit` shares a ten-second response across players. It includes rail vehicle movements and up to ten upcoming departures across all Leuven platforms. The board in the station hall shows the next four available departures in Brussels time. **Verwacht** marks estimates. The footer shows the most recent NMBS-SNCB update among the estimates on screen.

The game checks for new data every 20 seconds. If a request fails, stalls for 12 seconds or omits the station board, the hall switches to the published times it still has. An individual estimate also expires five minutes after the operator's observation. **Gepland** marks scheduled times, and **Geen livegegevens** appears alongside the timetable source when there are no current estimates on screen. Departed trains drop off the board. A successful response with no departures clears the list. Estimates return automatically on a later update. The simulated ride on platform 1 remains available throughout.

Board and movement calculations use the same service calendar, holiday exceptions, cancellations and skipped stops. When two published calls have identical minute-rounded times, the interpolation starts earlier to allow travel between them. The board retains published times. The schedule follows real time even during a lighting preview.

Source: De Lijn – Open Data – 2026-12-12, version `20261211_20270219_003000`. Source: NMBS-SNCB – Open Data – 2026-12-12, version `2026-12-11`. Rail geometry © OpenStreetMap contributors, ODbL. See [sources](SOURCES.md) and [the operator portal](https://data.belgianmobility.io/en/data.html).

Run `sh cities/leuven/bake/refresh-transit.sh` to download both daily archives and refresh all three compressed data files. The Leuven bake also rebuilds them. The optional third input to `timetable.py` is the roads extract described in [Living City](LIVING_CITY.md) and rebuilds the track assignments. Review turnout choices when updating geometry.

## Checking a timetable refresh

[Timetable behaviour tests](tests/timetable.test.ts) use [six synthetic trips](tests/fixtures/timetable.ts). They exercise the service calendar, a 25:00 bus, train approaches, platform boards, delays, cancellations, skipped stops and expiry. The dates and times in these tests stay fixed when the operator files change.

The [snapshot test](tests/timetableSnapshot.test.ts) reads the three compressed files and compares the published calls against [a small text sample](tests/fixtures/timetable-current.txt). The first line selects the service day. Between 08:00 inclusive and 08:30 exclusive it covers buses at Leuven J.Stasstraat and trains at every Leuven platform. Each row gives departure, arrival, stop ID, stop name and platform, line, destination and pickup code. The comparison preserves duplicate calls and ignores changes to trip IDs and file order. It also checks that the station board, individual platforms and train movements agree.

Choose a service day covered by both feeds. The [report](bake/timetable-calls.ts) runs offline and writes to standard output. Review the differences before replacing the sample.

```sh
mkdir -p shots
node --import tsx cities/leuven/bake/timetable-calls.ts 20261214 > shots/timetable-next.txt
diff -u cities/leuven/tests/fixtures/timetable-current.txt shots/timetable-next.txt
```

Once reviewed, copy the new sample and run both checks.

```sh
cp shots/timetable-next.txt cities/leuven/tests/fixtures/timetable-current.txt
npm test -- cities/leuven/tests/timetable.test.ts cities/leuven/tests/timetableSnapshot.test.ts
```

For a full-day comparison, append `--full` after the date and save a report before and after the refresh. Compare those files with `diff -u`. The report includes all stops retained by the local timetable bake, including calls after midnight. It omits the virtual rail approach points. The simulated rides in [buses.json](static/game/buses.json) have a separate [route bake](bake/bus_routes.py).
