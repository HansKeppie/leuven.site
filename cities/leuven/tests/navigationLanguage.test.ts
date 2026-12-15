import { it, expect } from 'vitest';
import { dutchNavigation as nl } from '../../../web/src/game/navigationLanguage.ts';
import { layoutLabels } from '../../../web/src/game/keyboardLayout.ts';
import { landmarks } from '../../../web/src/game/guide.ts';
import { venues } from '../../../web/src/game/venues.ts';
import routes from '../static/game/buses.json' with { type: 'json' };

it('keeps every destination, stamp venue and stop name in a Dutch travel prompt', () => {
  for (const [name] of landmarks) expect(nl('Walk to ' + name + ' (F)')).toBe('Loop naar ' + name + ' (F)');
  for (const { name } of venues) expect(nl('Enter ' + name + ' (E)')).toBe('Ga naar binnen bij ' + name + ' (E)');
  for (const route of routes)
    for (const [, name] of route.stops) {
      expect(nl('Next stop ' + name)).toBe('Volgende halte ' + name);
    }
  expect(nl('Station Leuven · 1.2 km on foot')).toBe('Station Leuven · 1.2 km te voet');
  expect(nl('Bus 2 · At Sint-Michielskerk · 43 m')).toBe('Bus 2 · Halte Sint-Michielskerk · 43 m');
});

it('keeps saved layout and custom controls independent of the language', () => {
  const keys = layoutLabels(true, { E: 'U', Space: 'J' });
  expect(keys.help(nl('WASD walk   ·   E board train   ·   Z leave platform'))).toBe(
    'ZQSD lopen   ·   U instappen   ·   W perron verlaten',
  );
  expect(keys.prompt(nl('Free flight (F)'))).toBe('Vrij vliegen (F)');
  expect(keys.prompt(nl('Retry rings (Z)'))).toBe('Opnieuw vliegen (W)');
  expect(keys.help(nl('Hold Space for lift'))).toContain('Hou J ingedrukt');
  expect(nl('Hold Lift to climb or Descend to land. The double arrow on the map marks rising air.')).toContain(
    'Hou Stijgen ingedrukt om te stijgen of Dalen om te landen.',
  );
});

it('reports counts, markers and progress without modifying the source', () => {
  expect(nl('1 match')).toBe('1 resultaat');
  expect(nl('3 matches')).toBe('3 resultaten');
  expect(nl('1 journey')).toBe('1 rit');
  expect(nl('2 journeys')).toBe('2 ritten');
  expect(nl('6 of 35 visited')).toBe('6 van 35 bezocht');
  expect(nl('✓ Bookmark · 4 / 7 stamps')).toBe('✓ Bladwijzer · 4 / 7 stempels');
  expect(nl('Clear marker · Sint-Michielskerk')).toBe('Markering wissen · Sint-Michielskerk');
  expect(nl('Electric boat · 0 km/h · Best 25.2 s')).toBe('Elektrische boot · 0 km/h · Record 25.2 s');
});
