import { approachSurvey } from './approachSurvey.ts';

const result = approachSurvey();
console.log(result.routes, 'routes,', result.samples, 'samples,', result.painted, 'painted');
console.log('Maximum difference', (100 * result.peak).toFixed(1), 'cm');
for (const { issue, error, link } of result.faults)
  console.log(issue, Number.isFinite(error) ? (100 * error).toFixed(1) + ' cm' : 'missing surface', link);
if (result.faults.length && process.argv.includes('--check')) process.exitCode = 1;
