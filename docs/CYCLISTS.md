# The riders on Bondgenotenlaan

The [Blender generator](../cities/leuven/bake/characters/cyclists.py) exports [Cyclists.glb](../cities/leuven/static/game/Cyclists.glb). Four jackets, portraits and packs share the same armature. The player keeps their own portrait, jacket and backpack. The fifth skin follows the player's existing joints and adds a helmet, gloves, riding trousers and shoes on the city bike. On a taken bike the player keeps their street outfit during the exchange.

## Close views and distant traffic

The helmet shell, hair, skin, outerwear, metal and rubber use separate surface finishes within one draw call. When a rider turns, the helmet catches the light while the skin keeps its painted shadows. The four riders have different jawlines, hair, collars, sleeves and packs. Their heads turn briefly to either side on straight stretches and tilt against the lean on bends.

The Blender exporter places small independent pieces such as laces and zipper pulls at the end of the mesh. The `streetTriangles` property records where those pieces start. Beyond 26 m, a passing rider draws about 40% fewer body triangles. All the detail returns within 22 m. Both views share their buffers and use the same moving joints. Parked bicycles and motorcycles keep the attachment points for the player and omit the extra cyclist.

## Motion checks

The [geometry tests](../cities/leuven/tests/riderSkin.test.ts) sample 72 crank angles for each commuter and 96 for the player. They require at least 20 mm of tyre clearance at the shoes and cuffs and less than 10 mm of separation or overlap at the saddle. They also check the planted toe, the two grips, the player's pedal contacts and both arms as the original rider steps away from either side. Mesh checks cover material boundaries and confirm the distance cutoff leaves no partially drawn pieces.

Run the following from the repository root with the built game running locally. The first command regenerates the asset when editing its source.

```sh
blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/characters/cyclists.py
npm run build
npm test -- --maxWorkers=2 --pool=threads cities/leuven/tests/riderSkin.test.ts
origin=http://127.0.0.1:8787
node --import tsx cities/leuven/bake/verify-cycle-portraits.mjs "$origin" shots/portraits
for quality in mini high; do
  export LB_QUALITY="$quality"
  node --import tsx cities/leuven/bake/verify-cyclists.mjs "$origin" "shots/$quality-passing"
  node --import tsx cities/leuven/bake/verify-rider.mjs "$origin" "shots/$quality-player"
  node --import tsx cities/leuven/bake/verify-take-bike.mjs "$origin" "shots/$quality-take" station
done
```

Stand in the station lane until the rider brakes and plants the right foot. Inspect the hand and foot positions from each angle.

The station takeover checks use touch on the left and keys on the right. The four camera angles in each recording come from successive frames. A wall or another pedestrian may obscure one angle. Check the other views for hand release, the trailing leg crossing the frame and the first grounded steps. Replay at 1× and 0.25× speed without changing the simulation clock.
