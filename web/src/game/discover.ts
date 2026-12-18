// Keys are filenames of in-game views in cities/leuven/bake/explore. Keep the order in sync
// with the small contact sheet by building it from this same list.
export const covers = {
  beiaard: 'beiaard carillon bells klokken tower uitzicht uitkijk uitkijktoren bibliotheek library ladeuzeplein',
  soaring: 'glide glider parapente paraglide paragliding vliegen lift library',
  zipline: 'zip line tirolien tyrolienne kabelbaan library',
  flight: 'glider paragliding parapente rings ringen course race',
  vaartkom: 'haven boot varen schipper canal harbour buoy race',
  cycling: 'fiets fietsen bicycle',
  martelarenplein: 'fiets fietsen bicycle station',
  stadsbus: 'de lijn buslijnen public transport openbaar vervoer',
  terrace: 'terras café koffie drink',
  margherita: 'restaurant food eten diner dinner',
  tafelrond: 'fontein fountain grote markt',
  leeszaal: 'universiteitsbibliotheek leeszaal library quiz ladeuzeplein',
  trein: 'trein station spoor perron platform openbaar vervoer',
  dreef: 'voetbal ohl penalty stadion stadium riverside',
  diest: 'kleding passen jassen fashion diestsestraat winkel',
  woensdag: 'de becker remyplein bloemen boeket bouquet',
  bakfiets: 'brood leveren fiets zout bakery',
  muziekkiosk: 'muziek music stadspark kiosk',
  orgel: 'contiusorgel contius orgel kerk muziek music naamsestraat vredeskerk',
  balloon: 'luchtballon kasteel vlucht castle',
  wensmolen: 'reuzenrad wensmolen christmas kerst winter ladeuzeplein',
  lichttunnel: 'winter christmas kerst',
  waterlelies: 'vlinders tuin botanical greenhouse garden',
  begijnhof: 'wandeling fotos foto postcard groot begijnhof',
  salon: 'postkaart camera foto photo museum',
} as const;
export type Cover = keyof typeof covers;

// Match the words independently and also accept a compound written as
// separate words, e.g. Sint-Michielskerk, Sint Michiel and sintmichiel.
export const fold = (text: string) =>
  text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
export function searchTerms(value: string) {
  const query = fold(value);
  // A two-letter ER search would otherwise match every street with “er”.
  const tokens = (query === 'er' ? 'emergency room' : query).split(' ');
  return (label: string) => {
    const haystack = fold(label).replaceAll(' ', '');
    return tokens.every((word) => haystack.includes(word));
  };
}
