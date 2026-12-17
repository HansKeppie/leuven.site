# Leuven at walking height

## Stop placements · 10 December 2026

Each row identifies one physical boarding point. Coordinates are the operator’s WGS84 latitude and longitude. The scene uses the OSM platform node carrying that same `ref:De_Lijn` so the pole sits on the mapped boarding side. The sign gives the published stop name, six-digit ID and one example line and destination serving that platform on 10 December. The checked-in layout contains the final metre coordinates and bearings. [Scene placements](static/game/street-details.json)

| De Lijn ID | Stop | Latitude, longitude | OSM pole node | Travel / boarding curb | Example departure |
|---|---|---|---:|---|---|
| 303019 | Leuven De Bruul | 50.88278, 4.69499 | 937642593 | ESE / SSW, Brouwersstraat | 08:01 · 3 Kessel-Lo Boven-Lo |
| 303020 | Leuven De Bruul | 50.88271, 4.69570 | 937642589 | WNW / NNE, Brouwersstraat | 08:01 · 5b Heverlee Wetenschapspark |
| 303058 | Leuven J.Stasstraat | 50.87998, 4.70785 | 80724709 | ENE / SSE, Bondgenotenlaan | 08:00 · 1 Kessel-Lo Sparrenboslaan |
| 303059 | Leuven J.Stasstraat | 50.88021, 4.70850 | 80725474 | WSW / NNW, Bondgenotenlaan | 08:00 · 41 Leuven Gasthuisberg |
| 303101 | Leuven Rustoord Remy | 50.87390, 4.70596 | 130073246 | SW / NW, Andreas Vesaliusstraat | 08:01 · 4a Heverlee Kazerne |
| 303146 | Leuven Campus Vesalius | 50.87552, 4.70808 | 1396600969 | SW / NW, Andreas Vesaliusstraat | 08:06 · 4a Bierbeek De Borre |
| 303147 | Leuven Campus Vesalius | 50.87494, 4.70750 | 1396600968 | NE / SE, Andreas Vesaliusstraat | 08:04 · 4a Leuven Station |
| 303193 | Wilsele Kapellelaan | 50.89246, 4.69873 | 1639354750 | SSW / WNW, Albert Woutersstraat | 08:02 · 4b Vaalbeek Gemeentehuis |
| 305442 | Leuven Rector De Somerplein perron A | 50.87919, 4.70298 | 460495628 | ENE / SSE, Rector De Somerplein | 08:01 · 41 Aarschot Station |

