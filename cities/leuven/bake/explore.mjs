// Pack original game screenshots into one menu texture. The centre crop
// excludes the street HUD. Run from the repository root with ImageMagick.
import { execFileSync } from 'node:child_process';
import { covers } from '../../../web/src/game/discover.ts';
import { join } from 'node:path';

const shots = Object.keys(covers);
if (shots.length !== 25) throw new Error('Explore uses a five by five page');
const rows = [];
for (let i = 0; i < shots.length; i += 5) {
  rows.push('(');
  for (const name of shots.slice(i, i + 5)) {
    const crop = name === 'orgel' ? '56%x51%+0-80' : name === 'begijnhof' ? '69%x70%+0-26' : '74%x68%+0+0';
    rows.push(
      '(',
      'cities/leuven/bake/explore/' + name + '.jpg',
      '-gravity',
      'center',
      '-crop',
      crop,
      '+repage',
      '-resize',
      '336x224^',
      '-extent',
      '336x224',
      ')',
    );
  }
  rows.push('+append', ')');
}
execFileSync('magick', [
  ...rows,
  '-append',
  '-strip',
  '-quality',
  '81',
  join(import.meta.dirname, '../static/game/explore.webp'),
]);
