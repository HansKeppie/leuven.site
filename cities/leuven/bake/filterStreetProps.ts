import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readStreetWater, type StreetProp } from './streetWater.ts';

const directory = process.argv[2];
const path = join(directory, 'street-props.json');
const rows: StreetProp[] = JSON.parse(readFileSync(path, 'utf8'));
const dry = rows.filter(readStreetWater(directory).prop);
if (dry.length !== rows.length) writeFileSync(path, JSON.stringify(dry));
console.log('Removed', rows.length - dry.length, 'unsupported street props over water');
