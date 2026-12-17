# Leuven from the rooftops

The opening looks southeast across Sint-Pieterskerk to the Stadhuis. The clock in the upper left reports local conditions. **Summer sun** uses the solar position at 18:05 CEST on 21 June 2026, full foliage and a mostly clear sky. Switch to **Local light** to follow the real sky. The preset leaves live observations and vehicle timestamps alone.

The ten views share the camera coordinates in `cities/leuven/city.json` with Places and ambient mode. The centre opens wider on phones. A visitor can interrupt a flight by dragging, or skip flights entirely by enabling reduced motion.

## Photographic references

Compare the sunlit roofs and deep street shadows in [this aerial view of Grote Markt](https://weinvest.be/fr-BE/property/for-sale/leuven/apartment/157259) with the cooler slate and limestone in [ROBtv’s view of the square](https://www.robtv.be/nieuws/leuven-wordt-decor-van-simac-ladies-tour-op-7-september-153957). [KU Leuven’s view around the library](https://nieuws.kuleuven.be/nl/2025/ku-leuven-plaats-60-qs-world-university-ranking-2025) shows the mix of brick, trees and stone paving. These are colour references only. The renderer uses the existing 3D city and estimates materials from building style and roof pitch.

Check the same framing on each pass. Start at the opening, then try the reverse view at `#54,78,550,315,32`, the park at `#120,455,1200,342,32` and the wider city at `#10,60,3100,110,24`. Look for detail in the shade, brick reds among neutral grey roofs and clear foreground streets with a gradual blue haze in the distance.

## Rendering choices

- Give the focal buildings pale stone and blue slate. Keep the scanned roof shapes. Use weathered red clay or slate on pitched roofs and neutral grey surfaces on flat roofs. The aerial palette, water and paving branches exclude street mode.
- Keep material lighting in linear colour and apply daylight white balance in the existing grading pass. Reduce lens blur to keep more of the aerial frame sharp. See [Three.js colour management](https://threejs.org/manual/pages/color-management.html).
- Use a single static mesh for the striped parasols and tables at Oude Markt. Positions come from the terrace layout. The fabric, colours and placement of individual people are illustrative. This follows the [Three.js guidance on combining static objects](https://threejs.org/manual/pages/optimize-lots-of-objects.html).
- Keep traffic on the existing paths. Increase walking and cycling density within 850 metres of the centre while retaining the engine's distance filtering and instancing.

## Reproduce the checks

After a Leuven production build, start the server and run these in a second terminal. The first command saves its captures outside the published media directory.

```sh
node cities/leuven/bake/verify-view.mjs http://localhost:8787 shots/aerial
node cities/leuven/bake/verify-mobile-navigation.mjs http://localhost:8787
```

The desktop check covers the initial preset, landmark navigation, mouse gestures, lighting changes, a shared view and a Town Hall pick. The mobile check covers touch gestures and the round trip through street mode.
