import { streetWalk } from './streetWalk.mjs';
import { brusselsestraat as gallery, storefrontPoint as at } from '../../../shared/streetDetails.ts';
await streetWalk('market-arcade', async ({ arrive, walk, look, overhead }) => {
  const corner = { x: -16.342, z: 56.658 };
  await arrive({ x: -5, z: 62 }, corner, () =>
    ['Grote Markt 16 · display', 'Grote Markt 16 · corner door', 'Brusselsestraat · gallery'].every((name) =>
      window.scene.getObjectByName(name),
    ),
  );
  await look('front', corner, 0.496);
  await walk({ x: -14.82, z: 62.4 });
  await look('market', { x: -15.7, z: 58.3 }, 0.17);
  await walk({ x: -14.1, z: 58.87 });
  await walk({ x: -14.22, z: 57.12 });
  await look('door', corner, 0.29);
  await walk({ x: -15.45, z: 54.71 });
  await walk(at(gallery, -4.88, 1.62));
  await look('footway', at(gallery, 4.92, 1.62), 0.146);
  await walk(at(gallery, 4.92, 1.62));
  await look('square', at(gallery, -5, 1.62), 0.12);
  await walk(at(gallery, 3.04, 1.62));
  await walk(at(gallery, 3.04, 5.1));
  await walk({ x: -21, z: 43 });
  await look('west', gallery, 0.37);
  await walk({ x: -6, z: 52 });
  await look('corner', corner, 0.437);
  await overhead({ x: -17, z: 56 }, 56);
});
