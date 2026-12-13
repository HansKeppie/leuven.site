import type { AdapterContext } from '../../../../server/src/core/adapter.ts';
import { departures } from './_boards.ts';

import {timetable} from './_schedule.ts';

export const PREDICTIONS={
  adapter:'transit-delijn',
  run:async (_ctx:AdapterContext,stop:string)=> {
    const now=Date.now();
    const planned=timetable(now,stop).departures;
    const live=departures(stop,now);
    return [...planned,...live.filter(d=>!planned.some(p=>p.t===d.t&&p.route===d.route))]
      .sort((a,b)=>a.t-b.t).slice(0,9);
  }
};
