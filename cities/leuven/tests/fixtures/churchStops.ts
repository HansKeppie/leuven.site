// De Lijn 20261207_20270215_003000. Join the shape's trips to
// stop_times.txt and stops.txt, excluding the parent station.
export const churchStops = [
  {
    direction: 'Heverlee Campus Arenberg III',
    from: 'Rector De Somerplein perron C',
    code: '303113',
    lat: 50.87617,
    lon: 4.70029,
    sequence: 6,
  },
  { direction: 'Leuven Engels Plein', from: 'H.Hartkliniek', code: '303114', lat: 50.8762, lon: 4.70045, sequence: 14 },
] as const;