The January 2025 city map establishes the corridors. Stop-level verification used De Lijn GTFS version `20261209_20270217_003000`, downloaded 10 December 2026. In that archive, filter `stops.txt` to `gs:delijn:<ID>`, join the listed local departure through `stop_times.txt` to the active trip and inspect its shape in sequence order. At J.Stasstraat the inbound shape makes a short turn towards its platform. The sign follows the WSW approach along Bondgenotenlaan. Both mapped poles lie more than five metres from that street’s centreline, on opposite sides. [De Lijn city map](https://sim.delijn.be/images/DeLijn/digitaletoolbox/downloads/Leuven%20stadskaart.pdf) · [De Lijn GTFS download](https://opendata-discovery-gtfs-static.api.production.belgianmobility.io/api/gtfs/feed/delijn/static)

Source: De Lijn – Open Data – 2026-12-10. The filtered stop and route data retain the operator’s attribution. [Belgian Mobility reuse terms](https://data.belgianmobility.io/en/terms.html)

The official WMS returned all nine IDs on 10 December. Repeat a WMS 1.1.1 `GetFeatureInfo` with `LAYERS=Halte`, `QUERY_LAYERS=Halte`, `SRS=EPSG:4326`, a 0.002° square centred on each longitude/latitude, a 15 × 15 image and pixel (7, 7). Match `STOPID` in the results. The 8 December Leuven OSM extract supplies the platform nodes, road centre lines and shelter outlines. The six pole-only platforms are tagged `shelter=no`. Glass and steel at Rector follow the published design. Roof outlines follow the three ways below. Heights, glazing, supports and benches are artistic approximations. [Official stop layer](https://www.vlaanderen.be/datavindplaats/catalogus/wms-vervoersmaatschappij-de-lijn) · [Kapellelaan shelter](https://www.openstreetmap.org/way/188678698) · [Rustoord Remy shelter](https://www.openstreetmap.org/way/116661567) · [Rector canopy](https://www.openstreetmap.org/way/1521247467) · [Canopy design](https://infosteel.eu/staal-bouw-project/578-luifels-in-leuven)

## Rector De Somerplein

[Platform A on foot](https://leuven.site/?roam=178.6,70.29,1.836) · [Platform C](https://leuven.site/?roam=104.2,61.2,3.15) · [Fonske crossing](https://leuven.site/?roam=114.57,64.12,-.97)

The [2025 winter orthophoto](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows the central bus lane curving between the two staircases. The [road edges](../../shared/rector.ts) use sections through the two pedestrian boundaries from [GRB WGO](https://geo.api.vlaanderen.be/GRB/wfs?service=WFS&version=2.0.0&request=GetCapabilities), checked 15 December 2026. The line at platform A now passes under the front doors. Opposite it the backs of the buses clear the wall at the sunken bicycle parking. Line 2 turns through the open space in front of Tafelrond.

The [canopy photograph](https://infosteel.eu/staal-bouw-project/578-luifels-in-leuven) and [design account](https://www.architectura.be/nl/nieuws/een-blik-op-het-vernieuwde-rector-de-somerplein-in-leuven/) show the ribs, cantilever and screened glass. The mapped [glass wall](https://www.openstreetmap.org/way/174985133), [bench](https://www.openstreetmap.org/way/189733005) and [unmarked crossing](https://www.openstreetmap.org/way/305434710) set their positions. The six separate bench sections, colours, ribbed landing stones, passengers and lane offsets are approximations for the game. The pole for [305444](https://www.delijn.be/nl/haltes/305444) uses the De Lijn data above for platform C at 50.87921, 4.70198. The older map point is further west. The timetable is simulated.

The [browser walk](bake/verify-rector.mjs) boards and leaves lines 2 and 1, checks the doors are open at both platforms, then follows two walks to Grote Markt with normal departures. The [clearance test](tests/rector.test.ts) holds both buses at their stops while sampling both walks every six centimetres. It also checks the corners and sides of buses along all eight routes.

## Posters, bins and planting

| Poster | Business facts checked 10 December 2026 | In-world surface |
|---|---|---|
| Boekarest | Independent bookshop selling literature, art books and poetry at Ladeuzeplein 12. [Shop](https://boekarestleuven.be/) | Mapped advertising board on the same curb as Kapellelaan 303193, 9.5 m from the pole and beside the shelter. [OSM node 13709747712](https://www.openstreetmap.org/node/13709747712) |
| Barbóék | Bookshop and coffee bar at Schrijnmakersstraat 17. [Shop](https://barboek.be/) | Separate mapped pole-mounted board off Vlamingenstraat. [OSM node 13724230998](https://www.openstreetmap.org/node/13724230998) |
| Onan | Coffee roasted in Leuven, with a shop at Parijsstraat 28. [Onan](https://onan.be/nl/locaties/winkel-en-bar/) | Two freestanding boards and one façade frame. |
| Spore Nursery | Plant shop and coffee bar at Koning Leopold I-straat 30. [Spore Nursery](https://sporenursery.com/pages/contact) | One freestanding board and one façade frame. |
| Chocolaterie Raets | Handmade pralines from the atelier on Leopold Vanderkelenstraat. [Raets](https://chocolaterieraets.be/) | Two freestanding boards and one façade frame. |

Ten additional placements use advertising nodes from the Leuven OSM extract. Boekarest and Barbóék each appear on a second freestanding board. The layout records each node ID, facing and print. The three wall frames follow exterior edges of the baked building footprints, with their faces toward the pavement. The businesses and shop addresses identify the subjects of the original in-game artwork.

The following ten original prints use five mapped freestanding boards and five wall frames fitted to the rendered masonry. The wall frames use negative layout IDs. The addresses and streets printed on the artwork identify the featured places. The drop-in links below go to the posters themselves.

| Poster subject | In-world surface |
|---|---|
| Het Besloten Land. [Leuven Leest](https://www.leuvenleest.be/partners/het-besloten-land) | Wall on [Parijsstraat](https://leuven.site/?roam=-70.74,98.51,-2.4530) |
| ’t Rood Huys. [Ceramics gallery](https://www.troodhuys.be/) | Wall on [Parijsstraat](https://leuven.site/?roam=-127.76,202.28,0.7834) |
| De Metafoor. [Café listing](https://cafeindebuurt.be/cafe/leuven/metafoor/) | Freestanding at [Brouwerijplein](https://leuven.site/?roam=466.54,-752.65,-0.4596) |
| M Leuven. [Museum](https://www.mleuven.be/contact) | Freestanding on [Eikenbergstraat](https://leuven.site/?roam=-523.92,-1314.45,-0.3724) |
| 30CC/Schouwburg. [30CC](https://www.30cc.be/nl/locatie/30ccschouwburg) | Wall on [Bondgenotenlaan](https://leuven.site/?roam=575.11,-46.64,-0.0606) |
| Domus. [Huisbrouwerij](https://domusleuven.be/) | Wall on [Tiensestraat](https://leuven.site/?roam=217.76,203.52,1.5548) |
| Cajephi. [Newsagent](https://cajephi.be/contact/) | Freestanding on [Groenveldstraat](https://leuven.site/?roam=-1198.38,598.71,0.6574) |
| De Werf. [KU Leuven](https://theo.kuleuven.be/en/research/centres/centr_loceoc/loceoc-events/conference-balamand/food_site) | Freestanding at [Parkpoort](https://leuven.site/?roam=532.64,1180.62,-1.3672) |
| Optiek Verhulst. [Optician](https://optiekverhulst.be/contact/) | Wall on [Tiensestraat](https://leuven.site/?roam=726.76,563.47,2.2762) |
| Muziekhandel Leo Caerts. [Music shop](https://www.leocaerts.be/nl/p/contact/7/) | Freestanding on [Achttienaprillaan](https://leuven.site/?roam=-139.10,-1491.95,1.7744) |

The paper designs, their placement on those boards and the frame finishes are original scene artwork. Leuven’s 8 October 2024 announcement and photographs informed the folded grey bin cabinet, dark corner strip, open mouth, curved hood and pale diamond pattern. The model measures approximately 0.50 × 0.47 × 1.20 m. Its dimensions and the rollout of this model at the 143 selected waste-basket nodes are interpretations. The four existing Oude Markt nodes receive the same model. [Municipal announcement and photographs](https://pers.leuven.be/stad-leuven-stelt-nieuwe-straatafvalbak-voor-cjq8u9)

The 219 shrub positions are artistic plantings inside 49 mapped scrub or flowerbed polygons and five modeled troughs. Cluster spacing and size vary. Selection accounts for mapped entrances, crossings, road and path widths, camp anchors and the walk grid. At Rector, roots use elevations sampled from the baked soil triangles because those raised beds block player movement. [Rector geometry](bake/rector_steps.py) · [OpenStreetMap attribution](https://www.openstreetmap.org/copyright)

## BEAUSI on Mechelsestraat

[Stand in front of BEAUSI](https://leuven.site/?roam=-38.73,-91.87,2.361). The address register places number 19 inside the building at 50.8805156° N, 4.6997880° E. Its street-facing footprint edge runs from (−40.97, −86.46) to (−44.12, −89.58) in game coordinates. The model follows that edge. A street photograph informed the green timber panels, arched gold moulding, lettering, plate-glass display and recessed entrance. The jewellery arrangements and atelier interior are artistic interpretations. [Flemish address register](https://geo.api.vlaanderen.be/geolocation/v4/Location?q=Mechelsestraat%2019%2C%203000%20Leuven) · [Shop contact](https://beausi.be/pages/contact)

The BEAUSI campaign has one poster at [Sint-Franciscusweg](https://leuven.site/?roam=-946.07,587.89,-0.32) on a mapped freestanding board. [OSM node 13686751657](https://www.openstreetmap.org/node/13686751657)

## Street review

With a Leuven production build, matching city tiles and the local server running, this command captures the street details at 1.72 m eye height, compares renderer timings and walks the Kapellelaan sidewalk. It measures the foot and top of every shelter post against the baked terrain and checks the runner against the Rustoord Remy glass and the Kapellelaan bin. Both layout URLs return HTTP 503 during the check. The match bundle includes the same placement files used by the server.

```sh
CITY=leuven node --import tsx cities/leuven/bake/verify-street-details.mjs http://localhost:8787
```

## Mechelsestraat between Grote Markt and Vismarkt

The section through number 19 has 31 modeled frontages across roughly 100 metres. The placement data use the street-facing edges of the baked building footprints. The original storefronts, twin casements above number 19, stone window surrounds, narrow awnings, flower baskets, Vismarkt corner balcony and suspended lanterns follow the details visible in the panoramas. Five hanging lanterns replace the generic poles on this block and light the lane in the night preview. Bistro furniture and a postcard rack sit beside the façades, leaving the centre open. The dressed-stone channel follows the mapped street centre above the existing fan-laid paving. [Street View at number 19, August 2024](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88062%2C4.69994&heading=225&pitch=6) · [Toward Grote Markt, August 2024](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88062%2C4.69994&heading=140&pitch=7) · [Toward Vismarkt, August 2024](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88068%2C4.69987&heading=321&pitch=6) · [At Vismarkt, July 2023](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88111%2C4.69943&heading=321&pitch=6)

The surrounding architecture is modeled from visual observation and approximate dimensions. The botanical frieze is original artwork. [Enter facing the storefront](https://leuven.site/?roam=-38.73,-91.87,2.361) · [Walk toward Vismarkt](https://leuven.site/?roam=-24.5,-76,.733) · [Walk toward Grote Markt](https://leuven.site/?roam=-64.4,-112.74,-2.419)

## Shop windows along Mechelsestraat

The street layout records surveyed businesses by address, name, building edge, shopfront construction, display type and source. BEAUSI uses its dedicated model at number 19. The survey includes shops and street-facing hospitality on either side of Vismarkt, from ZELLAN near the Grote Markt to Brasserie Absolut farther north. Mechelsestraat 198 and 209 both have older business-directory entries. The April 2026 panoramas show residential or non-retail frontages at these locations. [Flemish address register](https://geo.api.vlaanderen.be/geolocation/v4/Location?q=Mechelsestraat%2019%2C%203000%20Leuven) · [Local shop directory](https://www.openingsuren.vlaanderen/3000-leuven/mechelsestraat) · [Street View at 198](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88701%2C4.69659&heading=76) · [Street View at 209](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88687%2C4.69650&heading=254)

Street View shows Mirte's black awning and stone piers, the glass and pale Mertens fascia, the yellow trim on Les Tartes de Françoise, the timber-framed atelier window at number 73 and the blue blade sign at A. Thiry. The in-game lettering, merchandise and interior displays are original models. Glass, shelf depth and recessed doors are modeled in three dimensions. Window stock and details beyond what the reference shows are interpretations of each shop's trade. [Mirte, August 2024](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88036%2C4.70035&heading=275) · [Mertens and Les Tartes de Françoise, August 2024](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88062%2C4.69994&heading=50) · [Animaux Spéciaux atelier, August 2024](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88193%2C4.69904&heading=241) · [A. Thiry, September 2024](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88355%2C4.69840&heading=273)

## Storefronts around BEAUSI

The stretch from LIV to Elsen uses 19 shop-specific models alongside the existing BEAUSI at number 19. The comparison used August 2024 Street View for the building fronts and the shops' own pages for names and newer storefront evidence. The geometry, painted window backgrounds and lettering were built for the scene. The window stock represents each shop's trade and can differ from what was on display in the photographs.

| Address | Shopfront details | Visual reference |
|---|---|---|
| 16, 18, 20, 22 | LIV's slim glazing and square sign, the stone and raised lettering at Les Soeurs, Classix's deep central threshold, and the BARBA fascia and awning frame | [Street View near LIV](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88038%2C4.70032&heading=0&pitch=3), [Street View near Classix](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88042%2C4.70025&heading=21&pitch=5), [Les Soeurs](https://www.lessoeurs.be/nl/service/les-soeurs-store-leuven/), [Barba](https://www.barbaleuven.be/about) |
| 17, 19, 21, 23 | The Animaux Spéciaux painted frieze, BEAUSI's green timber and gold arch, Rheine's single stone arch and glass lettering, and De Walvis's shaped lintel and curtains | [Street View near BEAUSI](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88062%2C4.69994&heading=225&pitch=6), [Street View near Zoff](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88069%2C4.69984&heading=225&pitch=2), [Animaux Spéciaux frieze](https://www.levis.info/nl/kleurinspiratie/true-colours-kunstenaar-lu%C3%ADs-manuel-lambrechts-brengt-het-kleurrijke-oerwoud-tot-leven), BEAUSI storefront photograph |
| 24A, 26, 28, 30 | The Grasshopper's four blue-grey bays, the Mertens and Floris van Bommel signs, and Françoise's black pilasters and mustard window scallops | [Street View opposite The Grasshopper](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88056%2C4.70004&heading=52&pitch=7), [Street View opposite Mertens](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88062%2C4.69994&heading=50), [Mertens shop addresses](https://www.mertensschoenen.be/nl/content/schoenen-winkel-leuven/) |
| 25, 27, 29, 31, 33 | Zoff's gold terrace awning, the two round optician signs, Ray's segmental stone arch, and Picarto's copper lettering and two dark bays | [Street View opposite Zoff](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88069%2C4.69984&heading=225&pitch=2), [Street View near Ray](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88080%2C4.69965&heading=198&pitch=2), [Nathalie Bladt](https://www.nathaliebladt.com/), [Ray Leuven](https://rayskincare.com/be/nl/ray-skincare-leuven) |
| 32, 34, 36 | De Kapstok's mustard cladding and recessed door, Gigi's gold awning, and Elsen's green glazing and oval sign | [Street View opposite De Kapstok](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88069%2C4.69984&heading=45&pitch=2), [Street View opposite Elsen](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.88075%2C4.69975&heading=50&pitch=5), [Gigi](https://www.zoff.be/veelgestelde-vragen) |

Nathalie Bladt, Picarto Inlijstingen and Elsen were reassigned to the correct sides of the street, and TOOP and Ray were added at their confirmed addresses. Number 35 carries no retail sign in the scene. Gobelijn has moved to Ladeuzeplein and the lettering at its former premises could not be verified. [Gobelijn contact](https://www.gobelijn.be/nl/contact/) · [New branch registration at 35](https://kbopub.economie.fgov.be/kbopub/toonvestigingps.html?vestigingsnummer=2397076371)
