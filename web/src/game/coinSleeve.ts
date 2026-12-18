import * as T from 'three';

// Borrow the player's own arms and current jacket without exposing
// the inside of the head. Build the indices on the first use of each view.
export function coinSleeve(scene: T.Scene, player: T.Group, side: 'left' | 'right' | 'both' = 'right') {
  const both = side === 'both';
  const parts: { source: T.SkinnedMesh; part: T.SkinnedMesh }[] = [];
  function attach(source: T.SkinnedMesh, hand: boolean) {
    const geometry = source.geometry.clone();
    const { skinIndex, skinWeight } = geometry.attributes;
    const triangles = geometry.index!;
    // The shirt has a separate connected piece for each sleeve.
    // Follow that topology through the mixed shoulder weights so the
    // elbow never exposes a sawtooth edge as the arm straightens.
    const groups = Int32Array.from({ length: skinIndex.count }, (_, i) => i);
    function group(i: number): number {
      while (groups[i] !== i) {
        groups[i] = groups[groups[i]];
        i = groups[i];
      }
      return i;
    }
    for (let i = 0; i < triangles.count; i += 3) {
      const first = group(triangles.getX(i));
      groups[group(triangles.getX(i + 1))] = first;
      groups[group(triangles.getX(i + 2))] = first;
    }
    const selected = new Set<number>();
    const select = hand ? /^(?:handR|armloR|f[12]R)/ : /^armloR$/;
    const chosen = source.skeleton.bones.map(
      ({ name }) =>
        (side !== 'left' && select.test(name)) ||
        (side !== 'right' && name.includes('L') && select.test(name.replace('L', 'R'))),
    );
    for (let i = 0; i < skinIndex.count; i++) {
      for (let j = 0; j < 4; j++)
        if (chosen[skinIndex.getComponent(i, j)] && skinWeight.getComponent(i, j) > 0.5) selected.add(group(i));
    }
    const keep: number[] = [];
    for (let i = 0; i < triangles.count; i++) {
      const vertex = triangles.getX(i);
      if (selected.has(group(vertex))) keep.push(vertex);
    }
    if (!hand) {
      // The eye sits over the torso. Set the shoulder seam behind it
      // while leaving the moving elbow, cuff and hand on their own joints.
      const p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const shoulder = T.MathUtils.smoothstep(
          both ? -Math.abs(p.getX(i)) : side === 'left' ? -p.getX(i) : p.getX(i),
          -0.86,
          -0.48,
        );
        p.setZ(i, p.getZ(i) - (both ? 0.75 : 0.52) * shoulder);
        p.setY(i, p.getY(i) + (both ? -0.28 : 0.34) * shoulder);
      }
    }
    geometry.setIndex(keep);
    const part = new T.SkinnedMesh(geometry, source.material);
    part.name = (both ? 'Handlebars ' : side === 'left' ? 'Carry ' : 'Toss ') + source.name;
    part.frustumCulled = false;
    part.bind(source.skeleton, source.bindMatrix);
    scene.add(part);
    parts.push({ source, part });
  }
  return {
    show() {
      if (!parts.length) {
        const hand = player.getObjectByName('Hands');
        const sleeve = player.getObjectByName('shirt');
        if (!(hand instanceof T.SkinnedMesh && sleeve instanceof T.SkinnedMesh)) return;
        attach(hand, true);
        attach(sleeve, false);
      }
      for (const { source, part } of parts) {
        part.material = source.material;
        part.visible = true;
      }
    },
    hide() {
      for (const { part } of parts) part.visible = false;
    },
    dispose() {
      for (const { part } of parts) {
        part.removeFromParent();
        part.geometry.dispose();
      }
    },
  };
}
