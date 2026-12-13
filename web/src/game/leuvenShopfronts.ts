import { Shopfront } from './leuvenShopfrontJoinery.ts';
import { apopark, baracca, domus, galetje } from './leuvenTiensestraat.ts';
import { luz, metafoor, onan, sax } from './leuvenParijsstraat.ts';
import { anticyclone, cajephi, julius, yuzies } from './leuvenBondgenotenlaan.ts';

import {
  fritboutique,
  huisderrechten,
  kyoto,
  lemustache,
  nachtuil,
  smullerke,
  tienspoort,
  verhulst,
} from './leuvenTienseSurvey.ts';
import { barleuv, besloten, kalypta, roodhuys, sintjan, varinder } from './leuvenParisSurvey.ts';
import { angelus, corfou, debond, eyewear, fatayer, giraffe, schouwburg } from './leuvenBondSurvey.ts';

const businesses = {
  nachtuil,
  huisderrechten,
  fritboutique,
  lemustache,
  smullerke,
  verhulst,
  kyoto,
  tienspoort,
  barleuv,
  besloten,
  kalypta,
  varinder,
  roodhuys,
  sintjan,
  fatayer,
  schouwburg,
  eyewear,
  angelus,
  giraffe,
  corfou,
  debond,
  domus,
  baracca,
  galetje,
  apopark,
  onan,
  sax,
  metafoor,
  luz,
  anticyclone,
  julius,
  cajephi,
  yuzies,
};
export type LeuvenShopfrontId = keyof typeof businesses;

/** Local origin is the centre of the surveyed wall at pavement level, with +Z toward the street. */
export function buildLeuvenShopfront(id: LeuvenShopfrontId, width: number) {
  const shop = new Shopfront(width);
  businesses[id](shop);
  shop.root.name = id;
  return shop.finish();
}
