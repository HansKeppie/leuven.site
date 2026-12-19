# Leuven free roam

Free roam uses local metres east and south of the city origin. A `?roam=x,z,yaw` link opens a walkable spot near those coordinates. Yaw is in radians, with zero looking north. Explore offers fast travel and walking directions. A gold line marks the route. If no path is available, the marker shows the straight-line distance. Visits stay in the current browser.

## Vehicles and activities

Walk up to a [parked bicycle](https://leuven.site/?roam=203.57685,146.79485,-1.059) or [car](https://leuven.site/?roam=829.65691,464.79375,0.87359) and press **E** or tap **Steal**. Leave space to pull the bike clear or reach the driver's door. Use **W** to move and **A/D** to steer. **C** dismounts or remounts a bike. In a car, hold **Space** to brake, then press **E** to park and get out. Parking changes last for this free-roam session.

Choose **Road motorcycle** or **MX dirt bike** in **Explore**. The [road bike on Bondgenotenlaan](https://leuven.site/?roam=930.608,-139.489,3.3988) is faster on asphalt. The [MX at Sportkot](https://leuven.site/?roam=-654.666,1366.23,2.0944) keeps its grip and boost on grass and paths. Press **E** or tap **Ride**. Use **C** to dismount or remount.

On a motorcycle or in a car or van, hold **W** for throttle and **A/D** to steer. Hold **Shift** to boost and release it to recharge the turquoise bar. On touchscreens, push the stick to its edge for boost. **Space** brakes. Brake while steering at speed to slide a car or van through a bend. **S** slows a motorcycle and lets a car reverse after stopping. **V** switches camera views.

Hard impacts throw riders off bicycles and motorcycles. Walk back and press **C** or tap **Remount** to pick up the bike. Try the [MX on the Oostertunnel approach](https://leuven.site/?roam=1050.577,58.589,5.1051) or the [parked bicycle on Tiensestraat](https://leuven.site/?roam=203.57685,146.79485,-1.05900). Cars and vans dent where they hit obstacles. Hold **S** to reverse away. Damage lasts for the current visit.

Pedestrians try to make room for passing riders. An unexpected impact with a board, bicycle, motorbike, car or van can make a walker stagger or fall. They brace, push themselves back up and rejoin the pavement. The reactions run in the local street crowd.

Choose **Explore → Pole vault** or [go to the runway at Gaston Roelants](https://leuven.site/?roam=2180.607,-395.415,3.09573). On foot, press **E** or tap **Pole vault** to start the run. Press **E** or **Space**, or tap **Plant pole**, while the pointer is in the green zone. Clear the bar to raise it by 20 cm, from 4.46 m up to 5.26 m. A miss lets you retry the same height. **Z** or **Leave runway** returns you to your starting spot. Your best height stays in this browser.

### Motorbikes in the centre

Search **Explore** for `motorbike centrum` or `motorfiets centrum`. Choose a bike to jump beside it, or use **Set a marker** for a walk to the pickup. These vehicles share the existing square destinations and add no extra stops to the visit tally.

| Square | Ride |
| --- | --- |
| [Grote Markt](https://leuven.site/?roam=94.26742,75.98340,2.96706&camera=first&pitch=-0.44&light=day&torch=off) | Red road motorcycle |
| [Oude Markt](https://leuven.site/?roam=-79.47329,193.44713,0.34907&camera=first&pitch=-0.44&light=day&torch=off) | Red road motorcycle |
| [Vismarkt](https://leuven.site/?roam=-64.51010,-172.82030,0.69814&camera=first&pitch=-0.44&light=day&torch=off) | Orange MX dirt bike |
| [Hogeschoolplein](https://leuven.site/?roam=65.74230,273.89670,-1.24239&camera=first&pitch=-0.44&light=day&torch=off) | Orange MX dirt bike |

Press **E** or tap **Ride motorcycle** or **Ride MX**. Press **W** or push the stick forward to pull away. Stop with **S** or **Brake** and get off with **C** or **Dismount**. A bike in use by another player is unavailable.

On a narrow phone, try both languages. All four tabs stay visible. The selector for a jump or marker drops below **Bestemmingen** when it needs the space. The [small-screen check](bake/verify-small-guide.mjs) tries a keyboard marker, both searches at 320, 360 and 390 pixels and in landscape, and a touch jump to Vismarkt.

The [parking list](../../web/src/game/motorcycles.ts) keeps the original six vehicle keys. The [access tests](tests/driving.test.ts) check the walk from each square and clearance in front of each bike. The [browser walk](bake/verify-centre-motorbikes.mjs) also checks the old Bondgenotenlaan link, saved visits and a small touch screen.

```sh
npm test -- cities/leuven/tests/driving.test.ts cities/leuven/tests/streetParking.test.ts
node --import tsx cities/leuven/bake/verify-centre-motorbikes.mjs http://127.0.0.1:8787 shots/centre-motorbikes
node --import tsx cities/leuven/bake/verify-small-guide.mjs http://127.0.0.1:8787 shots/small-guide
```

### Motorcycle brake lights

Try the [street motorcycle at dusk](https://leuven.site/?roam=94.26742,75.98340,2.96706&camera=third&pitch=-0.44&light=dusk&torch=off) and the [MX at night](https://leuven.site/?roam=-64.51010,-172.82030,0.69814&camera=third&pitch=-0.44&light=night&torch=off). Press **E** to get on. Select **Third person** if needed, choose **Rain** at Vismarkt and hold **Space** or the touch **Brake**. Look just behind the back tyre. Release the brake, then dismount with **C**. A short tap still brings the bike to a stop.

The lens follows the sprung frame through a lean or fork dive. A [three-metre beam](../../web/src/engine/brakePool.ts) falls on the ground behind the tyre, using the local surface colour and normal. Only the player's motorcycle casts it. The [browser check](bake/verify-brake-pool.mjs) compares the same view with the lamp on and off and moves a test light from the tunnel floor to the upper road at Brusselsepoort. No pixels on the floor changed with the light above the bridge.

In two local comparisons on an M4 Mac mini the 320 × 680 view took 0.06–0.12 ms more GPU time per city draw with the brake held than released. The 720 × 450 result ranged from −0.05 to +0.09 ms. Both shader variants used cloned ground materials in the same draw order. Comparing an original to a later clone changed the order and biased the result by about 0.3 ms.

```sh
npm test -- cities/leuven/tests/brakePool.test.ts cities/leuven/tests/driveBrake.test.ts
node --import tsx cities/leuven/bake/verify-brake-pool.mjs http://localhost:8787 shots/brake-pool
```

### Stop on the chalk line

[Walk up to the red motorcycle at Grote Markt](https://leuven.site/?roam=94.26742,75.98340,2.96706&camera=first&pitch=-0.44&light=day&torch=off). Press **E** to get on. Stay still and wait for a clear lane. Choose **Chalk run** or press **G**. The markings are a fictional practice activity for the game.

Ride through the three chevrons with **W** and **A / D** or the touch stick. Aim the front wheel between the white corners. Watch the remaining distance and tap **Space** or **Brake** to stop on the stripe. There is no timer. The bike slows on approach and waits if someone crosses. Each gate is worth up to 20 points for steering accuracy. The stopping distance is worth up to 40 points. The signed distance comes from the actual [front wheel](../../web/src/game/cyclist.ts) centre projected onto the course.

At the far end, choose **Return run** when the lane clears. Steer around on the spot until the arrows are ahead, then ride back. **G** ends an active run and **C** dismounts. Both remove the temporary marks. The score belongs to the current ride. The [browser check](bake/verify-chalk-run.mjs) rides both directions, repeats on touch in reduced motion and verifies that dismounting clears the course.

```sh
npm test -- cities/leuven/tests/chalkRun.test.ts cities/leuven/tests/driving.test.ts
node --import tsx cities/leuven/bake/verify-chalk-run.mjs http://localhost:8787 shots/chalk-run
```

### Two chalk rides

Finish all three gates and stop near the stripe, then choose **Return run**. Each gold tick shows which side of the arrow your front wheel crossed on the previous ride. On the way back you meet the last gate first, so [the comparison](../../web/src/game/chalkRun.ts) reverses the order and swaps left and right relative to the new arrows. The table shows how far you missed each target in centimetres. Smaller numbers are better.

**Hide marks** leaves the distances on screen. **Reset comparison** clears the previous ride while you finish the current one. Ending the exercise or dismounting clears both rows. Nothing is saved between rides on different bikes. The [browser check](bake/verify-chalk-run.mjs) toggles the marks before braking with Space and checks the Dutch controls on a narrow touch screen.

```sh
node --import tsx cities/leuven/bake/verify-chalk-run.mjs http://localhost:8787 shots/chalk-comparison --compare
```

### Crossing the practice lane

[Take the motorcycle on Grote Markt](https://leuven.site/?roam=94.26742,75.98340,2.96706&camera=first&pitch=-0.44&light=day&torch=off). Start the chalk run with **G**, wait about two seconds and pull away. Watch the two diagonal paths approaching the middle gate. If you brake early the walkers can finish crossing. Keep riding and they can shorten their strides, look towards you and wait outside the marks. A walker already in the lane still has priority.

The [crossing calculation](../../web/src/game/chalkCrossing.ts) compares the rider’s arrival time with the time a walker needs to clear the path. It leaves the original walk and its destination intact. A cyclist approaching a waiting walker brakes to a gap of about 1.62 m. In 96 simulated conflicts at 15–120 Hz, the arrival check avoided all automatic stops. A small comparison that split a velocity correction equally between rider and walker triggered all 96 stops. The player chose the throttle in both cases, so the rider could not reliably contribute their share.

The [browser ride](bake/verify-chalk-crossing.mjs) measures the two pedestrians' neck turns, the displacement of planted feet after the 175 ms transition and where the bike was when each person entered the lane. The 320 px pass holds the touch brake and throttle together while both pedestrians cross.

```sh
npm test -- cities/leuven/tests/chalkCrossing.test.ts cities/leuven/tests/chalkRun.test.ts
node --import tsx cities/leuven/bake/verify-chalk-crossing.mjs http://localhost:8787 shots/chalk-crossing
```

### Chalk in the rain

[Start on Grote Markt at night](https://leuven.site/?roam=94.26742,75.98340,2.96706&camera=first&pitch=-0.44&light=night&torch=off). Select **Rain**, take the motorcycle with **E** and press **G** when the lane clears. Look just inside each corner mark. The mint bars count from one to three. Check the same route in daylight.

The [chalk](../../web/src/game/chalkFinish.ts) uses the [same relief and UVs](../../web/src/engine/pavingScan.ts) as the fan-laid setts. Rain darkens the pigment and erodes the edges. The chalk absorbs the existing film on raised stones while the joints still catch reflections. A smooth coating in the [comparison](bake/verify-wet-chalk.mjs) leaves the underlying film intact. Neither material should introduce water on a dry stone.

At a low camera angle the initial stroke lost up to 22% of its area against a 3 × 3 sample reference. Letting partial coverage extend beyond the nominal width kept 94.5–96.8% of the reference area in six views per weather setting. Squared error in the change between frames, divided by total reference coverage, fell from 0.048 to 0.0036. On an M4 Mac mini the new finish cost an extra 0.002–0.006 ms per isolated draw in two comparisons on desktop and emulated Mini. This excludes the rest of the city.

```sh
npm test -- cities/leuven/tests/chalkRun.test.ts
node --import tsx cities/leuven/bake/verify-wet-chalk.mjs http://localhost:8787 shots/wet-chalk
```

### Street control updates

The [control check](bake/verify-street-controls.mjs) counts repeated visibility and disabled attributes in the street interface. It also checks that the motorcycle and chalk buttons keep focus and that the status text changes from zero gates to the next gate in English and Dutch. It measures the settled view at K1, an uninterrupted turn there and a moving motorcycle at Grote Markt.

On an M4 Mac mini in Chrome, two pairs in alternating order went from 34–35 repeated writes per frame to zero. Mean style and layout time per frame in milliseconds was as follows.

| View | Desktop before | Desktop after | 320 px Mini before | 320 px Mini after |
| --- | ---: | ---: | ---: | ---: |
| K1 at rest | 0.24 | 0.02 | 0.26 | 0.03 |
| Turning at K1 | 0.31 | 0.05 | 0.30 | 0.06 |
| Riding through the gates | 0.56 | 0.36 | 0.56 | 0.38 |

Frame gaps at the 95th percentile stayed close to 16.8 ms except for one previous desktop ride at 33.3 ms during another browser check. Script time varied in both directions. These runs show less style work and do not establish an increase in frame rate. Mini used Chrome touch emulation.

```sh
npm test -- cities/leuven/tests/visibility.test.ts
node --import tsx cities/leuven/bake/verify-street-controls.mjs http://localhost:8787 shots/street-controls --detail
```

### Motorcycle blur

Pick **Motorcycle blur** under **Travel motion** and take the red motorcycle at [Grote Markt](https://leuven.site/?roam=94.26742,75.98340,2.96706&camera=first&pitch=-0.44&light=day&torch=off). In first person, accelerate past 25 km/h and watch the paving at either side. **Full motion** keeps the original sharp view. The optional blur follows the device's reduced motion setting too.

The [camera history](../../web/src/engine/bikeLens.ts) keeps one transform. The colour pass checks both neighbouring depths before mixing the samples, with a 12 ms exposure limit and at most 3.8 pixels of reach on either side. It skips the centre, nearby controls and abrupt depth and colour changes. The test regrades a moving frame with and without the effect. All central pixels matched on keyboard and touch.

On an M4 Mac mini in Chrome, enabling the effect added a median 0.13 ms at 1440 × 900 and 0.02 ms at 320 × 680 in six sets of 18 interleaved GPU comparisons each. Desktop differences ranged from −0.30 to +0.31 ms. Comparing the disabled branch against a shader with the call removed was noisier still, with a median change of +0.11 ms on desktop and +0.01 ms on Mini. These are colour pass measurements on one machine. Physical phone costs are unknown.

```sh
npm test -- cities/leuven/tests/bikeLens.test.ts cities/leuven/tests/travelMotion.test.ts
node --import tsx cities/leuven/bake/verify-bike-lens.mjs http://127.0.0.1:8787 shots/bike-lens
```

#### Does a separate shader help?

The [comparison](bake/verify-grade-programs.mjs) builds a second shader only in the browser test. It removes the motorcycle calculation, reuses all inputs from a stationary frame, matches the material flags and checks the linked program on a repeat request. It alternates the order of the two passes and reads GPU queries after they complete. The [ride check](bake/verify-bike-lens.mjs) verifies that changing motion mode, dismounting and remounting all keep the same program in the game.

In Chrome on an M4 Mac mini, the simpler version was faster in 573 of 1,152 pairs. The 36 image comparisons matched byte for byte. Across nine batches per view, the median paired saving was 0.008 ms in daylight and −0.002 ms in night rain at 1440 × 900. On Mini at 320 × 680 it was 0.001 ms and −0.001 ms. Two runs used normal browser capabilities and the third hid parallel compilation. There was no consistent saving to justify loading a second program.

```sh
node --import tsx cities/leuven/bake/verify-grade-programs.mjs http://127.0.0.1:8787 shots/grade-programs --gpu
node --import tsx cities/leuven/bake/verify-grade-programs.mjs http://127.0.0.1:8787 shots/grade-serial --gpu --serial
node --import tsx cities/leuven/bake/verify-bike-lens.mjs http://127.0.0.1:8787 shots/ride-serial --serial
```

### Road motorcycle at night

[Start at Grote Markt](https://leuven.site/?roam=94.26742,75.98340,2.96706&camera=first&pitch=-0.44&light=night&torch=off). Choose **Rain** and press **E**. The bright centre follows the front wheel, with a wide patch of light on the cobbles. Watch the light on the legs of passing pedestrians. Press **V** for the view from behind. The MX bike, cars, vans and hand torch keep their round spots.

The [shared beam](../../web/src/engine/env.ts) follows steering and road grade in the existing lighting and rain shaders. The [browser check](bake/verify-dipped-light.mjs) samples the installed shader at 2, 6 and 14 m. At 6 m on level ground the red channel rose from 1.09 to 1.38 at the road centre before tone mapping. At 1.55 m above the road, direct light from the headlamp reached zero at all three distances. These are game lighting values.

Across three paired rainy turns on an M4 Mac mini the median frame took 16.7 ms on high and 16.6 ms on mini in both builds. The first high turn linked shaders on two frames lasting 143 and 151 ms. Both repeats were under 25 ms. Keep that first turn in future checks.

```sh
npm test -- cities/leuven/tests/dippedLight.test.ts cities/leuven/tests/wetHeadlights.test.ts
node --import tsx cities/leuven/bake/verify-dipped-light.mjs http://127.0.0.1:8787 shots/dipped-light
```

### Braking on a motorcycle

[Ride from Grote Markt](https://leuven.site/?roam=94.26742,75.98340,2.96706&camera=third&pitch=-0.22&light=day&torch=off) or [try the MX bike at Vismarkt](https://leuven.site/?roam=-64.51010,-172.82030,0.69814&camera=third&pitch=-0.22&light=day&torch=off). Press **E**, accelerate for a few metres with **W**, then hold **S**. Watch the rider shift forward over the handlebars as the fork compresses and settles. Reduced travel motion keeps the chassis steady under braking.

The two axle samples position the tyres. The [spring](../../web/src/game/cycling.ts) responds to deceleration in the same short steps as the wheels. In the [browser check](bake/verify-fork.mjs) the road bike dipped about 8 cm and the MX about 10 cm. The lower tubes and brake calliper follow the axle. The handlebars and foot pegs move with the frame. The camera keeps its existing pitch. Client and server accept old ride snapshots without the two optional offsets.

```sh
npm test -- cities/leuven/tests/driving.test.ts cities/leuven/tests/sharedRide.test.ts
node --import tsx cities/leuven/bake/verify-fork.mjs http://127.0.0.1:8787 shots/fork
```

### Starting sound at pickup

The [mount profiler](bake/profile-motorcycle-mount.mjs) measures an immediate pickup, a pickup after 2.4 seconds and a walk from the same point. Every run opens a fresh browser. One round covers both high and mini. The trace records key presses, models, slow WebGL calls, audio startup, the first headlamp frame and first motion. Where supported it includes [long animation frames](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongAnimationFrameTiming) and their contributing scripts. The browser only observes its own sound graph.

```sh
node --import tsx cities/leuven/bake/profile-motorcycle-mount.mjs http://127.0.0.1:8787 1 > shots/motorcycle-mount.jsonl
```

On an M4 Mac mini in Chrome, a CPU profile put the longest key handler in audio startup. In four pickups the old output constructor took 98.8–104.9 ms. Walking already used [deferred output](../../web/src/game/audioOutput.ts). With that path on pickup the constructor took 0.3 ms and the default output connected in 126–149 ms during mounting. The worst frame in the first half second fell from 116.6 to 33.4 ms. The ride still starts with the full mounting animation of about two seconds. Browsers without output selection retain the synchronous fallback.

### Measuring the first motorcycle turn

[The turn profiler](bake/profile-motorcycle-turn.mjs) starts a new Chrome process for each run. It mounts the Grote Markt motorcycle, sets rain at night, then turns the first-person camera over 120 frames on high. Each output line records link submission, first observed completion if [parallel compilation](https://developer.mozilla.org/en-US/docs/Web/API/KHR_parallel_shader_compile) is available, first actual draw and slow calls. These are CPU observations. The first successful poll is an upper bound on when the GPU program became ready. The fallback leaves that field absent.

Run against a local build. The number is the run count **per mode**. For a comparison append two local directories containing matching builds of `index.html` and `assets/`. The order alternates and both use the same local game assets. A fresh browser can still benefit from driver caches.

```sh
node --import tsx cities/leuven/bake/profile-motorcycle-turn.mjs http://127.0.0.1:8787 10 > shots/motorcycle-turn.jsonl
```

Ten turns per row on an M4 Mac mini at 1120 × 710. Frame times are in milliseconds. Each row summarises 1,200 intervals from the archived bundles before and after the dipped beam.

| Build | Extension | Median | Median p95 | Worst | Above 25 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Before | Available | 16.65 | 17.90 | 25.6 | 4 |
| Before | Disabled | 16.60 | 17.80 | 26.3 | 6 |
| Dipped beam | Available | 16.60 | 17.60 | 25.9 | 4 |
| Dipped beam | Disabled | 16.65 | 17.80 | 28.0 | 4 |

The two spikes above 140 ms did not repeat. In all 40 turns the Margarethaplein shop at Vander Avort linked on frame 71. The Diestsestraat counter and glass both linked on frame 86. All three drew on the same frame they linked. That gives a specific target for earlier preparation. The trace alone cannot explain the original spikes.

Six more paired turns compared the same route before and after letting the [idle scheduler](../../web/src/game/turnPrograms.ts) prepare one pane plus the counter and glass batches after mounting. Three pairs had the extension and three ran without. The turn went from 18 links to zero, with median p95 from 17.8 to 17.6 ms. Both builds finished with 85 programs in the separate mount check. The narrow portrait view keeps its existing list. The immediate start still showed occasional long frames in both builds. The turn trace starts after mounting and does not measure those.

### Entering a shop in traffic

[Face the Pepas door](https://leuven.site/?roam=-0.53129,301.24994,0.63755&camera=first&pitch=0.16) or [the green entrance to Domus](https://leuven.site/?roam=184.99668,124.41155,2.36841&camera=first&pitch=0.16). When a bicycle passes, **E** and the touch button still take you inside. To choose a vehicle, turn back towards the street while it is in reach. Small corrections to your aim leave the current choice alone.

[Check the angle from each entrance](tests/entranceFocus.test.ts) and [watch an actual rider pass both doors](bake/verify-entrance-focus.mjs). The walk uses the keyboard at Domus, then switches to a 375 px touch screen at Pepas. It turns round to check that the vehicle option comes back before entering and leaving each room.

```sh
node --import tsx cities/leuven/bake/verify-entrance-focus.mjs http://127.0.0.1:8787 shots/entrance-focus
```

### Car suspension at raised crossings

[Walk up to the estate by the station](https://leuven.site/?roam=965.075,-152.113,-1.151&camera=third&pitch=-0.16&light=day&torch=off), press **E** when **Drive car** appears, then turn left and brake with **Space**. The cabin leans and pitches while the wheels stay planted. Reduced motion keeps the chase view level. Switch to first person with **V**. Reduced motion also softens vertical movement from the seat, with up to 4.5 cm of travel relative to the driver’s eyes on steep hills. Turning, entry and exit still follow the driver directly. The [in-car check](bake/verify-cabin-view.mjs) measures clearance over the dashboard and contact between both palms and the steering wheel while braking and reversing.

The [suspension](../../web/src/game/roadMotion.ts) samples each axle separately. It solves the spring motion relative to each moving axle so the cabin settles on a sustained climb. The driveline reads the road grade independently of brake dive. [Crossing tests](tests/carSuspension.test.ts) drive both Gasthuisberg tables at 2 and 11 m/s at 15, 30 and 60 frames per second. They track four tyre contacts, the height of a passenger’s head and the delay between the axles. [The station drive](bake/verify-car-suspension.mjs) checks the seated driver, body travel and both camera settings.

```sh
npm test -- cities/leuven/tests/carSuspension.test.ts cities/leuven/tests/vanSuspension.test.ts cities/leuven/tests/roadMotion.test.ts
node --import tsx cities/leuven/bake/verify-car-suspension.mjs http://localhost:8787 shots/car-suspension
node --import tsx cities/leuven/bake/verify-cabin-view.mjs http://localhost:8787 shots/cabin-view
```

#### Overlapping lamps

At [the line 11 shelter](https://leuven.site/?roam=-1693.84653,51.69835,1.55&camera=first&pitch=-0.18&light=night&torch=off), six lamps are active. Up to five reach a single patch of paving. At [the station](https://leuven.site/?roam=965,-152.113,-1.151&camera=first&pitch=-0.18&light=night&torch=off) the list fills all ten slots, though many pixels receive light from only one or two of them.

The [comparison](bake/verify-lamp-cells.mjs) estimates wall and ground normals from scene depth. Bucket zero in each histogram counts samples facing away from all lights or outside every cone. The [candidate grid](bake/lampCells.ts) adapts the idea of [clustered shading](https://research.chalmers.se/en/publication/161725) to a short list. Each light sets a bit in every slab it can reach. Intersect the three masks before evaluating the original cones, in their original order. Eight-metre horizontal slabs overlap the bulb's radius on both sides. Two-metre vertical slabs separate lamps in the trench from the road above it. The [edge cases](tests/lampCells.test.ts) cover both sides of the boundary, a step across the camera origin, empty lists and steep streets.

Run the paired High and Mini image checks against a local build. Add `--gpu` to include the crossing, the approach to Brusselsepoort and three more station views. The timed version alternates the order of the two shaders and measures whole scene draws, including uniform uploads. Timings are optional on browsers without GPU queries.

```sh
node --import tsx cities/leuven/bake/verify-lamp-cells.mjs http://127.0.0.1:8787 shots/lamp-cells --gpu
```

All 14 image pairs matched before tone mapping. The table sums the seven scene medians in milliseconds per Mini run in Chrome on an M4 Mac mini. Mini is an emulated 320 px viewport. The two longer runs visited the same views in reverse order. A smaller total means less GPU work across the route.

| Trial | Linear | Grid |
| --- | ---: | ---: |
| 17 pairs per view | 17.401 | 17.430 |
| 48 pairs, reverse order | 19.967 | 20.850 |
| 48 pairs, repeated | 19.967 | 19.434 |
| 24 pairs, comparison script | 18.716 | 17.845 |

The grid sometimes reduced the station cost, but the result at the crossing varied enough to reverse the overall gain. Keep it in the comparison tool until it gives repeatable savings. The game still uses the [linear lamp loop](../../web/src/engine/env.ts).

#### Reflections on the bicycle racks

Reverse the green estate between the racks at Martelarenplein. Watch the top
bars and rims in the lower corners of the mirror. Both levels of rack detail
use the same chrome finish. Where one pixel spans several reflected elevations,
the shader widens the transition between ground and sky. Close, flat surfaces
keep the detailed skyline. Widening by the full variation of the normals,
inspired by [specular antialiasing](https://yusuketokuyoshi.com/papers/2019/ImprovedGeometricSpecularAA.pdf),
also brightened upright bars that reflected the ground all the way across.

Run [verify-rack-metal](bake/verify-rack-metal.mjs) against a local build. It
isolates the sky contribution in the actual rear lens at two positions along
the bay. Each pass covers twelve frames, 22 mm apart. Against a 4 × 4 sample
reference, the filter cut squared error in frame differences by 31–40% and
in individual frames by 22–38% across both mirror sizes. Total reflected sky
stayed within 5% of the reference.

In a separate GPU check on an M4, a batch of five racks viewed from 15 angles
at night took 1.23 ms before and 1.25 ms after on High. These are medians
across four runs per version. Mini varied from 0.18 to 0.34 ms across day
and night on the same desktop GPU. Check phone hardware separately.

#### Road markings in the headlight beam

[Look uphill at Brusselsepoort](https://leuven.site/?roam=-1194.45,-363.1,0.887&camera=first&pitch=-0.163&light=night&torch=on) or [face the crossing at Gasthuisberg](https://leuven.site/?roam=-1993.19529,354.03338,2.02675&camera=first&pitch=-0.09&light=night&torch=on). Toggle the light with **T**. The white paint returns a narrow band of light towards the lamp. Rain weakens it. Bare road, worn gaps, the red table and tactile pads keep their normal lighting.

The [paint shader](../../web/src/engine/roadReturn.ts) estimates the effect for the game. [Check both streets](bake/verify-road-return.mjs) with the same dipped beam and the extra return switched on and off, then compare a passenger near the lamp with an observer to the side.

```sh
node --import tsx cities/leuven/bake/verify-road-return.mjs http://localhost:8787 shots/road-return
```

#### Reflective ankle bands

[Face the oncoming cyclists on Bondgenotenlaan](https://leuven.site/?roam=965,-139.428,1.82002&camera=first&pitch=-0.217&light=night&torch=on). Watch the ankles above the pedals as a rider slows at the crossing. Press **T** to toggle the torch. Each commuter wears a reflective strip on one or both trouser legs.

The [stitching](bake/characters/cyclists.py) follows the shin bones in the same draw as the frame and rider. The [lighting check](bake/verify-ankle-tape.mjs) isolates each band in the driver's view and compares it with a spectator looking across the beam and a driver with the lamp off. The [riding check](bake/verify-cyclists.mjs) follows the cranks through pedalling, coasting and stopping.

```sh
node --import tsx cities/leuven/bake/verify-ankle-tape.mjs http://localhost:8787 shots/ankle-tape
node --import tsx cities/leuven/bake/verify-cyclists.mjs http://localhost:8787 shots/cyclists
```

#### Foot placement at the car door

Walk up to the estate on [Martelarenplein](https://leuven.site/?roam=965.075,-152.113,-1.151&camera=third&pitch=-0.16&light=day&torch=off) or [on the slope](https://leuven.site/?roam=1041.339,-66.727,-1.322&camera=third&pitch=-0.16&light=day&torch=off). Press **E** or tap **Drive car**, then use **Cancel** when one shoe crosses the sill. The player steps back, the door shuts and the car stays available. This works until the door starts closing. An occupied vehicle still has its shorter cancellation window.

The [entry pose](../../web/src/game/carPose.ts) samples the four corners of each planted sole. Shallow surfaces set the pitch and roll. A steep edge supports the foot on its higher side. Passing cars and seated drivers skip these probes. At 15, 30 and 60 fps the test checks the actual shoe mesh against the sill, a level bay, grades in both directions and a 14 cm step. Keyboard and touch checks cancel a step, measure the stationary ankle and enter again.

```sh
npm test -- cities/leuven/tests/carStep.test.ts cities/leuven/tests/parkedCar.test.ts
node --import tsx cities/leuven/bake/verify-car-step.mjs http://127.0.0.1:8787 shots/car-step
node --import tsx cities/leuven/bake/verify-parked-car.mjs http://127.0.0.1:8787 shots/car-grade 'slope|cameras'
```

#### Paint in sunlight and under lamps

[Face the bonnet on Martelarenplein](https://leuven.site/?roam=970.70486,-153.515,2.0944&camera=first&pitch=-0.216&light=day&torch=off). Step sideways to move the sun across the green paint. Follow the wider band of sky along the doors. Set street lighting to Night and drive past the lamps.

The [clear coat](../../web/src/game/carPaint.ts) uses the street shadow maps, cloud cover and nearby lamps. It broadens the highlight as the bevel becomes smaller than a pixel. The [mesh test](tests/carPaint.test.ts) checks both vehicle detail levels and the tyre material. The [browser check](bake/verify-car-paint.mjs) measures the highlight before tone mapping in sunlight, in shadow and under a lamp, then repeats the sweep on mini.

```sh
npm test -- cities/leuven/tests/carPaint.test.ts
node --import tsx cities/leuven/bake/verify-car-paint.mjs http://localhost:8787 shots/car-paint
```

#### Rear-view mirror

[Walk up to the driver's door](https://leuven.site/?roam=965.075,-152.113,-1.151&camera=first&pitch=-0.16&light=day&torch=off). Choose **Drive car**, switch to first person and watch for bikes crossing the square behind you. On narrow screens the same view sits below the top controls. Try Night with Rain and reverse slowly with **S**.

The [mirror](../../web/src/game/rearMirror.ts) reflects the driver's eye through the tilted glass and clips the cabin at its surface. It renders a 288 × 76 image at most once every 30 ms, or 144 × 38 every 65 ms on mini. Switching cameras or leaving the car stops these draws. The [browser check](bake/verify-rear-mirror.mjs) moves a cyclist and a car with its lights on across the rear window during the reflection pass. It compares both sides of the reflected image and counts draws in the chase view.

The reflection skips complete road overlays outside its field of view using [bounds from the tile worker](../../web/src/engine/drapeOverlay.ts). It keeps the original paint order. For racks, façades and trees, the pass draws through the last potentially visible instance, then restores every count before the main view. The mirror and main view share the same GPU buffers. Check the first draw as well as a turn, since Three can cache the batch bounds when it first sees the mesh.

```sh
npm test -- cities/leuven/tests/rearMirror.test.ts
node --import tsx cities/leuven/bake/verify-rear-mirror.mjs http://localhost:8787 shots/rear-mirror
```

#### Looking around the cabin

[Start behind the estate](https://leuven.site/?roam=965.075,-152.113,-1.151&camera=first&pitch=-0.16&light=day&torch=off), walk forward and choose **Drive car**. Use **First person**. Hold **1** to look through the driver’s window, **2** to check the instruments or **3** to look across the passenger seat. Release to face forward. The same view works in the van.

Drag on the street or use the right stick for a smaller adjustment. On touch, keep one finger on the view while braking with the other. A locked mouse holds the glance for just over half a second after the last movement. **Reduced motion** skips the automatic sweep. [The camera](../../web/src/game/cabinLook.ts) turns around the seated eye without steering the front tyres.

```sh
npm test -- cities/leuven/tests/cabinLook.test.ts
node --import tsx cities/leuven/bake/verify-cabin-look.mjs http://localhost:8787 shots/cabin-look
```

#### Find the parked estate

[Walk up to the estate](https://leuven.site/?roam=965.075,-152.113,-1.151&camera=first&pitch=-0.16&light=night&torch=off). Choose **Drive car**, stop somewhere with room to open the door and choose **Park and exit**. Walk a few metres behind it, open **Explore** and search for **key**. **Find my car** shows the direct distance and sets a walking marker where you stepped out. **Cancel walk** clears that route. The remembered parking spot lasts for this street session and follows the original estate if you drive another car.

The [key](../../web/src/game/estateFinder.ts) gives a single amber pulse and a short directional chirp at most once in three seconds. Reduced motion skips the pulse. Muting effects silences the chirp. The [browser check](bake/verify-estate-finder.mjs) also places the estate near Oost, leaves it there through the normal controls, visits Spoed and checks the way back.

```sh
node --import tsx cities/leuven/bake/verify-estate-finder.mjs http://localhost:8787 shots/find-estate
```

#### Lost car at Oost

[Start outside Spoed](https://leuven.site/?roam=-2038.75821,376.88064,-1.18185&camera=first&pitch=-0.16&light=day&torch=off).
Open **Explore**, search for **Oost** and select **Lost car at Oost**.
Choose **Direct** for a 491 m walk. **Bike racks** takes a 581 m route past
the cycle shelter and across the bus lane at the line 11 crossing.
Both walks start clear of the reversing ambulance. The visitor and the
parking spot are fictional. The routes use the streets in this map release.

Follow the gold line on the minimap or press **J** for a compass heading and
distance to the next bend. Near Oost, tap **Key** or press **K** and listen
for the chirp. Follow the flash to the green estate and walk around the
back. Stand just behind the front passenger handle and press **E** to open
the door. All actions have buttons. **Cancel** clears the walk and **Done**
removes the visitor's car. Your own car stays where you left it.

[Walk both paths in the grid](tests/oostWalk.test.ts) and check the direct
walk in a browser. The browser check also starts the bike rack route on a
muted phone with reduced motion. The test compares the key's audio settings
at 5 and 35 metres in an offline context. At 35 metres the signal amplitude
is about 13% of the close value.

```sh
npm test -- cities/leuven/tests/oostWalk.test.ts
node --import tsx cities/leuven/bake/verify-oost-walk.mjs http://localhost:8787 shots/oost-walk
```

#### Swinging keys

Try [the green estate](#looking-around-the-cabin) and hold **2** while accelerating gently and braking. Look for the gold L below the ignition on the right of the steering column. It swings towards the windscreen when braking and towards the outside of a turn. In **Reduced motion** it hangs still.

[The key ring](../../web/src/game/keyFob.ts) follows the sprung body. A damped pendulum keeps the length fixed and takes steps of at most 1/240 second. Test the same sequence of starts, turns and stops at 15, 30, 60 and 120 fps. In the browser, check visibility through the spokes, distance to both knees and the hands at full lock.

```sh
npm test -- cities/leuven/tests/keyFob.test.ts
node --import tsx cities/leuven/bake/verify-key-fob.mjs http://localhost:8787 shots/key-fob
node --import tsx cities/leuven/bake/verify-cabin-view.mjs http://localhost:8787 shots/key-hands
```

#### Sound through the car door

Walk up to [the car at Martelarenplein](#looking-around-the-cabin) in **First person**. Choose **Rain** and raise **Ambience**. Get in, wait for the door to close and step out again. The high hiss of rain and tyres fades as the door shuts. The idle of your own engine stays clear. The chase camera hears the street outside.

[The cabin filter](../../web/src/game/cabinSound.ts) follows the actual door angle once the driver slides onto the seat. The [browser test](bake/verify-cabin-sound.mjs) measures its response at 160 Hz and 5,800 Hz with the car at rest. It checks that rain and road traffic use one filter on repeated trips, the engine still reaches the effects output when ambience is muted, and both bands return on exit. [The interruption test](tests/interrupt.test.ts) checks backing out of a handover.

```sh
npm test -- cities/leuven/tests/cabinSound.test.ts cities/leuven/tests/interrupt.test.ts
node --import tsx cities/leuven/bake/verify-cabin-sound.mjs http://localhost:8787 shots/cabin-sound
```

#### Dry footwells

From [the driver’s seat](#looking-around-the-cabin), choose **Rain** and hold **2**. The floor beneath the gauges stays dry while rings spread on the paving beyond the sill. The [shelter](../../web/src/engine/cabinRain.ts) moves with the suspension. It clips falling rain and the puddle effect inside the local car and van, leaving the water on the glass and tyre spray outside.

```sh
npm test -- cities/leuven/tests/cabinRain.test.ts
node --import tsx cities/leuven/bake/verify-cabin-rain.mjs http://localhost:8787 shots/cabin-rain
```

#### Windscreen wipers

[Approach the green estate at dusk](https://leuven.site/?roam=965.075,-152.113,-1.151&camera=first&pitch=-0.16&light=dusk&torch=off). Walk forward, choose **Drive car**, switch to **First person** and select **Rain** with **Full motion**. Watch the cycle racks and passing traffic through the cleared arcs. Water gathers on the leading edge and drains from the glass as the blades turn. The pause between strokes shortens as rain gets heavier. Switch to **Reduced motion** to park both blades and hold the central view clear. Turning off rain lets the blades finish their stroke.

The [wipers](../../web/src/game/wipers.ts) use the corners of the actual windscreen. The glass, hinges and two blades move with the sprung body. A single water draw includes two strips and up to 1,240 beads on High or 620 on Mini. Only the green station estate has powered wipers. [The browser check](bake/verify-wipers.mjs) compares the water in the swept area and outside it, checks the ridges at both ends of a stroke and keeps the rear mirror in view.

```sh
npm test -- cities/leuven/tests/wipers.test.ts
node --import tsx cities/leuven/bake/verify-wipers.mjs http://localhost:8787 shots/wipers
```

#### Street lights in the drops

Use the [windscreen wiper view](#windscreen-wipers) and watch the larger beads at the edge as a light passes. Each [drop](../../web/src/game/windLens.ts) shows an inverted patch of the filtered street. The driver sees it on wet glass with full motion. The renderer samples the first half-size bloom level after grading and tests the source and destination against the main depth buffer. This leaves the mirror and steering wheel alone.

The [browser check](bake/verify-wind-lens.mjs) puts a red and a blue light behind a bead, checks the reversal, blocks the whole view and checks the swept area. On a local M4, 16 alternating GPU batches of 18 draws gave about 0.004 ms per extra draw at 1440 × 900. Copying the half-size image first took about 0.10 ms per draw. At 320 × 680 on the same machine the results were about 0.001 and 0.079 ms. These isolated draws exclude the rest of the frame.

```sh
node --import tsx cities/leuven/bake/verify-wind-lens.mjs http://localhost:8787 shots/wind-lens
```

#### Rain on the side window

[Stand beside the green estate](https://leuven.site/?roam=967.097,-153.717,-2.72159&camera=first&pitch=-0.31&light=day&torch=off) and choose **Rain**. Look along the top seal for small drops. Larger ones roll down, collect beads and leave a narrow trail. Choose **Drive car** and watch the glass swing out. Brake to bend the moving trails forward. **Reduced motion** holds the beads still. The shared roof check hides them below the ring.

[Window water](../../web/src/game/windowWater.ts) follows one driver’s door at a time, including the van. It uses a single draw within 14 m of the current car, up to 196 beads on High or 98 on Mini. The browser check looks across the cabin and from the pavement, then places the same pane below and above the bridge.

```sh
npm test -- cities/leuven/tests/windowWater.test.ts
node --import tsx cities/leuven/bake/verify-window-water.mjs http://localhost:8787 shots/window-water
```

#### Reverse parking at Martelarenplein

[Start beside the green estate](https://leuven.site/?roam=965.075,-152.113,-1.151&camera=third&pitch=-0.16&light=day&torch=off). Walk forward and choose **Drive car**. Pull forward a couple of metres until the prompt changes. Stop with **Space** or **Brake**. Reverse with **S** or pull back on the stick. Brake again when the prompt appears. Try it from the driver's seat with **V**.

When lined up between the bicycle racks, the estate reverses at up to 2 m/s. Hold **Shift** for full reverse. A quick brake tap keeps slowing the car until it stops even if the tap crosses a frame boundary. Holding the brake for 170 ms or more lets you lift off and resume steering under power. The [parking check](bake/verify-station-bay.mjs) records when the cue appears, when the brake event arrives and how far the car travels before stopping. It waits an extra 230 ms on the second attempt.

The [blue bay](../../web/src/game/stationBay.ts) is a practice marking between the bicycle racks. The check mark requires a reverse approach, four tyres inside, a full stop and space to open the door. If someone steps in, wait for the bay to clear. Pull forward to retry at any time. Leaving the car ends the exercise.

```sh
npm test -- cities/leuven/tests/stationBay.test.ts
node --import tsx cities/leuven/bake/verify-station-bay.mjs http://localhost:8787 shots/station-bay
```

[Try reversing at night](https://leuven.site/?roam=965.075,-152.113,-1.151&camera=third&pitch=-0.16&light=night&torch=off). The two white [reversing lights](../../web/src/game/reverseLights.ts) sit under the red brakes. Watch them sweep over the blue border from behind the car. In first person, look for light on the racks in the mirror. The hatch hides the nearest paint. Brake to a stop and the white lights go out.

```sh
npm test -- cities/leuven/tests/reverseLights.test.ts
node --import tsx cities/leuven/bake/verify-reverse-lights.mjs http://localhost:8787 shots/reverse-lights
```

#### Braking on a phone

Hold the movement stick forward and to one side. Press **Brake** with your other thumb. You can steer through the stop. Release the pedal to drive again or tap it once to brake to a stop. The left-handed layout swaps the controls.

The [touch check](bake/verify-drive-brake.mjs) compares the map, speedometer, parking prompt, controls and rear glass in portrait and landscape with both layouts. It reverses the steering direction while the brake is down, then cancels both fingers together and each one separately. It logs the time from the touch to drawing the brake lights. Where the browser reports event timing, it also logs the delay until the next paint.

```sh
npm test -- cities/leuven/tests/driveBrake.test.ts
node --import tsx cities/leuven/bake/verify-drive-brake.mjs http://localhost:8787 shots/drive-brake
```

#### Station drive profile

The [chase camera](../../web/src/game/parkedCar.ts) takes one snapshot of nearby cars and one update of the mount transform for the 32 points between the driver and the camera. [The obstruction check](tests/vanSuspension.test.ts) pulls another car up behind the player and checks that the camera eases back when it leaves.

Run the [drive profile](bake/profile-station-drive.mjs) against a local build. The same 360 steps steer left, brake, reverse and stop. Each run reports median, 95th percentile and maximum display intervals and CPU times in milliseconds. Compare the rows in `frames.json` for tyre spin, seat and eye positions. Use a separate run with `--heap` to sample allocations and capture garbage collection events between the driving marks. For paired comparisons, a final directory argument can supply a previous build’s `index.html` and `assets` on the same local map.

```sh
node cities/leuven/bake/profile-station-drive.mjs http://127.0.0.1:8787 shots/drive-high high
node cities/leuven/bake/profile-station-drive.mjs http://127.0.0.1:8787 shots/drive-mini mini --heap
```

### Van suspension on Bondgenotenlaan

[Wait beside the courier route](https://leuven.site/?roam=840,-111.48,-1.318&camera=third). When the cream van slows beside you, press **E** to take the vehicle. Pull away, turn right and brake. The body pitches, leans and settles over all four wheels. Reduced motion keeps the chase camera level through the suspension movement.

[Replay the van handover](bake/verify-take-car.mjs) with the filter `cameras-van` for the touch and keyboard views. On a [simulated 9 cm crossing](tests/vanSuspension.test.ts), the largest vertical step of the chase camera fell from 12.6 to 6.9 cm at 30 fps, from 7.3 to 3.7 cm at 60 fps and from 3.7 to 1.8 cm at 120 fps. The wheels stayed on the road and the van settled within 0.65 seconds of coming to a stop.

#### Steering in multiplayer

With multiplayer on, [watch from the opposite pavement](https://leuven.site/?roam=838.4993,-117.2893,0.2528&camera=first&pitch=-0.12) while another player [takes the van](https://leuven.site/?roam=840,-111.48,-1.318&camera=third). Watch their hands as they turn the front tyres, straighten up and brake. A late steering update leaves the current turn intact. With no further updates, the driver holds the last reported angle.

[Replay one 80 ms delay at the station](bake/verify-steering.mjs) locally. The observer measures both grips in steering wheel coordinates and compares the column rotation with the front right tyre. The peak error at the grips stayed under 0.2 mm. These are simulation rates, with the time to submit a frame measured separately in desktop Chrome.

| Simulation rate | Peak wheel acceleration before | After | Frame submission p95 before | After |
| --- | ---: | ---: | ---: | ---: |
| 30 fps | 41.2 rad/s² | 35.7 rad/s² | 6.5 ms | 6.6 ms |
| 60 fps | 86.0 rad/s² | 41.9 rad/s² | 6.2 ms | 5.9 ms |
| 120 fps | 116.6 rad/s² | 46.5 rad/s² | 6.3 ms | 6.2 ms |

[Check the stop, packet gap and vehicle switch](tests/sharedRide.test.ts). For live local traffic use [the van handover](bake/verify-take-car.mjs) with the filter `cameras-van-stopped-keys` and `--peer`.

#### Wheel rotation in multiplayer

[Watch from the pavement](https://leuven.site/?roam=838.4993,-117.2893,0.2528&camera=first&pitch=-0.12) while another player [accelerates, reverses and stops the van](https://leuven.site/?roam=840,-111.48,-1.318&camera=third). The observer uses the distance travelled by the rear left tyre to recover complete turns between updates. The reported angle still determines the final position of the spokes.

[Replay the drive with two missing updates](bake/verify-tyres.mjs). The browser intercepts the room connection locally. Over 9.42 m forward and 4.84 m in reverse, the old animation turned the wrong way for 15, 30 and 60 frames at 30, 60 and 120 fps respectively. All three replays now show zero reversed frames and no drift while stopped. [Check the change of vehicle and a bend through the angle boundary](tests/sharedRide.test.ts).

#### Tyre spray in puddles

[Stand beside the junction at dusk](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off) and choose **Rain** under **Weather**. Look just behind the rear wheels of a passing car. To drive, [wait for the cream van](https://leuven.site/?roam=840,-111.48,-1.318&camera=third), press **E** and turn as you pull away. Other players see the spray if they have rain on.

[The spray](../../web/src/game/tyreSpray.ts) samples the puddle texture along each wheel track. The front wheels throw water in the direction set by their steering. Reversing flips the fan. The droplets fall under gravity and stop at the height where they left the road. They share one draw with up to 240 drops on mini and 896 on other settings. Reduced motion disables the spray.

[Check steering, dry patches, a jump in position and the particle limit](tests/tyreSpray.test.ts). [Compare frames from behind the van](bake/verify-tyres.mjs) at 30, 60 and 120 fps, then [watch from a second browser](bake/verify-shared-ride.mjs) during the keyboard and touch drives.

```sh
SPRAY=1 node --import tsx cities/leuven/bake/verify-tyres.mjs http://127.0.0.1:8787 shots/spray
SPRAY=1 node --import tsx cities/leuven/bake/verify-take-car.mjs http://127.0.0.1:8787 shots/spray-pair cameras-van-stopped --peer
```

#### First splash at the station

[Measure the first tyre spray](bake/verify-spray-start.mjs) in ten fresh Chrome profiles. The walk uses mini at 375 × 760, opens the station link, switches on rain and waits for a moving tyre to spray water. It clears the shower and repeats the test before returning to the map. The [WebGL trace](bake/firstDraw.mjs) records work on the main thread and browser frame intervals. It does not time the GPU directly.

On a Mac mini M4 at 60 Hz, the first splash compiled two shaders, linked one program, looked up five uniforms and sent 28,720 bytes of attributes and 12 bytes of indices. The second splash reused them. The 95th percentile interval was 17.2 ms on the first pass and 17.5 ms on the second, with no missed refreshes on either splash. Three additional runs with twofold CPU throttling also missed none. The spray still waits for a real wet contact before uploading.

Five refreshes were missed **before** the first splash across the ten runs. The dry comparison caught the same hitch without any rain. When the first traffic became visible, the tyre, van instrument needle and car glass linked three programs in one frame. It took 28.3 ms of main thread work. The dry comparison keeps the weather clear for 180 frames to isolate that arrival.

```sh
node --import tsx cities/leuven/bake/verify-spray-start.mjs http://127.0.0.1:8787 shots/splash
DRY=1 TRIALS=1 node --import tsx cities/leuven/bake/verify-spray-start.mjs http://127.0.0.1:8787 shots/splash-dry
SLOW=1 TRIALS=3 node --import tsx cities/leuven/bake/verify-spray-start.mjs http://127.0.0.1:8787 shots/splash-slow
```

#### Loading the station on foot

[Arrive on the pavement](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off) in a fresh browser. Walk forward as the view opens. Watch for the first walkers and the driver behind the windscreen. The [landing code](../../web/src/game/streetPrograms.ts) starts linking ground shaders while the grid loads, then uses the player’s rig to prepare the crowd. The [bus](../../web/src/game/buses.ts) uses the interval while its driver takes a seat to prepare the glass and cabin. [Larger character textures](../../web/src/game/pedestrian.ts) use image bitmaps where supported. The original image remains available if decoding fails.

[The station trace](bake/verify-station-start.mjs) opens a fresh Chrome profile at each width, presses **W** after the first street render and records the first ten draws in `frames.json`. Check the bus and pedestrian submissions separately from tile uploads. The fleet count includes buses awaiting drivers. The bus and walker times below measure the end of the first render containing their respective meshes. The complete view requires both plus an empty tile queue. Shader driver calls, uploads and submissions overlap within a frame.

Medians in milliseconds from six runs per build and width, alternating the order of the builds against the same local tiles on a 60 Hz M4 Mac mini using mini quality. Widths are browser viewports. Input starts at the key event timestamp. Arrival times start at navigation.

| Measurement | 375 px before | 375 px after | 1440 px before | 1440 px after |
| --- | ---: | ---: | ---: | ---: |
| First frame work | 307.6 | 135.8 | 377.9 | 199.0 |
| Slowest of the next nine frames | 394.4 | 222.2 | 367.7 | 242.3 |
| Walking character submissions at first appearance | 148.6 | 81.2 | 148.4 | 80.7 |
| First bus submissions | 31.5 | 8.4 | 29.5 | 5.6 |
| Key to movement | 16.9 | 10.0 | 18.9 | 16.7 |
| First interactive view | 949.4 | 826.4 | 1020.3 | 861.8 |
| First fleet objects | 1274.3 | 1125.1 | 1321.0 | 1149.8 |
| Bus visible | 2005.2 | 1720.6 | 1994.9 | 1709.5 |
| Walker visible | 2012.7 | 1720.6 | 1994.9 | 1709.5 |
| Complete view | 2105.9 | 1731.9 | 2194.1 | 1995.0 |

Several frames during the initial load still exceed one refresh. The slowest desktop key press took 47.7 ms to show movement, up from 21.3 ms. One grass draw still spent 19.5 ms on first use despite starting shader compilation early. The [first traffic test](bake/verify-first-traffic.mjs) measures a different event, the first visible **cars** after the initial crowd.

```sh
npm test -- cities/leuven/tests/streetPrograms.test.ts cities/leuven/tests/actorMap.test.ts
TRIALS=6 node --import tsx cities/leuven/bake/verify-station-start.mjs http://127.0.0.1:8787 shots/station-start
```

#### First step on the paving

[Walk forward at the station](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off). The paving has no grass, but the renderer used to submit an empty mesh and look up 38 shader inputs on that first draw. In one desktop run the driver had signalled completion 348 ms earlier and the submission still took 16.3 ms. The [landing code](../../web/src/game/streetPrograms.ts) now looks up those inputs when the shader finishes linking. [Street turf](../../web/src/game/streetTurf.ts) hides empty patches and keeps the previous roots when a view is briefly disabled.

Six fresh Chrome runs per build and width, alternating the order against `9385906` on the same local map. Mini quality, M4 Mac mini at 60 Hz. All times in milliseconds. The [trace](bake/verify-station-start.mjs) records the existing driver polls, the first lookup and the first submission separately. The longest waits for movement improved on desktop. Phone width showed no corresponding gain.

| Measure | 375 px before | 375 px after | 1440 px before | 1440 px after |
| --- | ---: | ---: | ---: | ---: |
| Median key to first movement | 14.2 | 14.6 | 16.9 | 15.9 |
| Slowest key to first movement | 15.6 | 16.8 | 42.0 | 19.8 |
| Median complete scene | 1429.8 | 1440.5 | 1652.9 | 1652.6 |
| Median empty grass submission | 2.3 | 0 | 2.7 | 0 |

At [the pond in Sint-Donatuspark](https://leuven.site/?roam=176.66,520.48,1.377&camera=first&pitch=-0.16&light=dusk&torch=off), the stationary comparison found 1,714 clumps, matching positions, scales and seeds on both builds at both widths. The first patch appeared on the third street frame in the final check. The new draw required no uniform lookups and took 0.1 ms at either width. Navigation and asset timing still vary. Compare the first patch by frame and check the root hash in `frames.json`.

```sh
npm test -- cities/leuven/tests/streetPrograms.test.ts
TRIALS=6 node --import tsx cities/leuven/bake/verify-station-start.mjs http://127.0.0.1:8787 shots/paving --prepared
node --import tsx cities/leuven/bake/verify-station-start.mjs http://127.0.0.1:8787 shots/pond-turf --park --prepared
```

#### First cars at the station

[Face the bus stops at dusk](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off) in a narrow window. The [traffic test](bake/verify-first-traffic.mjs) measures the first frame that submits road vehicles to the main camera, excluding shadows. It also checks the previous 30 frames, the preparation frames, leaving early and resuming from the map.

The first change spread work across the approach. On a Mac mini M4 at 60 Hz with Chrome at 375 × 760 on mini, ten fresh profiles per build gave the following results. Both builds submitted 33 vehicle draws on the first traffic frame.

| First traffic frame | Before | After |
| --- | ---: | ---: |
| 95th percentile frame interval | 33.4 ms | 17.4 ms |
| Median main thread work | 28.15 ms | 7.65 ms |
| Median vehicle submission time | 20.8 ms | 0.5 ms |
| Programs linked | 3 | 0 |
| Uniform lookups | 85 | 0 |

Away from the station, [street preparation](../../web/src/game/streetPrograms.ts) takes one wheel, pane or needle at a time from the first car already on its route. None of those preparation frames missed a refresh in this run. [The van loader](../../web/src/game/koerier.ts) omits the unused alpha channel on opaque parts so they share the wheel and body program with other vehicles. [The colour check](tests/koerier.test.ts) compares all the channels with the original model and checks every discarded alpha value. This test measures the approach after the first scene load. Loading the street itself can still take several long frames.

```sh
node --import tsx cities/leuven/bake/verify-first-traffic.mjs http://127.0.0.1:8787 shots/traffic
```

#### Traffic during a slow station arrival

A slow start can bring the cars into view before frame 24. Within 85 metres of the junction, [street preparation](../../web/src/game/streetPrograms.ts) now borrows a wheel, a window and an instrument needle from the estate already parked there. It starts the three programs during loading, resolves new uniforms on completion and leaves all the parts attached to the car.

The [traffic test](bake/verify-first-traffic.mjs) with **--slow** holds back the first street frame for 2.1 seconds to let the routes arrive, then runs the first 16 frames at the engine’s 100 ms step limit. Seven vehicles started on frame zero. The first visible traffic on frame 15 had nine vehicles in the scene and 30 draws in both builds. Six fresh profiles per build on the same Mac mini gave these medians.

| First visible traffic under load | Before | After |
| --- | ---: | ---: |
| Programs linked during car draws | 2 | 0 |
| Uniform lookups during car draws | 45 | 0 |
| Vehicle submission time | 12.8 ms | 0.5 ms |
| Main thread work | 31.5 ms | 22.2 ms |
| Interval to the following frame | 33.8 ms | 24.6 ms |

The slow case still exceeds a refresh. At normal speed, ten fresh runs kept the 33 draws, with no new vehicle links or lookups. The median interval was 16.7 ms and the slowest was 17.3 ms. These measurements cover the first visible traffic, excluding the delay imposed before loading.

```sh
npm test -- cities/leuven/tests/streetPrograms.test.ts cities/leuven/tests/koerier.test.ts
TRIALS=6 node --import tsx cities/leuven/bake/verify-first-traffic.mjs http://127.0.0.1:8787 shots/slow-traffic --slow --prepared
node --import tsx cities/leuven/bake/verify-first-traffic.mjs http://127.0.0.1:8787 shots/traffic --prepared
```

#### The next wave of traffic

A van can leave its route just before another needs the same model. The [traffic population](../../web/src/game/population.ts) keeps one reference per variant until it refreshes the routes, at most 1.5 seconds of play later. The [cabins](../../web/src/game/estate.ts) share clean geometry and materials. Each car gets its own moving parts, driver, suspension and dents. The [lifetime test](tests/trafficCabins.test.ts) checks the last van leaving, a new van arriving, a car still in use and exiting the street early.

At the same station view, the slow test logged each vehicle ID, model and position to a centimetre. They matched across all twelve runs. All five arrivals on frame 15 reused a body, up from four. An instrumented build spent 4.4 to 5.6 ms rebuilding the missing van, compared with at most 0.2 ms sampling the wheels. In six fresh runs of each production build on the Mac mini, the median time before drawing dropped from 13.65 to 9.5 ms. The median interval dropped from 22.35 to 21.25 ms. All 30 vehicle draws remained.

This still exceeds 16.7 ms under simulated load. A separate trace measured 9.4 to 11.3 ms rendering the main scene on that frame. At ordinary speed the ten runs kept 33 draws each, with a median interval of 16.65 ms and a maximum of 16.9 ms.

```sh
npm test -- cities/leuven/tests/trafficCabins.test.ts cities/leuven/tests/vanSuspension.test.ts
TRIALS=6 node --import tsx cities/leuven/bake/verify-first-traffic.mjs http://127.0.0.1:8787 shots/wave --slow --prepared --reuse
```

#### First draw of the crowd

[Stand at the station at dusk](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off). In the slow test the first crowd reaches the renderer on frame 1. A separate trace found 425 scans of skinned meshes in that frame. Three runs spent 104 to 120 ms just finding the bounds. Five drivers added another 35 scans one frame after their cars appeared.

[Each pedestrian](../../web/src/game/pedestrian.ts) now starts with a sphere that covers the moving body in the model’s own coordinates. It scales with the person. The crowd also skips binding the player’s board and bicycle animations. The [pose tests](tests/crowdBounds.test.ts) check every visible skinned vertex during walking, sitting, steering and opening a car or van door. The player retains separate camera handling.

Six fresh profiles of each build at 375 × 760 on mini, Chrome on the Mac mini M4 at 60 Hz. Median main thread times come from the [slow station test](bake/verify-first-traffic.mjs). Both builds kept the same nine drivers, vehicle positions, five reused bodies and 30 vehicle draws.

| Event | Before | After |
| --- | ---: | ---: |
| First crowd | 227.9 ms | 117.75 ms |
| Vehicle arrival | 19.2 ms | 20.85 ms |
| New drivers | 15.95 ms | 7.5 ms |

All 35 driver bounds were ready before drawing. The median for both vehicle frames together dropped from 35 to 28.45 ms, measured by adding the two times in each run. The first of those frames was slower in isolation. The median interval at vehicle arrival was 23.65 ms under simulated load. That frame still needs work.

At ordinary speed the second street frame took 62.2 ms before and 61.9 ms after. The frame after the first visible cars dropped from 13.1 to 5.75 ms. Both builds kept a median interval of 16.7 ms at the first visible vehicle draw. None of the twenty visits missed a refresh there. The test reports local timings and asserts only scene invariants.

```sh
npm test -- cities/leuven/tests/crowdBounds.test.ts cities/leuven/tests/rainwear.test.ts cities/leuven/tests/takeCar.test.ts
TRIALS=6 node --import tsx cities/leuven/bake/verify-first-traffic.mjs http://127.0.0.1:8787 shots/drivers --slow --prepared --reuse --bounds
```

#### First raincoats at the station

[Look toward the bus stops](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off). Let traffic arrive in clear weather, then select **Rain**. As the shower builds, [the renderer](../../web/src/game/streetPrograms.ts) prepares one hood and one skinned coat on separate frames. It borrows the geometry from [a pedestrian in view](../../web/src/game/population.ts). The other walkers can share both programs. [The gait test](tests/rainwear.test.ts) checks that the sleeves, headwear and stride still follow the original animation.

The [browser test](bake/verify-first-hood.mjs) waits 180 frames before starting the shower. It records both the first visible rainwear and the frames leading up to it. Ten fresh Chrome profiles per build at 375 × 760 on mini, 60 Hz Mac mini M4, gave these results.

| First shower | Before | After |
| --- | ---: | ---: |
| Median main thread work on the first coat frame | 22.6 ms | 5.4 ms |
| Programs linked on that frame | 2 | 0 |
| Uniform lookups on that frame | 87 | 0 |
| Longest main thread work before that frame during the shower | 10.7 ms | 14.5 ms |
| Longest frame interval from the first rain through the first coat | 25.8 ms | 17.6 ms |

Neither build missed a refresh in this sample. The test also clears the weather and repeats the shower. The two shorter checks interrupt the first wet frame by changing the weather back or leaving for the map.

```sh
node --import tsx cities/leuven/bake/verify-first-hood.mjs http://127.0.0.1:8787 shots/hood
TRIALS=1 CANCEL=clear node --import tsx cities/leuven/bake/verify-first-hood.mjs http://127.0.0.1:8787 shots/hood-clear
TRIALS=1 CANCEL=map node --import tsx cities/leuven/bake/verify-first-hood.mjs http://127.0.0.1:8787 shots/hood-exit
```

### Reflections on the station approach

[Look down Bondgenotenlaan at night](https://leuven.site/?roam=1001.8,-141.8,0.89855&camera=first&pitch=-0.16&light=night&torch=off). Select **Rain** and wait for a car to turn onto Tiensevest. The two strips of light follow its headlamps across wet asphalt. The paint on the crossing and the pavement texture break up each reflection.

[Reverse on wet paving at the station](https://leuven.site/?roam=965.075,-152.113,-1.151&camera=third&pitch=-0.16&light=night&torch=off). Choose **Rain**, walk forward and press **E** to drive. Pull forward until the prompt changes, brake with **Space** and hold **S**. Look just inside the red streaks for two shorter white reflections. Each follows the height of its own lens as the body pitches. The [reflection check](bake/verify-reverse-reflections.mjs) isolates each light on the same frame and checks both keyboard and touch.

```sh
node --import tsx cities/leuven/bake/verify-reverse-reflections.mjs http://localhost:8787 shots/reverse-reflections
```

The ground shader shares four lamps between the two nearest vehicles facing towards or away from you, including your own car in chase view. When the reversing car is closest and the camera is behind it, all four paths go to its rear lights. [Check both lamps, a wall and a stationary car](tests/wetHeadlights.test.ts). [Replay the turn](bake/verify-wet-headlights.mjs) to compare the same view with and without the effect. On mini in desktop Chrome, both runs measured 16.7 ms at the 95th percentile over 90 frames. Clearing the rain disables the effect.

[Stand behind traffic approaching the junction at dusk](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off). Select **Rain** and watch a van brake. The two red strips on the street brighten as it slows down, hold at the stop and fade to the running lights as it pulls away. The model uses actual deceleration in traffic and the brake pedal in the vehicle you drive.

Pass `--brakes` to [the same walk](bake/verify-wet-headlights.mjs) to check the red component at the stop and through the turn. Over 90 frames of the same turn on mini, the 95th percentile was 16.8 ms with the reflections off and 16.7 ms with them on.

#### Twenty laps by the station

[Loop around the same kerb on mini](bake/verify-rainy-turn.mjs) in rain at dusk. After two warm-up laps, hold **W** and **Right** for 20 circles at a fixed simulation step. The walk records the intervals between browser frames and the time spent submitting each frame. It saves the ten nearest street lights in `lamps.json` for comparison. [Compare the cached lookup against a full map scan](tests/nearbyProps.test.ts), including the exact 85 m boundary and removed bikes.

On this desktop in Chrome, the 2,400 measured frames gave the following results. The cars and buses vary between runs.

| Measure | Full scan | Nearby candidates |
| --- | ---: | ---: |
| Frame interval p95 | 16.7 ms | 16.8 ms |
| Worst interval | 16.8 ms | 16.8 ms |
| Intervals over 33.34 ms | 0 | 0 |
| Frame submission p95 | 7.0 ms | 7.1 ms |
| Textures at finish | 179 | 179 |
| JS heap after collection | 103.45 MiB | 103.55 MiB |

Run separately with `--sample` for a four-lap Chrome allocation profile. The largest single allocation site was the scan over the city prop list, estimated at 96 MB. The revised lookup reuses nearby indices until the player moves more than 24 m on either axis. Total sampled allocations fell from 657 MB to 530 MB. The ten street lights were identical, both colours of vehicle reflection appeared and frame times were effectively unchanged.

A follow-up [route sampling check](tests/routeSamples.test.ts) covers forward and reverse turns, stops, repeated points and independent results for different travellers. Each lookup uses the returned point to sample both sides of the bend. The same four-lap profile estimated 96 MB of allocations under `Path.at` before and 8 MB after. The total estimate fell from 525 MB to 431 MB. In the separate 20-lap runs the ten lights matched exactly, p95 was 16.7 and 16.8 ms respectively, and both peaked at 16.8 ms. Frame submission p95 went from 6.8 to 6.7 ms. The two runs ended with 178 and 179 textures and 103.08 and 103.43 MiB of collected heap respectively.

## Shop placement

The map snapshot contains 972 shop window records across 189 named streets and squares. The bake matches named street-level businesses to nearby walls facing the same street. The [fitting pass](bake/fit-windows.mjs) measures rendered wall triangles, adjusts widths and angles where masonry would hide a shop, and corrects two corner locations. Placement, extent and occupancy are estimates. Individually modeled fronts replace generic windows on Muntstraat, the market squares and at the walk-in shops.

## First walk

On a first visit, walk a few steps and turn to reveal the nearest action. Choose **Next** to skip a hint or **×** to dismiss the guide. On foot outdoors, **Settings → Replay walking tips** starts it again. The browser remembers seeing the guide separately from your visited places.

Press **M** to open Explore. Type to filter the activities, press **↓** to focus the first match and **Enter** to start it. **Tab** visits the activities and the bus planner. When the search field has text, **Escape** clears it first. Dismiss the menu with **Escape** to return focus to Explore, or press **Enter** there to reopen it. Release and press a movement key again to continue walking.

Under **Settings → Camera**, adjust **Look sensitivity** from 25% to 250% or turn on **Invert vertical look**. The browser remembers these controls for dragging, swiping and mouse look after a double-click. Arrow keys keep their usual speed.

On a touch screen, **Settings → Left-handed controls** puts the movement stick on the right. Jump, Bell and the flight controls move to the left. The minimap moves with the layout when the screen rotates.

The small street map shows a circle for your destination, a parcel for the next bakery delivery and two upward chevrons for rising air when paragliding.

Turn on **Settings → Larger text** for bigger instructions, bus stop names and actions. On narrow screens the stop name moves below the window so you can still see the bus display.

**Settings → Motion** follows your device by default. Choose **Reduced motion** for a steady running view, slower arrow turns and an upright bike. The camera keeps your angle as you approach Sint-Michielskerk or M Leuven and during the balloon tour. Choose **Full motion** to override the device setting. The browser remembers either choice.

Choose **Belgian AZERTY** in Settings for **ZQSD** movement. **W** takes the second action, **C** mounts or dismounts a bike and **Space** lifts the paraglider. On the piano and organ the octave begins on **Q** with **Z** for C♯. Choose **QWERTY** to restore the original labels.

In **Settings → Action keys**, choose a key for interacting, the secondary action, jumping or switching the camera. The jump key also lifts the paraglider, rings the bicycle bell and brakes a car. Reserved shortcuts stay out of the list. To swap two assignments, first free one key by choosing a spare. **Reset action keys** restores all four defaults and keeps the keyboard layout.

With a standard controller, move with the left stick and look with the right. **A** interacts, **B** takes the second action, **X** jumps or lifts, **Y** changes camera and the left bumper runs or descends. **Menu** opens Explore. Use the directional pad to focus a button, **A** to choose it or **B** to close the menu. **View** returns to the map. Release sticks and buttons after reconnecting.

### Turning past a wall

[Start on ’s Meiersstraat](https://leuven.site/?roam=139.454,182.78,1.3&camera=third). Hold **←** until the camera pulls in and clears the corner, then turn back with **→**. On foot and on a bike, the camera moves in immediately and eases back into position. Reduced motion keeps the previous constant return speed.

On one local [two-way sweep](bake/verify-close-camera.mjs) at minimum quality, the largest frame-to-frame change in outward speed fell from 10.8 to 1.7 m/s on foot and from 12.8 to 0.6 m/s on the bike. Those numbers depend on the exact frames sampled. [The timing tests](tests/walkCamera.test.ts) compare the same opening at 30, 60 and 120 fps.

## Spoken directions

The live status regions announce a new marker, arrival, boarding and each stop change. Bus and train announcements stay separate from the speed, distance and countdown displays. Activity updates include shop stamps, the tasting trail, the bread run, bouquet delivery, penalties, the boat course, zipline, landing and flight rings. Clearing a marker silently cancels the route.

The [Guidepup virtual screen reader walk](bake/verify-screen-reader.mjs) uses Chrome and records speech in `reader.json`. Set a marker for Grote Markt, walk, jump to Station Leuven, ride bus 1 to J.Stasstraat and finish the five Muntstraat courses. The marker, arrival, boarding, stop and completion each produced one spoken message. Six different marker distances, ten changing bus distances and fifteen repeated keydowns during a held C–E–G chord added no speech. This covers the virtual reader. Timing and voice behaviour on platform readers may vary.

## Saved progress

Open **Settings → Saved progress** and choose an activity. The panel reads the current score, number of items or jacket status in this browser. You can cancel, change the selection, or choose **Clear and reload** to start a fresh session without that record. Reloading discards unfinished work. Both copies of postcard progress belong to the same activity. Manage the position for **Resume here** separately in Explore.

The [320 px touch check](bake/verify-local-progress.mjs) clears a picture quiz best of three, reloads and checks the jacket, recording and both postcard formats byte for byte. It then removes the two postcard records together. Blocked writes leave the player in place. With storage disabled entirely, the panel explains why clearing is unavailable and Explore remains usable.

## Choosing a walk from the map

Select a building or search for a place on the aerial map. Choose **Set walking marker** in its details. The gold diamond marks the selection. **Free roam** starts the route at your last outdoor position, or at Grote Markt on a first visit. Double-click the map to choose another starting point.

Use **Map** to check the destination from above, then **Free roam** to continue walking. The marker stays until you arrive, replace it or clear it in Explore or with **×** on the map. A moving vehicle leaves a fixed marker at the position you selected.

## Skateboard lights

[Start on Ladeuzeplein at night](https://leuven.site/?roam=413,140,1.82&light=night). Press **B** or choose **Ride board**. The lamps brighten at dusk, white in front and red behind. They lean with the deck, stay attached when you jump and disappear when you step off.

[Watch both ends on the lowest quality setting](bake/verify-board-lights.mjs). The local check opens two players, rides into a turn, jumps and dismounts by touch.

```sh
node cities/leuven/bake/verify-board-lights.mjs http://127.0.0.1:8787 shots/board-lights
```

## Sunlight on Grote Markt

[Face Sint-Pieterskerk in daylight](https://leuven.site/?roam=95,73,0.87&camera=first&pitch=0.13&light=day&torch=off). In **Clear** weather with full motion, watch the pale stone and paving for about half a minute. Turn around and [look up above the roofline](https://leuven.site/?roam=94,72,2.9087&camera=first&pitch=1.052&light=day&torch=off) to see the sun slip behind the cloud. **Showers** fills more of the sky. Reduced motion stops the drift.

The [cloud layer](../../web/src/engine/streetClouds.ts) moves with the wind, independently of the clock that wraps once an hour. A ray from the eye and a ray from a surface towards the sun sample the same layer. The [browser check](bake/verify-cloud-shadow.mjs) compares the disc, wall and ground from two points in the same cloud passage, then tries rain, a dusk turn, a saved location and the touch stick.

```sh
npm test -- cities/leuven/tests/streetClouds.test.ts
node --import tsx cities/leuven/bake/verify-cloud-shadow.mjs http://127.0.0.1:8787 shots/clouds
```

## Contact shadows at the station

[Look across the kerb and the feet of passers-by](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=-0.24&light=day&torch=off). Compare clear weather and rain, then [look up at the balcony rails](https://leuven.site/?roam=-74.94749,-196.55664,2.03837&camera=first&pitch=0.68&light=day&torch=off). A thin object should keep its own light, even where all the surrounding pixels belong to a different surface.

The [filter](../../web/src/engine/post.ts) samples the centre and up to eight neighbours. [Check the shaders](bake/verify-contact-shadows.mjs) on an isolated foreground sample, then compare the raw and filtered PNGs for dry stone, rain, railings and the touch layout. On the isolated sample the old blur turned 191 out of 255 into zero. The new one returns 191 with either an even or an odd depth texture width. The test also checks the distance falloff on the GPU and captures a frame with occlusion disabled.

```sh
npm test -- cities/leuven/tests/contactShadows.test.ts
node --import tsx cities/leuven/bake/verify-contact-shadows.mjs http://127.0.0.1:8787 shots/contact-shadows
```

## Timing the wet station turn

[Look across Martelarenplein at dusk](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off). Choose **Rain** and use the browser console to run `await lb.e.timePasses(180)` during a slow turn. The [timer](../../web/src/engine/passTimings.ts) loads on request. The game removes its measurement hooks when the sample finishes. The [repeatable turn](bake/verify-pass-times.mjs) writes JSON for two passes and a touch check. The second turn disables the reflections option, which also controls light shafts. Swap the order in a separate run before attributing a speed change to either effect.

- Each frame records its CPU duration, the interval to the following frame and CPU submission time for each group of draws. The five longest intervals retain their frame numbers and pass breakdown. A gap before rendering can come from loading assets or simulation.
- With [WebGL 2 timer queries](https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/), the capture alternates whole frames and individual groups. Each frame has at most one query. Null means missing or invalid data. Browsers without the extension get CPU timings only.
- GPU elapsed times can include overlapping work. [ANGLE on Metal](https://chromium.googlesource.com/angle/angle/%2B/main/src/libANGLE/renderer/metal/QueryMtl.mm) ends a command buffer at a timer boundary. Even timing each level of bloom can change the measurement. Read the whole-frame result independently. The report flags possible overlap when the frequency-weighted pass medians exceed the whole-frame median by more than 15%. That flag is a heuristic.
- The planar water reflection has its own target. Screen-space rain reflections and light shafts run inside the grade pass. The bloom entry covers the entire reduction and reconstruction chain. A pass that ran rarely may have CPU observations only.

```sh
npm test -- cities/leuven/tests/passTimings.test.ts
node --import tsx cities/leuven/bake/verify-pass-times.mjs http://127.0.0.1:8787 shots/pass-times
```

## Sunset and blue hour

[Face the library from Ladeuzeplein](https://leuven.site/?roam=413,140,-2.116&camera=first&pitch=0.207&light=dusk&torch=off). In **Explore**, search for **Sunset views** to look out across the rooftops. Choose **Next view** twice for the harbour. The sunset preset holds the light still. For the changing evening sky, select **Leuven time** in the street settings around sunset.

The [sky palette](../../web/src/engine/twilight.ts) approximates the light along the horizon, the glow towards the sun and the pink band above it. The disc follows the solar elevation through the horizon. The separate direction used to cast shadows has a 3.2° floor. The [evening walk](bake/verify-twilight.mjs) samples eight times from the balcony, visits the roof and canal, then returns to the player. The [postcard check](bake/verify-sunset.mjs) also exercises image export and restores the original lighting.

```sh
npm test -- cities/leuven/tests/twilight.test.ts
node --import tsx cities/leuven/bake/verify-twilight.mjs http://127.0.0.1:8787 shots/twilight
node --import tsx cities/leuven/bake/verify-sunset.mjs http://127.0.0.1:8787 shots/sunset
```

## Low sun on parked bicycles

[Stand beside the blue bicycle](https://leuven.site/?roam=203.57685,146.79485,-1.059&camera=first&pitch=-0.78&light=day&torch=off). In clear weather, compare the light under the frame at midday and in the morning. Press **E** to ride away. The parked shadow should leave with the bike. Look up at the [balcony railings on Mechelsestraat](https://leuven.site/?roam=-74.94749,-196.55664,2.03837&camera=first&pitch=0.402&light=morning&torch=off) and pan slowly across them.

Near the player, [parked frames and racks](../../web/src/game/parkedShadows.ts) join the existing static street shadow map. The [filter](../../web/src/engine/env.ts) adjusts the depth of each of four samples to the receiving surface before it blends them. Fine details such as individual spokes can still fall between texels. The [low sun check](bake/verify-low-sun.mjs) measures an unobstructed plane and the base of a one-metre panel at four sun elevations and three texel sizes, then checks the parked and mounted states.

```sh
npm test -- cities/leuven/tests/parkedShadows.test.ts
node --import tsx cities/leuven/bake/verify-low-sun.mjs http://127.0.0.1:8787 shots/low-sun
node --import tsx cities/leuven/bake/verify-street-shadows.mjs http://127.0.0.1:8787
node --import tsx cities/leuven/bake/verify-player-shadow.mjs http://127.0.0.1:8787 shots/player-shadow
```

## Station windows in puddles

[Look down the street from Martelarenplein](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=-0.24&light=dusk&torch=off). Choose **Rain** in the weather settings. Turn slowly past the windows, poles and moving vehicles. Watch the reflections near the edges of the screen and switch back to **Clear** to check the dry road.

The [puddle shader](../../web/src/engine/post.ts) uses up to 12 depth samples to find a surface crossing, three to narrow the interval and one to check the result. A foreground object that passes in front of the ray can produce a false crossing. The last check rejects large depth gaps there. Reflections also fade at the screen boundary and from 36 to 48 metres along the ray. Outside the view, [sky light and local headlight reflections](../../web/src/engine/ground.ts) remain on the road. Off-screen windows have no image to sample.

Rain rings and footsteps tilt the water surface in both horizontal directions. The [reflection test](bake/verify-puddle-ray.mjs) turns the viewer and the wave together through four headings. It checks the mirror direction against a flat control and replays the same frames beside the station and line 11 with and without the changing surface normals. The dry view must stay identical.

The [window test](bake/verify-wet-rays.mjs) measures 128 known depths in the running shader, checks a foreground obstruction and an empty view, and measures both fades. The [longer walk](bake/verify-rainy-turn.mjs) follows lights through 20 turns after warm-up.

```sh
npm test -- cities/leuven/tests/wetHeadlights.test.ts
node --import tsx cities/leuven/bake/verify-puddle-ray.mjs http://127.0.0.1:8787 shots/puddle-ray
node --import tsx cities/leuven/bake/verify-wet-rays.mjs http://127.0.0.1:8787 shots/wet-rays
node --import tsx cities/leuven/bake/verify-rainy-turn.mjs http://127.0.0.1:8787 shots/rainy-turn
```

## Wet cobbles on Naamsestraat

[Face south beside Pepas](https://leuven.site/?roam=-0.53,305,3.10652&camera=first&pitch=-0.31&light=day&torch=off). In the weather settings choose **Showers**. Press **C** to take the bike and ride towards the pale stones in the sunshine. Watch the little patches of reflected light on each stone as the road recedes.

The [paving shader](../../web/src/engine/wetPaving.ts) measures how much the surface slope changes across a pixel. It widens sharp highlights and reduces their peak where the camera can no longer resolve the shape of the stone. The [cycling check](bake/verify-glints.mjs) compares the filtered sun reflection with its original shape on the same stones in the same frame. It counts bright samples that stand out from their four neighbours and from the frames just before and after. The test isolates that highlight from passing traffic and rain, then records the ride with all the effects on.

```sh
npm test -- cities/leuven/tests/wetHeadlights.test.ts
node --import tsx cities/leuven/bake/verify-glints.mjs http://127.0.0.1:8787 shots/glints
node --import tsx cities/leuven/bake/verify-wet-surfaces.mjs http://127.0.0.1:8787 shots/wet-surfaces
node --import tsx cities/leuven/bake/verify-wet-headlights.mjs http://127.0.0.1:8787 shots/wet-headlights
```

## Light under the Grote Markt arcade

[Look through the arches at Grote Markt 16](https://leuven.site/?roam=-16.13501,53.75684,1.23081&camera=first&pitch=0.14&light=day&torch=off). Press **V** and walk towards Brusselsestraat. Compare the paving, the person walking and the pale masonry between the windows. The warm colour becomes more pronounced at sunset and gives way to the street lamps at night.

The [light model](../../web/src/engine/galleryLight.ts) estimates how much sky the roof hides and how much light reaches each bay from the brick buildings across the street. It uses the [same dimensions](../../shared/marketGallery.ts) as the three openings. The cloud shadow on the opposite wall affects the reflected daylight. This changes indirect diffuse light only. The model uses no per-tile data.

The [gallery walk](bake/verify-gallery-light.mjs) samples the ground, wall, piers, upper floor and open street under three lighting presets. It checks both ends of the fade and repeats the wall sample with a fixed cloud shadow. The [longer walk](bake/verify-market-arcade.mjs) checks the height of every step in both directions.

```sh
npm test -- cities/leuven/tests/galleryLight.test.ts cities/leuven/tests/marketArcade.test.ts
node --import tsx cities/leuven/bake/verify-gallery-light.mjs http://127.0.0.1:8787 shots/gallery-light
node --import tsx cities/leuven/bake/verify-market-arcade.mjs http://127.0.0.1:8787 shots/market-arcade
```

## Passing bicycle lights at the station

[Look towards the station crossing at night](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=-0.1&light=night&torch=off). Choose **Rain** and watch a cyclist pass the shop signs. The front lamp follows the fork and the rear lamp stays on the luggage rack. These small lights glow on passing bikes as the street lamps come on. Parked bicycles have unlit lenses.

The first [bloom filter](../../web/src/engine/bloom.ts) samples 13 points and reduces bright outliers after averaging groups of four. The widest blur fades in as the internal resolution increases. The [browser check](bake/verify-bloom.mjs) moves a small test light across two pixels in 16 steps at three widths. It measures the brightest sample, total brightness and a steady pale surface before looking for a cyclist at the crossing.

```sh
npm test -- cities/leuven/tests/bloom.test.ts cities/leuven/tests/riderSkin.test.ts
node --import tsx cities/leuven/bake/verify-bloom.mjs http://127.0.0.1:8787 shots/bloom
node --import tsx cities/leuven/bake/verify-wet-rays.mjs http://127.0.0.1:8787 shots/wet-rays
```

## Daylight at De Blauwe Kater

[Walk in from Mechelsestraat](https://leuven.site/?roam=-74.94749,-196.55664,2.03837&camera=first&pitch=0.1&light=day&torch=off). Step back and forth through the doorway twice. Inside, turn from the brass taps to the chandelier. The bar should gradually brighten and hold steady as you look up. Look back towards the street and the brightness should settle again before you step out. Compare the [saved bar view](https://leuven.site/?roam=-85.24632,-188.20870,1.96816&camera=first&pitch=-0.16&light=day&torch=off) in clear weather, rain and at night.

The [exposure control](../../web/src/game/shopExposure.ts) estimates the fraction of the view covered by the door and two windows. The daylight lift reaches 0.46 stops in the sheltered part of the room. When following a character it waits for the camera to pass through the doorway too.

```sh
npm test -- cities/leuven/tests/shopExposure.test.ts cities/leuven/tests/kater.test.ts
node --import tsx cities/leuven/bake/verify-bar-exposure.mjs http://127.0.0.1:8787 shots/bar-exposure
node --import tsx cities/leuven/bake/verify-pepas-light.mjs http://127.0.0.1:8787 shots/pepas-light
```

## Leaves in Sint-Donatuspark

[Look up through the canopy](https://leuven.site/?roam=176.66,520.48,-1.06&camera=first&pitch=0.53&light=morning&torch=off). Choose **Full motion** and **Clear**. Watch one spray against the sky. Its stem follows the bough and its tips turn in the gust. Rain dampens that smaller movement. Select **Reduced motion** to hold the canopy still.

Run `npm test -- cities/leuven/tests/leafBend.test.ts` to check the attachment points in both tree meshes. With the game running locally, `node --import tsx cities/leuven/bake/verify-leaf-bend.mjs http://localhost:8787 shots/leaf-bend` compares the same trees with and without tip movement on High and Mini. It checks still air, the wind clock wrapping and the shared wind and distance inputs for shadows.

## Morning mist in Sint-Donatuspark

[Stand beside the pond](https://leuven.site/?roam=176.66,520.48,-1.42&camera=first&pitch=0.25&light=morning&torch=off). Choose **Clear**, turn slowly from the path towards the [upper canopy](https://leuven.site/?roam=176.66,520.48,-1.06&camera=first&pitch=0.53&light=morning&torch=off) and stop. Check that the light between the branches stays still and that nearby people keep their outlines. In a shop the shafts fade as both you and the camera cross the threshold.

The [mist shader](../../web/src/engine/post.ts) takes nine samples along each viewing ray. It borrows some light from the two neighbouring fragments in the same quad. A relative depth difference of 2% cuts off that contribution. A trial with a 64 by 64 blue-noise texture improved a flat test patch but increased error among the trees. The shipped offsets use a fixed sequence computed from the pixel coordinates.

The [comparison](bake/verify-sun-mist.mjs) renders both versions against the same street depth and shadow map. It isolates the shafts, checks a sharp depth boundary and measures the smoothed squared error against a 72-sample reference. On the local seven-view park walk this error fell by 8.5%. The denser reference runs only in the check.

```sh
npm test -- cities/leuven/tests/contactShadows.test.ts cities/leuven/tests/shopExposure.test.ts
node --import tsx cities/leuven/bake/verify-sun-mist.mjs http://127.0.0.1:8787 shots/sun-mist
node --import tsx cities/leuven/bake/verify-wet-rays.mjs http://127.0.0.1:8787 shots/wet-rays
```

## First turn and first shower

[Look across the station at dusk](https://leuven.site/?roam=1005,-132,0.44192&camera=first&pitch=0.16&light=dusk&torch=off) and choose **Clear**. Turn from the shopfronts towards the clock. Switch to **Rain**, turn again and watch the spray from the passing tyres. Repeat on [Tiensestraat](https://leuven.site/?roam=203.57685,146.79485,-1.059&camera=first&pitch=0.16&light=day&torch=off).

The post-processing programs were already linked. The first draw of the drops and the tyre spray each took around 4–5 ms on the test Mac. The first turn also exposed signs, shelter glass, plants, bins and a pendant over Muntstraat. During [idle time](../../web/src/game/turnPrograms.ts) the renderer starts one material at a time with the street lights and HDR target. Narrow views skip the extra street fixtures. Changing the render target, exiting or running out of spare time leaves the remaining work for normal drawing.

Ten paired cold starts in local Chrome on an M4 Mac mini covered both locations, two portrait pairs and four pairs with parallel shader compilation disabled. In each run the first 120 frames swept the camera in clear weather. The next 120 repeated the sweep with rain. Times vary with the driver and loaded scenery.

| Measurement | Before | With idle preparation |
| --- | ---: | ---: |
| Links for the selected materials during the measured turns, total | 44 | 0 |
| Median time to the free roam controls | 1,685 ms | 1,665 ms |
| Median of the slowest frames in the first turn | 24.0 ms | 18.9 ms |
| Median of the slowest frames after selecting rain | 21.9 ms | 20.0 ms |
| Final program count, median | 79 | 80 |
| Median geometry and texture counts | 937 and 122 | 937 and 122 |

The single slowest dry frame rose from 26.3 to 33.8 ms. The latter was frame 73 at the station with parallel compilation disabled. The hall and hour hand still linked on that draw. The [browser walk](bake/verify-rain-switch.mjs) reports fresh programs, the first shower and a small touch view. Omit `--prepared` on a device with no idle callbacks.

```sh
npm test -- cities/leuven/tests/turnPrograms.test.ts cities/leuven/tests/streetPrograms.test.ts cities/leuven/tests/tyreSpray.test.ts
node --import tsx cities/leuven/bake/verify-rain-switch.mjs http://127.0.0.1:8787 shots/first-shower --prepared
node --import tsx cities/leuven/bake/verify-rain-switch.mjs http://127.0.0.1:8787 shots/first-shower-fallback --no-parallel
```

## Brusselsepoort

[Face uphill on Brusselsestraat](https://leuven.site/?roam=-1194.45,-363.1,0.887&camera=first&pitch=-0.163&light=night&torch=off) to see the lit underpass. To ride the whole crossing, start [east of the bridge](https://leuven.site/?roam=-1182.25108,-360.59656,1.19121&camera=first&pitch=-0.06&light=night&torch=off) or [on the ring](https://leuven.site/?roam=-1210.88788,-342.39803,-0.44549&camera=first&pitch=-0.147&light=day&torch=off). Press **C** for a bicycle and hold **W**. Turning in the overlap keeps you on your current level. In the overlap, **Copy location** remembers your level even when you look sideways. Compare [a view from above](https://leuven.site/?roam=-1199.68441,-365.86039,1.12651&level=upper&camera=first&pitch=-0.22&light=day&torch=off) and [the mural underneath](https://leuven.site/?roam=-1199.68441,-365.86039,-0.44670&level=lower&camera=first&pitch=-0.14&light=night&torch=off). Older links still use the direction. On a ramp or an ordinary street the position alone determines the road.

[The shared bridge](../../shared/rennes.ts) fits the two approaches to the height grid. The [road and wall shader](../../web/src/engine/rennes.ts) uses the same local axes. See [the source notes](SOURCES.md) for the crossing and the estimated grade.

```sh
npm test -- cities/leuven/tests/rennes.test.ts
node --import tsx cities/leuven/bake/verify-rennes.mjs http://localhost:8787 shots/rennes
node --import tsx cities/leuven/bake/verify-rennes-ride.mjs http://localhost:8787 shots/rennes-ride
node --import tsx cities/leuven/bake/verify-bridge-level.mjs http://localhost:8787 shots/bridge-level
```

### Brusselsesteenweg

Continue west from Brusselsepoort to the [motorway underpass](https://leuven.site/?roam=-1868.72678,-611.94000,1.23548&camera=first&pitch=-0.095&light=day&torch=off). The [cycle path](https://leuven.site/?roam=-1863.81118,-622.30329,1.23548&camera=first&pitch=-0.095&light=day&torch=off) and both carriageways stay below the [upper traffic lanes](https://leuven.site/?roam=-1884.37919,-650.57589,2.69869&camera=first&pitch=-0.095&light=day&torch=off). Try a turn in the middle to check the height.

```sh
node --import tsx cities/leuven/bake/verify-west-bridge.mjs http://localhost:8787 shots/west-bridge
```

The western ground tile already arrives from the [worker](../../web/src/engine/tile.worker.ts) by ownership transfer. [The bridge patch](../../shared/rennes.ts) now writes directly into four final arrays, skips collision triangles for the rendering pass and keeps the original index width unless the combined vertex count needs 32 bits. The two spans have identical positions, attributes, surfaces and index values. The 3,594 indices take 7,188 bytes instead of 14,376.

On an M4 Mac mini in Chrome, three alternating pairs per tier loaded the underpass and evicted and reloaded that tile five times each. Median first tile build went from 4.1 to 3.5 ms on both high and mini. The median reload went from 1.2 to 0.8 ms. Over the first 30 intervals around each reload, median p95 and worst frame were 18.1 and 21.3 ms before, 18.0 and 19.9 ms after on high. Mini went from 18.4 and 20.2 ms to 18.5 and 20.1 ms. These are warm returns. The first page load still included intervals over 170 ms.

### Checking steep approaches

[The approach survey](bake/approachSurvey.ts) ranks the original road segments by terrain slope in three tiles between the ring and Gasthuisberg. It checks the twelve steepest qualifying segments per tile and three full crossings at Brusselsepoort plus six at the motorway. Samples are at most 10 cm apart along each wheel path and the centre line. The marks on the ground follow the land triangles even under the bridge. The wheels must follow the visible road on their own level.

Run the report after changing a ramp or rebaking the city. Each new gap or step over 12 cm gets a location link. Append `--check` to fail on any such step. The [regression test](tests/approachSurvey.test.ts) applies the same limit on all 45 routes.

```sh
node --import tsx cities/leuven/bake/approach-survey.mjs --check
npm test -- cities/leuven/tests/approachSurvey.test.ts
```

## Spoed at Gasthuisberg

Open [Herestraat](https://leuven.site/?roam=-2043.59968,378.36394,0.45595&camera=first&pitch=0.18&light=day&torch=off) or search for **Gasthuisberg** in Explore. Follow the arrows through the right-hand lane of **Spoed UZ Leuven** on foot. Continue through the sliding doors to [reception](https://leuven.site/?roam=-2051.96127,361.31390,0.45595&camera=first&pitch=-0.11&light=day&torch=off). Turn left for the orange seats and the children's corner. Follow **Uitgang** to walk out. Press **E** or tap the action to jump between reception and the street.

Look left in the covered lane to see [the ambulances and folding stretcher](https://leuven.site/?roam=-2050.37,365.35,2.44&camera=first&pitch=-0.245&light=day&torch=off). The parked units face opposite ways. Take the clear aisle beside the green pillars to reach the waiting room.

[Watch the third ambulance reverse in](https://leuven.site/?roam=-2050.52300,367.35806,-1.88058&camera=first&pitch=-0.11&light=day&torch=off). Choose **Full motion**. Pan left towards the rear doors when the van parks. Two attendants bring an empty cot through the sliding doors and return it, then the van drives out. Each trip takes about a minute. Standing in the path can delay the manoeuvre. Reduced motion keeps the original parked vehicles.

The [separate model](bake/spoed_transfer.py) loads near the entrance. The [vehicle path](../../web/src/game/spoedTrip.ts) follows the rear axle around the bend and samples the apron at each tyre. The [animation](../../web/src/game/spoedTransfer.ts) lifts the rear step over the slope, swings the leaves and lowers the scissor frame. Both hands follow the rail through each pivot. This local scene yields to nearby players without changing the shared walk grid. The manoeuvre, crew and hall arrangement are fictional.

[Step into the bay at dusk](https://leuven.site/?roam=-2046.88,371.76445,0.45595&camera=first&pitch=-0.33&light=dusk&torch=off). Select **Rain** and face the sliding doors. Look down at the two damp tracks, then up at the glass as you approach. [The shader](../../web/src/game/spoedLobby.ts) reflects the ceiling fixtures in both surfaces using their local positions. The floor dries toward reception.

[Face Herestraat from inside the bay at night](https://leuven.site/?roam=-2048.87761,366.82958,-2.72572&camera=first&pitch=-0.013&light=night&torch=off). Choose **Rain** and **Full motion**. The amber signal washes the canopy and reflects in the wet wheel paths. The parked van keeps steady amber markers at night. With ambience on, listen for the low motor, tyres and short reversing tone. Walk through to reception and let the doors close. The engine should sound quieter and duller.

The [audio graph](../../web/src/game/spoedSound.ts) uses separate [spatial sources](https://developer.mozilla.org/en-US/docs/Web/API/PannerNode) for the van and sliding doors. Their levels [follow the motion](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/setTargetAtTime) of the wheel and door meshes. The [browser check](bake/verify-spoed-sound.mjs) taps the game's own audio, compares a fixed view with and without the indicator on dry and wet ground, and revisits the bay with reduced motion.

[Watch the doors from the orange seats](https://leuven.site/?roam=-2050.27999,359.60949,2.88376&camera=first&pitch=-0.205&light=day&torch=off). Choose **Full motion**. A visitor wheels in from the ambulance bay, stops at the low counter, turns and rolls back outside. The [arms and wheels](../../web/src/game/spoedVisitors.ts) follow the distance travelled on each side of the axle. Stand to one side to let the visitor through. Walk up to the counter and the receptionist looks up. Reduced motion keeps the visitors still and lets the doors open for you.

[Watch the wheelchair cross the mat](https://leuven.site/?roam=-2050.27999,359.60949,2.88376&camera=first&pitch=-0.205&light=day&torch=off). The [visitor material](../../web/src/game/spoedProbes.ts) uses the position and orientation of the animated parts to blend light from the street, the cool bay and the warm desk. Like a [diffuse light probe](https://threejs.org/docs/pages/LightProbe.html), it stores colour and direction. The coefficients are hand tuned. There are no additional shadow maps or scene captures.

The [probe check](bake/verify-spoed-probes.mjs) samples the installed shader every five centimetres through the door. It holds skylight constant when comparing the same three surface normals from two camera angles. It checks seat bounce against the open aisle and repeats the walk on mini in rain. On both quality settings the old fill changed by 0.110 in linear colour units during a turn. The new fill had no measurable shift in the half-float target. The largest step between positions was 0.0059.

The [Blender generator](bake/spoed.py) fits two sloping aprons to the street. The right portal is the walkable route. The public bay is level behind it. The [shared plan](../../shared/spoed.json) sets the floor height and the opening in the hillside. See [building references](SOURCES.md) for the shortened approach.

The building loads first. Three batches share window sections and rows of chairs through `EXT_mesh_gpu_instancing`. The two parked vehicles join within 55 metres, the visitors within 36 metres and the moving crew near the doors in Full motion. Leaving the neighbourhood detaches the building. One copy stays ready until the street session ends.

Run the [Spoed profiler](bake/profile-spoed.mjs) against a local production build with Chrome. It walks into the bay, turns, backs out and returns from line 11 five times on each quality setting. Compare the median, 95th percentile and maximum frame intervals and CPU render times in milliseconds. Check preparation links separately from links on first draw. Geometry bytes cover the model arrays and instance matrices. Program, geometry and texture counts cover the entire renderer.

Use `--bus` for the first view of line 11, `--no-parallel` to exercise synchronous shader drivers and `--no-bitmaps` for the ordinary image loader. The first frame timestamp is relative to navigation. Compare it separately from the longest gap between frames. The profiler reports the dimensions and latency of bitmap decodes, texture uploads above 2 ms and draws above 3 ms. These measurements overlap and should be read separately.

[Street maps and tree textures](../../web/src/engine/streetImage.ts) invert the vertical axis during [bitmap decoding](https://threejs.org/docs/pages/ImageBitmapLoader.html). The [actor loader](../../web/src/game/pedestrian.ts) reads embedded image bytes directly, retaining glTF orientation and straight alpha. If the browser rejects a conversion it can still load the original image. The [hospital wing](../../web/src/game/kritieke.ts) prepares its shaders before joining the scene. The low-resolution camera at line 11 can prepare two extra programs when the wing starts just outside the picture.

```sh
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/spoed.py
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/spoed_transfer.py
npm test -- cities/leuven/tests/spoed.test.ts cities/leuven/tests/spoedVisitors.test.ts cities/leuven/tests/spoedTransfer.test.ts
node --import tsx cities/leuven/bake/profile-spoed.mjs http://localhost:8787 5
node --import tsx cities/leuven/bake/profile-spoed.mjs http://localhost:8787 0 --bus --no-parallel --no-bitmaps
node --import tsx cities/leuven/bake/verify-spoed-transfer.mjs http://localhost:8787 shots/spoed-transfer
npm test -- cities/leuven/tests/spoedSound.test.ts cities/leuven/tests/roadSound.test.ts
node --import tsx cities/leuven/bake/verify-spoed-sound.mjs http://localhost:8787 shots/spoed-sound
node --import tsx cities/leuven/bake/verify-spoed.mjs http://localhost:8787 shots/spoed
node --import tsx cities/leuven/bake/verify-spoed-reception.mjs http://localhost:8787 shots/spoed-reception
node --import tsx cities/leuven/bake/verify-spoed-ambulances.mjs http://localhost:8787 shots/spoed-ambulances
node --import tsx cities/leuven/bake/verify-spoed-light.mjs http://localhost:8787 shots/spoed-light
node --import tsx cities/leuven/bake/verify-spoed-visitors.mjs http://localhost:8787 shots/spoed-visitors
node --import tsx cities/leuven/bake/verify-spoed-probes.mjs http://localhost:8787 shots/spoed-probes
```

## Street markings in hillside rooms

The [paving survey](bake/verify-room-overlays.mjs) pans across Spoed, Raffat, Zarza, Stadhuis and Pepas. Each sample holds one street frame, switches off [polygon offset](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/polygonOffset) for the road markings and restores it. A third pass rejects pixels that change independently of the overlay. The script also looks back through the open bay and compares road and aerial views outside.

A shallow angle can pull a road stripe through the rear wall. The [door plane](../../web/src/game/roomOverlay.ts) hides markings behind the entrance while the camera is inside one of the four affected rooms. The level Pepas floor is the control. This leaves the underlying terrain, route geometry and road through the door in place.

```sh
npm test -- cities/leuven/tests/roomOverlay.test.ts
node --import tsx cities/leuven/bake/verify-room-overlays.mjs http://localhost:8787 shots/room-overlays
```

## Gasthuisberg by bus

Get off line 11 at **Gasthuisberg Kliniek perron 1** or [start under the shelter](https://leuven.site/?roam=-1693.84653,51.69835,1.55&camera=first&pitch=0.04&light=day&torch=off). In Explore, select **Set a marker**, search for **ER** and choose **Spoed UZ Leuven**. Follow the gold line to the crossing, then to the entrance. To return, search for **lijn 11** and mark the platform. Either result also supports a direct jump. The route and bus stop follow the playable city.

The [shared platform](../../shared/gasthuisberg.ts) locates the shelter and both ends of the crossing. The [route](../../web/src/game/clinicRoute.ts) keeps those turns while simplifying the rest of the walk. The [test](tests/clinicRoute.test.ts) checks the alighting position and walks both ways on the collision grid. The [browser walk](bake/verify-clinic-route.mjs) covers both marker directions in Dutch and English, the raised signs, wet crossing, lamp positions, touch and saved progress.

[Stand opposite the middle bench at night](https://leuven.site/?roam=-1691.09826,53.87886,0.104&camera=first&pitch=-0.61&light=night&torch=off). Choose **Rain**, look for the ceiling strips in the wet paving and walk towards the glass to reach the dry area. Choose **Clear** and watch the drops stop while the reflections linger. The [roof projection](../../web/src/engine/clinicRain.ts) follows the grade and the wind. The [rain walk](bake/verify-clinic-rain.mjs) measures the waterline in both wind directions and checks the reflections on desktop and phone.

[Look along the edge of the roof](https://leuven.site/?roam=-1696.92358,51.04830,-1.74118&camera=first&pitch=0.04&light=night&torch=off). Select **Rain** and **Full motion**. Beads gather on the timber and catch the wind as they fall. Look down at the wet edge for the splashes. Set **Clear** and watch the last seams drain. **Reduced motion** holds the beads on the lip. The [runoff](../../web/src/game/clinicDrips.ts) uses one instanced draw with up to 108 droplets on high and 54 on mini. The [bus test](tests/clinicDrips.test.ts) follows line 11 in a crosswind. The [browser walk](bake/verify-clinic-drips.mjs) compares the same frame with and without the droplets and checks the end of the shower.

The [street furniture batches](../../web/src/game/streetInstances.ts) keep each visible row in layout order. On a walk, the renderer samples the floor again and sends just the span of changed transforms. A change to the number of visible items also refreshes the bounds. The [placement tests](tests/streetInstances.test.ts) cover the edges of the draw radius, a distant jump, terrain changes while away and multiple writes before the next draw.

```sh
npm test -- cities/leuven/tests/clinicRoute.test.ts cities/leuven/tests/binnenringbus.test.ts cities/leuven/tests/streetInstances.test.ts cities/leuven/tests/clinicRain.test.ts cities/leuven/tests/clinicDrips.test.ts
node --import tsx cities/leuven/bake/verify-clinic-rain.mjs http://localhost:8787 shots/clinic-rain
node --import tsx cities/leuven/bake/verify-clinic-drips.mjs http://localhost:8787 shots/clinic-drips
node --import tsx cities/leuven/bake/verify-clinic-route.mjs http://localhost:8787 shots/clinic-route
```

### Rails under the campus roofs

Try [Oost](https://leuven.site/?roam=-1734.47164,14.82017,1.83355&camera=first&pitch=-0.39&light=day&torch=off), [West](https://leuven.site/?roam=-2234.68000,357.93000,0.38955&camera=first&pitch=-0.39&light=day&torch=off) and [the platform handrail](https://leuven.site/?roam=-1696.63870,50.88786,0.01081&camera=first&pitch=-0.16&light=night&torch=off). Look across a rail as you sidestep. The outer strip should catch the sky while the face reflecting the ceiling stays darker. In rain, watch for jumps at the edges. At night, press **T** to check the torch still reaches the metal.

The [rail shader](../../web/src/game/shelterMetal.ts) intersects the reflection with the underside of each canopy. At West it fits both triangles through the raised corners. The result changes the sky contribution only. The test samples both eaves and compares nine positions 18 mm apart at each site. The largest adjacent change in the share of covered sky samples was 1.32 percentage points across desktop and Mini. Rails share the existing shelter batches.

```sh
npm test -- cities/leuven/tests/shelterMetal.test.ts cities/leuven/tests/clinicRain.test.ts
node --import tsx cities/leuven/bake/verify-shelter-metal.mjs http://127.0.0.1:8787 shots/shelter-metal
```

## Gasthuisberg by road

Start on [Ring Zuid](https://leuven.site/?roam=-1568,29.9,1.66164&camera=first&pitch=-0.04&light=day&torch=off). Compare [Oost beside the bus lane](https://leuven.site/?roam=-1680,59,2.12132&camera=first&pitch=-0.04&light=day&torch=off) and [West after dark](https://leuven.site/?roam=-2280,344,-1.76131&camera=first&pitch=-0.09&light=night&torch=off). Both car parks have signs and nearby covered racks, with [a bank of bicycles at Oost](https://leuven.site/?roam=-1732.62789,13.56323,2.20501&camera=first&pitch=-0.17&light=day&torch=off). The garages are scenery. The wayfinding reflects the playable roads and does not track construction or traffic diversions.

[Park at Oost](https://leuven.site/?roam=-1735.09371,17.88107,1.444&camera=first&pitch=-0.39&light=day&torch=off) or [park at West](https://leuven.site/?roam=-2236.605,357.70,0&camera=first&pitch=-0.39&light=day&torch=off). Press **C** to start cycling and **C** again to dismount in front of the rack. On touch, use **Ride a bike here** and **Dismount bike** in Explore. The blue bicycle goes into a free slot. After visiting Spoed, choose **Find my bike** in Explore. Follow the line and press **C** or tap **Remount bike** to ride away. Cancelling the walk keeps the spot. Starting a new personal ride elsewhere frees it.

The [parking code](../../web/src/game/bikeRack.ts) saves only a known rack and slot on this device. The [route tests](tests/bikeRack.test.ts) cover both walks from Spoed and all twelve free slots. The [browser walk](bake/verify-bike-rack.mjs) checks Dutch and English, reloading, both ways to remount and starting a new ride.

[Ride towards Spoed](https://leuven.site/?roam=-1993.19529,354.03338,2.02675&camera=first&pitch=-0.09&light=day&torch=off) with **C** and **W**. Watch the front wheel rise over the crossing and look right for the green drop-off posts by the entrance. The two raised crossings use a [shared ten-centimetre rise](../../shared/gasthuisberg.ts) for street travel and [painted paving](../../web/src/game/campusDetails.ts). The [browser walk](bake/verify-campus-details.mjs) tests the two approaches, a wet night, the bicycle racks, both directions across the platform lane and a touch visit.

[Face the Oost sign after dark](https://leuven.site/?roam=-1680,59,2.12132&camera=first&pitch=0.07&light=night&torch=off). Press **T** and pan sideways. Select **Rain** to see the lettering in the paving. The [sign material](../../web/src/game/signSheet.ts) returns light towards the torch or headlamp and fades as the viewpoint moves away from that axis. Its response is an artistic approximation of [retroreflection](https://highways.dot.gov/safety/other/visibility/nighttime-visibility-sign-retroreflectivity-frequently-asked-questions).

```sh
npm test -- cities/leuven/tests/campusDetails.test.ts cities/leuven/tests/clinicRoute.test.ts cities/leuven/tests/reflectiveSigns.test.ts cities/leuven/tests/bikeRack.test.ts
node --import tsx cities/leuven/bake/verify-bike-rack.mjs http://localhost:8787 shots/bike-rack
node --import tsx cities/leuven/bake/verify-reflective-signs.mjs http://localhost:8787 shots/reflective-signs
node --import tsx cities/leuven/bake/verify-campus-details.mjs http://localhost:8787 shots/campus
```

## Kritieke diensten 1

Look up at [the red wing on Ring Zuid](https://leuven.site/?roam=-1972.61316,344.61557,1.12170&camera=first&pitch=0.38&light=day&torch=off). The projecting glass reflects the same clouds as the street. Switch to night to see individual rooms light up, then visit [the white link in the court](https://leuven.site/?roam=-2052.60922,317.97666,-0.91275&camera=first&pitch=0.28&light=day&torch=off).

The [model](bake/kritieke.py) has three meshes and loads near the campus. The existing city walls still control walking. The [street renderer](../../web/src/game/kritieke.ts) adds flight clearance over the fans. The [browser walk](bake/verify-kritieke.mjs) checks the corner, courtyard, approach, ring, line 11 stop, opposite end and roof. The platforms are several blocks away and the intervening wings can hide K1.

[Start at the corner by Spoed](https://leuven.site/?roam=-1972.61316,344.61557,1.12170&camera=first&pitch=0.16&light=day&torch=off) and pan across the crossing. After the first street frame, [idle preparation](../../web/src/game/turnPrograms.ts) links the nearby campus signs and crossings. It uses separate idle callbacks to upload the skin and clothing textures that a short turn could expose. The search covers 44 metres in portrait and 60 in landscape. With no spare time the normal draw loads the textures.

Use `--campus` on the [turn profiler](bake/profile-motorcycle-turn.mjs) to measure the first street frame, both turns on the same page, slow GL calls and the number of textures. This mode compares a wide high view with a 320 px mini view. Each trial starts a fresh browser for each view. Compare the first turn against the repeat and check that work has not just moved to startup.

The [slat filter](../../web/src/game/slats.ts) keeps the actual blades and the timber boards at the line 11 shelter in close views. As the gaps become too small to resolve, the shader averages the material over the height of a pixel. The [moving camera check](bake/verify-slat-filter.mjs) compares the red channel of the linear base colour with and without filtering in the same draw. It checks close detail at 3.5 m and movement at 16, 37 and 63 m. It isolates the two surfaces so passing traffic cannot change the comparison.

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/kritieke.py
npm test -- cities/leuven/tests/kritieke.test.ts
node --import tsx cities/leuven/bake/verify-kritieke.mjs http://localhost:8787 shots/kritieke
node --import tsx cities/leuven/bake/verify-slat-filter.mjs http://localhost:8787 shots/slats
node --import tsx cities/leuven/bake/profile-motorcycle-turn.mjs http://127.0.0.1:8787 3 --campus > shots/campus-turn.jsonl
```

#### First second at K1

The [startup profiler](bake/profile-street-start.mjs) opens a fresh local Chrome process for each visit and alternates high and mini. Start with the uninstrumented build. Compare the time to the first render, its cost, the longest interval between the next 64 draws and the 95th percentile. All times are in milliseconds. Use a separate run to attribute delays because CPU sampling and GL timing change when work finishes.

```sh
node cities/leuven/bake/profile-street-start.mjs http://127.0.0.1:8787 3 > shots/k1-first.jsonl
node_modules/.bin/vite build --config web/vite.config.ts --sourcemap hidden --outDir "$PWD/shots/k1-build"
node cities/leuven/bake/profile-street-start.mjs http://127.0.0.1:8787 3 shots/k1-cpu shots/k1-build > shots/k1-detail.jsonl
```

In the detailed run, `early` groups the first second of CPU samples by the outermost call. The five longest gaps appear in `hitch` with that interval's samples and the slowest measured GL call on a mesh. The capture directory holds the raw profiles, long animation frames and timing spans. The GL spans sit inside the rendering spans and can overlap sampled CPU time. Compare them on the same timeline. The optional build directory supplies the exact client code and matching source maps. City data still comes from the local server.

Check the later gap around draws six to ten separately. [Walkers and platform visitors](../../web/src/game/poseQueue.ts) in the camera frustum or within 22 m get their first pose immediately. Other first poses share about 1.6 ms per frame, with at least one prepared each time. Turn back towards the street while the crowd loads. Anyone newly in view should appear on that frame even if the budget ran out. At Martelarenplein check the waiting passengers, bench visitors, passing cyclist and seated drivers. Repeat after leaving the area before the character model arrives.

The [detail loader](../../web/src/game/dressingCells.ts) groups the city file into 64 m squares. Each square holds four whole neighbourhood tiles, so preparing them separately preserves the order of local objects and sounds. It processes an 88 m margin before the sound and scenery updates and uses idle time for the next ring. Test with idle callbacks withheld, then jump between the platform and Spoed. Check that the crossing, bikes and platform reappear on return. Compare road height and collisions on the ride under Brusselsepoort.

```sh
npm test -- cities/leuven/tests/dressingCells.test.ts
node --import tsx cities/leuven/bake/verify-clinic-route.mjs http://localhost:8787 shots/dressing-return
node --import tsx cities/leuven/bake/verify-rennes-ride.mjs http://localhost:8787 shots/dressing-ride
```

Watch the gap **after draw four** while traffic loads. The [population update](../../web/src/game/population.ts) can now build one of three shared car bodies per frame after the first street view, until the route list arrives. The [first traffic test](bake/verify-first-traffic.mjs) checks the first arrivals and leaving early. Also check a cyclist and a takeover on a corrected route. Run the [handover test](bake/verify-take-car.mjs) with the filter `^estate-` to catch the queue on Bondgenotenlaan, upstream of the stop. Expect four passes covering moving and stopped cars on keyboard and touch. A filter that selects no routes fails. The route index skips heading calculations on plain paths only.

On an M4 Mac mini in Chrome, 15 alternating pairs of fresh starts per tier gave these medians in milliseconds. Mini used an emulated viewport. The largest stall fell, with a tradeoff in the 95th percentile as the work spread across earlier frames.

| Tier | First draw | Gap after draw four | Worst gap | 95th percentile | First nine gaps combined |
| --- | ---: | ---: | ---: | ---: | ---: |
| High | 669 → 667 | 76 → 59 | 76 → 71 | 51 → 54 | 365 → 350 |
| Mini | 663 → 668 | 72 → 58 | 73 → 67 | 53 → 57 | 350 → 342 |

#### First traffic during a quick turn

At [the K1 wing](https://leuven.site/?roam=-1972.61316,344.61557,1.12170&camera=first&pitch=0.16&light=day&torch=off), try turning around just as the first street appears. Run the same [startup profiler](bake/profile-street-start.mjs) with `--turn` to send a 782-pixel relative look movement after the fourth draw. Compare `firstNine` with the largest of the first 64 gaps to catch a stall that simply moved later.

The [route builder](../../web/src/game/routeBatch.ts) checks its two-millisecond budget after every 64 routes. It builds a private index, then publishes all the streets and station turns together. Leaving the street cancels it. Larger views start indexing during the model downloads and continue on the next animation frame. Mini waits for the vehicle models and yields between groups, using a timer where the scheduling API is unavailable.

We tried both start times with both ways of yielding. The selection rows compare the preferred combination for each setting to the previous build. The repeat rows use the combined change against the same baseline. Each row gives medians in milliseconds from 15 alternating pairs of fresh Chrome starts on the same M4 Mac mini. Five pairs include the turn. Mini emulates a phone viewport.

| Run | First draw | 95th percentile | Worst gap | First nine combined | Worst gap with turn |
| --- | ---: | ---: | ---: | ---: | ---: |
| Selection · High | 667.1 → 666.6 | 53.2 → 48.0 | 78.0 → 73.2 | 367.5 → 362.6 | 151.6 → 113.1 |
| Selection · Mini | 663.6 → 666.8 | 58.8 → 54.9 | 77.7 → 71.1 | 363.2 → 354.7 | 100.7 → 89.6 |
| Repeat · High | 672.7 → 675.7 | 56.1 → 48.4 | 73.7 → 82.1 | 368.3 → 364.2 | 147.4 → 116.8 |
| Repeat · Mini | 667.8 → 670.9 | 57.8 → 54.6 | 91.5 → 75.4 | 359.7 → 356.4 | 98.7 → 100.4 |

The 95th percentile and the first nine gaps combined fell in both trials. The repeat also showed a larger worst gap on High and a slightly later first draw on both settings. A fast turn still took more than 100 ms in some runs. Check those separately when changing the first material uploads.

The [exit check](bake/verify-first-traffic.mjs) holds the first decoded route list until the player leaves, verifies cancellation and resumes at the same location. [The cyclist check](bake/verify-cyclists.mjs) waits for the eastbound rider to enter the test lane.

```sh
node cities/leuven/bake/profile-street-start.mjs http://127.0.0.1:8787 1 --turn
TRIALS=2 node --import tsx cities/leuven/bake/verify-first-traffic.mjs http://127.0.0.1:8787 shots/traffic-return
node --import tsx cities/leuven/bake/verify-cyclists.mjs http://127.0.0.1:8787 shots/traffic-cyclists
```

#### What happens on the fifth frame

Turning east from K1 brings five finishes into the camera frustum together. The library, Fonske, a stone façade, café furniture and parasols each triggered a first-use wait. The [street renderer](../../web/src/game/streetPrograms.ts) starts linking one mesh per finish after the second street draw on landscape screens. It leaves the original meshes in place. The fountain's water and inscription load separately. Portrait screens skip the extra work.

In the first trial, starting the links during loading delayed the first High draw by 27 ms on the turn route. Starting just after the first draw instead increased the worst stationary gap from 73 to 89 ms. These are medians from the third trial on an M4 Mac mini in Chrome, in milliseconds. Each row alternates the original build and the new one. There were five pairs with the turn and ten stationary pairs per setting. Mini used an emulated phone. The cyclist column records when the first visible bicycle joins the scene, even if it is outside the viewport.

| Start | First draw | Cyclist | Gap after draw five | Worst gap | 95th percentile | First nine gaps combined |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| High · turn | 679.0 → 672.4 | 1075.9 → 1008.7 | 117.2 → 62.2 | 117.2 → 104.1 | 71.8 → 65.3 | 574.9 → 533.3 |
| High · still | 679.3 → 667.8 | 974.0 → 958.0 | 9.6 → 18.1 | 73.9 → 73.0 | 45.6 → 44.2 | 342.4 → 358.0 |
| Mini · turn | 669.2 → 655.3 | 883.3 → 884.8 | 68.1 → 72.4 | 99.9 → 101.8 | 66.4 → 66.0 | 484.0 → 498.2 |
| Mini · still | 678.7 → 670.7 | 886.8 → 880.5 | 29.7 → 29.0 | 69.7 → 68.6 | 51.7 → 53.1 | 337.6 → 341.2 |

For a closer look, add `--present` to a local [profile](bake/profile-street-start.mjs) with a capture directory. The first sixteen draws include CPU submission time for the post renderer, which includes the main scene, and a separate GPU query. Chrome joins each marked draw to its presentation by animation frame ID. Missing presentation events, disjoint timer readings and unavailable GPU queries leave null values. Tracing itself affects frame timing, so compare like runs.

```sh
node cities/leuven/bake/profile-street-start.mjs http://127.0.0.1:8787 3 shots/k1-turn --turn --present
node cities/leuven/bake/profile-street-start.mjs http://127.0.0.1:8787 3 shots/k1-still --present
```

In three traced High turns per build, the fifth draw's median CPU time changed from 97.3 to 46.3 ms, GPU time from 11.7 to 14.2 ms and the gap between the fourth and fifth presentations from 111.4 to 66.2 ms. Later frames can still stall for over 100 ms while loading people and portrait textures.

#### Portraits on the first turn

[Start at K1](https://leuven.site/?roam=-1972.61316,344.61557,1.12170&camera=first&pitch=0.16&light=day&torch=off)
and turn around. The crowd shares four pairs of [colour and normal maps](../../web/src/game/portraitMaps.ts).
The first view uses 344 × 368 images. Drawing a nearby wearer requests the
original pair from the JPEGs already in memory. At a 68° vertical field of view
that happens about 4.7 m away. All wearers of that face get the same upgrade.
The small pair is released and a pending turn skips those retired maps.

Use the turn and still commands above. In the JSON capture, `uploads` records
level-zero image submissions and the first upcoming draw. `bytes` counts
uncompressed RGBA8 pixels, excluding mip levels and driver overhead.
`firstFace` identifies the first submitted portrait and its draw. The
[close-up check](bake/verify-portrait-maps.mjs) switches between two lenses,
checks the actual image objects, then verifies that stepping back causes no
new transfers. The mobile check runs in an emulated viewport.

```sh
node --import tsx cities/leuven/bake/verify-portrait-maps.mjs http://localhost:8787 shots/k1-faces
```

Warming all eight full textures before the draw with
[initTexture](https://threejs.org/docs/pages/WebGLRenderer.html#initTexture)
still took 41–42 ms in upload calls. Decoding the full and small sets together
increased stationary frame gaps on High. With on-demand decoding, the median
first upload for all four pairs dropped from 61.8 to 3.9 MiB. The decoder
holds the compressed bytes until needed. Close views can still incur an
upload and may show a smaller image for a few frames. In one close-up check
three remaining pairs finished decoding within 56 ms on the M4.

Six paired cold turns and six paired stationary views per tier in Chrome on
an M4 Mac mini gave these times in milliseconds. Use the first street draw
as time zero for the first presented face. Gaps are between displayed frames
for draws 6–16, including frames that loaded other parts of the scene.

| Camera | First face | p95 gap | Worst gap |
| --- | ---: | ---: | ---: |
| Turning, High | 565 → 513 | 108 → 107 | 159 → 161 |
| Turning, Mini | 493 → 417 | 159 → 120 | 171 → 130 |
| Still, High | No face drawn | 56 → 64 | 79 → 81 |
| Still, Mini | No face drawn | 68 → 76 | 80 → 79 |

A second run without tracing used six more pairs per view. The median worst
gap between submissions in the first 65 draws on a turn went from 104 to
99 ms on High and 100 to 74 ms on Mini. Standing still, the corresponding
times were 71 → 72 ms and 71 → 69 ms. The stationary High run took 18 ms
longer from draw one to sixteen. The biggest improvement was the Mini turn.

#### Faces in mixed light

At [Pepas](https://leuven.site/?roam=-0.53129,301.24994,0.63755&camera=first&pitch=0.16&light=day&torch=off), press **E** and look towards the customers under the spotlights. Compare midday and dusk. At [the ER desk](https://leuven.site/?roam=-2050.27999,359.60949,1.38193&camera=first&pitch=-0.225&light=day&torch=off) watch the receptionist turn. On Brusselsestraat, check the edge of the arcade in third person.

The [portrait shader](../../web/src/game/skinWrap.ts) softens the transition from light to shade. It averages the diffuse cosine over a wider interval in red than blue and normalises each channel to retain its total energy. The direct light still uses the original cap shadow, normal map and specular response. The two Pepas ceiling tracks and the red sign add local diffuse light. The [hospital shader](../../web/src/game/spoedProbes.ts) applies the panel correction at the painted face vertices. Both are approximations inspired by [GPU Gems on diffuse wrap](https://developer.nvidia.com/gpugems/gpugems/part-iii-materials/chapter-16-real-time-approximations-subsurface-scattering).

```sh
npm test -- cities/leuven/tests/skinWrap.test.ts
node --import tsx cities/leuven/bake/verify-skin-wrap.mjs http://localhost:8787 shots/faces --gpu
```

The [comparison](bake/verify-skin-wrap.mjs) renders one fixed pose with the original light, with local lamps and with the full correction. Check the cap, hair, coats and walls in the matched views. On two runs of 12 views, all changes stayed inside the face mesh. The largest increase in mean absolute difference when swapping preview and original textures was under 0.03 on an 8-bit channel.

For each view, 24 alternating pairs of GPU queries timed just the head, seven draws per query. In Chrome on an M4 Mac mini, the median paired cost ranged from −0.021 to +0.094 ms at 480 × 480 and −0.007 to +0.052 ms at 240 × 240 with Mini emulation. The slowest increase was in the Pepas close-up. Allow for noise in the timings and recheck on physical phones.

#### Fitting the bridge approaches

After requesting the landing tile, the browser sends a copy of the height grid to a [tile worker](../../web/src/engine/tile.worker.ts). The worker [fits the roads](../../web/src/engine/bridgeDecks.ts) with the same terrain samples and approach code as the server. It returns two buffers, one for the full surface and one for the upper lanes. A walk that ends during the request ignores the result. The next walk can use the completed fit.

Compare the transferred arrays with the server calculation on the installed map. At [Brusselsepoort](https://leuven.site/?roam=-1199.68441,-365.86039,1.12651&level=upper&camera=first&pitch=-0.22&light=day&torch=off), reload both levels before riding in each direction. Repeat at the motorway.

```sh
npm test -- cities/leuven/tests/bridgeDecks.test.ts
node --import tsx cities/leuven/bake/verify-bridge-level.mjs http://localhost:8787 shots/deck-level
node --import tsx cities/leuven/bake/verify-rennes-ride.mjs http://localhost:8787 shots/deck-ride
node --import tsx cities/leuven/bake/verify-west-bridge.mjs http://localhost:8787 shots/deck-west
```

## Station clock at dusk

[Face the station on Martelarenplein](https://leuven.site/?roam=1027.65,-161.95,-1.3214&light=dusk) and look up above the central doors. The dial lights up with the street lamps. The hands keep Brussels time when you change the light in Settings.

[Compare the forecourt in daylight, at dusk and at night](bake/verify-station-clock.mjs). The check holds the time at 21:10 and approaches the entrance on foot before switching to a narrow screen.

```sh
node --import tsx cities/leuven/bake/verify-station-clock.mjs http://127.0.0.1:8787 shots/station-clock
```

## Find three landmarks

In Explore, search for Martelarenplein and choose **Find three landmarks**. Follow the sketch and clue on foot. Only the current stop counts. **Show gold route** adds directions for this stop and clears them when the next clue appears. **Cancel** leaves you where you are. A ride ends the walk.

Tap the chevron on the sketch to fold it into a numbered tab. Tap the tab to open it again. The gold route stays visible when the clue is folded, and reaching a landmark opens the next sketch. With a keyboard, focus the chevron and press Enter.

[Replay the turn towards the clock](tests/clockApproach.test.ts) at 15, 30 and 60 fps, with and without a 100 ms frame at the last bend. In the 17 December map check, all six runs arrived once between 7.95 and 7.99 seconds and finished within a millimetre of the clock pin. Keeping the old heading missed the pin and eventually reached a wall at every rate. No run crossed the wall. The missed turn is one possible explanation for a failed phone walk.

After the last stop you can see how many routes you used and play again. [Check an early visit, a hint and a full Dutch walk on a narrow screen](bake/verify-square-clues.mjs).

```sh
node --import tsx cities/leuven/bake/verify-square-clues.mjs http://127.0.0.1:8787 shots/square-clues --tabs
```

## Wet footprints at Leuven station

Set the weather to rain and walk from Martelarenplein through the central arch. Turn around inside the ticket hall to see the tread on the marble. The first six steps shed progressively less water. Each mark fades within nine seconds. The hall roof keeps the tiles free of raindrop ripples.

[Compare shoes and a skateboard in the hall](bake/verify-station-prints.mjs) and [check the edge of the roof](bake/verify-rain-cover.mjs) on a local build.

```sh
node --import tsx cities/leuven/bake/verify-station-prints.mjs http://127.0.0.1:8787 shots/station-prints
node --import tsx cities/leuven/bake/verify-rain-cover.mjs http://127.0.0.1:8787 shots/rain-cover
```

## Walking directions at the next bend

From [Leuven station](https://leuven.site/?roam=1013,-142,2.09235), choose **Explore → Set a marker → Ladeuzeplein**. The first right turn is 34 m away. A gold arrow above the minimap counts down to it. Left and right follow the route even if you look behind you.

The cue appears on foot for bends of at least 30° in the next 100 m. It clears when you leave the route while the game finds a new path. A straight-line distance alone gives no turn instructions.

[Check both turns, the skateboard, a detour and Dutch touch controls](bake/verify-walking-bends.mjs) on a local build.

```sh
node --import tsx cities/leuven/bake/verify-walking-bends.mjs http://127.0.0.1:8787 shots/walking-bends
```

## Getting unstuck

Press **M** or open **Explore** and choose **Return to clear pavement**. You step back along your route to a spot with room to move in every direction. If you haven't walked far enough yet, Explore offers **Go to Grote Markt** instead. Either choice keeps your stamps, visits, personal bests and destination marker.

## Resuming a walk

When you leave the street view, switch tabs or reload, the game remembers your last outdoor position on foot in this browser. Choose **Resume here** on the map or in **Explore**. Your next visit starts on foot even if you last played inside a shop, aboard a bus or in midair. A direct link still opens at its own destination.

Choose **Explore → Clear saved position** to forget the location and stop saving it. Choose **Remember position** on the street to switch it back on. Visits, stamps and other progress are independent of this setting.

## Street sound

Open **Settings → Sound**. **Effects** controls your own steps and actions. **Ambience** controls passing pedestrians and the sounds around you. Only the two nearest moving walkers can be heard and their steps fade out by eight metres from the camera. **Mute all** silences both channels. The browser remembers these settings.

[Walk from Oude Markt into Zeelstraat](https://leuven.site/?roam=-53,153,-1.978). Listen near the occupied tables for conversation, a glass or a fork against a plate. The voices are quieter in the morning and behind buildings. The browser only requests the recording near a group of diners with Ambience on.

The background voices in [Terras.mp3](static/game/Terras.mp3) come from [Crowd walla (french english) EXT by xkeril](https://freesound.org/people/xkeril/sounds/741283/) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)). The original was recorded outdoors in Nyon. Two excerpts were mixed to mono, filtered, compressed and retimed for the game. The [glass and cutlery](../../web/src/game/terraceSound.ts) are synthesised separately.

### First sound and first key press

Open [Raffat](https://leuven.site/?roam=7.45359,334.43347,-1.6543&camera=first&pitch=-0.16) in a fresh browser. Press **F** before moving. [The input check](bake/verify-first-input.mjs) compares that first press with clicking the button, tapping on a narrow screen, starting muted and simulating a browser without audio routing.

On one Mac mini in desktop Chrome at 375 px the first **F** took 114 ms to show the photo. The audio constructor took 94 ms and the photo draw took 1.2 ms. With [asynchronous output setup](../../web/src/game/audioOutput.ts) the picture appeared in 14 ms and the longest frame fell from 100 to 16.8 ms. The first signal at the game's compressor arrived after 157 ms, previously 153 ms. This measures the game mix before speaker playback. Simulating the original constructor path still gave a 100 ms frame.

Movement, looking, camera changes and the two photo clues can use [the browser's default output](https://developer.chrome.com/blog/audiocontext-setsinkid) asynchronously. The game waits for a gesture and skips startup when muted. Immediate musical notes and browsers without this option keep the existing audio path. [Test cancellation and fallback](tests/audioOutput.test.ts) and [return to the map twenty times](bake/verify-street-cleanup.mjs).

```sh
node --import tsx cities/leuven/bake/verify-first-input.mjs http://127.0.0.1:8787 shots/first-input
```

### Inside the station arch

[Approach the ticket hall](https://leuven.site/?roam=1050.907,-167.881,-1.3214), select rain and walk beneath the clock. The rain softens over the first few steps. A pair of short echoes follows each footfall on the marble. The echoes follow **Effects**, while the rain follows **Ambience**.

[Check the transition in both directions](bake/verify-station-sound.mjs) and [compare the levels for your steps and passing walkers](bake/verify-footsteps.mjs).

```sh
node --import tsx cities/leuven/bake/verify-station-sound.mjs http://127.0.0.1:8787 shots/station-sound
node --import tsx cities/leuven/bake/verify-footsteps.mjs http://127.0.0.1:8787 shots/footsteps
```

## Multiplayer

Open [the town hall side](https://leuven.site/?roam=40.459,83.932,1.39452) and [the opposite view](https://leuven.site/?roam=33.568,82.705,-1.7471) in separate browsers to face each other. Player numbers last for a single connection. **Map** removes your character. **Settings → Multiplayer** remembers your choice on this device. Play continues during an outage and reconnects automatically.

The free roam counter includes you. **1 online** means you're alone in the street session. Match the numbers above other players to their map markers.

One server holds up to 64 players and keeps only each player's latest pose in memory. It removes disconnected characters immediately on close or after 15 seconds of silence. The street draws the 12 closest players within 90 metres. Walking, riding a board and cycling use the same models as your own character. Other players appear a fraction of a second behind their own view. The game uses that time to smooth the movement between updates and matches footsteps to the distance travelled. Large jumps between locations appear immediately. Passengers and visitors inside the reading room or church are hidden from the street. Ambient traffic, attraction progress and time of day run independently in each browser. Nearby players share [vehicle handovers](#watching-a-vehicle-handover).

### Free roam chat

Press **Enter** with the street focused or tap **Chat** beside the online count. Type up to 160 characters and press **Enter** or tap the arrow. Everyone in the same free roam session can read messages, even across town. **Esc** closes the window and returns control to the street. The badge counts unread messages while the window is closed.

The latest message appears for seven seconds above the visible speaker, including you in third person. The bubble shows up to four lines. Read longer messages in the window. Bubbles follow other players within 50 metres and use the street’s wall map to check visibility. Press **H** for a clean view.

Tap the coloured sender button to mute someone. This removes their messages and bubble on your screen. **Unmute** brings back future messages. Mutes last for that player number during your street visit. Someone who leaves and rejoins has a new number. Turn off **Settings → Chat** to clear the window, stop delivery and hide bubbles while still seeing other players. The browser remembers this setting.

The server supplies the sender number and relays each message once, including back to its author. It limits bursts per player and per network address. It keeps no transcript. Each browser holds up to 50 lines until you leave the street or switch to solo. Messages sent while disconnected are missed. New arrivals start with an empty window.

### Finding another player

The north-up minimap shows other players in their nameplate colours. Coloured arrows keep pointing towards distant players when they leave the 60-metre circle. The white arrow shows your own heading. The gold dot marks your destination.

**Map** shows numbered pins for everyone in free roam. Tap a pin or an edge arrow to move the aerial camera to that position. Drag the map to look around or choose **Free roam** to rejoin the street. Map viewers count towards the city's online total but have no player pin. Aerial markers receive only current player numbers and game coordinates over the city stream. Historical playback does not record them.

### Returning to a taken vehicle

[Start near the station](https://leuven.site/?roam=967,-139.944,-1.318). Take an approaching bicycle, ride a few metres, then press **C** to dismount. Walk west along Bondgenotenlaan and return to the same side of the bicycle. Use **C** or **Remount bike** to ride away again.

[Check the original frame and wheels](bake/verify-return.mjs) during a 127 m walk each way. The keyboard route lines up with the dismount side before the last two metres. The touch walk approaches from the other side. Both walks check the original traffic slot and wheel motion after remounting.

```sh
node --import tsx cities/leuven/bake/verify-take-bike.mjs http://127.0.0.1:8787 shots/station-return 'station-(left|right)' --return
```

### Choosing a vehicle at the station

[Stand beside the van route on Bondgenotenlaan](https://leuven.site/?roam=840,-111.48,-1.318&camera=third). A bicycle may pass first. Wait for **Take van** and the green marker by the driver’s mirror. If the van has no room to open its door, an approaching cyclist can still offer **Take bicycle**. The chevron then points at the cyclist. [Look for a car farther down the avenue](https://leuven.site/?roam=830,-108.95,-1.318&camera=third). The traffic mix and arrival times can vary.

When the marker falls outside the screen, a hint gives the side or says the vehicle is behind you. Press **E** or tap to take the vehicle shown. If it leaves reach during a press, lift your finger and tap the new prompt. [The press tracks the actual vehicle](../../web/src/game/actionPress.ts) even when another car replaces it with the same label.

[Check all three prompts on a phone viewport](bake/verify-ride-offer.mjs), [test a blocked door and a change of target](tests/takeCar.test.ts) and [watch the van from a second browser](bake/verify-take-car.mjs).

```sh
node --import tsx cities/leuven/bake/verify-ride-offer.mjs http://127.0.0.1:8787 shots/ride-offer
node --import tsx cities/leuven/bake/verify-take-car.mjs http://127.0.0.1:8787 shots/ride-peer '^cameras-van-stopped-touch$' --peer
```

### Watching a vehicle handover

With **Multiplayer** on, meet on Ramberg or Bondgenotenlaan. Let one player choose **Take bicycle**, **Take car** or **Take van**. Both players see the same bicycle, car or delivery van, the occupant stepping away and the player taking the seat. The second player can join partway through and see the action in progress. After dismount, the last vehicle remains visible to nearby players while its owner stays on foot within 85 metres of it.

Vehicles occupied by other players stay under their control. If two players choose the same local traffic vehicle at once, the first claim received by the room wins. The other player stays on foot. Disconnecting removes that player's vehicle and both characters from the other view. A reconnect uses the current pose and a new player number.

The [second-browser check](bake/verify-shared-ride.mjs) records four views and tracks both characters, one vehicle per traffic slot, door and wheel movement and the final parking position. It disconnects and reconnects the owner before leaving through Map. Append `--late` to join during the action. Run each check separately on a local server.

## Dutch navigation

Open **Settings** and choose **Nederlands** in **Language / Taal**. **Verken** opens the guide. Search for *vliegen* to find the glider or *boot* to reach the Vaartkom. To switch back, choose **English** under **Instellingen**. The language changes immediately, including while riding a bike or sitting on a bus.

The street guide, travel prompts and control hints use the selected language. Place names still identify destinations, saved visits and shop stamps. The browser remembers the choice separately from keyboard layout and custom keys. This setting covers navigation. Individual attraction scripts and map content can still be in English.

The [language walkthrough](bake/verify-navigation-language.mjs) starts with two visits, a Boekarest stamp and a Belgian keyboard. It switches languages with a marked church, on a bicycle and on line 2. It also checks the bus search after getting off, switches from the rings to free flight, then reloads at 360 pixels wide to recover a boat and return to the quay.

## Guitar on Grote Markt

The easel reads “This is not Mayor Mohamed Ridouani.” in both language settings. The joke is a fictional street performance. The [Blender model](bake/busker.py) sits on a 45 cm wooden stool. The curls, glasses, smile and blue suit draw on [the city portrait](https://www.leuven.be/mohamed-ridouani), [Veto’s photograph at the station](https://www.veto.be/sociaal/mohamed-ridouani-beschuldig-me-niet-van-een-pamperbeleid/350386), [a seated interview](https://leuvendig.be/blog/van-stadsbeleid-tot-beauty-geheimen-een-uitgebreid-gesprek-met-onze-stadsleider) and [the view by the town hall](https://www.meermetmo.be/team/mohamed-ridouani). The model uses coloured geometry throughout.

The [original instrumental](static/game/GroteMarkt.mp3) starts on D major. The thumb and ring finger pick the opening bass and melody notes. The [score](bake/guitar_score.py) supplies the note times to both the [synthesizer](bake/grote_markt_guitar.py) and the [Blender rig](bake/guitar_performance.py). Across 36 bars of 6/8, the thumb and three fingers pick 291 notes. The fretting hand plays another eight by hammering on or pulling off. Watch him look down and shift up the neck around 44 seconds into the tune.

The [animation](../../web/src/game/streetGuitar.ts) follows the audio clock. While the sound is muted the hands keep playing. Switching sound back on resumes at the current note. A single sound source sits at the guitar’s soundhole and fades to silence 23 m away.

## Oudebaan 24 and the neighbouring houses

### Street View references checked 15 December 2026

Google Street View, September 2024. The camera labelled 29 faces [the plaque at 24](https://www.google.com/maps/@?api=1&map_action=pano&pano=qJbLnKcPVMx3e-42FDwrnA&viewpoint=50.8616638,4.7606484&heading=51&pitch=-29&fov=90). [Looking up](https://www.google.com/maps/@?api=1&map_action=pano&pano=qJbLnKcPVMx3e-42FDwrnA&viewpoint=50.8616638,4.7606484&heading=14&pitch=18&fov=90) and [back from 22](https://www.google.com/maps/@?api=1&map_action=pano&pano=7g4RoaIoJt4T0NTb3Rm8dQ&viewpoint=50.8616763,4.7607843&heading=318&pitch=12&fov=90) shows the soldier courses with three pale stones, paired planters, frosted door panels, downpipe, garage surround and the different colour of [26](https://www.google.com/maps/@?api=1&map_action=pano&pano=qJbLnKcPVMx3e-42FDwrnA&viewpoint=50.8616638,4.7606484&heading=350&pitch=12&fov=90). [Looking east](https://www.google.com/maps/@?api=1&map_action=pano&pano=7g4RoaIoJt4T0NTb3Rm8dQ&viewpoint=50.8616763,4.7607843&heading=30&pitch=13&fov=90) shows the tall glazed stair at 22 and low wall towards 20. [Across the road](https://www.google.com/maps/@?api=1&map_action=pano&pano=qJbLnKcPVMx3e-42FDwrnA&viewpoint=50.8616638,4.7606484&heading=165&pitch=5&fov=90) the short flues, narrow windows and dark garage share a common roofline. The [survey](SOURCES.md) locates the party wall. The two southern houses retain the wider, slightly eastward tile footprints. Brick tones, step depths, flowers, panel count and small fittings are estimates.

At [Bierbeekstraat looking west](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.8617679,4.7623083&heading=265&pitch=0&fov=80), September 2024, the adjacent entrances at 3 and 5 sit between broad windows and pale bands. The north side has open metal balcony rails and box dormers. At [the original road view](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.8616476,4.7601784&heading=266&pitch=0&fov=80), also September 2024, [the north side](https://www.google.com/maps/@?api=1&map_action=pano&pano=-XWuzw9-CWXNf3vudp7uVA&viewpoint=50.8616336,4.7602334&heading=337&pitch=0&fov=90) shows the white front gables of 30 and 32, the projecting porch, two cobbled drives, shrubs and tall grasses. [South](https://www.google.com/maps/@?api=1&map_action=pano&pano=-XWuzw9-CWXNf3vudp7uVA&viewpoint=50.8616336,4.7602334&heading=201&pitch=0&fov=90) shows the low hipped bungalow at 33 with a white sectional garage, recessed east wing, shutters and open drive between capped piers. [Looking east](https://www.google.com/maps/@?api=1&map_action=pano&pano=-XWuzw9-CWXNf3vudp7uVA&viewpoint=50.8616336,4.7602334&heading=86&pitch=0&fov=90) shows paired wires on slotted concrete poles, alternating lamp arms and grey kerbs. Wire sag, drain spacing, tree sizes, paving colours and the workshop roof are approximate.

The [Rozenlaan link looking east](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=50.8615801,4.7586281&heading=86&pitch=0&fov=80) opened at [2 Rozenlaan, June 2013](https://www.google.com/maps/@?api=1&map_action=pano&pano=Qz04sWe9dkoPeP2hJbv6mw&viewpoint=50.8616481,4.7586677&heading=86&pitch=0&fov=90). [44 Oudebaan, August 2009](https://www.google.com/maps/@?api=1&map_action=pano&pano=uSVCrMjy38qZe9FML0W58Q&viewpoint=50.8615844,4.7589131&heading=86&pitch=0&fov=90) gives a second angle. These older views show the hipped corner roof, fence line, hedges, south parking strip and overhead lines. Current finishes here remain uncertain. The 2025 winter aerial supplies the more recent plot and parking layout.

## Visiting the Stella Artois brewery

The game places an imaginary, level visitor route in the mapped factory at [number 20](https://geo.api.vlaanderen.be/geolocation/v4/Location?q=Aarschotsesteenweg%2020%20Leuven). The west doorway is on the street for easy access. The real tour enters elsewhere. The [Blender model](bake/stella.py) brings the reception and hall close together, with four kettles and rotating amber indicators behind the glass. The fittings, spacing and motion are illustrative. See the [photo studies](#photo-studies), [clearance tests](tests/stella.test.ts) and [two walks](bake/verify-stella.mjs).

## Deliver wafers to Ice Monki

Choose **Explore → Deliver wafers to Ice Monki → Pick up wafers**. You start at [Leuven station](https://leuven.site/?roam=1013,-142,-2.356). Walk or run along the gold line on the minimap. It updates after a detour. The outward walk is about 720 m. When you get to [the cone on the grass strip](https://leuven.site/?roam=1366.15,410.45,-1.4176&camera=first&pitch=-0.137), the parcel changes hands and the marker points back to the station. Return to the square for the finish.

Your receipt lists the metres you walked to Ice Monki and back, including wrong turns. It adds the two rounded distances. **Deliver again** starts a fresh count.

Choose **End delivery** to stop. Boarding a vehicle or setting another destination also ends the run. Pick up another parcel in Explore whenever you like. A delivery lasts for this visit and leaves stamps and photo walks alone.

The [route tests](tests/waferDelivery.test.ts) follow both legs through the walking grid. The [browser walk](bake/verify-wafer-delivery.mjs) takes several minutes. It includes a detour, boarding a bus, a round trip, another pickup and cancellation on a narrow touch screen.

```sh
node --import tsx cities/leuven/bake/verify-wafer-delivery.mjs http://127.0.0.1:8787 shots/wafer-delivery --receipt
```

## What went missing

Open Explore and search for La Filosofia. Choose **What went missing?** for three tables at Parkstraat 2. Study each table for five seconds or choose **No timer** and press **Ready** when you want to move on. Tap the missing item or press 1, 2 or 3. A wrong guess leaves the other choices open. A correct answer brings the item back.

The game takes two close-ups through each window under the dining room lights. Each round removes one plate, one bottle and one glass in a shuffled order. The street keeps its own time and lighting. [Check both settings and compare the pictures on desktop and phone](bake/verify-table-memory.mjs).

```sh
node --import tsx cities/leuven/bake/verify-table-memory.mjs http://127.0.0.1:8787 shots/table-memory
```

## Find the odd window

Open **Explore → Find the odd window** to visit [Lukemieke](https://leuven.site/?roam=172.95,544.84,-2.5952). The game frames the entrance and its two neighbouring panes in the current light. Read the clue, then tap a pane or press **1**, **2** or **3**. Choose **Hint** for another detail. You can try another pane after a miss. After the third clue, return to the street or open the puzzle again for a new attempt.

The [puzzle tests](tests/windowPuzzle.test.ts) cover retries and the route from the viewpoint to the entrance. The [browser check](bake/verify-window-puzzle.mjs) plays the three clues in English and Dutch and verifies that the postcard album and shop stamps stay intact.

```sh
node --import tsx cities/leuven/bake/verify-window-puzzle.mjs http://127.0.0.1:8787 shots/window-puzzle
```

## Fill your shopping bag

Pick **Explore → Fill your shopping bag** to visit [Méditerranée at number 52](https://leuven.site/?roam=761.5325,212.1133,-2.26329&camera=first&pitch=0.12). Pick the three products on the list by tapping the crate photos or pressing **1–6**. Tap a crate again to take that item out. **Undo** or **Backspace** reverses the last change. A correct bag offers a new list.

The six pictures are close-ups of the street model. The selection, colours, stems and shapes were designed for the game. [Check both lists, undo and the link](tests/marketBag.test.ts) and [play in English and Dutch](bake/verify-market-bag.mjs).

```sh
node --import tsx cities/leuven/bake/verify-market-bag.mjs http://127.0.0.1:8787 shots/market-bag
```

## Taking close-ups

**Find the odd window** and **What went missing?** share a second camera. It takes the picture without moving the street camera, the listener or the point used to load nearby buildings. If the browser loses the image, **Retry** repeats the shot. [Check the framing](tests/closeUp.test.ts) in portrait and landscape, then [interrupt a capture between pictures](bake/verify-table-memory.mjs).

```sh
node --import tsx cities/leuven/bake/verify-table-memory.mjs http://127.0.0.1:8787 shots/table-camera --close-up
```

## Shopfront photo walk

Open **Explore → Shopfront photo walk** and pick a detail. Look up at the arches above Lukemieke, frame the restaurant sign at La Filosofia, find the books at Acco, read the letters above Kaminsky and line up the cone at Ice Monki. Try [the book display](https://leuven.site/?roam=579.4654,431.674,-2.2608&camera=first&pitch=-0.084&light=day) first.

On foot, keep the detail near the middle of the frame until **Take postcard** appears. Press **P** or tap the button. **Save postcard** downloads the picture. **Walk to next** marks the next missing view on the map. **Choose view** lets you change the order or revisit a favourite. Each shop counts once. Clear this walk under **Settings → Saved progress** without losing the Dijle or Begijnhof photos.

If you take a postcard beside a detail and miss it, the preview names the shop and the subject. **Save postcard** still downloads the original. Choose **Frame this detail** to return to the viewpoint, then take another photo to collect it. Try [looking away from Acco](https://leuven.site/?roam=581.14,430.04,0.8793) and pressing **P**.

The [browser check](bake/verify-shop-walk.mjs) takes a picture looking the wrong way, saves a JPEG, repeats a stop, resumes after a reload and finishes in Dutch on a 375 px touch screen. The [framing checks](tests/shopWalk.test.ts) cover both camera shapes and missing models.

```sh
node --import tsx cities/leuven/bake/verify-shop-walk.mjs http://127.0.0.1:8787 shots/shop-walk
```

## Shopfront walks

Use the [street check](bake/verify-shop-elevation.mjs) with the model name in each entry. It walks past the door in both directions, checks for a duplicate window, looks down from above and opens the original link on a narrow touch screen with saved progress. The [geometry tests](tests/shopElevations.test.ts) check the model and the walking grid.

```sh
node --import tsx cities/leuven/bake/verify-shop-elevation.mjs http://127.0.0.1:8787 shots/lukemieke Lukemieke
```

### Wind on Tiensestraat

Watch [Otomat’s long black awning](https://leuven.site/?roam=222.25730,205.39580,-1.2725&camera=first&pitch=0.185&light=day&torch=off) and [the shorter one at Madmum](https://leuven.site/?roam=219.81890,199.55063,1.8749&camera=first&pitch=0.185&light=day&torch=off). Look along the bottom seam, then follow the band of shade across the glass. The two awnings face opposite directions. Each catches [the street gust](../../web/src/engine/streetWind.ts) at its own position. The longer, heavier cloth at Otomat trails the wind a little more. **Reduced** travel motion holds both still.

The [cloth shader](../../web/src/game/canvasWind.ts) curves each strip without stretching it. It keeps the arms rigid, carries the lettering with the fabric and uses the lower edge to estimate how much skylight reaches the window. The strips share the original façade draws. The shade is an approximation that fades at dusk.

[Check the pinned rail, folds and lettering](tests/canvasWind.test.ts). [Compare still air and two wind samples](bake/verify-canvas.mjs) by holding the street steady and changing the cloth and the shade separately. The test also turns away from the street inside Otomat and checks the wind against the trees on the first frame back.

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/madmum.py
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/otomat.py
npm test -- cities/leuven/tests/canvasWind.test.ts
node --import tsx cities/leuven/bake/verify-canvas.mjs http://127.0.0.1:8787 shots/canvas
```

#### Rain on the Otomat awning

[Face Otomat](https://leuven.site/?roam=222.25730,205.39580,-1.2725&camera=first&pitch=0.185&light=day&torch=off) and choose **Weather → Rain**. Follow the small beads gathering under the black hem. Look down at the cobbles in front of the steps to see the rings spread. Turn away or stop the rain to stop both draws. With reduced travel motion, the drops stay on the seam.

[Runoff](../../web/src/game/canvasRunoff.ts) follows the same bend and gust as the cloth shader. Each strip drains at the lowest of four vertices. Two samples either side of release estimate the speed and direction of the fabric. Gravity and a sideways acceleration from the gust then carry each drop down to the local paving or stair tread. The release time is independent of the frame rate.

[Compare 30, 60 and 120 Hz, a skipped frame and the wind clock wrapping](tests/canvasRunoff.test.ts). The [browser check](bake/verify-runoff.mjs) compares the same view with and without each layer, measures upload counts in still and hidden views, and checks both meshes are released on exit.

```sh
npm test -- cities/leuven/tests/canvasRunoff.test.ts
node --import tsx cities/leuven/bake/verify-runoff.mjs http://127.0.0.1:8787 shots/runoff
```

### De Blauwe Kater on Mechelsestraat

[Stand across from the cat and balconies](https://leuven.site/?roam=-74.94749,-196.55664,2.03837&camera=first&pitch=0.402&light=day&torch=off). Walk straight under the awning or [start at the door](https://leuven.site/?roam=-79.41081,-194.30303,2.03837&camera=first&pitch=0.16&light=day&torch=off) and press **E**. Turn left after the first pair of posts for the [counter](https://leuven.site/?roam=-85.24632,-188.20870,1.96816&camera=first&pitch=-0.16&light=dusk&torch=off). Return to the aisle, pass the next pair of posts and turn right to see the [bandstand](https://leuven.site/?roam=-89.25196,-189.09770,1.00415&camera=first&pitch=-0.19&light=dusk&torch=off). [Look back towards the street](https://leuven.site/?roam=-90.04735,-189.04672,-1.08762&camera=first&pitch=0.092&light=day&torch=off).

The [building](bake/kater.py) replaces the old beer display at number 51. The gallery is scenery above the ground floor. The [photographs](SOURCES.md) guide the façade and the timber framing. The gig posters and drum kit are fictional. [Check clearance](tests/kater.test.ts) on the [shared plan](../../shared/kater.json), [walk to the music corner](bake/verify-kater.mjs) and [check the rain](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/kater.py
npm test -- cities/leuven/tests/kater.test.ts cities/leuven/tests/mechelsestraat-shops.test.ts
node --import tsx cities/leuven/bake/verify-kater.mjs http://127.0.0.1:8787 shots/kater
```

### ViaVia in Heverlee

[Start on Naamsesteenweg](https://leuven.site/?roam=-318.41663,1993.53599,-1.59060&camera=first&pitch=0.16&light=day&torch=off). Walk under the green sign or press **E**. Pass the first wooden post, then turn left to see the [woven shades](https://leuven.site/?roam=-310.91302,1992.62043,-0.31052&camera=first&pitch=0.02&light=day&torch=off) and follow the bench to the [bar at dusk](https://leuven.site/?roam=-307.81959,1991.82154,-1.65227&camera=first&pitch=-0.16&light=dusk&torch=off). Across the aisle, walk around the left end of the [map](https://leuven.site/?roam=-310.73786,1998.21799,-1.62768&camera=first&pitch=0.125&light=day&torch=off) to reach the [travel guides](https://leuven.site/?roam=-305.73992,1996.90773,-3.02265&camera=first&pitch=-0.19&light=day&torch=off).

The [reference photographs](SOURCES.md) show each dining area. The [model](bake/via.py) joins the two houses at ground level. The shopfront, doorway and connections between rooms are estimates. The [movement rules](../../shared/via.ts) and furniture use the same [plan](../../shared/via.json). [Check headroom and the aisle](tests/via.test.ts), [walk both rooms](bake/verify-via.mjs) and [check rain at the door](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/via.py
npm test -- cities/leuven/tests/via.test.ts
node --import tsx cities/leuven/bake/verify-via.mjs http://127.0.0.1:8787 shots/via
```

### Bar Stan on Frans Nensstraat

[Stand at the clipped corner](https://leuven.site/?roam=156.19510,943.82249,1.38625&camera=first&pitch=0.16&light=day&torch=off). Walk straight through the door below the blue street sign, or press **E**. Look left and right for breakfast by the windows. The [books and blackboard](https://leuven.site/?roam=148.63109,942.81745,0.85940&camera=first&pitch=-0.42&light=day&torch=off) mark the near end of the bar. Turn right before the shelves, then left behind the chairs to reach [the stools at dusk](https://leuven.site/?roam=148.02974,940.58927,1.31347&camera=first&pitch=-0.16&light=dusk&torch=off).

The [floor plan](../../shared/stan.json) follows the two street faces and the short diagonal between them. The [tile correction](../../shared/stanRoof.ts) removes a duplicate house that overlapped the door and cut through the seating area in the original map. The [café](bake/stan.py) interprets [public photographs](SOURCES.md) taken over several years. The depth, furnishings, menu, prints and upper floors are estimates.

[Check clearances and pavements](tests/stan.test.ts), [walk around both windows and into the bar](bake/verify-stan.mjs) and [compare the two sides of the glass in rain](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/stan.py
npm test -- cities/leuven/tests/stan.test.ts cities/leuven/tests/entranceFocus.test.ts
node --import tsx cities/leuven/bake/verify-stan.mjs http://127.0.0.1:8787 shots/stan
```

### Zarza on Bondgenotenlaan

[Stand at number 92](https://leuven.site/?roam=703.53388,-72.42531,-2.89115&camera=first&pitch=0.18). Take the three steps beside the menu plaque or press **E**. Turn right just inside, cross to the centre aisle and turn left. Pass the upright piano and bar on your left, then climb two steps into the [room under the glass roof](https://leuven.site/?roam=705.57014,-57.57363,-2.89115&camera=first&pitch=0.34&light=day&torch=off). Look through the back windows at the garden. [Face the piano at dusk](https://leuven.site/?roam=707.18088,-51.17624,0.25044&camera=first&pitch=0.25&light=dusk&torch=off) to see the rafters from the other end.

The [stone upper storeys](bake/bond_square.py) and [walkable restaurant](bake/zarza.py) share the same street endpoints. The [layout](../../shared/zarza.json) estimates the size of the two rooms, stair heights, table spacing and roof pitch from [public photographs](SOURCES.md). The garden is scenery beyond the glass.

[Check both levels and the window line](tests/zarza.test.ts), [walk from the street and return on a narrow screen](bake/verify-zarza.mjs), then [check the rain under the roof lantern](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/bond_square.py
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/zarza.py
npm test -- cities/leuven/tests/zarza.test.ts cities/leuven/tests/bondSquare.test.ts
node --import tsx cities/leuven/bake/verify-zarza.mjs http://127.0.0.1:8787 shots/zarza
```

#### Rain on the glass roof

[Look up between the cross ties](https://leuven.site/?roam=706.05772,-55.74027,2.58765&camera=first&pitch=1.138&light=day&torch=off) and choose **Rain** under **Weather**. Small beads run together down both slopes and collect at the timber. Look down at the tables for faint patches of moving light. Reduced motion holds the drops and the light still.

The [roof shader](../../web/src/game/zarzaRain.ts) uses the same twelve-second clock as street windows. The [room material](../../web/src/game/zarzaLight.ts) fades out detail when the projected drops become smaller than a pixel. The [browser walk](bake/verify-roof-rain.mjs) compares clear skies, the onset of rain and a downpour from the bar and the raised room, counts room draws when facing away and checks the exit on a small touch screen.

```sh
npm test -- cities/leuven/tests/zarzaRain.test.ts
node --import tsx cities/leuven/bake/verify-roof-rain.mjs http://127.0.0.1:8787 shots/roof-rain
```

### De Valck on Tiensestraat

[Stand at the pale door](https://leuven.site/?roam=188.25784,128.06927,2.15496&camera=first&pitch=0.16). Walk up three steps or press **E**. Turn left, cross to the [chequered centre aisle](https://leuven.site/?roam=184.57820,133.54622,2.32236&camera=first&pitch=-0.07&light=day&torch=off) and turn right. Pass between the fireplace and the pulled-out chair. Walk under the glazed arch until the floor turns red and white. Look for an enamel pot on [the bar](https://leuven.site/?roam=179.00610,138.75363,2.53617&camera=first&pitch=-0.35&light=dusk&torch=off). Turn around to see both tiers of the chandelier.

The [reference photographs](SOURCES.md) show both sides of the arch. The [plan](../../shared/valck.json) estimates the roof height, angle of the party walls, furniture positions and bar depth. The right-hand entrance is wider in the game and has steps to keep the dining room level above the sloping street.

[Check the floor and chair clearances](tests/valck.test.ts), [walk to the counter and try a saved visit on a phone](bake/verify-valck.mjs), then [test the rain cover](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/valck.py
npm test -- cities/leuven/tests/valck.test.ts cities/leuven/tests/domus.test.ts
node --import tsx cities/leuven/bake/verify-valck.mjs http://127.0.0.1:8787 shots/valck
```

#### Mussels for the table by the fire

[Start beside the yellow tulips](https://leuven.site/?roam=182.58223,135.40481,2.32238&camera=first&pitch=-0.26&light=day&torch=off). Press **F** to read the order, then **1** to accept it. Follow the chequered aisle to the bar. Press **F** and **1** again to collect the covered pot. Back up past the fire with **S**. On a phone, use the stick and tap the action buttons.

Four guests sit along the bench. Look at the flowers on each table. Count the stems or match the colour. **F** pauses the walk to read the ticket. Try the wrong table and close the slip. The pot stays in your hands. At the right one, serve the guest and look between the plates. Another order resets the game. Leaving the room ends the shift.

The guests, flower clues and orders are fictional. [Check both grips through a turn](tests/musselOrder.test.ts) and [carry the pot on keyboard and touch](bake/verify-mussels.mjs).

```sh
npm test -- cities/leuven/tests/musselOrder.test.ts cities/leuven/tests/coneCarry.test.ts
node --import tsx cities/leuven/bake/verify-mussels.mjs http://127.0.0.1:8787 shots/mussels
```

#### Lift the lid at De Valck

After serving the right bouquet, press **F** or tap **Lift the lid**. Watch the steam gather under the cover as it tips towards the aisle and lands on the side plate. Close the ticket early and reopen it to see the finished dish. With reduced motion the same dish appears immediately. Choose **Another order** to return the pot to the bar.

[Check the rim and handle clearance](tests/musselLid.test.ts) and [compare the daytime sequence with the still at dusk](bake/verify-mussels.mjs). Rotate the small screen while the ticket is open to check the controls.

```sh
npm test -- cities/leuven/tests/musselLid.test.ts
node --import tsx cities/leuven/bake/verify-mussels.mjs http://127.0.0.1:8787 shots/lid --lid
```

#### Bread or lemon at De Valck

[Take the order by the two yellow tulips](https://leuven.site/?roam=182.58223,135.40481,2.32238&camera=first&pitch=-0.26&light=day&torch=off). Serve the pot and lift the lid. Choose **2** to accept the extra request. At the bar, press **F** and choose **1** for bread or **2** for lemon. Take it back to the same table, serve it and press **F** again to see the plate. The three white flowers mark the next table along the aisle. Those guests would like bread.

Check the ticket with **F** as you walk. Swap a wrong item at the bar or choose **3** to skip the side. The mussels stay on the table until you select **Another order**. All three choices have touch buttons.

[Check the ticket rules](tests/musselOrder.test.ts) and [walk two consecutive orders](bake/verify-sides.mjs). The [side dish](../../web/src/game/musselSide.ts) appears on the guest’s plate and leaves with the pot.

```sh
npm test -- cities/leuven/tests/musselOrder.test.ts
node --import tsx cities/leuven/bake/verify-sides.mjs http://127.0.0.1:8787 shots/sides
```

#### Stop at the bar

[Stand in the aisle](https://leuven.site/?roam=182.58223,135.40481,2.32238&camera=first&pitch=-0.26&light=day&torch=off) and hold **W** or push the stick straight up. Keep pushing after you reach the counter. Back up along the same line to return to the tulips. Use **A** or **D** to move along the bar.

The counter is square to the façade. The aisle follows the angled party walls. [The room](../../shared/valck.ts) sets a stop at the edge of the counter. [The movement code](../../shared/publicRoom.ts) clips both components of the forward step at that line. Before the fix a three-second walk from the tulips at 4.1 metres per second slid 1.17 metres sideways at each of 15, 30 and 60 Hz. [Four trips in each simulation](tests/aisleStop.test.ts) now end on the starting line. [The browser walk](bake/verify-aisle.mjs) holds forward against the bar on six visits each by keyboard and touch.

```sh
npm test -- cities/leuven/tests/aisleStop.test.ts cities/leuven/tests/valck.test.ts
node --import tsx cities/leuven/bake/verify-aisle.mjs http://127.0.0.1:8787 shots/aisle
```

#### First serving at De Valck

[Start at the violet flowers](https://leuven.site/?roam=180.58161,137.27449,2.32238&camera=first&pitch=-0.26&light=day&torch=off). Take the order, walk to the bar, collect the pot and back up to the same table. Tap **Lift the lid**. [The timing check](bake/verify-lid-cost.mjs) measures touch to canvas copy and records frame intervals separately. Pass `--repeat` for a second order and `--compact` to check the reduced geometry count.

On an M4 Mac mini in Chrome at 320 × 640, ten pairs of fresh browser launches alternated which build ran first. Median first tap to canvas copy fell from 62.05 to 53.5 ms. Time from setting the first position attribute to attaching the food and steam fell from 12.45 to 3.9 ms. The median longest frame interval changed from 32.0 to 23.05 ms. The mean of each run's five longest intervals had a median of 22.21 and 20.15 ms respectively. The opening can still miss a refresh. These are browser timings on a desktop with touch emulation. They exclude display latency.

[The food mesh](../../web/src/game/musselShells.ts) reuses the two shell halves, a continuous lip, meat and parsley. Position attribute assignments during setup fell from 1,380 to 9. Retained geometry fell from 1,215,440 to 741,966 bytes. Both builds requested two program links during the first lift. Median CPU time per close-up render was 1.03 and 1.04 ms. Total time in canvas copies was 5.4 and 4.8 ms. Neither build created a second food mesh or requested another link for the second order.

```sh
node --import tsx cities/leuven/bake/verify-lid-cost.mjs http://127.0.0.1:8787 shots/lid-cost --repeat --compact
```

### Trente on Grasmushof

[Stand at the side door of Kapucijnenvoer 48](https://leuven.site/?roam=-700.32392,349.99063,-0.12016&camera=first&pitch=0.16). Walk up four steps or press **E**. Turn left at the terracotta counter, then right and left around the wooden screen. Follow the tables beside the blue panels to the [courtyard window](https://leuven.site/?roam=-711.74860,339.99909,1.45064&camera=first&pitch=-0.16&light=day). Turn back towards [the potted plant on the screen](https://leuven.site/?roam=-709.69387,340.16660,-2.52807&camera=first&pitch=-0.24&light=day). Move sideways and watch the shelves appear between the slats.

The [reference photographs](SOURCES.md) show the room from both sides of the garden glass. The [plan](../../shared/trente.json) fits seven tables into the existing Grasmushof wing. The door opens wider for walking. The bar, aisles, table positions and courtyard planting are estimates. The garden is visible through the glass. The route ends inside.

[Check the opening, stairs, screen gaps and furniture](tests/trente.test.ts), [walk around the corner](bake/verify-trente.mjs) and [return through the room with the keyboard and touch controls](bake/verify-trente-room.mjs). [Check rain on the street and in the courtyard](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/trente.py
npm test -- cities/leuven/tests/trente.test.ts
node --import tsx cities/leuven/bake/verify-trente-room.mjs http://127.0.0.1:8787 shots/trente-room
```

#### Grain in the dining rooms

Compare the terrazzo at [Trente](https://leuven.site/?roam=-709.69387,340.16660,-2.52807&camera=first&pitch=-0.68&light=day&torch=off) to the boards at [Otomat](https://leuven.site/?roam=237.75958,199.16112,-1.14618&camera=first&pitch=-0.68&light=day&torch=off) and [Taste](https://leuven.site/?roam=-19.26986,443.61657,0.0859&camera=first&pitch=-0.68&light=day&torch=off). At [Nosh](https://leuven.site/?roam=10.10565,146.45980,1.29974&camera=first&pitch=-0.16&light=day&torch=off), take a ticket and compare the cut surface of the sesame bagel with the paper around the finished order.

The [shared noise texture](../../web/src/engine/env.ts) has one byte per pixel. [Check that each shader reads red](tests/roomGrain.test.ts) and [capture the same four views](bake/verify-room-grain.mjs). Each main room mesh draws once per frame with the same 256 × 256 texture.

```sh
npm test -- cities/leuven/tests/roomGrain.test.ts
node cities/leuven/bake/verify-room-grain.mjs http://127.0.0.1:8787 shots/grain
```

### Taste at Naamsestraat 62

[Start on Naamsestraat](https://leuven.site/?roam=-13.26969,444.30902,1.4559&camera=first&pitch=0.16). Walk up two steps beneath the flowers or press **E**. Turn right just inside the door for the [curved bench and chandelier](https://leuven.site/?roam=-19.26986,443.61657,0.0859&camera=first&pitch=0.01&light=dusk&torch=off). Continue under the brass arch, turn left before the stairs, then right behind the round table. Walk under the branches to the [cheese trolley](https://leuven.site/?roam=-26.90941,445.55452,3.546&camera=first&pitch=-0.394&light=dusk&torch=off).

The [reference panoramas](SOURCES.md) show how the rooms connect. The [plan](../../shared/taste.json) fits them into a wide street front and a narrower rear section. The visitor route ends at the serving counter. The staircase and kitchen are scenery. The model estimates room dimensions, the curve of the bench and the positions of chairs and dishes.

[Look up at the chandelier](https://leuven.site/?roam=-19.72159,443.08226,-0.0945&camera=first&pitch=0.37&light=dusk&torch=off) and take a step sideways. The glass catches the bulbs and the window at different angles. In the [rear aisle](https://leuven.site/?roam=-22.99837,446.00587,1.3996&camera=first&pitch=0.72&light=day&torch=off), press **P** to frame the branches against their shadows. The [bake](bake/taste.py) projects the twig and leaf triangles onto the ceiling. The [lighting check](bake/verify-chandelier.mjs) isolates the highlights and shadows at two times of day and checks that a repeated view stays still.

[Check the slope, archway and clearances](tests/taste.test.ts). [Approach from both directions, walk past the tables and try a phone link](bake/verify-taste.mjs). [Check both rooms and the neighbours for rain](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/taste.py
npm test -- cities/leuven/tests/taste.test.ts cities/leuven/tests/galleryShadow.test.ts
node cities/leuven/bake/verify-chandelier.mjs http://127.0.0.1:8787 shots/chandelier
node --import tsx cities/leuven/bake/verify-taste.mjs http://127.0.0.1:8787 shots/taste
```

### Otomat at Tiensestraat 33

[Stand across the street](https://leuven.site/?roam=222.25730,205.39580,-1.27250&camera=first&pitch=0.186&light=day&torch=off). Look under the black canopy for the letters on the green transom. From the [three steps on the right](https://leuven.site/?roam=224.40074,207.60334,-1.2725&camera=first&pitch=0.16), walk straight in or press **E**. Turn slightly left by the yellow drinks cooler. Follow the taps past the stools, then [look back along the table](https://leuven.site/?roam=235.47248,200.19517,1.99542&camera=first&pitch=0.055&light=day&torch=off). Turn around and continue between the benches to the [open kitchen](https://leuven.site/?roam=237.75958,199.16112,-1.14618&camera=first&pitch=-0.119&light=day&torch=off). Walk back past the ladder and crates to the window.

The [reference photographs](SOURCES.md) show how the pipes bend over the table and where the wall finishes change. The [plan](../../shared/otomat.json) fits two aisles inside the slanting walls. The game models the public ground floor. The depth, step dimensions and layout of the kitchen are estimates.

[Check the slope, doorway and furniture](tests/otomat.test.ts). [Walk in from both directions, circle the table and return on a phone](bake/verify-otomat.mjs). [Compare rain cover at the counter, under the awning and on the street](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/otomat.py
npm test -- cities/leuven/tests/otomat.test.ts
node --import tsx cities/leuven/bake/verify-otomat.mjs http://127.0.0.1:8787 shots/otomat
```

### Build a bagel at Nosh

[Start to the left of the glass booth](https://leuven.site/?roam=10.10565,146.45980,1.29974&camera=first&pitch=-0.16&light=day&torch=off). Press **F** and **1** to take the ticket. Walk straight towards the Fresh Bagels sign. Press **F** again at the counter. Tap a choice or use **1** and **2**.

Pick sesame, cream cheese and cucumber. When the guest changes their mind, replace just the cucumber with tomato, then wrap the bagel. On the next ticket, swap the spread under the tomato. You can close the ticket and reopen it in the café. Going outside ends the shift.

After wrapping the second bagel, choose **Take both parcels**. Walk back along the same aisle to the glass booth, then press **F**. Mira has the diamond marked **02**. Try the star first. You keep both bags and can try again. Give Lou the star marked **01**. Close and reopen the tickets between guests to check who is still waiting. On the next pair, the triangle goes first.

The [ticket](../../web/src/game/bagelOrder.ts) and guests are fictional. The [pickup check](tests/bagelPickup.test.ts) covers mistaken parcels, repeated ticket numbers and handing over the same bag twice. The [counter camera](../../web/src/game/bagelCounter.ts) shows the same two bagels as the display. The cook’s board, cut halves, fillings and paper sleeve share the room material. They appear only for a new view of the order.

[Check the order and retry rules](tests/bagelOrder.test.ts). [Walk from the booth to the counter and serve two orders in English and Dutch](bake/verify-bagels.mjs).

```sh
npm test -- cities/leuven/tests/bagelOrder.test.ts cities/leuven/tests/bagelPickup.test.ts cities/leuven/tests/nosh.test.ts
node cities/leuven/bake/verify-bagels.mjs http://127.0.0.1:8787 shots/bagels
```

#### Wrap the bagel

Watch from the side as the seeded lid clears the tomato and settles on the filling. The short ends of the paper tuck in first. Look for the shadow of the second flap on the first, then watch the orange seal land across the seam. The third ticket switches from tomato to cucumber. With reduced motion you see the sealed parcel straight away. You can also move on during the fold or close the ticket and reopen it to see the stamp.

The [wrapper](../../web/src/game/bagelWrap.ts) reuses one sheet, bending each strip around the bread without changing its length. [Check clearance and the four folds](tests/bagelWrap.test.ts) at different refresh rates. The [browser walk](bake/verify-bagels.mjs) records the first three parcels, interrupts the fourth and checks for a single exposure on a narrow screen with reduced motion.

```sh
npm test -- cities/leuven/tests/bagelWrap.test.ts cities/leuven/tests/nosh.test.ts
node cities/leuven/bake/verify-bagels.mjs http://127.0.0.1:8787 shots/wrapping --folds
```

#### The Nosh counter camera

[Measure a cold 320 × 640 touch visit](bake/verify-bagel-camera.mjs). The first filling is avocado. Tap it again, then change the fillings nine times over two tickets. Close the ticket just as the second parcel is wrapped, rotate to landscape and check the diamond marked 02.

```sh
TRIALS=6 node cities/leuven/bake/verify-bagel-camera.mjs http://127.0.0.1:8787 shots/bagel-camera
```

On 18 December 2026, six fresh Chrome visits per build on a Mac mini M4 at mini quality gave the following medians. Time from touch starts at pointer down and ends when the canvas copy returns. It includes the browser’s tap handling, and does not measure when the pixels reach the screen.

| Filling | Old render | Room layer render | Old time from touch | Room layer time from touch |
| --- | ---: | ---: | ---: | ---: |
| First, 6 per build | 2.00 ms | 1.25 ms | 48.3 ms | 47.8 ms |
| Changed, 54 per build | 1.90 ms | 1.20 ms | 48.8 ms | 47.4 ms |

The [camera layer](../../web/src/game/fittedFronts.ts) kept both Nosh draws and removed 68 unrelated draws per view. Neither build linked programs or looked up uniforms during those draws. Each changed filling needed one copy, taking at most 0.1 ms of CPU time. The repeated tap now updates the hint without a render or copy. Use `--baseline` against the older build to allow the extra draws and repeated copy.

### Nosh at Naamsestraat 14

[Face the blue door](https://leuven.site/?roam=19.41993,147.01491,1.4981&camera=first&pitch=0.16). Walk through or press **E**. Turn slightly left after the door to pass the long table. Follow the left bench past the flower vase and the amber glass booth. [Look over the sesame bagels](https://leuven.site/?roam=4.09852,144.82506,1.4981&camera=first&pitch=-0.32&light=dusk), then walk around the other side of the booth and look for the round mirror on the brick wall. Take the gap between the booth and the long table to get back to the door.

The [reference photographs](SOURCES.md) show the blue entrance, brass lighting, pay booth and seating. The [plan](../../shared/nosh.json) follows the angled walls at number 14. The distance to the kitchen, exact positions of the furniture and tile pattern are estimates. The mirror shows a simplified reflection of the booth as you move.

[Check the slope, both aisles and the old building cutout](tests/nosh.test.ts). [Walk in from both directions, circle the booth and open a saved link](bake/verify-nosh.mjs). [Compare the rain on the street and at the counter](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/nosh.py
npm test -- cities/leuven/tests/nosh.test.ts
node --import tsx cities/leuven/bake/verify-nosh.mjs http://127.0.0.1:8787 shots/nosh
```

### Koffie en Staal at Dirk Boutslaan 12

[Start on the pavement](https://leuven.site/?roam=-56.78918,-48.81654,-0.6041&camera=first&pitch=0.16). Walk through the glass door just right of the hanging menu or press **E**. **Explore** also lists **Koffie en Staal**. After the window stools, turn slightly left towards the aisle between the bench and the round tables. Look right for the steel shelves, then walk to the flowers under the skylights. [Turn from the counter to the window](https://leuven.site/?roam=-50.12695,-62.65070,2.53749&camera=first&pitch=-0.08&light=day) and compare the same view at dusk.

The [reference photographs](SOURCES.md) show the counter, open shelving, pendant lights, plants and pastry display. The [room dimensions and furniture positions](../../shared/staal.json) are estimates. Mechelsestraat 140 no longer shows a duplicate sign.

Regenerate the [building](static/game/Staal.glb) and [chair shadows](static/game/materials/staal-floor.png) together. [Test the approach, aisle and shelf clearance](tests/staal.test.ts), [walk both directions and reopen a saved visit](bake/verify-staal.mjs) and [check rain at the door](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/staal.py
npm test -- cities/leuven/tests/staal.test.ts
node --import tsx cities/leuven/bake/verify-staal.mjs http://127.0.0.1:8787 shots/staal
```

### Ristorante Guzzi at Frederik Lintsstraat 5

[Start on Frederik Lintsstraat](https://leuven.site/?roam=281.45501,506.89408,-1.224&camera=first&pitch=0.16) or search **Explore** for **Guzzi**. Cross the checkerboard porch, pass the open glass door and turn left. Find the pizza mural beside the first wooden table. Turn towards the street for the two tables with white cloths or go through the arch to [the garden window at dusk](https://leuven.site/?roam=290.72674,501.06789,-1.224&camera=first&pitch=-0.16&light=dusk). The garden beyond the glass is scenery. Walk back along the same route or press **E** to leave.

[Check the clearances](tests/guzzi.test.ts) against the [shared walking route](../../shared/guzzi.ts). [Walk both dining rooms](bake/verify-guzzi.mjs), reopen the rear room on a phone in Dutch and check [the street approaches](bake/verify-w232.mjs) and [rain cover](bake/verify-rain-cover.mjs).

```sh
node --import tsx cities/leuven/bake/verify-guzzi.mjs http://127.0.0.1:8787 shots/guzzi
SMALL=1 node --import tsx cities/leuven/bake/verify-w232.mjs http://127.0.0.1:8787 shots/guzzi-street
```

#### A breeze at the garden window

[Look across the right table in daylight](https://leuven.site/?roam=291.68443,500.65798,-2.09614&camera=first&pitch=-0.136&light=day). Watch a gust reach the red trim, bend the tall stems and lift the leaf tips. Look down at the patches of shade on the stone sill. They soften in rain and fade towards evening. The flowers on the indoor tables stay still.

[The generator](bake/guzzi_interior.py) attaches each of the 520 leaves to one of 13 stems. It estimates the sill shadows from an angled projection of the leaves. [The shader](../../web/src/game/guzziGarden.ts) uses the street wind to move that pattern, the plants and the parasol fringe in a single extra draw. Turning away skips the draw. The [street wind](../../web/src/engine/streetWind.ts) travels along the weather direction. Street trees, their shadows and the garden use the same time and sample the gust at their own positions. Tree crowns bend later than their trunks. Reduced motion holds the trees and garden still.

Face the dining room for three seconds and turn back. The first visible frame uses the current gust, even if the tab was in the background. The browser check compares that frame with the wind at the nearest street tree and checks that the hidden garden stayed idle.

[Check the joints, still air and narrow views](tests/guzziGarden.test.ts). For the [browser comparison](bake/verify-guzzi.mjs), hold the camera and lighting fixed and render each of two wind speeds at two times. Both calm frames should match. Look for changes on the sills as well as in the canopy.

```sh
WIND=1 node --import tsx cities/leuven/bake/verify-guzzi.mjs http://127.0.0.1:8787 shots/garden
```

### MOK at Diestsestraat 165

[Face the open doorway beside the chapel](https://leuven.site/?roam=643.97466,-179.51539,0.28605&camera=first&pitch=0.16) or search **Explore** for **MOK**. Walk straight through the left door and turn right to see the till and [espresso machine at dusk](https://leuven.site/?roam=642.24131,-187.02130,-1.28474&camera=first&pitch=-0.16&light=dusk). Follow the hanging bulbs towards the arch. The pickup end of the bar is beside the two wooden stools. Turn around for the view out to the window seats and Diestsestraat.

The [surveyed street](bake/diest_coffee.py) supplies the piers, transom and display window. The [room](bake/mok_interior.py) fills in behind them. [Test the approach, equipment and floor height](tests/mok.test.ts), [walk both directions and reopen a saved view in Dutch](bake/verify-mok.mjs), then check [the surrounding street](bake/verify-w011.mjs) and [rain cover](bake/verify-rain-cover.mjs).

```sh
node --import tsx cities/leuven/bake/verify-mok.mjs http://127.0.0.1:8787 shots/mok
SMALL=1 node --import tsx cities/leuven/bake/verify-w011.mjs http://127.0.0.1:8787 shots/mok-street
```

### Madmum at Tiensestraat 38

[Face the corner at Muntstraat](https://leuven.site/?roam=217.22117,209.51946,0.70016&camera=first&pitch=0.16). Take the right arch on foot, press **E** or tap **Enter Madmum**. Find the blue machine behind the wooden counter. From [the espresso bar at dusk](https://leuven.site/?roam=211.03545,204.38792,0.70016&camera=first&pitch=-0.16&light=dusk), turn around for the roaster in the other arch. Look down the window bench towards the cake case. **Explore** finds **Madmum** by **Tiensestraat 38**.

The fitted model replaces the printed display on the long wall. The two window walls meet at an angle and the room widens towards the counter. The [photographs and footprint](SOURCES.md) guided the model. The depth, equipment positions, lettering, gable height, decoration and menu are estimates. The floor uses a new tile pattern.

[Check the wall angles and entrance clearance](tests/madmum.test.ts), [walk from both streets](bake/verify-madmum.mjs) and [check the awning and floor in rain](bake/verify-rain-cover.mjs). Rebuild the [model](static/game/Madmum.glb) with Blender from the repository root.

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/madmum.py
node --import tsx cities/leuven/bake/verify-madmum.mjs http://127.0.0.1:8787 shots/madmum
```

#### Dial in the espresso at Madmum

[Stand at the blue machine](https://leuven.site/?roam=211.03545,204.38792,0.70016&camera=first&pitch=-0.16&light=dusk) and press **F** or tap **Dial in the espresso**. Aim for 34–38 g in 26–30 seconds. The scale and timer turn green independently. Both have to be in range when you stop. The recipe and grinder numbers belong to the game.

Press **1** to start and again to stop. The clock runs four times as fast. If water runs through too quickly, choose **Next shot** and grind finer with **3**. For a slow pour, use **4** to go coarser. Each new shot keeps the grind. **E**, **Esc** or **Close** stops the pump and returns you to the counter.

For practice, start at setting 4. Press **2** to start practice and **2** seven more times to advance in four-second steps. Press **1** to stop at 36 g and 28 seconds. Try setting 6 to see how quickly the cup reaches the same weight.

#### Watch the cup fill

Press **V** or tap **From above** to see the two streams meet the coffee. The level follows the weight and the [shape of the bowl](../../shared/madmum.json). The flow lightens as the shot runs. Stop the pump and look for the last drops as the crema settles. In practice the pour holds between steps. Reduced motion keeps the liquid still and skips the falling drops. Press **V** again for the side view.

[Check the timing, cutoffs and displayed precision](tests/espresso.test.ts) and [play both modes with keyboard and touch](bake/verify-espresso.mjs). Check that leaving midway clears the scale and restores the camera.

```sh
CREMA=1 node --import tsx cities/leuven/bake/verify-espresso.mjs http://127.0.0.1:8787 shots/espresso
```

#### Hear the pressure build

At [Madmum’s blue machine](https://leuven.site/?roam=211.03545,204.38792,0.70016&camera=first&pitch=-0.16&light=dusk), press **F** and use **3** or **4** to hear the right grinder. Press **1** to start. Listen to the pitch rise, switch to the overhead view with **V**, then stop the pump after the coffee starts flowing. Listen for a last drop as the ripple appears. **Effects volume** controls all three sounds. In practice the pump runs briefly with each **Add 4 s** tap.

[The sounds are synthesized in the browser](../../web/src/game/espressoSound.ts). The last drop uses the [same time of flight as the visible bead](../../web/src/game/espressoPour.ts). [Test the landing](tests/espressoSound.test.ts) at 30, 60 and 120 fps. [Check both camera angles, practice, rapid restarts, mute and delayed device connection](bake/verify-pump.mjs) with the local build. The check compares when the game schedules the sound with the frame that draws the ripple. Audio hardware can add latency.

```sh
node --import tsx cities/leuven/bake/verify-pump.mjs http://127.0.0.1:8787 shots/pump
```

#### Pour by ear at Madmum

At [the blue machine](https://leuven.site/?roam=211.03545,204.38792,0.70016&camera=first&pitch=-0.16&light=dusk), press **F** and finish a live or practice shot. Pick **By ear** with **2**. Listen to the example as the pitch rises. The moving bars show the same rhythm with the sound off. Reduced motion keeps the bars steady as they rise.

The example stops at 36 g. Press **1** to start your turn and **1** again to stop when the sound matches. The scale and timer stay hidden until the pump stops. Get within 2 g of the example to win. Press **1** to retry, **2** to replay the example or **3** to return to the scale. All three keep the same grinder setting. On grind 4 the example lasts seven real seconds.

[Check all nine grinds](tests/espresso.test.ts) and [compare the pulse across frame rates](tests/espressoSound.test.ts). [Try a match, an early stop, a replay and muted touch controls](bake/verify-by-ear.mjs).

```sh
npm test -- cities/leuven/tests/espresso.test.ts cities/leuven/tests/espressoSound.test.ts
node --import tsx cities/leuven/bake/verify-by-ear.mjs http://127.0.0.1:8787 shots/by-ear
```

#### First drops at Madmum

The [street renderer](../../web/src/game/streetPrograms.ts) starts preparing the liquid when the pump starts. It links the shaders and uploads the vertex attributes on separate frames while water soaks the grounds. The first draw still transfers 5,076 bytes of indices. Walking past the café leaves the liquid unprepared.

[Compare ten first pours with ten repeat shots](bake/verify-first-pour.mjs) in fresh browser profiles at 375 px on mini. The check tracks missed refreshes at 60 Hz and verifies buffer disposal on leaving. On an M4 Mac mini the slowest CPU time for the first visible frame fell from 16.9 to 5.7 ms. Neither run missed a refresh. With Chrome set to twice the CPU slowdown the longest first-frame interval in three runs fell from 22.4 to 17.4 ms. This simulates a slower CPU on the same GPU.

```sh
node --import tsx cities/leuven/bake/verify-first-pour.mjs http://127.0.0.1:8787 shots/first-pour
SLOW=1 TRIALS=3 node --import tsx cities/leuven/bake/verify-first-pour.mjs http://127.0.0.1:8787 shots/slow-pour
```

### Het Besloten Land at Parijsstraat 16

[Start at the yellow shopfront](https://leuven.site/?roam=-74.57267,102.77953,1.00897&camera=first&pitch=0.11). Look for a paper plane in a red circle above two rows of comics. Walk through the entrance on the right or press **E**. Follow the [oak shelves to the till](https://leuven.site/?roam=-82.60424,97.98724,1.16897&camera=first&pitch=-0.08&light=dusk), turn left before the red stool and come back past the wall of covers. Search **Explore** for **stripwinkel**, **Parijsstraat 14** or **Parijsstraat 16**.

The [July 2025 photographs](SOURCES.md) show number 16. The shop website lists 14. The display, long aisles, lights and till follow the photographs. The 60 m² floor follows the published area with an estimated depth and furniture positions. The 32 covers, titles and paper plane were drawn for the game.

[Look across the first table](https://leuven.site/?roam=-81.77359,98.60112,-3.09561&camera=first&pitch=-0.64&light=day), then [face the racks at dusk](https://leuven.site/?roam=-83.35798,101.13684,2.47919&camera=first&pitch=0.31&light=dusk). Sidestep to see the reflected spots and pendants shift across the book jackets. The pages, spines and three posters stay matte. The title bands have a softer finish.

Run the walk below with `GLOSS=1` to compare each view twice with the same camera and light. The 352 covers share the room draw. In four local mini views over 94% of the sampled high-contrast edges stayed distinct. The [mesh check](tests/comics.test.ts) separates flat stacks from upright covers and verifies all 18 overhead lamp positions.

[Check the floor, 32 cover designs and clearances](tests/comics.test.ts), [walk both aisles on the local build](bake/verify-comics.mjs) and [verify cover from rain](bake/verify-rain-cover.mjs).

```sh
node --import tsx cities/leuven/bake/verify-comics.mjs http://127.0.0.1:8787 shots/comics
```

#### The missing issue at Het Besloten Land

[Start at the till](https://leuven.site/?roam=-85.57289,98.34825,1.00897&camera=first&pitch=-0.16). Press **F** or tap **The missing issue**. Look at the title, number and cover. Choose **Keep looking**, face the street and follow the directions to a yellow shelf. Reopen the list with **F** if you need a reminder.

At the shelf press **F** and tap a cover or press **1–4**. Check the number before pressing **Enter** to take it. Try a different issue in the same series. Look for the gap on the shelf after a correct pick. Carry the book back to the red stool, press **F** to hand it in and choose **New list** to try the other aisle. Cancelling the search or leaving the shop puts the book back.

The [four lists](../../web/src/game/readingList.ts) use titles printed on the shop model. [Check the positions against the cover sheet](tests/readingList.test.ts) and [walk both aisles with keyboard and touch](bake/verify-issue.mjs).

```sh
node --import tsx cities/leuven/bake/verify-issue.mjs http://127.0.0.1:8787 shots/issue
```

#### Read Nachtbus at the counter

[Stand at the till](https://leuven.site/?roam=-85.57289,98.34825,1.00897&camera=first&pitch=-0.16) and press **G** or tap **Read Nachtbus**. A black cat has a ticket for the last bus to the moon. Follow the [six original pages](../../web/src/game/nightBus.ts) with the arrow keys, the page buttons or by dragging a finger from either side. Let go just before the spine and try again just beyond it. Close with **Esc** or **Close**. You can keep a reading list open in the shop while you read.

The [turning page](../../web/src/game/pageTurn.ts) bends in 48 strips of equal length. The fold casts a shadow and reveals the print on the other side. With **Reduced motion** the page changes on release. [Check both sides of the binding at 30, 60 and 120 fps](tests/pageTurn.test.ts) and [compare touch and keyboard page turns](bake/verify-album.mjs).

Listen to the [paper](../../web/src/game/pageSound.ts) as you drag. A fast turn produces a louder rustle. Reverse direction to move it to the other side. Hold a fold still to let the sound fade, then release for a quiet tap. **Reduced motion** keeps only the tap. Both use the **Effects** slider. [Check speed and timing](tests/pageSound.test.ts) and [measure the two directions and silence after closing](bake/verify-paper.mjs).

```sh
node --import tsx cities/leuven/bake/verify-album.mjs http://127.0.0.1:8787 shots/album
node --import tsx cities/leuven/bake/verify-paper.mjs http://127.0.0.1:8787 shots/paper
```

### Raffat at Naamsestraat 45

[Face the planted sign at dusk](https://leuven.site/?roam=1.43463,333.92969,-1.6543&camera=first&pitch=0.28&light=dusk) or search **Explore** for **Raffat**. Walk under the hanging plants, up three low steps and past the [peacock mural](https://leuven.site/?roam=11.67999,335.49243,-3.1243&camera=first&pitch=-0.10). Follow the diagonal floorboards to the bar. Turn left, then left again and climb the 17 steps to [look down into the entrance](https://leuven.site/?roam=10.15541,333.68519,1.48729&camera=first&pitch=-0.42&light=dusk&torch=off). The stair and the upper table share a landing. The rail stops a sprint. Walk back down or press **E** to return to the street.

[Look up from the foot of the stairs](https://leuven.site/?roam=18.12372,335.47710,0.47597&camera=first&pitch=0.465&light=day&torch=off) and [look back from the landing](https://leuven.site/?roam=10.15183,333.72804,-0.83635&camera=first&pitch=-0.48&light=day&torch=off). The balcony and hanging leaves break up the daylight on the brickwork. Try rain, then switch to dusk. The direction is fixed and the brightness follows the weather and lanterns. [Check five balusters, the leaves and the gap between the high windows](tests/galleryShadow.test.ts). Run the walk below with `GALLERY=1` to compare both stair views, the light at dusk and the open doorway on mini.

The [reference photographs](SOURCES.md) show the view into the gallery, the brick wall, the return staircase and the light grid over the tables. The stair pitch, furniture spacing, height of the landing and depth are estimates. [Check both sides of the rail, the treads and 990 terrain samples](tests/raffat.test.ts). [Walk from both ends of the street, climb and descend, then open a saved view on a phone](bake/verify-raffat.mjs). [Check rain below the ceiling and on the pavement](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/raffat.py
node --import tsx cities/leuven/bake/verify-raffat.mjs http://127.0.0.1:8787 shots/raffat
```

#### Stop halfway up the stairs

[Face up the stairs](https://leuven.site/?roam=18.08406,335.47142,1.35409&camera=first&pitch=0.16) and walk forward. Pause [halfway up](https://leuven.site/?roam=14.91127,334.77287,1.35409&camera=first&pitch=-0.16), turn around, climb to the gallery and come back down. The [camera](../../web/src/game/galleryCamera.ts) eases into a stop while the player follows the original floor height. Pitch, horizontal position and the rail collision stay unchanged. Reduced motion keeps the camera at eye height throughout.

[Compare both directions at 30, 60 and 120 fps](tests/galleryCamera.test.ts), including a 100 ms stall. On the simulated sprint, peak vertical acceleration fell from 32.9, 65.7 and 131.5 m/s² to 10.2, 11.0 and 11.2 m/s². The largest height difference was 7.83 cm. [Trace the actual climb and open the saved view on a narrow screen](bake/verify-gallery-camera.mjs). On the local walk the camera trailed by up to 4.7 cm and settled to within 1 mm in 380 ms on both floors.

```sh
node --import tsx cities/leuven/bake/verify-gallery-camera.mjs http://127.0.0.1:8787 shots/gallery-camera
```

#### Find your table at Raffat

[Stand just inside the entrance](https://leuven.site/?roam=7.45359,334.43347,-1.6543&camera=first&pitch=-0.16). Press **F** or tap **Find your table**. The reservation shows the view from your chair. Choose **Keep looking** and follow the picture. In the aisle beside a table, press **F** or tap **Check this table**. Elsewhere **F** brings the photo back. Ask for **Another clue** if you get lost. A wrong guess keeps the reservation.

Try **New reservation** after the first match. One of the four seats is upstairs by the hanging plants. You can cancel on the card or leave the restaurant. [Check both floors and the four camera positions](tests/reservation.test.ts). [Walk all four routes, change the lighting and try the stairs in Dutch on a phone](bake/verify-reservation.mjs).

The four photo views show the restaurant and its lighting. The camera skips the street and passing riders behind the walls. [Measure the first clue](bake/verify-clue-speed.mjs) and repeat it after a lighting change. In one local desktop Chrome run the photo became visible in 14 ms at 1440 px and 17 ms at 375 px, down from 58 and 126 ms. The longest frame fell from 33 and 100 ms to 17 ms in both windows. The narrow view used mini. Reopening the same clue needed no new draw or canvas copy. The check also cancels a photo on the stairs and verifies that the next booking keeps its own picture.

```sh
node --import tsx cities/leuven/bake/verify-reservation.mjs http://127.0.0.1:8787 shots/reservation
BOOKING=1 node --import tsx cities/leuven/bake/verify-clue-speed.mjs http://127.0.0.1:8787 shots/reservation-time
```

#### Weather in the clues

Leave a table photo at Raffat or a shelf clue at Barbóék open while the light changes. The pictures follow a passing shower without moving your character or running down an activity timer. The two bookshop views change together. Reopening the same clue in unchanged light reuses the photographs.

[The light check](../../web/src/game/clueLight.ts) waits for rain to settle and accumulates small changes in cloud, sun elevation and lamp brightness. [Test the thresholds](tests/clueLight.test.ts) at 30, 60 and 120 fps. [The browser walk](bake/verify-clue-weather.mjs) advances the clock, starts and stops rain, switches to night, then cancels during a refresh and immediately opens a new clue.

On a 375 px desktop Chrome window in mini, each weather or lighting change took one canvas copy at Raffat and two at Barbóék. The minute tick in fixed daylight took none. The longest interval during those changes was 16.8 ms. The first **F** press in a fresh session took up to 116.7 ms in the same run. The test checks that the player's view returns behind the card before each frame ends.

```sh
node --import tsx cities/leuven/bake/verify-clue-weather.mjs http://127.0.0.1:8787 shots/clue-weather
```

### Baracca at Tiensestraat 34

[Face the left door under the green awning](https://leuven.site/?roam=217.19699,196.40788,1.86663&camera=first&pitch=0.11) or search **Explore** for **Baracca**. Walk straight towards the oven, then turn right just inside. At the end of the short row of stools turn left down [the counter aisle at dusk](https://leuven.site/?roam=209.70806,193.65144,1.86663&camera=first&pitch=-0.06&light=dusk). Look left at the red slicer and the open kitchen. Turn back at the last lamp. The booths are on the far side of the timber screen, reached from the front. Use **E** or the entrance button to go in or out.

[Watch the fire at dusk](https://leuven.site/?roam=210.54797,198.39671,1.86663&camera=first&pitch=-0.16&light=dusk&torch=off). Look at the light across the pizza and the brick arch. Choose **Reduced motion** to hold the flames and the light still. Add `OVEN=1` to the interior walk below to compare the views at noon and dusk.

The 14 flames and their bright cores share a mesh with the pendant bulbs. Adding three rings to each shape increased the room from 55,064 to 56,240 triangles. In two runs of 120 frames at the oven on mini, the room used two draws per frame before and after the change. The median was 16.7 ms and the slowest frame was 16.8 ms in each run on this machine.

The [reference photographs](SOURCES.md) show the long counter from both ends. The room depth, furniture spacing, oven and position of the kitchen are estimates. [Check both aisles, the terrace and the ground below the floor](tests/baracca.test.ts), [walk the route on keyboard and touch](bake/verify-baracca.mjs) and [check the doorway in rain](bake/verify-rain-cover.mjs).

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/baracca.py
node --import tsx cities/leuven/bake/verify-baracca.mjs http://127.0.0.1:8787 shots/baracca
```

#### Bake a pizza at Baracca

[Stand at the oven](https://leuven.site/?roam=210.54797,198.39671,1.86663&camera=first&pitch=-0.16&light=dusk&torch=off). Press **F** or tap **Bake a pizza**. Choose **Slide it in** with **1** to start cooking. Watch the edge near the flames. When it turns golden, press **1** to turn the pizza. As soon as both edges look golden, press **2** to slide the peel back out.

For a round without a timer, choose **Practice** with **2** at the start. Only **Add heat** or **3** advances the bake. Try three taps, a half turn and another three taps. **New pizza** offers both modes again. **Close** or **Escape** returns you to the kitchen. Reduced motion skips the slide and spin.

The [oven model](bake/baracca.py) keeps the peel and dough in the room mesh. The pizza turns independently of the handle. Watch the far edge rise and the highest spots toast first. Turn once while the near edge is still pale. The same blisters should now face you. Look for their short shadows on the cheese as they pass the flames. Reduced motion applies each practice step immediately.

The [oven shader](../../web/src/game/counterLight.ts) lifts the middle of the folded rim while both seams stay attached. The room and lights total 61,374 triangles across two draws on mini. [Check clearance, the two edges and a 100 ms delay at 30, 60 and 120 fps](tests/pizza.test.ts). [Bake on keyboard and touch, check a burnt and an underdone pizza, replay and leave](bake/verify-pizza.mjs).

```sh
RISE=1 node --import tsx cities/leuven/bake/verify-pizza.mjs http://127.0.0.1:8787 shots/pizza
```

#### Listen to the open kitchen

[Stand near the logs](https://leuven.site/?roam=210.54797,198.39671,1.86663&camera=first&pitch=-0.16&light=dusk&torch=off). Click or tap the scene to enable audio. Turn around, walk past the stools and listen from behind the timber screen. The fire grows quieter and the sharp pops soften. The crackle follows the ambience slider. Pulling out a pizza makes one short scrape on the effects channel.

[Check the waveforms and the screen opening](tests/hearthSound.test.ts). [Measure both stereo channels, leave for the street, return five times and mute by touch](bake/verify-hearth.mjs). One loop runs at most. A short trip outside fades the sound, and after 1.2 seconds away it stops playing.

```sh
node --import tsx cities/leuven/bake/verify-hearth.mjs http://127.0.0.1:8787 shots/hearth
```

### Domus at Tiensestraat 8

[Start between the terrace tables](https://leuven.site/?roam=184.99668,124.41155,2.36841&camera=first&pitch=0.16) or search **Explore** for **Domus**. Walk through the green doorway or press **E** to enter. Continue past the timber tables and under the gallery to [the brass taps](https://leuven.site/?roam=175.1009,134.03668,2.36841&camera=first&pitch=-0.12). Turn around to [see the ironwork and chandelier](https://leuven.site/?roam=175.1009,134.03668,5.51&camera=first&pitch=0.16&light=dusk). Walk back through the door or use **E** to return to Tiensestraat.

The [interior photos](SOURCES.md) guide the finishes. The ground floor is open to players. The stair and upper tables are scenery. The room dimensions and stair placement are estimates. [Check the floor against the sloping terrain](tests/domus.test.ts), [walk to the counter and back on keyboard and touch](bake/verify-domus.mjs) and [check the doorway in rain](bake/verify-rain-cover.mjs).

[Approach in third person](https://leuven.site/?roam=184.99668,124.41155,2.36841&camera=third&pitch=0). Stop on the lower stone, climb to the landing, then come back between the tables. The camera clears the tabletops and draws close at the door. In a [keyboard walk on mini](bake/verify-domus-steps.mjs), the largest jump in camera position dropped from 1.25 m to 14 cm. The largest first-person change in height went from 23 mm to 8 mm.

[Replay the climb with a 100 ms delay](tests/domusSteps.test.ts) at 30, 60 and 120 fps. The 2.4 m crossing took about 1.79 seconds on foot and 0.95 seconds at a run. At walking pace the biggest vertical change fell from 12 cm to 4.4 cm across the delayed frame. The test also covers stopping halfway, reversing and walking across the slope.

[Stand under the glass rack at dusk](https://leuven.site/?roam=175.05796,133.99478,2.36841&camera=first&pitch=0.19&light=dusk) and sidestep along the counter. The two brass lamps leave narrow moving reflections on the 36 glasses. Look through the rims at the wooden shelves and down at the six enamel tap badges. The [glassware test](tests/domus.test.ts) checks both rails under each foot. [Compare both ends of the bar in daylight and at dusk](bake/verify-goblets.mjs). The rack used one draw per frame on mini over 91 frames.

#### Set the tables at Domus

[Start at the brass taps](https://leuven.site/?roam=175.11521,134.05065,2.36841&camera=first&pitch=-0.16&light=dusk). Press **F** or tap **Set the tables**. The card shows the empty mat and the print above the table. Walk along the aisle, move towards that table and choose **Lay the plate**. Pick the seat closest to the bar or the door. A wrong guess keeps the plate in your hands. **Another clue** gives directions from the entrance.

Collect the next plate at the bar. After three correct settings the lunch shift ends. Leaving Domus or choosing **End shift** restores the dining room. [Check the routes](tests/tableService.test.ts) and [play the shift on keyboard and in Dutch on touch](bake/verify-table-service.mjs).

### Barbóék at Schrijnmakersstraat 17

[Start at the arch](https://leuven.site/?roam=40.95955,-116.70645,0.4766&camera=first&pitch=0.16) or search Explore for **Barbóék**. Walk between the books in the passage and turn right after the open door. Follow the shelves to the gap by the chandelier. Turn left to [see the blackboard and the book table](https://leuven.site/?roam=39.32815,-127.53473,-0.32899&camera=first&pitch=-0.16).

[At the coffee bar](https://leuven.site/?roam=40.01710,-130.97407,0.44435&camera=first&pitch=-0.48&light=dusk), press **E** or tap **Order coffee** to see a cup appear on the counter. This is a free in-game interaction. Look back across the displays to [the reading table by the windows](https://leuven.site/?roam=42.68525,-126.63452,-1.81845&camera=first&pitch=-0.16). Leave through the passage or use **E** to return to the street.

[Look down at the counter at dusk](https://leuven.site/?roam=39.90624,-131.24546,0.4766&camera=first&pitch=-0.61&light=dusk) and order with **E**. A ripple travels across the foam heart, bending the reflection of the bar light. It settles within two seconds, even if you look away. Reduced motion serves a still cup. [Inspect the rim and the fill level](tests/coffeeSurface.test.ts) and [compare the first crest with the settled drink](bake/verify-coffee.mjs).

The [photo references](SOURCES.md) show the counter, hanging glasses, book tables and seating. This is a compact interpretation of the shop within the front building. The layout and the route between the rooms are estimates. [Check both doorways and all three windows](tests/schrijnmakersstraat.test.ts), [walk to the till and order on touch](bake/verify-barboek.mjs), [check the passage in rain](bake/verify-rain-cover.mjs) and [walk the street to Vaartstraat](bake/verify-w250.mjs).

#### The lost bookmark

[Meet the reader at the coffee counter](https://leuven.site/?roam=40.03561,-130.99489,0.4766&camera=first&pitch=-0.16). Press **F** or tap **Lost bookmark**. Look at the book spines and the view towards the arch. The two pictures come from the shelf where the reader left a red ribbon. **Another clue** describes the shelf in words.

Walk along the aisle between the low shelves and the book tables. Use **Search shelf** when you spot the ribbon. A wrong shelf leaves the search open. Return to the reader and press **F** to give the bookmark back. The next search takes you to a different shelf. Cancelling or leaving the shop keeps the same shelf for your next attempt during this visit.

[Check all three routes](tests/bookmark.test.ts) and [try the wrong shelf, an extra clue and a Dutch touch journey](bake/verify-bookmark.mjs).

[Time the first two pictures](bake/verify-clue-speed.mjs) on mini. The shelf camera now sees 3 m and the arch camera 20 m. A fresh visit in Chrome took 43 ms to show the pair in a 1440 px window and 42 ms at 375 px, down from 341 and 272 ms in the same local setup. The longest frame during that first pair went from 200 and 167 ms to 17 ms. These are sample times from desktop Chrome, including an emulated narrow viewport. The same clue opens again without a new render. Switch the light to night and open it once more for two fresh views. [Check that the street camera keeps its full range](tests/closeUp.test.ts).

#### Looking away from the street

[Walk to both counters](bake/verify-indoor-draws.mjs) on mini. Face the bottles, turn back to the windows, walk out and repeat. The main view skips the city's map tiles when the entire front wall lies outside the camera view. Reflections, shadows, close-up cameras and map loading continue. [Check both edges of the windows through a full turn](tests/roomVisibility.test.ts).

In a local Chrome run, the median draw count facing the bar on the second visit fell from 811 to 368 at Domus and from 466 to 106 at Barbóék. The test drew each view again with the city restored. All twelve pairs matched within two levels per colour channel. The slowest frame on the second visit stayed at 16.8 ms in both rooms. The draw savings apply when looking into the room.

On first entry, [prepare up to three meshes per frame](../../web/src/game/streetPrograms.ts) for the turn towards the street. The bookshop includes a sideways view across the aisles. [Check both kinds of mesh, a late arrival and an interrupted walk](tests/streetPrograms.test.ts). Run the indoor walk with `PREPARE=1` to count these early compilations separately. The test also checks the two window edges on a return visit.

| Local Chrome on mini | Domus | Barbóék |
| --- | --- | --- |
| Shader compilations during the first turn | 32 → 2 | 38 → 0 |
| Longest frame during that turn | 117 → 33 ms | 183 → 33 ms |
| Longest frame walking in | 33 → 33 ms | 50 → 17 ms |
| Longest frame walking out | 17 → 17 ms | 83 → 50 ms |

This spreads the work over the walk. It can prepare materials that never appear if you leave early. The first exit at Barbóék still took up to 50 ms in this run even with no shaders compiling on the way out.

A second trace found the brick façade and the BEAUSI window uploading together as the guest turned towards the arch. On the first visit, the renderer now prepares one large image at a time between batches of shaders. It drops the queue on departure. Run the same walk with `PREPARE=1 UPLOADS=1` to record the CPU time spent submitting textures and geometry buffers to WebGL alongside frame intervals. Each column below is a separate peak.

| Barbóék exit on mini | Texture uploads | Geometry uploads | Longest frame | 95th percentile |
| --- | --- | --- | --- | --- |
| First exit before | 27.0 ms | 1.0 ms | 50.1 ms | 16.7 ms |
| First exit after | 0.2 ms | 0.5 ms | 16.8 ms | 16.8 ms |
| Repeat exit after | 0.3 ms | 0.1 ms | 16.8 ms | 16.8 ms |

All 16 pairs of views matched in this run. Image uploads still cost up to 17.5 ms on the way in. These are local Chrome measurements and the timings vary with traffic and the graphics driver.

### De Werf at Hogeschoolplein 5

[Stand beneath the lanterns](https://leuven.site/?roam=75.19551,294.52474,2.481&camera=first&pitch=0.16) or choose **De Werf** in Explore. Walk between the benches to the counter. Turn left at the first row of chairs, then look back across the window table towards the square. Walk out or use **E** to return to the terrace.

[Face the café at dusk](https://leuven.site/?roam=75.19551,294.52474,2.481&camera=first&pitch=0.11&light=dusk&torch=off). Look at the patches of red and amber on the brickwork below the two rows of lanterns. During [Fries for Noor](#fries-for-noor) the light falls across the yellow coat, face and paper cone as Noor steps forward. Daylight switches it off.

[Check all 32 shade positions and colours](tests/cafeLanterns.test.ts). With `LANTERNS=1`, the [delivery walk](bake/verify-fries-delivery.mjs) compares [the same frames with each surface lit and unlit](bake/checkLanterns.mjs) on mini. It also checks the back of the brick pier from the dining room. No extra light draws are needed.

The yellow shelf edges, hanging lights, cups, ceiling beams and kitchen rolls come from [reference photos](SOURCES.md). The layout, steps, posters and colours of the chairs are estimates. The floor clears the rising ground under the back corner. [Check both entrances and the path between the chairs](tests/hogeschoolFronts.test.ts), [walk to the window and return on a phone](bake/verify-werf.mjs) and [compare the awning with the open square in rain](bake/verify-rain-cover.mjs).

[Approach in third person](https://leuven.site/?roam=75.19551,294.52474,2.481&camera=third&pitch=0). Stop on the stone steps, walk inside and return to the terrace. The camera moves in smoothly before the doorway. Your pace and foot placement follow the three treads. [Replay both views and check shoe contact](bake/verify-werf-steps.mjs). On the same walk in Chrome the largest single frame change in third person fell from 3.43 m to 10.3 cm. The largest vertical change in first person fell from 4.3 to 1.1 cm. [Try 30, 60 and 120 fps with a 100 ms stall](tests/cafeStairs.test.ts) and [check the sloping pavement by Sint-Michielskerk](bake/verify-church-steps.mjs).

Look down at the chairs by the window, then follow the shadow along the bottom of the bar. [Compare daylight with dusk on mini](bake/verify-cafe-shadows.mjs). The room still takes one draw per frame. [Check the floor against the feet of all 28 chairs and seven tables](tests/cafeShadows.test.ts). The generator uses the stronger shadow at each point where two feet overlap.

[Start beside a window table](https://leuven.site/?roam=72.61357,300.04602,-0.66059&camera=first&pitch=-0.34). Press **E** or tap **Window seat**, then drag to look across Hogeschoolplein. Use **E** again to stand. Turn towards the door to leave. From the entrance, step left and face the nearest chair to see the same prompt.

While seated, press **P** or tap **Take postcard**. Type a short message and choose whether to include a coffee-cup postmark. **Save postcard** downloads a JPEG. Closing the preview clears the message and leaves you in the same seat looking in the same direction. Append `--postcard` to the [window seat check](bake/verify-window-seat.mjs) to compare the original photo with both prints.

[Check all eight chairs](tests/werfSeats.test.ts) and [try the aisle with two visitors](bake/verify-window-seat.mjs). Shared positions mark a chair as taken. If two visitors sit at once, the lower player number keeps it. Standing returns you to a free spot on your side of the table. Opening a seated visitor’s link places you in the aisle facing the chair.

[Watch from the aisle](https://leuven.site/?roam=72.17332,300.712,-0.62547&camera=first&pitch=-0.42&light=day) while another visitor [takes the red chair](https://leuven.site/?roam=72.52778,299.04981,-1.93683&camera=first&pitch=-0.34). Enable multiplayer in both windows. The visitor steps around the backrest, turns, bends both knees and settles. The chair is reserved as soon as the visitor presses **E**.

[Check all eight chairs, a missed update and a blocked aisle](tests/chairMotion.test.ts). In the [local two-browser replay](bake/verify-chair-motion.mjs), peak hip movement per frame while sitting dropped from 23.7 to 6.2 cm at 30 fps, from 11.9 to 3.7 cm at 60 fps and from 5.9 to 2.0 cm at 120 fps. At least one planted foot moved less than 1 mm each frame. The public check runs in solo mode.

[Compare the wall, windows and door](bake/verify-room-visibility.mjs) in a 375 px view on mini. When facing the solid brick pier, De Werf went from two interior draws per frame to zero. At the blank wall on Collegeberg, Pepas went from three to zero. The same windows still showed two and four draws respectively. Over 90 frames per view the 95th percentile stayed within 16.7–16.8 ms on this desktop. [Check both thresholds and the edges of the camera view](tests/roomVisibility.test.ts). Inside the doorway the room stays visible throughout a turn.

[See the summer morning light](https://leuven.site/?roam=71.91061,299.51283,4.753&camera=first&pitch=-0.52&light=morning) or choose **Summer morning** under **Street lighting**. Compare the shadows of the window bars, cups and bowls with the same view in rain. On **Leuven time**, the sun moves across the tables and floor. The projection uses the estimated sizes of the windows, doorway and awning in the model.

[Trace a ray through the lower sash](tests/cafeSun.test.ts) and [compare the same table at 07:00, 07:36 and 08:30 in June](bake/verify-cafe-sun.mjs). On mini in desktop Chrome, the room took one draw per frame during the 90-frame morning sample. The 95th percentile frame time was 17 ms with the test clock set to 07:36.

#### First turn towards the glass

On a narrow screen, face the wall on [Collegeberg](https://leuven.site/?roam=-8.96,298.74,-0.23909&camera=first&pitch=0&light=day) or [the pier at De Werf](https://leuven.site/?roam=72.86276,295.01695,2.481&camera=first&pitch=0&light=day). Turn right to see the window. Turn back, then repeat. In the first 4.5 m around these windows, the renderer can prepare missing materials in groups of three. It stops queuing work when you face away. The room stays hidden until the camera can see through the glass.

[Check the turn and cancellation](tests/roomVisibility.test.ts), [the cyclist, shop and floor texture](tests/streetPrograms.test.ts) and [the first and second views](bake/verify-window-turn.mjs). Both walls stayed at zero interior draws. Both windows showed the complete room on the first frame of the turn. No new shader compilations or shop image uploads occurred during either turn after the change.

| Local Chrome on mini, 375 × 760 | Shaders compiled | First room render | Longest frame interval |
| --- | ---: | ---: | ---: |
| Pepas before | 18 | 68.7 ms | 70.8 ms |
| Pepas after | 0 | 13.1 ms | 18.2 ms |
| Pepas repeat | 0 | 2.3 ms | 17.5 ms |
| De Werf before | 16 | 90.8 ms | 105.6 ms |
| De Werf after | 0 | 14.4 ms | 31.6 ms |
| De Werf repeat | 0 | 2.2 ms | 17.9 ms |

The first render measures CPU time to submit the full view. The interval measures time between render starts. De Werf still missed a frame on the first turn. These samples include other street traffic. Use `BASELINE=1` to collect the same trace against a build without preparation.

```sh
node --import tsx cities/leuven/bake/verify-window-turn.mjs http://127.0.0.1:8787 shots/window-turn
```

#### Geometry during the first turn

[Prepare the large meshes](../../web/src/game/streetPrograms.ts) one per frame using the camera’s actual field of view. The room, college and brick wall previously all uploaded together. A wider margin still helps with shared shaders. Resolve just one linked program’s attributes per frame. Turning away drops pending work.

Run the two builds with `BUFFERS=1` before the command above. Add `BASELINE=1` for the older build. The [extended check](bake/verify-window-turn.mjs) measures WebGL vertex and index buffer allocations and the largest upload during a frame. Textures and driver memory are outside that count. Each pair below gives the earlier and later measurements at 375 × 760 in desktop Chrome on mini.

| Route | Largest upload (KiB) | Peak allocated (KiB) | First full view (ms) | Longest interval (ms) |
| --- | ---: | ---: | ---: | ---: |
| Walk towards the pier | 32 → 32 | 33,887 → 39,413 | Hidden | 18.8 → 19.2 |
| Turn at De Werf | 9,256 → 4,569 | 44,866 → 45,706 | 11.6 → 7.9 | 18.6 → 17.9 |
| Touch drag at De Werf | 9,256 → 4,787 | 43,666 → 43,410 | 19.1 → 12.6 | 21.1 → 19.2 |
| Walk past facing away | 523 → 523 | 43,474 → 43,474 | Hidden | 17.5 → 18.1 |
| Turn at Pepas | 13,440 → 3,666 | 62,471 → 62,471 | 11.9 → 5.0 | 17.7 → 18.2 |

The first mouse movement alone took 26.9 and 29.8 ms with the camera still facing the pier. The extended check records it separately from the drag, unlike the original test. Initial loading still took up to 100.2 ms in the new run. Every reveal submitted the complete room on the first frame, including on touch. Frame intervals can still exceed 16.7 ms. Walking past without looking inside left both room materials unprepared.

#### Input while tiles arrive

[Stand at the De Werf sign](https://leuven.site/?roam=72.86276,295.01695,2.481&camera=first&pitch=0&light=day) in a 375 × 760 window. Move the pointer without dragging. Drag right from the brick pier to the window and back. Check the lettering, the prints and the light after pressing **L**. The first moving frame applies the whole turn before starting another tile. While the camera turns and for 100 ms afterwards, new tiles get a 0.4 ms start budget each frame. A tile already started can finish. The normal budget is 2 ms.

The [street renderer](../../web/src/game/streetPrograms.ts) starts linking the distant road, building and tree programs while workers decode the first tiles. It prepares the leaf and two bark images on separate frames. [Check both tree layouts, the binding to the street render target and continuous input at 30, 60 and 120 fps](tests/streetPrograms.test.ts).

The [input check](bake/verify-look.mjs) lets the pavement through and holds real decoded map tiles until the drag. Numbers below are from local Chrome on mini. Touch uses browser emulation. The delay runs from the browser input timestamp through CPU submission. The longest interval covers the first 15 frames. A gap over 25 ms counts as a missed frame on this 60 Hz display.

| Test | Queued tiles | Input to submission (ms) | Longest interval (ms) | Gaps over 25 ms |
| --- | ---: | ---: | ---: | ---: |
| Pointer only | 0 → 0 | 6.2 → 14 | 17.6 → 17 | 0 → 0 |
| Drag with clear queue | 0 → 0 | 20.9 → 17.7 | 29.8 → 30.9 | 1 → 1 |
| Drag during load | 30 → 33 | 24.8 → 23.8 | 44.6 → 17.6 | 1 → 0 |
| Touch during load | 30 → 33 | 53.8 → 54.3 | 44.6 → 17.1 | 1 → 0 |
| Drag back | 0 → 0 | 12.3 → 15.3 | 17 → 17.4 | 0 → 0 |

To release fewer tiles before the drag, set `STRESS=1`. With 35 tiles queued, the longest interval was 17.6 ms for the mouse and 17.3 ms for touch. The browser reported 41.1 ms from the touch timestamp to the handler, before the game could turn the camera. The two builds can be compared by running the same script with `BASELINE=1` against the earlier build. Every drag moved the view by 0.828 radians on the first frame and restored the original heading on return. The window appeared immediately and the queue drained. Input delivery and occasional long frames remain visible even with an empty queue.

```sh
node --import tsx cities/leuven/bake/verify-look.mjs http://127.0.0.1:8787 shots/first-look
```

#### Turning back to the De Werf sign

[Face the prints through the right window](https://leuven.site/?roam=72.86276,295.01695,1.653&camera=first&pitch=0&light=day) in a 375 × 760 window. Pause, then drag left to the brick pier and right to see the prints again. [Start at the sign](https://leuven.site/?roam=72.86276,295.01695,2.481&camera=first&pitch=0&light=day) for the other direction.

The [turn check](bake/verify-clear-turn.mjs) starts a fresh browser ten times per direction, alternating the starting view. It requests both sets of map tiles without drawing the second view and checks the queue stays empty. It tracks the sign, the first visible room frame and the 0.828 radian change in heading. These are local Chrome mini results on a 60 Hz Mac mini. The 95th percentile uses all 150 frame intervals per row. Skips estimate lost refreshes from the browser animation clock. CPU timing runs from the start of the street update until submission.

| Starting view and gesture | 95th percentile interval (ms) | Longest interval (ms) | Skipped refreshes |
| --- | ---: | ---: | ---: |
| Sign, move cursor | 17.5 → 17.4 | 24.0 → 20.3 | 0 → 0 |
| Sign, drag to window | 17.4 → 17.3 | 18.0 → 17.7 | 0 → 0 |
| Window, move cursor | 17.5 → 17.6 | 17.8 → 29.8 | 3 → 1 |
| Window, drag to sign | 62.4 → 17.5 | 71.4 → 17.7 | 25 → 0 |
| Return to window | 17.4 → 17.5 | 17.6 → 17.8 | 0 → 0 |

Before the change the longest interval in all ten window starts followed the first changed frame. Its first newly visible mesh reached the renderer after a median 5.3 ms. Setting up roofs, an activity window, vehicles and a bus sign took ten shader compilations and 166 uniform queries. The median time to submit the frame was 66.8 ms. The next update began just 0.4 ms later.

The [renderer](../../web/src/game/streetPrograms.ts) now prepares the view of the pier after a 160 ms pause when [the window is visible and the pier is outside the frame](../../web/src/game/roomVisibility.ts). The median dropped to 12.6 ms with two shader compilations and no uniform queries. [Check brief glances](tests/streetPrograms.test.ts) and [the wide and reverse views](tests/roomVisibility.test.ts). A pointer movement by itself can still delay a frame. The separate test above also recorded a 30.1 ms interval turning towards the window when the new direction requested more tiles.

```sh
node --import tsx cities/leuven/bake/verify-clear-turn.mjs http://127.0.0.1:8787 shots/clear-turn
```

### Pepas at Naamsestraat 36

[Face the corner door](https://leuven.site/?roam=-0.53129,301.24994,0.63755&camera=first&pitch=0.16) or search for **Pepas Vegan Frituur** under **Explore**. Walk straight through the doorway. Turn towards the lit snack case, look right for the neon above the bench and look back at Collegeberg through the side window. Walk back out or use **E** to return to the street. In third person, the view switches to first person inside and returns to the previous view outside.

The entrance follows the bevel between the two mapped walls. The [photographs](SOURCES.md) show the shop windows, counter, menus, brick, ventilation duct and seats. The room depth, furniture spacing, menu selection, night lighting and view behind the till are estimates. The projecting sign has a new fries symbol. The neighbouring window stays closed. [Check both streets, the counter and a return visit](bake/verify-pepas.mjs), [test the walkable area](tests/pepas.test.ts) and [compare the dry room with the rainy pavement](bake/verify-rain-cover.mjs).

At the counter, look just left of the card reader. A small tray of fries gives off steam. The wisps rise, spread and bend towards the door in gusts. Daylight from the window makes them fainter. [Check the tray in rain, in reduced motion and from the pavement](bake/verify-steam.mjs). Only the view from inside needs the extra draw.

[Run down Naamsestraat twice on mini](bake/verify-pepas-approach.mjs) and turn away halfway through a third approach. The renderer prepares the steam material once as the doorway comes into reach. The tray stays hidden until you step inside. On a Mac mini M4 in Chrome the program was ready about four metres earlier. Before and after the change the first run had a p95 of 16.8 ms. Frames over 33 ms went from four to three on the first run and from zero to one on the return. The peak reported JavaScript heap went from 419 to 420 MiB on the first run and 441 to 445 MiB on the return. These counts vary between runs. Turning back left no compilation pending.

Walk in from the sun and turn left towards the till. The view brightens gradually, then settles when you face the windows again. The camera estimates the visible area of the two panes and the doorway. It adapts less in rain and protects the menu highlights at night. [Compare sun, rain and dusk at both sides of the door](bake/verify-pepas-light.mjs) and [reverse direction at three frame rates](tests/shopExposure.test.ts).

With sound on, pause on the doormat. Traffic and rain recede as the fryer becomes audible behind the till. The tile gives a shorter tap than the pavement. **Ambience** controls the fryer and **Effects** controls your footsteps. [Cross the threshold ten times, check the levels and mute both channels](bake/verify-fryer.mjs).

#### Passing in the Pepas doorway

[Stand on the mat facing the counter](https://leuven.site/?roam=-2.49552,298.59820,0.63755&camera=first&pitch=-0.13). Take a short step forward and wait. One customer holds back inside while the other waits on the pavement. Back up with **S** or the touch stick and watch them look across, pass shoulder to shoulder and move back to the middle of the path. The two customers react to your own movements in this browser.

[Replay the turn at 30, 60 and 120 fps](tests/chipQueue.test.ts). Both paths matched at every tenth of a second for 40 seconds. The route follows the same opening as the player, with a tighter lane at the glass. The animation uses the distance travelled around the corner and sideways. [Walk through and back](bake/verify-pepas.mjs) with `CUSTOMERS=1` to check the wait, the crossing, the two street approaches, keyboard, touch and saved progress.

#### Pack orders at Pepas

At the counter, press **F** or tap **Pack orders**. Read the ticket, choose **Start packing**, then pick a snack, a portion of fries and a sauce. **Check ticket** lets you look again without losing your choices. **Hand over** checks the tray and points out the first item to fix. Finish all three orders to see how many you got right on the first attempt. You can close the game at any time.

The combinations are fictional. [Check the scoring and corrections](tests/chipOrders.test.ts) and [play in English and Dutch on keyboard and touch](bake/verify-orders.mjs).

#### Tray for two at Pepas

[Go to the corner entrance](https://leuven.site/?roam=-0.53129,301.24994,0.63755&camera=first&pitch=0.16&light=day&torch=off). Press **E** to enter, **F** to pack orders, then choose **Tray for two**. Read each ticket, pack the three items and pick up the tray. These orders and customers are fictional. The [Pepas menu](https://www.pepasfrituur.be/nl/menu) inspired the food.

Turn right towards the red sign. Lou sits at the circle table by the window and Kit at the triangle towards the counter. Walk up to either table. The yellow rim marks the selected side. Use **G** to switch sides and **F** to serve, or tap the corresponding buttons. A mismatch keeps both meals on the tray. Each delivered box stays on its table. There is no timer. Finish the shift or walk back through the corner door to clear the activity.

The [activity](../../web/src/game/trayService.ts) announces the active name and shape to screen readers. The [divided tray](../../web/src/game/chipTray.ts) uses the same two-handed grip as the mussel pot at De Valck. Check the palms through turns in both views. The browser test tries the incorrect side, serves both tables, leaves mid-order and repeats in Dutch on a 320 px viewport.

```sh
npm test -- cities/leuven/tests/chipTray.test.ts cities/leuven/tests/chipOrders.test.ts cities/leuven/tests/musselOrder.test.ts
node --import tsx cities/leuven/bake/verify-chip-tray.mjs http://127.0.0.1:8787 shots/chip-tray
```

#### Where the shadows move

The [tray shader](../../web/src/game/trayShade.ts) darkens the paper under the food and the metal under each carton and hand. A shared pair of values moves each carton’s shadow to its table when served. The contacts use the existing surfaces and draws. Hand position follows the two fixed grips. The shadow shape approximates the fingers as a group.

Use `--shade` for the [comparison](bake/trayProbe.mjs) in daylight on desktop and under the red sign at night on Mini. It renders each surface from above at one millimetre per pixel. A fixed ellipse left 68% darkening on the empty side after serving. The moving shadow went from 72% to zero there and reached zero 7.1 cm beyond the table contact. Check that the paper stays shaded, both grips remain visible and the tables clear at the end of the shift.

```sh
npm test -- cities/leuven/tests/trayShade.test.ts
node --import tsx cities/leuven/bake/verify-chip-tray.mjs http://127.0.0.1:8787 shots/tray-shade --shade
```

#### Handing over a carton

Choose **Full motion** for the [handoff](../../web/src/game/cartonPass.ts). When the symbols match, the customer leans forward, plants one hand beside the bottles and takes the near edge of the box with the other. The tray lowers to keep the table in view. The customer draws the box back and the table shadow fades in. The last portion must land before **Finish shift** appears. **Reduced motion** places the order immediately.

The transfer follows a short scripted arc from the tray to the guest. The initial position is captured once, so looking away never drags the meal. Check a turn, a mid-reach exit through the door, then both tables on touch. The [rig test](tests/cartonPass.test.ts) measures the grip at 15, 30, 60 and 120 fps using the exported seated models.

```sh
npm test -- cities/leuven/tests/cartonPass.test.ts
node --import tsx cities/leuven/bake/verify-chip-tray.mjs http://localhost:8787 shots/carton-pass --pass
```

#### A regular at Pepas

[Enter from Naamsestraat](https://leuven.site/?roam=-0.53129,301.24994,0.63755&camera=first&pitch=0.16) with **E**, press **F** and choose **Serve a regular** on the first ticket. On touch, tap **Enter Pepas**, **Pack orders** and **Serve a regular**. Sam or Jules comes up from the queue. Pick a snack, fries and sauce. **Show the tray** to your customer. A head shake comes with a hint about the row to fix. **Check ticket** keeps your selections. After a nod, choose **Take payment** and **Next visit**.

The same customer returns. Their last order is already on the tray. Change one item, show it to them and collect the second payment. The score counts trays accepted on the first try. **Play again** returns to the choice of games. The names, orders and payments are fictional. Reduced motion keeps the portrait still and gives the same written response.

[Check the queue and gestures](tests/chipQueue.test.ts) at 30, 60 and 120 Hz, [test each substitution](tests/chipOrders.test.ts) and [play both visits](bake/verify-regular.mjs) in English and Dutch. The browser check follows the same character from the street into both visits, measures neck rotation, checks portrait and landscape layouts and reopens the original game.

```sh
node --import tsx cities/leuven/bake/verify-regular.mjs http://127.0.0.1:8787 shots/regular
```

#### Fries for Noor

[Start at the Pepas door](https://leuven.site/?roam=-0.53129,301.24994,0.63755&camera=first&pitch=0.16). Press **E** to enter, then **G** or **Deliver fries** at the counter. Pick up a cone, leave the shop and follow the gold line on foot. Look for Noor in yellow under the awning at De Werf on Hogeschoolplein.

Look down slightly to see the striped cone in your left hand. Take a corner, stop and watch the fries settle. Use **V** to see how the elbow follows the stride. The right hand stays free to wave. Reduced motion keeps the cone upright. [Check both grips through the transfer](tests/coneCarry.test.ts) at 30, 60 and 120 fps. Add `CARRY=1 WAVE_BACK=1` to the delivery walk below to check both cameras, the jump, the phone view and the return to empty hands after cancellation.

The steam fades over 90 seconds of play in dry weather. Full rain speeds up cooling by 70% outside the shop and the café awning. Above half heat the fries arrive hot. Below that they stay warm until the steam runs out. **No timer** keeps the cone hot for the whole walk. Taking a ride, changing destinations or choosing **End delivery** cancels the trip. After the handoff, **Back to Pepas** returns you to the front door.

Approach from the square. Noor turns to look, waves and steps half a metre towards you when the path is clear. The paper cone moves into Noor’s hand under the lanterns. Your score uses the heat on arrival. Reduced motion skips the wave and hands over the cone immediately. [Check both approaches, a passing pedestrian and a sudden retreat](tests/greeting.test.ts) at 30 and 120 fps.

Walk sideways across the square to watch Noor pivot on one shoe and move the other. The [shoe test](tests/greetingFeet.test.ts) tracks the ball of each foot during a crossing, a blocked approach, a 100 ms delay and a retreat at 30, 60 and 120 fps. Add `FEET=1` to the delivery check to measure both soles on Hogeschoolplein.

When **Wave back** appears, tap it or press **G**. Your character waves and Noor points down the sheltered side of the café. Keep walking to deliver the cone. The reply is optional and the delivery clock keeps running. With reduced motion the hint appears in text and the button remains available while you have a clear view across the square.

[Check timing, blocked views and reduced motion](tests/waveBack.test.ts) and [check the moving wrist and fingers](tests/coinPose.test.ts). Run the route below with `WAVE_BACK=1` to try the keyboard reply, then tap it on a second delivery. Omit the variable to walk past the prompt.

[Check cooling, shelter and the clear approach](tests/friesDelivery.test.ts). [Walk the route, take a wet detour and retry on touch](bake/verify-fries-delivery.mjs).

### Lukemieke at Vlamingenstraat 55

[Start on the pavement](https://leuven.site/?roam=172.95,544.84,-2.5952). The restaurant door is on the left, below the first of three arches. From either end of the street, look for the narrow green lettering on the projecting board. The old canvas awning covered the windows and the map roof started just above it. The two dormers and higher roof now meet the adjoining walls. The tile gives a 5.78 m frontage. The roof pitch, depth of the upper floor and heights of the arches are estimates. Use `Lukemieke` for the walk.

[Face the left door](https://leuven.site/?roam=174.48185,543.67877,-2.5957&camera=first&pitch=0.16) or search **Explore** for **Lukemieke**. Walk forward to open the glass door. Turn right beyond the handle, then left into [the tiled aisle](https://leuven.site/?roam=176.00606,549.86677,-2.5957&camera=first&pitch=0.05). Walk past the books to the buffet. Look back at the park through the two tall windows. You can also use **E** or the entrance button to go in and out.

[Pause at the swinging door](https://leuven.site/?roam=175.57213,545.47357,-2.5957&camera=first&pitch=-0.16&light=night&torch=off). Take one step closer and back up. The streak beside the handle moves towards the hinge. Once inside, look down as the bottom rail throws a shadow across the tiles. The highlight is an approximation that follows the hinge and the viewing angle. Run the interior walk with `GLASS=1` for the pavement and dining room comparisons in both daylight and darkness.

Try walking towards the door and turning back just before the threshold. The hinge carries on briefly and settles. Run straight through and the door opens earlier. A second guest on foot can hold it open from the opposite side. Reduced motion removes the extra swing after a stop.

[Replay both approaches](tests/lunchHinge.test.ts) at 30, 60 and 120 fps. At 2.45 m/s the glass now eases into the last few degrees of travel. Peak angular acceleration fell from 31, 37 and 42 to 24, 26 and 27 rad/s² respectively. The same walk with a 100 ms stall also stayed below 27 rad/s². Reversing 2.28 m outside the door still peaks at 63, 76 and 81. A sprint gives the door 40 ms more lead, changing the peaks from 68, 78 and 103 to 54, 82 and 97. The pull stays more than 21 cm clear on both sides. A jump to the entrance from Explore leaves the door at rest.

```sh
HINGE=1 GLASS=1 node --import tsx cities/leuven/bake/verify-lukemieke.mjs http://127.0.0.1:8787 shots/lunch-glass
node --import tsx cities/leuven/bake/verify-lunch-door.mjs http://127.0.0.1:8787 shots/lunch-door
```

The [interior photographs](SOURCES.md) show the hanging lamps, woven seats, vegetable panels and coloured bands in the floor. The wall illustrations are original. The room depth, table spacing and arrangement behind the passage are estimates. Only the guest area is open.

[Look down at the four serving bowls](https://leuven.site/?roam=179.55071,556.39528,2.11669&camera=first&pitch=-0.28&light=dusk). From left to right the game serves beetroot, rice, roast squash and cucumber. This is an invented lunch. Step closer for the blue rims, striped napkins, wood handles and individual grains. Add `BUFFET=1` to the interior walk to compare the aisle and counter at midday and dusk. The dishes share the dining room's single draw, at 63,448 triangles for the combined mesh on mini.

[Check the hinge, aisle and furniture](tests/lukemieke.test.ts), [walk to the buffet and back](bake/verify-lukemieke.mjs) and [check the rain cover](bake/verify-rain-cover.mjs). The [three window clues](#find-the-odd-window) and the [shopfront photo walk](bake/verify-shop-walk.mjs) use the same façade.

#### Choose lunch at Lukemieke

[Stand at the buffet](https://leuven.site/?roam=179.55071,556.39528,2.11669&camera=first&pitch=-0.28&light=dusk) and press **F** or tap **Choose lunch**. Choose **1** or **2** for an illustrated order. Match all three dishes in any order by tapping the photos or pressing **1** to **4**. A wrong guess leaves your other choices in place. Choose another card for two new orders, or close the game to clear the plate.

[Check all serving orders](tests/lunchOrder.test.ts) and [play in English and Dutch](bake/verify-lunch.mjs) with the keyboard and touch.

### La Filosofia at Parkstraat 2

[Start on the pavement](https://leuven.site/?roam=-32.3543,626.033,-3.11877&camera=first&pitch=0.25&light=day). The restaurant is on the Naamsestraat corner. The old window was about seven metres east, at number 4. Look for the olive door between one window on the left and two on the right, with a second entrance at the far left. The glass blocks and crossed balcony rails follow the photographs. The 8.19 m span follows the tile. The storey heights and rail spacing are estimates. Use `Filosofia` for the walk.

[Step up to the windows at dusk](https://leuven.site/?roam=-33.7272,629.8653,-3.11877&light=dusk&camera=first&pitch=-0.07). Move sideways and watch the nearest table shift against the chairs and the panelling. The three dining windows share a scene. The table settings, bottles and pendant lights are imagined. The lamps fade between 22:30 and 23:30 in the game.

[Stand in front of the red table runner](https://leuven.site/?roam=-33.7272,629.8653,-3.11877&light=dusk&camera=third&pitch=-0.07). Sidestep to see your reflection cross the glass. Passing pedestrians appear too. At dusk and after dark the three panes share one 256 × 96 image of nearby people. The memory game leaves them out. [Check both angles on the lowest setting](bake/verify-glass-walk.mjs) and [compare the reflection against the position of a walker](tests/restaurantWindow.test.ts).

[Check both approaches, the door and three lighting conditions](bake/verify-restaurant-window.mjs).

```sh
node --import tsx cities/leuven/bake/verify-restaurant-window.mjs http://127.0.0.1:8787 shots/restaurant-window
```

### Kaminsky at Léon Schreursvest 1

[Start on the pavement](https://leuven.site/?roam=987.9,720.66,-2.1387). Look for the double doors between the broad café windows. Follow the white bands to the left around the angled corner, or to the right where they meet the low wing. The street wall measures 15.99 m on the tile, including the wing. Heights, plaster ornaments and the window spacing down the alley are estimates. The back terrace is outside this study. Use `Kaminsky` for the walk.

### Rain on the windows at Kaminsky

[Stand by the left window](https://leuven.site/?roam=994.4415,714.7636,-2.1382&camera=first&pitch=0.024). Choose **Settings → Weather → Rain**. Look for beads running down the glass with short trails behind them. Move across the pavement to see the reflected light change. Select **Reduced motion** to hold the beads still. Choose **Clear** to dry the glass.

The [walk](bake/verify-kaminsky-rain.mjs) checks the three glazed faces, both approaches and a phone view. The [clock test](tests/windowRain.test.ts) covers live rain, motion preferences and leaving the street. On one local Chrome run, 90 rainy frames at the same camera position went from 16.7 ms median and 17.8 ms at the 95th percentile to 16.6 ms and 18.1 ms. The timing varies with traffic and device.

```sh
node --import tsx cities/leuven/bake/verify-kaminsky-rain.mjs http://127.0.0.1:8787 shots/kaminsky-rain
```

### Ice Monki at Martelarenlaan 221

[Start on the pavement](https://leuven.site/?roam=1373.17,412.63,-1.4176). Look for three signed bays in blond brick and a double door between the tables. Pass either side of the waffle cone on the grass strip and walk back along the 11.56 m wall. The upper windows, cone height and distance to the grass are estimates from the street view and the game terrain. The existing roof remains in place. Use `IceMonki` for the walk.

### Acco on Maria-Theresiastraat

[Start on the pavement](https://leuven.site/?roam=581.14,430.04,-2.2623). Walk past the books to the double doors below the blue letters. The smaller entrance at the right leads to the flats. Look up for the bowed rails, grouped windows and the small projecting sign. The wall spans 32.32 m in the city mesh. The unseen end, storey spacing and depth of the recess are estimates. This depicts a book display during the selling season. Use `Acco` for the walk.

### Acco window lights

Compare the same shelf in [summer daylight](https://leuven.site/?roam=579.7894,431.9413,-2.2608&camera=first&pitch=0.038&light=day&torch=off), [at sunset](https://leuven.site/?roam=579.7894,431.9413,-2.2608&camera=first&pitch=0.038&light=dusk&torch=off) and [at midnight](https://leuven.site/?roam=579.7894,431.9413,-2.2608&camera=first&pitch=0.038&light=night&torch=off). The six shades cast pools of light across the covers as the street lamps come on. The display dims between 22:00 and 23:00 and brightens between 07:00 and 08:00. These times are artistic choices for the game.

The [lighting check](bake/verify-acco-lights.mjs) turns off the torch, compares the same angle in three lighting modes and walks back to include the flats. It also checks the old link and the night and dusk settings on a narrow touch screen. [Tests](tests/bookshopLights.test.ts) cover both summer and winter sunsets.

```sh
node --import tsx cities/leuven/bake/verify-acco-lights.mjs http://127.0.0.1:8787 shots/acco-lights
```

### Méditerranée at Maria-Theresiastraat 52

[Start on the pavement](https://leuven.site/?roam=761.5325,212.1133,-2.26329). The [old link](https://leuven.site/?roam=779.22,185.73,0.8793) faced number 49. The entrance at 52 sits across the street between two sloping stands. Walk between them and look up for the number, blue awning and second sign. The measured wall is 4.33 m wide. The glazing above the sign follows the visible window bases. The return to the roof, precise heights and arrangement of the fruit are estimates. The original spelling stays in the visit record. Use `Mediterranee` for the walk.

### Rain on the blue awning

[Face the stall](https://leuven.site/?roam=761.5325,212.1133,-2.26329&camera=first&pitch=0.12) and set the weather to rain. The fruit stays under cover. Drops gather along the hem and fall just beyond the crates. Reduced travel motion keeps the beads in place.

In a local Chrome walk on an M4, the droplet instances requested 120 buffer updates over 120 frames in steady rain with reduced motion. Reusing the stationary bead positions brought that to zero. With motion enabled the same check still recorded 30 updates over 30 frames. The check counts changes to the instance buffer.

[Compare the left and right approaches](bake/verify-awning.mjs) and [sample the rain above the trays and outside the canopy](bake/verify-rain-cover.mjs).

```sh
node --import tsx cities/leuven/bake/verify-awning.mjs http://127.0.0.1:8787 shots/awning --buffers
node --import tsx cities/leuven/bake/verify-rain-cover.mjs http://127.0.0.1:8787 shots/rain-cover
```

## Photo studies

See the [storefront source index](STOREFRONTS.md) for individual buildings and [street details](STREET_DETAILS.md) for stop placement and signage.

These links record the views used for the street artwork and visual checks. All models, signs and displays are rendered locally. The photographs themselves are not bundled. Shop names and positions reflect a map snapshot. Displays, lettering, colours, people and activities are illustrative.

[Leuven Weleer, around 1960](https://leuven.weleer.be/parijsstraat/643) shows two tall display panes and a recessed door at the Parijsstraat and Minderbroedersstraat corner before redevelopment. The old storefront predates the gallery. [’t Rood Huys](https://www.troodhuys.be/) gives the current address, the entrance on Minderbroedersstraat and a closer view of broad green brushwork on pale stoneware. This informed the jade sample. The [tabletop wheel and vase](bake/pottery.py), shelf position, glazes and three quick turns are invented for play. I could not verify a wheel in this window. [Exported model](static/game/Potter.glb)

| Place | Reference and use |
| --- | --- |
| Vaart Koerier | [Stad Leuven, 2 May 2023](https://pers.leuven.be/stad-leuven-vergroent-voertuigenpark-wabdl0) shows a delivery van beside a hatchback. The proportions of the cab, wheels and roof informed the silhouette. [Leuven Actueel, 7 December 2021](https://www.leuvenactueel.be/nieuws/nieuws/21387/koerier-en-besteldiensten-gecontroleerd) shows the split rear doors and different load boxes in a row of vans. The [Blender model](bake/koerier.py) follows the game’s 3.36 m wheelbase. The taller body, name, parcel mark, plate and colours are fictional. |
| Herbert Hooverplein | [Leuven Actueel, 10 June 2023](https://www.leuvenactueel.be/ontspanning/ontspanning/26855/fontein-herbert-hooverplein-is-defect-maar-waterspeeltuin-sluispark-kan-voor-verkoeling-zorgen) shows the dry fountain from the park side. [Wienerberger](https://www.wienerberger.be/architectuur/projecten/herbert-hooverplein-leuven.html) shows the brick pattern, benches and double lamps. [TreeBuilders](https://treebuilders.eu/nl/portfolio/herbert-hooverplein-leuven/) and the [city’s February 2026 update](https://pers.leuven.be/plantenborders-op-herbert-hooverplein-in-ere-hersteld) informed the tree rows and low fences. The [2024 summer](https://geo.api.vlaanderen.be/OMZ/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities) and [2025 winter](https://geo.api.vlaanderen.be/OMW/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities) aerials and GRB KNW 131854 locate the beds and fountain. The seven bench positions and tree sizes are estimates. The [fountain builder](https://fonteinopmaat.nl/project/stadsplattegrond-leuven-als-speelfontein/) describes an 18 m stone circle with 60 jets. The engraved map, jet pattern and timing are simplified. |
| Oudebaan traffic | The [winter 2025 orthophoto](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows pairs of vehicles in the western bay at the bend, along two sides of Rondelaan and beside the garden wall at Vengerhof. The [kerb survey](SOURCES.md) guides the pedestrian and cycle paths. Vehicle models, their exact positions, traffic speeds and intervals are illustrative. |
| Vengerhof interior | The [Flemish road register](https://www.vlaanderen.be/datavindplaats/catalogus/wfs-wegenregister) shows the public road continuing north from the circle to the T and then east to end node 1116802. The west branch has no name in this survey. The [aerial image and ground survey](SOURCES.md) guide the brick walls, turning circle, parking, entrances and roof heights. Door and window designs, planting, paving colours and lanterns are interpretations. |
| Rondelaan loop | The [survey](SOURCES.md) locates the kerbs, the central plot and the surrounding houses. The [winter aerial](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows the tall hedge, two approaches to number 1 and the projecting wing of its roof. Heights use surface samples. The eaves, hip angles, window and door details, foliage and finishes are estimates. |
| Rozenlaan | The [survey](SOURCES.md) locates the kerbs, the path to Tiensesteenweg, six poles, twelve covers and the plots. The [winter aerial](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows the central island, the driveways and gaps between the houses. The paving colours, lanterns and planting along individual boundaries are interpretations. |
| Vengerstraat and the Loosbeek | The [survey](SOURCES.md) locates the stream, the short wall on its west bank, both pavements and the plot boundaries. The [garden and tree survey](bake/loosbeek.py) samples canopy peaks outside buildings, drives and water. It keeps existing trees and leaves the fields undivided. The [winter aerial](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) guides the drives and gaps. Individual trunks, shrubs, reed clumps, fences and the finish and height of the wall are illustrative. |
| Korbeekhof | The [survey](SOURCES.md) locates the entrance, both lanes, the island, seven poles, eleven covers and the addresses. The [winter aerial](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows the dark roofs, solar arrays, gaps between the three western rows, parking aprons and grass. The older height grids show no buildings on these plots. The heights, doors, windows, lantern designs, panel counts and paving finishes are estimates. |
| Vengerhof turn | The western [GRB survey](SOURCES.md) locates the kerbs, four round covers and the pole on the field side. The [winter aerial](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows the zebra, the teeth at the side road, both roofs, the hedges and the open ground. The height survey gives a 6.5 m ridge at number 77. The pitched roof at 77A is estimated from the photo and existing model because the height samples there miss the house. The doors, windows, shutters, garage and street plates are illustrative. |
| Vengerstraat fork | The [GRB survey](SOURCES.md) locates the three kerbs, public paths and field edges. The [winter aerial](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows the give-way teeth, broken crossing lines, parking strip and gardens. A bus hides some paint on the western arm, which is left plain. The street plates, joinery and brick colours are interpretations. |
| Oudebaan 70–78 | The [survey](SOURCES.md) gives the staggered building line, garden boundaries and kerbs. The [winter aerial](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows two painted parking strips and the gaps between drives. Surface heights above terrain guide the seven roofs and the taller trees behind them. Door positions, joinery, hedge heights and finishes are illustrative. The hip at Vengerstraat 100 sits on the existing corner building so a second rectangular wall no longer blocks the footway. |
| Oudebaan 64 and Rondelaan 2A | [GRB survey](SOURCES.md) WGO edges give a carriageway about 6.1 m wide on Oudebaan and 5 m wide on Rondelaan. The [2025 winter orthophoto](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows an unmarked entrance, angled western garden, curved beds and dormers. Peak heights from the surface and ground models over x 3955–4065 and z 1970–2080 are about 8.2 and 8.0 m. The two round covers follow WRI positions. Grates, fences, plate design, windows and colours are approximate. Checked 14 December 2026. |
| Oudebaan 22–33 and both approaches | [Dated Street View study](#street-view-references-checked-15-december-2026) and [matched game views](#oudebaan-24-and-the-neighbouring-houses) from the centre of Korbeek-Lo. |
| Oudebaan 44 and 54 | [Public-way outlines, kerb lines and pole positions](SOURCES.md) place the returns and the post opposite Rozenlaan. The [2025 winter orthophoto](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows the hedge, roof shapes, solar modules and side access. Comparing the surface and terrain models over x 4040–4150 and z 1960–2070 gives peak heights of about 8.1 and 7.8 m. The [corner models](../../web/src/game/rozenlaan.ts) keep the existing footprints. Windows, colours, joinery, plate design, garage and chimneys are illustrative. Checked 14 December 2026. |
| Oudebaan approach to Rozenlaan | The [GRB survey](SOURCES.md) locates the plot divisions, front walls and edges of the 6.1 m carriageway. The [2025 winter orthophoto](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows grass, through drives, hard standings and paths. The [front gardens](../../shared/oudebaanApproach.ts) fit those strips to the in-game buildings. Hedge heights, planting, gate and letterbox designs, colours and individual paving finishes are illustrative. Checked 14 December 2026. |
| Oudebaan 3–9 | The [2025 winter orthophoto](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows two adjoining gables with rear solar arrays and a pair of staggered hipped roofs. The [surface and ground surveys](SOURCES.md) give approximate peak heights of 11.2, 11.0, 10.8 and 10.9 m above ground, east to west. The [roof profiles](../../shared/oudebaanFronts.ts) fit the existing footprints, including the narrower east end at number 3. The September 2024 street view below refines the windows, doors and cream bands. The assignment of the two entrances at 7–9 remains approximate. Checked 14 December 2026. |
| Oudebaan and Bierbeekstraat junctions | The [AWV junction diagram](https://wegenenverkeer.be/sites/default/files/uploads/overzichtsplan%20bierbeek.PNG) and [September 2020 scheme](https://wegenenverkeer.be/werken/vierkant-groen-en-rechtsaf-vrij-voor-fietsers-op-kruispunt-tiensesteenweg/koning-albertlaan) identify the four crossings, pedestrian phase and cycle signs. [Bierbeek’s zone plan, page 4](https://www.bierbeek.be/File/Download/13689/996ADDCE7F97FF1A2A4865E6098E7E53#page=4) locates the speed limit. The winter aerial and GRB survey below locate both junctions. Zebra widths, individual poles, plates, traffic light housings, tactile surfaces and kerb cuts are approximations. The real signal timing adapts to demand. Checked 14 December 2026. |
| Oudebaan gardens | The [2025 winter orthophoto](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-2025-vlaanderen) shows the long plots, access drives, paved yards, open meadow and tree groups. The [street photograph at number 25](https://file.immo-connect.be/image/b17e662f-50b5-420f-8ca4-32ee5de098a0?fileformat=webp&quality=50&version=760f1ce5955a90c456afee16929b9d20) and [plot plan](https://www.spotto.be/nl/p/te-koop/3360-korbeek-lo/land-oudebaan-25-met-tuin/q3mytC93Q0vs9wjfBimnOA) show the low boundary on the west and a clear view to the trees. The files were modified on 11 October 2026. The capture date is unknown. The [GRB survey](bake/oudebaan-sources.json) locates the plot edges, streets and building footprints. Individual tree heights, planting, hedge and panel choices, outbuilding finishes and drive widths are approximate. |
| Heilig Hart entrance | [Leuven Actueel, 2 June 2025](https://www.leuvenactueel.be/onderwijs/onderwijs/48204/alweer-stap-verder-in-vernieuwing-infrastructuur-heilig-harti) shows the silver gates, brick piers, round mirror and galvanised canopies. The [campus plan on page 22, April 2023](https://static1.squarespace.com/static/55840dcce4b038f27c8e4bf2/t/644685a1e29f3d6c2457def1/1682343337245/HET_ANGELUS_44_APRIL_23.pdf#page=22) labels the Hertogstraat cycle entrance. The [winter aerial](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) shows the crossing and four shelter rows. The game places 72 racks in pairs with walking aisles, shifted a few metres to clear the existing sports hall. The plate is for wayfinding, the threshold is level and the rack count, wall length and gate dimensions are illustrative. Checked 14 December 2026. |
| Heilig Hartinstituut | The [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) shows the narrow red loop, wide sprint straight, green landing cover and three blue padel courts. [Sportinfrabouw’s ground views](https://www.sportinfrabouw.be/nl/realisaties/358-aanleg-speelplaats-met-atletiekpiste-padelbanen-multisportvelden-en-een-natuurgras-sportveld) show the [planted bend](https://www.sportinfrabouw.be/images/project/atletiekbaan%20heverlee.jpg), lane stencil and [open court](https://www.sportinfrabouw.be/images/project/speelplaats%20heverlee.jpg) with white cladding and steel trusses. The three photos were last modified on 25 September 2024. [ROBtv’s opening report](https://www.robtv.be/nieuws/leerlingen-buurtbewoners-en-verenigingen-kunnen-voortaan-gebruik-maken-van-nieuw-buitensportcomplex-aan-heilig-hart-instituut-in-heverlee-194525) identifies the long jump and the covered multisport area. The three through lanes, eight sprint lanes, distances, markings and roof details are visual estimates. Checked 14 December 2026. |
| Désiré Mellaertspad and Boudewijnstadion | [Stad Leuven’s ground and aerial views](https://leuven.be/voetbalterreinen-boudewijnstadion) show the lattice lighting towers, green rails, corner flags and ball nets. The [corner photograph](https://leuven.be/sites/leuven.be/files/images/2024-09/Boudewijnstadion_11%20%28Klein%29.jpg) was last modified on 19 September 2024. [KVC Kessel-Lo 2000](https://www.kvckessel-lo.be/clubgegevens) identifies the two artificial pitches. The [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) shows the shared boundary, hedge, parking and path to the street. The gate positions, colours, signage and floodlight heights are estimates. Both gates stand open in the game. Checked 14 December 2026. |
| Skatepark and TC Iris | [Stad Leuven’s ground photo](https://www.leuven.be/sites/leuven.be/files/images/2020-02/skatepark_kessel-lo.jpg) (file modified 29 April 2023) shows the tall quarter pipe, low bank, rail, ledges, green windscreens and covered courts. The [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) locates the ramps, remaining clay courts and planted edges. [TC Iris’s padel photos](https://tciris.be/padel/padel-info/) show the blue surface and glass walls. [Leuven Actueel, 5 June 2025](https://www.leuvenactueel.be/sport/sport/48259/tennisclub-iris-opent-twee-padelvelden) confirms the conversion of one tennis court to two padel courts. The rail position, ramp slopes, court gates, hedges and roof profile are estimates. Checked 14 December 2026. |
| Sportpleinpad | The [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) locates the red crossing, the fork and the two rows of parking. [Stad Leuven’s ground view](https://leuven.be/sites/leuven.be/files/images/2021-06/Sportcomplex%20Kessel-Lo_002.JPG) (file modified 29 April 2023) shows the hall, shrubs, signs and parking. The [oblique view behind the grandstand](https://leuven.be/atletiekarena-gaston-roelants) shows the ochre entrance and bicycles. [DCLA’s access guide](https://daringclubleuvenatletiek.be/wp-content/uploads/2017/01/DCLA-Toegang-tot-het-sportcomplex-en-gebruik-van-de-piste.pdf) describes the gate and club entrance. The sign graphics, wording, rack count, cars and gate dimensions are interpretations. Checked 14 December 2026. |
| Gaston Roelants field events | [Stad Leuven’s views from 11 December 2026](https://pers.leuven.be/stad-leuven-stelt-atletiekpiste-gaston-roelants-tijdelijk-open-voor-iedereen) show the blue and red landing bed, uprights and throwing rings. [Views from the stand](https://leuven.be/atletiekarena-gaston-roelants) show the vault runway and cover. The [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) locates the sand pits, shot put sectors and two cages. The game shows the pits uncovered. Colours, net spacing, position of the second high jump bed and dimensions are estimates. Checked 14 December 2026. |
| Gaston Roelants grandstand | [Stad Leuven’s ground and aerial views](https://leuven.be/atletiekarena-gaston-roelants) show the curved concrete ends, clock, glass booth, tiered seating and the low clubhouse alongside. [Finish-line views published on 11 December 2026](https://pers.leuven.be/stad-leuven-stelt-atletiekpiste-gaston-roelants-tijdelijk-open-voor-iedereen) show how the aisles meet the barrier. [DCLA](https://www.daringclubleuvenatletiek.be/werking/recreatieatletiek/) and the [meeting guide](https://www.meetingvoormon.be/bezoekers/) identify De Elfkamper. The roof depth, number and distribution of seats, street-facing windows, door lettering and fixed clock time are interpretations. Checked 14 December 2026. |
| Gaston Roelants running track | [City photos from 11 December 2026](https://pers.leuven.be/stad-leuven-stelt-atletiekpiste-gaston-roelants-tijdelijk-open-voor-iedereen) show the red surface, numbers, inner kerb and short blue marks at the finish. [Views from the stand](https://leuven.be/atletiekarena-gaston-roelants) show the crossing lines. [Atletiek Vlaanderen’s inspection of 28 March 2018](https://www.atletiek.be/admin/storage/main/kessel-lo-20180328.pdf) records ten straight lanes and eight around the [400 m oval](https://www.atletiek.be/organisatie/clubs/dc-leuven-atl). The mapped ring and [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) locate the separate east strip. Its eight lanes, the 1.22 m spacing, bend radius, small markings and start positions are estimates. Checked 14 December 2026. |
| Indoor Atletiekhal and Arena | [KU Leuven's building guide](https://www.kuleuven.be/kulag/nl/gebouw/433-20) shows the end screen, glazed corner, revolving door and planting bed. The [front image](https://res.cloudinary.com/td-applicatiebeheer-ku-leuven/image/upload/w_800/v1597611626/kulag_dev/BuildingPhotoId-a30ea3bc-2001-4d6e-b8b3-cb96bfe52513.jpg) was last modified on 28 October 2020. The [June 2024 heritage walk, page 17](https://kul-ir1984.be/wp-content/uploads/2024/06/wandeling-OOST-Erfgoed-Kasteelpark.pdf#page=17) looks back over the lawn to the stone steps, hedge and hall. The [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) shows the planted roof, the offset between the two wings and the courts. The height, timber spacing, sign, seating radii, trees and court markings are estimates. Checked 14 December 2026. |
| Sporthal De Nayer | [KU Leuven's building guide](https://www.kuleuven.be/kulag/nl/gebouw/433-30) shows the [main entrance](https://res.cloudinary.com/td-applicatiebeheer-ku-leuven/image/upload/w_800/v1624980937/kulag_dev/BuildingPhotoId-8cd2b09d-8d2a-4df8-8772-cd3a16d04eeb.jpg), [bike stands](https://res.cloudinary.com/td-applicatiebeheer-ku-leuven/image/upload/w_800/v1597611551/kulag_dev/BuildingPhotoId-ee02cd67-37cf-41c1-b06e-a91a2b703f7f.jpg) and [sports door](https://res.cloudinary.com/td-applicatiebeheer-ku-leuven/image/upload/w_800/v1753898687/kulag_dev/BuildingPhotoId-af22ea18-0f95-4ed1-9a4f-234cf25c5f2d.jpg). The files were last modified on 30 June 2021, 28 October 2020 and 31 July 2025 respectively. The [access plan](https://www.kuleuven.be/kulag/media/original/292f2314-94f3-4230-a9ab-39278cb28d8d.pdf) places the entrances on separate sections of the [long facade](https://www.kuleuven.be/sport/afbeeldingen/accommodaties/gebouw-de-nayer/view). The [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) shows the roof arrays and path. Stair dimensions, ramp grade, window spacing, planting and rack positions are estimates. Checked 14 December 2026. |
| Finse Piste | [KU Leuven Sport](https://www.kuleuven.be/sport/accommodatie/outdoor/accommodatie-outdoor#finsepiste) lists the surface and length. The [path photo](https://www.kuleuven.be/sport/afbeeldingen/finsepiste1/@@images/image-0-bbb39615cf9c270484a8e5ffba5b9f31.jpeg), last modified 15 December 2022, shows the woodchips under mature trees. Compare the [riverside view](https://www.google.com/maps/@50.867294,4.6920803,0a,82.2y,59.36h,82.12t/data=!3m4!1e1!3m2!1sAF1QipOfHiQJDSqACIzA52rMtYAG2yNgipMIzMhqYenI!2e10?source=apiv3) and [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen). The 2.45 m width, tree positions and joins across other paths are estimates. Small shifts at the north courts and southern riverbank keep the trail clear. Checked 14 December 2026. |
| Padel and the chapel | [KU Leuven Sport](https://www.kuleuven.be/sport/accommodatie/outdoor/accommodatie-outdoor#padel) dates the courts to 2022. The [view along the paved side](https://www.kuleuven.be/sport/afbeeldingen/padel/padel-3/@@images/image-0-bbb39615cf9c270484a8e5ffba5b9f31.jpeg), last modified 28 August 2023, shows the green surface, dark mesh and floodlights. The [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) shows the turned middle court and confirms the first two replace a building in the game. The [June 2024 heritage walk, page 18](https://kul-ir1984.be/wp-content/uploads/2024/06/wandeling-OOST-Erfgoed-Kasteelpark.pdf#page=18) shows the glazed front, shallow steps and planting at the 1958 chapel. The court spacing allows for 20 by 10 m enclosures. Gate positions, the angle of the chapel entrance towards the track, the other three walls, heights and trees are estimates. Checked 14 December 2026. |
| Southern tennis courts and rugby | [KU Leuven Sport](https://www.kuleuven.be/sport/accommodatie/outdoor/accommodatie-outdoor#rugby) gives 90.7 by 57.3 m for the natural grass pitch and lists [three artificial clay courts](https://www.kuleuven.be/sport/accommodatie/outdoor/accommodatie-outdoor#tennis-kunstgravel). The [rugby view](https://www.kuleuven.be/sport/afbeeldingen/accommodaties/rugby/@@images/image-0-bbb39615cf9c270484a8e5ffba5b9f31.jpeg) and [court photo](https://www.kuleuven.be/sport/afbeeldingen/accommodaties/tennis-kunstgravel/@@images/image-0-bbb39615cf9c270484a8e5ffba5b9f31.jpeg) were last modified on 15 February 2023 and 30 August 2022 respectively. The [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) shows court orientation and the path past the fence. The mapped grass rectangle was narrower, so the extra width goes towards the tennis courts to preserve the east touchline by the trail. Gate locations, lighting towers, post heights, trees and faded chalk are estimates. Checked 14 December 2026. |
| Sportkot to Den Dreef | The [Gymnasium guide, page 12](https://gbiomed.kuleuven.be/english/research/50000737/research/pash/pasoca/documenten/Praktischgymnasium#page=12) dated 27 July 2022 and [KU Leuven directions](https://faber.kuleuven.be/nl/contact/leuven) place the campus entrance at Tervuursevest. The [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) shows the crossings and the paved space between the ticket wing and the bend in the river. Compare [OH Leuven’s entrance view](https://ohleuven.com/news/aangepaste-openingsuren-secretariaat/). The walk uses the existing bridges. The [Heverlee masterplan](https://leuven.be/woonkern-heverlee) describes a future link. The railing style, slopes and shortened ticket wing are estimates. Checked 14 December 2026. |
| Sportkot entrance | KU Leuven’s [Gymnasium guide](https://gbiomed.kuleuven.be/english/research/50000737/research/pash/pasoca/documenten/Praktischgymnasium#page=4) dated 27 July 2022 shows the entrance, stairs and overhead corridor on pages 4–5, cycle parking on page 6 and the campus sign on page 12. The [Topsporthal entrance photograph](https://www.kuleuven.be/kulag/nl/gebouw/433-02/onderwijs) and [campus plan](https://www.kuleuven.be/sport/accommodatie/grondplanusc) locate the second entrance beyond the passage. The roughly 12 m hall height, colours, sign lettering and rack spacing are estimates. Checked 14 December 2026. |
| Sportkot infield | The three mapped pitch outlines locate the playing areas. KU Leuven's [view towards the goal](https://www.kuleuven.be/sport/afbeeldingen/accommodaties/kunstgras-atletiek) and [overhead view](https://www.kuleuven.be/sport/afbeeldingen/accommodaties/atletiekpiste/atletiekpiste-1) show green artificial turf, white and yellow lines, white posts and smaller goals with low green boards. Training markings, net colours and exact goal positions are estimates. Checked 14 December 2026. |
| Sportkot running track | KU Leuven's [home straight](https://www.kuleuven.be/sport/afbeeldingen/atletiekpiste1) and [reverse view](https://www.kuleuven.be/sport/afbeeldingen/accommodaties/kunstgras-atletiek) show the red surface, inner kerb and broken sprint guides. The files were last modified on 15 December 2022 and 15 February 2023 respectively. Capture dates are unknown. The [aerial view](https://www.kuleuven.be/sport/afbeeldingen/accommodaties/atletiekpiste/atletiekpiste-1) shows the extended straight. [KU Leuven Sport](https://www.kuleuven.be/sport/eng/offer/sessions/individual/running) confirms six lanes. Lane widths and start positions are estimates. Checked 14 December 2026. |
| INNO | [Made in Vlaams-Brabant](https://www.made-in.be/vlaams-brabant/vernieuwde-inno-moet-belgisch-omnichannel-warenhuis-van-de-toekomst-worden/) shows the red cladding, large pale panels and display windows. [HLN](https://www.hln.be/leuven/19-jarige-duwt-werknemer-door-glazen-deur-inno-na-diefstal-parfum~aee55bcb/) shows the projecting black signs and adjacent buildings. |
| Fitting room | [Frame](https://frameweb.com/article/retail/this-boutique-in-belgium-supports-the-idea-that-material-driven-spaces-maintain-in-person-shopping) for the curtains, lit edges and upholstered stools. [Brooklyn](https://www.brooklyn.be/nl/vijftig-jaar-brooklyn) for timber, brass and hanging garments in Belgian shops. |
| Diestsestraat façades | [Numbers 55–61](https://commons.wikimedia.org/wiki/File%3ADiestsestraat_61-55_%28Leuven%29.jpg) for the curved gable, arched window and bands of stone above Veritas. [ACE Invest](https://www.aceinvest.com/projects/student-housing) shows the narrow bays and arched shop windows. |
| Bondgenotenlaan façades | [HLN](https://www.hln.be/leuven/oppositiepartijen-n-va-en-open-vld-eensgezind-over-coronasteun-aan-handel-en-horeca-mag-het-iets-meer-zijn~a4e4b6f4/) for oriels, iron balconies and dormers. [Made in Vlaams-Brabant](https://www.made-in.be/vlaams-brabant/stap-in-goede-richting-voor-terugkeer-albert-heijn-maar-pas-zeker-als-beroepstermijn-voorbij-is/) shows the wide central glazing. [Stijn Bollaert](https://divisare.com/projects/343600-a2o-architecten-stijn-bollaert-de-bondgenoot) photographed the alignment of the upper floors. |
| Brusselsestraat | [ArrivalGuides](https://www.arrivalguides.com/en/Travelguide/LEUVEN/shopping/brusselsestraat-93981) for the arches, coloured brick and steep roofs. [Street view](https://wikimapia.org/street/435251/Brusselsestraat) for the position of signs over the pedestrian route. |
| Tiensestraat and Naamsestraat | [Tiensestraat](https://www.hln.be/leuven/na-de-verstrengingen-fakbar-recup-wordt-zitcafe~a2d570fb/) for brown brick and dark ground floors. [Naamsestraat](https://www.leuvenactueel.be/politie/politie/49877/drie-fietsers-komen-ten-val-in-naamsestraat) for the variation in cornice height. |
| Leopold Vanderkelenstraat and Parijsstraat | [Leopold Vanderkelenstraat 11](https://ikot.be/kot-leuven/leopold-vanderkelenstraat-11) for the stone lintels and tall upper windows. [Parijsstraat](https://www.immoscoop.be/zoeken/te-koop/lt/te-koop-parijsstraat-in-leuven-356b) for the spacing of narrow brick and plaster façades. |
| Cross streets | [Vital Decosterstraat](https://www.leuvenactueel.be/nieuws/nieuws/21775/vechtersbazen-van-ruzie-aan-cafe-marengo-kennen-hun-straf) for the shopfronts at street corners. [ACE Invest](https://www.aceinvest.com/projects/student-housing) and [Have a Roll](https://pressroom.craveagency.be/meer-dan-200-fans-in-de-rij-bij-opening-have-a-roll-leuven) for brickwork, corner windows and changes in bearing. |
| Grote Markt | [Vlaams-Brabant](https://www.visitvlaamsbrabant.be/zien-en-doen/vind-iets-om-te-doen/grote-markt-leuven) for the square and [Belga](https://www.belganewsagency.eu/leuven-invests-35m-euros-in-restoration-city-hall-by-2029) for the paired entrance, flights of steps, carved piers, window arches and flags. The six spires and surveyed roof remain part of the underlying tile. |
| Tafelrond and Muntstraat | [Onroerend Erfgoed](https://portfolio.onroerenderfgoed.be/project/leuven-het-tafelrond) for the stepped gables and spires. [Architectura](https://www.architectura.be/nl/projecten/restaurant-tafelrond-hotel-the-fourth/) shows the three rows of dormers, pairs of arched windows, white linen parasols, timber planters and brick corner across the street. |
| Sint-Pieterskerk on Grote Markt | The [25 November 2009 view](https://beeldbank.onroerenderfgoed.be/images/121465) shows the pointed gable, clock, six lights and paired doors. The [1999 approach](https://beeldbank.onroerenderfgoed.be/images/363183) shows the stone screens and shallow paved incline. [Visit Leuven](https://visitleuven.be/willy-peeters) identifies Meester Jan. The [south portal](bake/pietersportaal.py) uses the mapped 11.84 m transept width. The screen length, two short thresholds, colours and carved details are estimates. The dial shows a fixed time. Checked 14 December 2026. |
| Rubens, Grote Markt 1 | The [inventory](https://inventaris.onroerenderfgoed.be/erfgoedobjecten/206698) and [25 November 2009 view](https://beeldbank.onroerenderfgoed.be/images/120615) give four bays on each face, pale stone trim, two dormers and the two public entrances. [Zellan’s view along Mechelsestraat](https://www.zellan.be/en/location) and the [square view in HLN](https://www.hln.be/leuven/verdachte-steekpartij-grote-markt-blijft-in-de-cel-tweede-verdachte-nog-niet-opgepakt~a07ca986/) show a later pale fascia and separate canopies. Recess depths, the menus, curtain heights and the interior are estimates. The game places the stonework against the existing roof and follows the measured change in pavement height. |
| Grote Markt 16 and Brusselsestraat | [The inventory](https://inventaris.onroerenderfgoed.be/erfgoedobjecten/206353) and [25 November 2009 view](https://beeldbank.onroerenderfgoed.be/images/120517) show the bevel, round arches, recessed upper windows and wreaths. The [16 October 2021 street view](https://beeldbank.onroerenderfgoed.be/images/428572) shows the balcony end above the passage. The [2022 opening photo](https://www.made-in.be/vlaams-brabant/nationale-loterij-opent-winkel-op-de-grote-markt-nieuwe-handelszaken-juichen-we-gewoonlijk-altijd-toe-maar-hierover-zijn-we-niet-bepaald-euforisch/) shows the glass door and pale sign. The game fits three arcade openings to the first 9.75 m of mapped wall. Column depth, window divisions, ticket displays and roof trim are approximate. |
| Margarethaplein | The [Flemish inventory](https://inventaris.onroerenderfgoed.be/themas/15093) describes the slope and benches at the Vrijheidsboom. A [25 November 2009 view](https://beeldbank.onroerenderfgoed.be/images/121459) shows the street edge before the stop was rebuilt. [Infosteel, 2014](https://infosteel.eu/staal-bouw-project/578-luifels-in-leuven) and the [project photographs](https://centreinformationacier.be/projects2/images/pdf/sa42p060.pdf) show the steel and glass construction used for the two stops. The [winter orthophoto](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) and mapped trees locate the [curved roof](bake/margarethaplein.py) and the Vrijheidsboom. The roof rise, seat positions, signs and paving joints are estimates. Checked 14 December 2026. |
| Town hall on Naamsestraat | The [Flemish inventory](https://inventaris.onroerenderfgoed.be/erfgoedobjecten/42150), [25 November 2009 view](https://beeldbank.onroerenderfgoed.be/images/120624) and [29 July 2011 view](https://beeldbank.onroerenderfgoed.be/images/157511) show three bays between two projecting towers, the horizontal stone courses and the cellar openings. The [west wall](bake/raadhuis.py) follows this earlier appearance. The 3.03 m bay spacing, projection, grille pattern and door fittings are estimates. The carved figures reuse the market façade kit. The tops of the towers meet the existing roof model. Checked 14 December 2026. |
| Town hall side wing | [HLN](https://www.hln.be/leuven/onthaal-toerisme-in-politiekantoor-grote-markt~ab51ecf9/) for the five timber arches, flagpoles and window boxes. [Endeavour](https://endeavours.eu/en/project/city-hall-leuven) shows the relationship between the low wing and the Gothic town hall. |
| Stadhuis entrance hall | The [25 November 2009 view](https://beeldbank.onroerenderfgoed.be/images/120622) places the low wing beside the [Gothic staircase](https://beeldbank.onroerenderfgoed.be/images/120623). Leuven’s [Antichambre design](https://www.leuven.be/ontwerp-van-het-toekomstige-stadhuis) shows the [ceiling ring, pale floor and red seating](https://www.leuven.be/sites/leuven.be/files/styles/slick_media/public/images/2023-04/antichambre_gelijkvloers2_0.png?itok=Ii-Z2Kej), [arched windows](https://www.leuven.be/sites/leuven.be/files/styles/slick_media/public/images/2023-04/antichambre_gelijkvloers1_0.jpg?itok=4bn0DIOJ) and [timber reception desk](https://www.leuven.be/sites/leuven.be/files/styles/slick_media/public/images/2025-07/Onthaalbalie_visit.jpg?itok=htEa1rbe). The game fits one room from these proposals behind the earlier frontage. The ramp, sign, brass trim and proportions are interpretations. The historic stair and its [raised doors](https://beeldbank.onroerenderfgoed.be/images/426992) remain separate. |
| Brouwershuis | The [historic and modern corners](https://www.hln.be/leuven/vroeger-en-nu-het-brouwershuis-in-leuven~a8898200/) and the [upper storeys](https://www.made-in.be/vlaams-brabant/burger-king-leuven-stunt-opnieuw-dit-keer-met-flat/) show the arcades, paired projecting bays, slate and dark shop fascias. |
| Fonske | [Standbeelden](https://standbeelden.be/standbeeld/671) for the round basin and lettering. [Lonnie’s Planet](https://www.lonniesplanet.com/single-post/a-day-in-leuven) for the stream from the cup. |
| Heilige Drievuldigheidscollege, Oude Markt 28 | The [inventory](https://inventaris.onroerenderfgoed.be/erfgoedobjecten/42163) and [25 November 2009 view](https://beeldbank.onroerenderfgoed.be/images/120842) show the four storeys and thirteen bays. The [25 February 2017 frontage](https://beeldbank.onroerenderfgoed.be/images/264703) and [door detail](https://beeldbank.onroerenderfgoed.be/images/264704) show the slope, basement grilles, arch, central gable and two rows of roof windows. The game fits the civic façade to the 48 m wall and covers the mapped pitched roof with slate. Dormer depth, stone mouldings, ironwork and the courtyard side are approximate. The plaque omits the lettering. |
| Oude Markt | [KU Leuven](https://www.kuleuven.be/english/about-kuleuven/image/oude-markt-in-leuven.jpg/view) for the long terrace view, seating and roofline. See the [frontage studies](CENTRAL_STOREFRONTS.md) for individual buildings. |
| University library façade | [KU Leuven](https://eng.kuleuven.be/en/study/masters/mech-1/images/university-library/view) and [Riebedebie](https://www.riebedebie.be/nl/attracties/universiteitsbibliotheek-leuven) for the seventeen arches and dormers, [Visit Leuven](https://visitleuven.be/lovanio) for the gilded scrolls and sculpted niches. |
| Library tower | [KU Leuven aerial view](https://www.kuleuven.be/english/summer-schools/spring-training-school-for-early-career-researchers-in-the-field-of-movement-analysis-2026) for the ridge, tower and side wings. [Leuven Bells](https://www.uitinvlaanderen.be/agenda/e/leuven-bells-universiteitsbibliotheek-beiaardconcert-door-bel-ensemble-b-ned/c46d9b0e-a44c-4472-a2f4-4790ff71a7a9) for the open clock dial, balcony, spires and bell openings. |
| Grote Leeszaal | [KU Leuven](https://bib.kuleuven.be/artes/verhuis/grote-leeszaal/view), [Le Figaro](https://www.lefigaro.fr/voyages/louvain-la-ville-lumiere-belge-qui-donne-envie-de-savoirs-20251211) and [De Standaard](https://www.standaard.be/binnenland/ku-leuven-wil-af-van-taalregels-die-universiteiten-beperken-in-ambities/40728236.html) for the rows of oak desks, long pendant lights, window bays, stairs and gallery. |
| Ladeuzeplein | [Universiteitsbibliotheek en toren](https://www.visitvlaamsbrabant.be/zien-en-doen/vind-iets-om-te-doen/universiteitsbibliotheek-en-toren) for the arcade, dormers and tower silhouette. The elevated deck, zipline and paraglider are fictional activities. |
| Naamsestraat 46 | The [Flemish heritage inventory](https://inventaris.onroerenderfgoed.be/erfgoedobjecten/42400) places the Refugiehuis van Valduc on the corner with Sint-Antoniusberg. The [25 November 2009 photograph](https://beeldbank.onroerenderfgoed.be/images/120742) shows the two upper rows of five windows, stepped stone trim, roof pitch and four skylights. [Bar Bao’s current entrance photograph](https://www.bar-bao.be/) shows the limestone piers and lettering. The [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen) shows the angled parcel. The [model](bake/valduc.py) spans 11.57 m between the mapped corners. Window heights, roof depth, tile colour and interior are estimates. Checked 14 December 2026. |
| Sint-Michielskerk | [Visit Leuven](https://www.visitleuven.be/sint-michielskerk) shows the stacked façade, aisle, sanctuary and carved stone. [Web Gallery of Art](https://www.wga.hu/html_m/h/hesius/leuven2.html) and [the view from the street](https://www.outdooractive.com/es/poi/leuven/sint-michielskerk/807814356/) guided the steps, opening and railings. The [view across the crossing](https://gijsvanvaerenbergh.com/works/the-upside-dome) guided the column spacing and pulpit. |
| Contiusorgel | [Vlaams Architectuurinstituut](https://www.vai.be/en/buildings/religieuze-gebouwen/nieuw-hoogzaal-and-entrance-sint-michielskerk-leuven) shows the curved gallery and doors. [Vrede](https://vrede.be/nl/kalender/12-uur-muziek-en-pleidooien-voor-vrede) and [HLN](https://www.hln.be/leuven/muziekmarathon-van-contius-foundation-twaalf-uur-orgelmuziek-voor-klimaat-en-vrede~af9b0b93/) show the pipe arrangement. The [Contius Foundation](https://contiusfoundation.org/contiusorgel/) and [ECHO stop list](https://echo-organs.org/organ/contius-47) informed the instrument and register choices. |
| Old track at Den Dreef | The [OH Leuven stadium tour](https://business.ohleuven.com/zaalverhuur/stadiontour) shows the blue edge beside the grass. Compare the [view across the pitch](https://ohleuven.com/business/visibility-partnerships/) with the [April 2026 Den Dreef Cup aerial](https://ohleuven.com/den-dreef-cup-2026-by-delhaize-van-brussel/) and [Flemish winter aerial survey](https://www.vlaanderen.be/datavindplaats/catalogus/orthofotomozaiek-middenschalig-winteropnamen-kleur-meest-recent-vlaanderen). The map still draws both straights. Only short sections of red surfacing are visible outside the goal stands in the photographs. The lane markings, wear and cutoffs at the stand corners are estimates. Checked 14 December 2026. |
| Den Dreef | OH Leuven’s [aerial view](https://ohleuven.com/den-dreef-cup-2026-by-delhaize-van-brussel/) shows the four stands and the tower. [Rooftop panels](https://ohleuven.com/community/ecologische-duurzaamheid/) and [the main building](https://www.hln.be/leuven/video-582-zonnepanelen-op-dak-van-king-power-at-den-dreef-stadion~a4c4d875/) guided the silhouette. [The gate](https://ohleuven.com/news/aangepaste-openingsuren-secretariaat/), [two-tier stand](https://ohleuven.com/business/visibility-partnerships/) and [supporters’ end](https://ohleuven.com/abo/sfeertribunes/) guided the signs, stair colours and flags. |
| Riverside | [OH Leuven’s pitch view](https://ohleuven.com/news/oh-leuven-zoekt-een-supporter-liaison-officer/) shows how far the tower rises above the stand. The [façade view](https://www.immoscoop.be/en/for-sale/3001-heverlee/1083940) shows the balcony rails, pale end walls and repeated window bays. |
| Leuven platforms | [Modulo’s overhead view](https://modulo.net/en/realizzazioni/nmbs-train-station-canopy) shows how the curved bays repeat down the station. [Samyn and Partners](https://samynandpartners.com/nl/portfolio/nmbs-train-station-canopy/) shows the trusses, columns and glazing seen from below. |
| Station Heverlee | [The platform façade](https://www.architectura.be/fr/actualite/des-ardoises-texturees-redonnent-tout-son-eclat-a-une-ancienne-gare-reconvertie/) and [renovation photographs](https://www.architectura.be/nl/projecten/kantoor-concreet-architecten/) show the pale brick trim, iron canopy, gables and slate roof. [VRT](https://www.vrt.be/vrtnws/nl/2022/08/09/oud-stationsgebouw-van-heverlee-staat-te-koop/) shows the station from the street. |
| Local train | [Front of 08165](https://www.tmleuven.be/nl/navigation/spoor) and [side view](https://bahnbilder.ch/54534) for the yellow cab, window surrounds and red doors. [Rail.lu](https://rail.lu/materiel/sncbam08.html) and [this interior view](https://commons.wikimedia.org/wiki/File%3AInterior_of_SNCB_Desiro_ML_%28Class_AM08_08161_at_Antwerp_Central_Station%2C_DSCF4795%29.jpg) for seat pairs, fabric pattern, handles, lighting and luggage racks. |
| Station Leuven | [Onroerend Erfgoed](https://portfolio.onroerenderfgoed.be/project/leuven-station) for the station façade, red glazed doors, paired roof spans, carved capitals and ornament above the clock. [Station models](SOURCES.md) document the survey. |
| Martelarenplein | [Stad Leuven’s photographs](https://pers.leuven.be/stad-leuven-zal-martelarenplein-herinrichten) and [the square](https://www.leuven.be/heraanleg-martelarenplein) for the paving, terrace layout and frosted column lights. |
| Mouth of Bondgenotenlaan | [Vlaanderen Vakantieland](https://www.vlaanderenvakantieland.be/nl/ontdekken/leuven) for La Royale’s seven bays, twin dormers and corner dome. [Hotel Mille Colonnes](https://www.agoda.com/hotel-mille-colonnes/hotel/leuven-be.html) and [Hôtel de l’Industrie](https://www.agoda.com/de-de/hotel-industrie/hotel/leuven-be.html) for the neighbouring façades and café fronts. |
| North side of the square | [Visit Leuven](https://www.visitleuven.be/uitstappen-vanuit-leuven) for the line of terraces from Het Depot past Café Sport to Brasserie de la Gare. |
| City bike | [Hoppin’s Leuven bike photos](https://hoppin.be/nl/dossier-vom-deelmobiliteit/blue-bike-x-hoppin/blue-bike-x-hoppin-vervoerregio-leuven/) inspired the blue frame, orange details and rear basket. The bicycle is an original game model. |
| City bus | [De Lijn’s electric bus gallery](https://delijn.prezly.com/media/album/120d4ac8-3994-4b69-a946-590252a73f65) shows the dark window band, pale body, yellow panels, two-part doors, brown upholstery and yellow validators. [The operator’s interior description](https://delijn.prezly.com/de-lijn-bestelt-65-gelede-e-bussen) informed the wood-effect floor, lighting and overhead information display. The original [Blender bus](bake/stadsbus.py) combines these references in a 12 m vehicle. |
| Bus station | [VRT’s view of the square](https://www.vrt.be/vrtnws/nl/2022/10/04/stad-leuven-zal-martelarenplein-herinrichten/) shows the brick office block, vertical fins and glazed lower level. [HLN’s Lijnwinkel photo](https://www.hln.be/leuven/de-lijn-opent-nieuwe-generatie-lijnwinkel-aan-martelarenplein-behoeften-van-de-reizigers-centraal-plaatsen~a400a7e2/251220810/) shows the yellow display, white glazing bars and green graphic. The office and ticket shop are exterior scenery. |
| Bondgenotenlaan | [Buses and shops](https://www.hln.be/leuven/de-winkels-mogen-maandag-open-in-leuven-lees-hier-alles-over-de-bijkomende-maatregelen~af05919c/103592222/) for the traffic scale, glass band and contrasting body panels. [Shop windows](https://zara-leuven.wheree.com/) informed the deep fascias and illuminated displays. |
| Diestsestraat | [HLN streetscape](https://www.hln.be/leuven/fietsenrek-van-winkel-in-diestsestraat-gestolen~a862bd6d/) and [shopping street](https://www.livetheworld.com/activities/belgium/shopping-street-leuven) for the narrow shop bays, dark signs and large display windows. |
| Brusselsestraat and Naamsestraat | [Brusselsestraat](https://wikimapia.org/street/435251/Brusselsestraat) and [Naamsestraat](https://www.arrivalguides.com/de/Travelguide/LEUVEN/shopping/naamsestraat-93979) for the changing shop widths and close street walls. |
| Muntstraat | [Visit Leuven](https://www.visitleuven.be/blog/speciaalzaken-met-geschiedenis) for the café lights and tables beside the centre channel. [Street photograph](https://commons.wikimedia.org/wiki/File:Muntstraat,_Leuven.jpg) for the overhead wires, lanterns, banners and vertical signs. [Running Routes](https://www.joggingroutes.org/2015/10/leuven-old-town-running-route.html) for the red and blue awnings at De Kansel and Ascoli. |
| Restaurant entrances | [De Muntstraat directory and photo galleries](https://demuntstraat.be/restaurants/) for the return at De Libertad, Wabi Sabi’s balconies and floor-to-ceiling glazing. [Quo Vadis](https://www.hln.be/leuven/restotip-quo-vadis-in-leuven-40-soorten-pizza-waarvan-eentje-de-publiekslieveling-is~ac0fbd42/) for the grey arch. [Kreta](https://www.hln.be/leuven/restorecensie-kreta-ik-waan-me-even-in-milatos~a68e18fa/155884571/) for the framed menus. [La Cantina](https://www.lacantina.be/) and [Deli Sushi](https://delisushi.be/) for the placement of these two businesses. |
| Eastern terraces | [Mykene](https://www.mykene.be/nl/fotogalerij/gevel) and [the pale awning](https://brugesvegan.com/2014/12/27/vegan-dining-at-restaurant-mykene-leuven/) informed the brickwork, stonework and woven chairs. [Troubadour](https://www.thefork.be/nl/restaurant/troubadour-r467373) for the dark canopy, white tablecloths and candles. |
| Mechelsestraat, Parijsstraat and Tiensestraat | [Mechelsestraat](https://www.hln.be/leuven/overal-stijgt-de-leegstand-behalve-in-de-mechelsestraat-wat-is-het-geheim-van-dat-leuvense-hoekje-bedrijvigheid~a406312b/), [Parijsstraat](https://www.leuvenactueel.be/mobiliteit/mobiliteit/53203/-graag-stappen-niet-trappen-handelaars-parijsstraat-in-leuven) and [Tiensestraat](https://clubambiance.eu/nl/poi/tiensestraat-leuven-p35) for the shop and café mix. See the [individual storefront sources](CENTRAL_STOREFRONTS.md). |
| Stadsschouwburg | [30CC exterior photographs](https://pers.30cc.be/en/media/album/9b82ed8b-54ce-4986-a542-be849b03e26c) and [Visit Leuven](https://www.visitleuven.be/30ccschouwburg) for the returning arches, carved figure niches, stone balustrades, rusticated piers, attic reliefs and finials. [Frontal view](https://www.routeyou.com/nl-be/location/view/51895960) for the windows and flags. The game posters and colours are illustrative. |
| Stadsschouwburg foyer | [Marco Mertens for 30CC](https://pers.30cc.be/en/media/album/9b82ed8b-54ce-4986-a542-be849b03e26c) shows the central door leaves in the [7 July 2017 exterior](https://cdn.assets.prezly.com/91c70181-da17-452b-803c-f392b1c4c432/30cc_DSC3817mm.jpg), plus two views of the foyer. The patterned parquet, wall lamps, three railed bays, chandelier and red chairs follow those views. The [heritage inventory](https://inventaris.onroerenderfgoed.be/erfgoedobjecten/72671) describes the marble cladding and oak and mahogany joinery. The room proportions, entrance sign, stage programme and painted skyline panels are original interpretations. |
| M Leuven | [M Leuven architecture gallery](https://mleuven.prezly.com/architecture-as-protagonist) and [museumPASSmusées](https://www.museumpassmusees.be/nl/aanbod/museum/b81a059e-1225-4c70-9ca8-663dc6ad31f1/m-leuven) for the stone drums of the columns, narrow stepped doorway and projecting pediment. [Entrance in sunlight](https://www.brusselstimes.com/1235812/m-museum-in-leuven-received-3-million-visitors-since-opening) for the glass behind the portico. |
| M Leuven roof | [The museum’s venue photos](https://www.mleuven.be/m-als-locatie/ruimtes) and [Visit Leuven](https://visitleuven.be/en/nobrainer-3) for the pale terrace tiles, cable railings, colourful furniture, white canopy and sightline to the library tower. |
| M Leuven interior | [Exhibition rooms](https://www.mleuven.be/programma/sigefride-bruna-hautman) and the [museum’s installation photographs](https://mleuven.prezly.com/hendrick-de-clerck-albert-and-isabellas-spin-doctor) informed the herringbone parquet, ceiling mouldings, skylight and track lighting. The game has its own floor plan. |
| Rector De Somerplein | [Architectura project gallery](https://architectura.be/nl/projecten/rector-de-somerplein/) for comparison with the glass canopy, sunken bicycle parking and planting. See the [shelter design references](STREET_DETAILS.md). |
| Kessel-Lo market | [Visit Leuven](https://www.visitleuven.be/markt-woensdag) for the yellow trailer, hanging plants, blue produce crates and trading aisle. [UiT in Leuven](https://www.uitinleuven.be/agenda/e/wekelijkse-markt-kessel-lo/83f7039d-0925-4cfc-9a85-2006e6b91fe4) for the mix of goods on sale. |
| Café Tempo and Memorijs | [Café and terrace](https://voltbelgie.org/leuven/agenda/meet-greet-volt-leuven) for the brick front, dark windows, parasols and seating. [Ice cream shop](https://www.made-in.be/vlaams-brabant/kessel-lo-heeft-er-plots-twee-gloednieuwe-ijssalons-bij/) for the light blue wall, round sign and flowers along the doorway. |
| Wednesday market | [Leuven Actueel, 12 February 2024](https://www.leuvenactueel.be/politie/politie/29173/valentijnsmarkt-in-kessel-lo-trapt-stevige-reeks-van-leuvense-feestmarkten-op-gang) shows a yellow flower trailer and produce displays across a broad aisle. [ROBtv, the same day](https://www.robtv.be/nieuws/woensdagmarkt-in-kessel-lo-deze-week-in-thema-van-valentijn-164665) shows pedestrians passing awnings and clothing displays. These views guide the gaps between rows. The images may illustrate other market days. Exact positions, the opening towards line 1 and the bouquet activity are game choices. |
| North side of De Becker Remyplein | [Shop row](https://www.era.be/nl/te-koop/kessel-lo/opbrengsteigendom/2-handelspanden-en-bureel-met-mooie-binnentuin-kessel-lo) and [Audika](https://www.audika.be/fr/centre-auditif/brabant-flamand/kessel-lo-ghc) for the pharmacy cross and two neighbouring signs. |
| Kessel-Lo | [De Becker Remyplein](https://www.hln.be/leuven/wat-brengt-de-toekomst-voor-het-de-becker-remyplein-open-vld-nu-is-het-een-desolate-stenen-vlakte~aaf8d25b/) for the narrow poles with circular lamps, low hedges, open central paving and view towards the shopping frontage. Lights and beds have approximate positions. |
| Vaartkom | [City of Leuven](https://www.leuven.be/vaartkom) for the plaza and [quayside photograph](https://www.hln.be/leuven/leuvenaars-beslissen-mee-over-vaartkomoevers-en-ook-leuven-bad-komt-op-tafel~ad258366/) for the brick OPEK block, narrow lettering, ground-floor glazing and moored boats. |
| Vaartkom marina | [Stad Leuven, September 2025](https://leuven.be/vaartkomoevers) shows the height of the cabin cruisers relative to the north promenade and the view back across the water from Havenkant. The [2025 harbour guide](https://www.vpf.be/system/files/bemanning/GH%20Leuven%202025.pdf) shows the vessel spacing along the two quays. The names, gangways, aft steering platforms, visitor berths, turn rates, [two-seat teaching launch and double scull](bake/haven.py) are game additions. The rowing lane, crew and stroke timing are fictional. |
| Vaartkom north bank | [City inventory](https://www.leuven.be/gebouwen-vaartkom) and [waterfront walk](https://www.leuven.be/vaartkomoevers) for the planted beds, railings and former loading equipment. [View across the basin](https://www.immoscoop.be/en/for-rent/3000-leuven/1072193) for the Hungaria brickwork, Vaes lettering and circular windows. [HLN photograph](https://www.hln.be/leuven/is-wonen-in-eigen-streek-decreet-het-antwoord-op-te-duur-wonen-in-leuven-stadsbestuur-heeft-bedenkingen-hoe-gaan-we-dat-financieren~a810035a/) for the balconies and moored boats. |
| Havenkant and the mills | [RECAST photograph](https://www.recast.eu/site/assets/files/1138/vaartkom_1.1600x1600.jpg) for the red Artois façade and horizontal glazing. [BEEL](https://beelarchitecten.com/nl/projecten/masterplan-tweewaters) and [Industriecultuur](https://www.industriecultuur.be/maalderij/molens-van-orshoven) for the mill, silos and skyline viewed from the water. |
| Stella Artois | [Thierry Hebbelinck, 12 April 2020](https://www.istockphoto.com/photo/headquarters-aarschotsesteenweg-bottling-plant-facade-stella-artois-branding-from-ab-gm1219193919-356542233) shows the street side, silver tower, paired brick fins and red signs. [Visit Leuven’s gallery](https://www.visitleuven.be/en/stella-artois) gives the aerial silhouette and Karl Bruninx’s views of the tall red windows, steel cones, round ceiling lights and viewing glass. [Travelsewhere, 11 August 2017](https://www.travelsewhere.net/leuven-brewery-tour/) shows the reception mural, safety vests and a second angle on the kettles. The game draws its own illustrated skyline, simplifies the tower and replaces the change in levels with a short, flat [visitor route](#visiting-the-stella-artois-brewery). |
| Leuvense Kerstmarkt | [Veto’s photo series](https://www.veto.be/student/sfeervolle-lichtjes-en-jeneverbars-de-leuvense-kerstmarkt-in-10-fotos/377006) for the suspended red gondolas, lit spokes, tunnel, roof garlands and skyline sign. [Wintertijd Leuven](https://wintertijdleuven.be/kerstmarkt) for the peaked tents, library lighting and candle pyramid. [ROBtv aerial view](https://www.robtv.be/nieuws/kerstmarkt-op-ladeuzeplein-in-leuven-zorgt-voor-prachtige-luchtfotos-147240) for the arrangement of the rows and connecting lights. |
| De Hoorn at Sluisstraat 79 | The [heritage inventory](https://inventaris.onroerenderfgoed.be/erfgoedobjecten/206580) identifies the three-by-five-bay brewing hall and postwar additions. The [22 July 2006 view](https://www.flickr.com/photos/erfgoed/212450516) gives the arched iron windows, high lintels, sill course and stone base. Compare the [2012 conversion](https://www.vai.be/gebouwen/kantoren-en-bedrijfsgebouwen/de-hoorn-leuven), [Heritage Agency photographs](https://portfolio.onroerenderfgoed.be/project/leuven-de-hoorn) and [park frontage in 2020](https://www.architectura.be/nl/nieuws/creatieve-hotspot-in-oud-brouwerijcomplex-fors-uitgebreid-360-architecten/). The corner now has a glazed ground floor. Reveal depth, pane divisions, entrance lettering and roof equipment are estimates. |
| De Hoorn extension | [Architectura, 15 April 2020](https://www.architectura.be/nl/nieuws/creatieve-hotspot-in-oud-brouwerijcomplex-fors-uitgebreid-360-architecten/) shows the 42 m tower, sky rooms and projecting balconies. [Ney & Partners](https://ney.partners/project/extension-de-hoorn/) shows the junction above the older glass wall and the west gallery, white lettering and stair recess from the other sides. [GRB 6871637](https://geo.api.vlaanderen.be/GRB/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=GRB:GBG&resourceId=GBG.8878995&outputFormat=application%2Fjson) fixes the skewed outline. Setbacks above the offices, terrace dimensions and stair treads are estimates. The glass uses an approximate reflected skyline. |
| De Hoorn terrace | Compare the [park view published in April 2020](https://www.architectura.be/nl/nieuws/creatieve-hotspot-in-oud-brouwerijcomplex-fors-uitgebreid-360-architecten/), [Johnny Umans’ second angle](https://ney.partners/project/extension-de-hoorn/), [awning and olive tubs](https://www.dehoorn.eu/sites/default/files/styles/gallery_full/public/2023-03/IMG_2771.jpg?itok=pvAilY1V) and [water rail](https://www.dehoorn.eu/sites/default/files/styles/gallery_full/public/2020-01/Terras.jpg?itok=6q3oLJoB) in the café gallery. [GRB](SOURCES.md) parcel 6132830 and WGO 4672777, 4672778 and 4672632 guide the apron, lawn and paving transitions. The seasonal layout combines the partly extended canopy with folded parasols. Seat counts, planting, path finishes and the west end of the rail are approximate. |
| Grand Café De Hoorn | The [2 September 2025 view along the glass](https://www.dehoorn.eu/sites/default/files/styles/gallery_full/public/2025-10/Dehoorn_02-09-2025_WingmanAgency_WoutQuintens-15.jpg?itok=M77gQFtr) shows square columns, green seats, low tables and exposed pipes. Compare the [banquette](https://www.dehoorn.eu/sites/default/files/styles/gallery_full/public/2025-10/Dehoorn_02-09-2025_WingmanAgency_WoutQuintens-10.jpg?itok=O0_FQOXy), [taps and pendants](https://www.dehoorn.eu/en/bar) and [horizontal copper tanks](https://www.dehoorn.eu/sites/default/files/styles/gallery_full/public/2025-10/Insta%20de%20hoorn13.jpg?itok=geUmCXj_). Room depth, threshold, sliding door mechanism, seating layout and lighting are game estimates. |
| De Hoorn brewing hall | The [Open Monument Day view](https://www.dehoorn.eu/en/events/de-hoorn-opens-its-doors-during-open-monument-day), [paired views by Jos Schellens](https://www.dehoorn.eu/en/parties-events/brewing-room) and [14 September 2008 interior](https://www.flickr.com/photos/erfgoed/2908552990) show the raised gallery, iron scrollwork, chequered tiles, tiled skirts and copper flues. The [Heritage Agency series](https://portfolio.onroerenderfgoed.be/project/leuven-de-hoorn) shows the drum supports from below. [Sluisstraat in August 2024](https://www.google.com/maps/@?api=1&map_action=pano&pano=oXGpGHjrjWm8ErtDotUzzA&viewpoint=50.887266,4.7002036&heading=219&pitch=3&fov=53) distinguishes the two street openings. Four pairs, shell diameters of roughly 4.7–5.5 m, gallery levels, fittings and stair lengths are estimates from those views. |
| Kruidtuin | [Gatehouse and garden](https://www.thomasvanmeer.be/portfolio/kruidtuin-leuven-thomas-x-van-meer-architecten) for the triangular pediment, corner stones, green doors and inscription. |
| Orangerie | [Heritage inventory](https://inventaris.onroerenderfgoed.be/erfgoedobjecten/42252) and [view along the façade](https://de-academic.com/pictures/dewiki/79/Orangerie_Kruidtuin_Leuven.jpg) for the arches, masonry and fanlights. [City photographs](https://pers.leuven.be/nieuwe-trouwlocaties-in-leuven-vanaf-november-2024), [lawn and lantern](https://www.theflashpacker.net/de-kruidtuin-leuven-botanical-garden/) and [east elevation](https://www.visitvlaamsbrabant.be/inspiratie/leuven-in-volle-bloei) for the corner stones, lanterns and glass roof ribs. |
| Orangerie central hall | [ROBtv, 14 May 2025](https://www.robtv.be/nieuws/eerste-koppels-trouwen-in-oranjerie-in-leuvense-kruidtuin-magnifiek-wie-kan-dat-zeggen-later-200574) shows exposed brick, pale paving, square timber tubs and the dark fanlight above the glazed doors. [Georges Charlier’s 1984 view from the planted wing](https://beeldbank.onroerenderfgoed.be/images/354837) shows the white arch surround, palms, broad leaves and low flowers. The two garden entrances, signs, citrus display, ceiling beams and lighting are interpretations for play. |
| Kruidtuin ponds and planting | [Komoot photographs](https://www.komoot.com/nl-nl/highlight/635973) for the climbing frames and palms, [glasshouse interior](https://commons.wikimedia.org/wiki/File:Kruidtuin_Leuven_H.jpg) for lily pads, iron columns and hanging leaves, [outdoor pond](https://www.naturescanner.nl/europa/belgie/vlaams-brabant/leuven) for the waterline facing the glasshouse. |
| Butterfly journal | [De Vlinderstichting](https://vlinderstichting.nl/product/herkenningskaart-vlinders/) and [Dutch butterfly names](https://vlinderstichting.nl/wat-kan-jij-doen/tuinieren/vlindervriendelijke-tuin/planten-voor-vlinders-en-rupsen/) for comparison. The game paints each wing pattern and animates it in the garden. |
| Arenbergkasteel | [KU Leuven’s photographs](https://www.kuleuven.be/erfgoed/gebouwen-en-monumenten/arenbergkasteel/afbeeldingen) for the lawn, bridge, court wings and moat. [Front elevation](https://commons.wikimedia.org/wiki/File:Arenberg_Castle_3.jpg) for the asymmetrical window bays, stepped gable, paired slate crowns and gilded eagles. The gate passage and rear details are interpretations. |
| Banmolen | [View from across the Dijle](https://commons.wikimedia.org/wiki/File:Arenberg_Heverlee_Banmolen_Watermolen_in_2022.jpg) and [KU Leuven's restoration photos](https://stories.kuleuven.be/en/stories/iconic-watermill-at-the-arenberg-castle-restored-to-place-of-honour) for the mill wing, railings and two spoked wheels. |
| Vismarkt | [Bouwkroniek](https://bouwkroniek.be/openbare-ruimte-infra/leuven-kan-beginnen-aan-heraanleg-omgeving-vismarkt-50186) and [VRT](https://www.vrt.be/vrtnws/nl/2024/03/26/leuven-gaat-op-zoek-naar-de-dijle-onder-de-vismarkt/) for the trees, parking, bicycle stands and sight lines. [Architectural inventory](https://inventaris.onroerenderfgoed.be/teksten/128074) for the historic street layout. |
| Vismarkt 17 | [Dataminded](https://knowledge.dataminded.com/privacy/) and [Flemish address 1963567](https://data.vlaanderen.be/id/adres/1963567) confirm the office. September 2024 Street View from [across the street](https://www.google.com/maps/@?api=1&map_action=pano&pano=88X5eUXyuLFD5mkS1zCVvg&viewpoint=50.8817398,4.6999575&heading=321&pitch=6&fov=80), [the southwest](https://www.google.com/maps/@?api=1&map_action=pano&pano=84xqwgqxTK2gFbfhMnyn3g&viewpoint=50.8816835,4.699848&heading=16&pitch=15&fov=90) and [the northeast](https://www.google.com/maps/@?api=1&map_action=pano&pano=qhZ3OgCEVTOIjXiS_Sv48g&viewpoint=50.8817926,4.700067&heading=279&pitch=14&fov=90) shows the solid wall, recessed garage, projecting sills, folding shutters and tall fins. The first panorama labels the camera at number 12. A December 2026 photograph supersedes the older entrance branding. It shows a separate blue kite and chevron, black lowercase lettering, limestone, silver frames, a low rail, vertical shades and plants. The door pull, narrow side pane and grey transom follow the September views. |
| Bakery and pastry shop | [ZOUT](https://www.zoutbakery.be/) for the orange delivery bike, bread, arched brickwork and rust-coloured awnings. [ZUUT](https://www.patisseriezuut.be/) and [Visit Leuven](https://visitleuven.be/en/blog/where-to-eat) for the displays. |
| Busleidengang and neighbours | [Passage entrance](https://solidariteetprogres.fr/le-reve-d-erasme-le-college-des), [Mirte](https://www.mirte.be/) and [Tiffany](https://www.handelsgids.be/leuven/tiffany/) for the low lintel, flower stands, signs and windows. |
| De Optimist | [Restaurant](https://www.deoptimist.be/) and [terrace at night](https://www.hln.be/leuven/van-bib-gourmand-nieuwkomer-tot-oosterse-gastvrijheid-in-deze-7-hippe-restaurants-in-leuven-deel-je-zoveel-gerechtjes-als-je-wil~aab3d757/240604754/) for the illuminated letters, brickwork and ivy. |
| Sint-Donatustoren | [Visit Leuven](https://www.visitleuven.be/sint-donatuspark) for the banded round wall, iron rails and lamps. [Rear elevation](https://tripomatic.com/en/poi/sint-donatus-park-poi%3A5123518) and [gallery views](https://www.komoot.com/de-de/highlight/4463861) for the uneven arches and passage. |
| Muziekkiosk | [Heritage inventory](https://inventaris.onroerenderfgoed.be/erfgoedobjecten/201074) for the semicircular stage and [front view](https://www.flickr.com/photos/erfgoed/5110913550) for the slatted sounding board, ironwork, steps and lanterns. |
| Stadspark pond | [Leuven's park page](https://www.leuven.be/stadspark) for the willow, sightlines and benches. [Water's edge](https://catchysights.com/blogs/news/stadspark) and [view across the lawn](https://www.joggingroutes.org/2015/10/leuven-old-town-running-route.html) for the rail, the pond and its ducks. |
| Groot Begijnhof | [Visit Leuven](https://visitleuven.be/en/blog/city-guide-24hours) for the iron footbridge, curled railings and waterfront garden. [Visit Vlaams-Brabant](https://www.visitvlaamsbrabant.be/zien-en-doen/vind-iets-om-te-doen/groot-begijnhof) and [the view along the Dijle](https://commons.wikimedia.org/wiki/File:Begijnhofleuven2006feb.jpg) for the tall, pale mullions and brickwork at the waterline. |
| Rechtestraat and Middenstraat | [Canal houses](https://reisgenie.nl/doen-in-leuven-tips-bezienswaardigheden/) for the tiled coping, ivy and dormers. [Running Routes](https://www.joggingroutes.org/2015/10/leuven-old-town-running-route.html) and [the street elevation](https://commons.wikimedia.org/wiki/File:Groot_Begijnhof_Leuven.jpg) for the timbered end wall, wall anchors and gables. |
| Sint-Jan-de-Doperkerk | [Flemish Masters in Situ](https://www.flemishmastersinsitu.com/nl/locaties/sint-jan-de-doperkerk-leuven) for the stone garden arch and belfry. [Leuven Weleer](https://leuven.weleer.be/schapenstraat/552) and [Visit Leuven](https://visitleuven.be/sintjandedoper) for the massing, lancet windows and slate roof. |

[Vismarkt 17](bake/dataminded.py) uses the [Flemish GRB building outline](https://geo.api.vlaanderen.be/GRB/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=GRB:GBG&resourceId=GBG.2201901&outputFormat=application%2Fjson), OIDN 2877618, surveyed January 2011. The main wall spans 24.25 m from the right jamb to Vissersstraat. The 2.22 m opening returns 2.02 m to the garage. The other side runs 6.57 m to the brick neighbour. The tile gives roof levels around 32.94 m and 36.06 m. The window pitch, depth of the fins, roof setback and detailing around the far corner are estimates. The garage stays closed. The word projects 59 mm from its mounting plane and the blue mark 69 mm. Both depths, the serif typeface, number plaque, bell and office furnishings are approximations. The [painted reflections](../../web/src/game/officeWindows.ts) follow the camera past trees at their game positions. [Replay the walk](bake/verify-dataminded.mjs) past each side, then check the silhouette from above.

## Rebuilding the picture book

With a full city server running, Chrome and ImageMagick installed, run `node --import tsx cities/leuven/bake/leeszaal.mjs http://localhost:8787`. Check the 14 captures in `/tmp/leuven-plates`. The script packs them into `static/game/leeszaal.webp` in the same order as the [camera positions](../../web/src/game/leeszaal.ts). Previews may differ as people and vehicles move. Rebuild the app to update the asset revision.

## Data and rebuilding

Use the [city bake](../../README.md#rebuild-and-verify) to prepare the local sources. The following commands refresh the checked-in free-roam additions independently of the aerial archive. Run them in order from the project root. The model scripts run in Blender in background mode.

```sh
PY=.geo/venv-world/bin/python
LAYERS=.geo/leuven/osm/layers.pkl
$PY cities/leuven/bake/game_nav.py --citywide "$LAYERS" cities/leuven/static/game/leuven.bin.gz
$PY cities/leuven/bake/street_routes.py "$LAYERS"
mkdir -p shots/rail
$PY cities/leuven/bake/spoorlijn.py .geo/leuven/osm/region.osm.pbf shots/rail/ways.json
node --import tsx cities/leuven/bake/spoorbed.mjs web/public/city
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/perrons.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/sint_michiel.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/den_dreef.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/sportkot.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/sportcampus.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/indoor.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/denayer.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/kapel.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/rugby.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/dehoorn.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/dijle.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/roelants.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/atletiekveld.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/sportpleinpad.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/sportpleinpark.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/boudewijn.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/heilighart.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/hertogstraat.py
$PY cities/leuven/bake/shopping.py
node --import tsx cities/leuven/bake/fit-windows.mjs web/public/city
node --import tsx cities/leuven/bake/winkelstraten.mjs web/public/city
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/winkelstraten.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/bibliotheek.py
$PY cities/leuven/bake/bus_routes.py .geo/leuven/misc/gtfs_0.zip
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/arenberg.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/margarethaplein.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/pietersportaal.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/raadhuis.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/grote_markt.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/woensdag.py
# Vismarkt 17 uses Georgia Bold, or Liberation Serif Bold on Linux.
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/vismarkt.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/stadspark.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/stadsbus.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/roam_models.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/shop_models.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/plein_models.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/fiets.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/muntstraat.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/begijnhof.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/kunsten.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/haven.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/stella.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/kruidtuin.py
blender -b -t 4 --factory-startup --python-exit-code 1 --python cities/leuven/bake/kerstmarkt.py
```

The railway recipe caches the local ways in `shots/rail/ways.json`. Use a fresh cache path when changing the OSM extract.

- Roads, railway alignment, shop records and water boundaries © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. [Overture Buildings attribution](https://docs.overturemaps.org/attribution/) and the [city source inventory](SOURCES.md) cover footprint sources. The derived road, railway and shop datasets are available under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- De Lijn – Open Data – 2026-12-08, GTFS version `20261207_20270215_003000`, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [bus recipe](bake/bus_routes.py) clips and simplifies selected route shapes and projects stop positions onto them. Vehicle timing is simulated. See [departures and trains](TRANSIT.md).
- [Model sources and licensing](static/game/LICENSES.md) and [street furniture regeneration](LIVING_CITY.md) cover the remaining layers.
