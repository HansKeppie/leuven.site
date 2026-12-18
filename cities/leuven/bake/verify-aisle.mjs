// Repeat the two-table walk with no sideways input at the counter.
process.argv.push('--straight');
await import('./verify-sides.mjs');
