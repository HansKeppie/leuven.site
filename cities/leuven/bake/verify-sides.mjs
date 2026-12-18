// Repeat the original delivery checks before exchanging sides and
// walking the second ticket. Older deployments still use the base route.
process.argv.push('--sides');
await import('./verify-mussels.mjs');
