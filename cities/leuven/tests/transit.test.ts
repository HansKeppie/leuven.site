import { describe, expect, it } from 'vitest';
import { decodeBoards, departures, type Feed } from '../adapters/transit/_boards.ts';
import { loadRegistry } from '../../../server/src/core/load.ts';

const now=Date.UTC(2026,11,8,13);
const sec=now/1000;
const stopId='gs:nmbssncb:8833001_4';
const feed=(stopTimeUpdate:NonNullable<Feed['entity'][number]['tripUpdate']>['stopTimeUpdate']):Feed=>({
  header:{timestamp:sec},
  entity:[{tripUpdate:{timestamp:{low:sec,high:0},trip:{tripId:'unscheduled'},stopTimeUpdate}}]
});

describe('Leuven departures',()=>{
  it('keeps forecast times separate from observation time and station coordinates',()=>{
    const f=feed([{stopId,departure:{time:{low:sec+120,high:0}}}]);
    const [entity]=decodeBoards('nmbssncb',f,now);
    expect(entity).toMatchObject({kind:'station',basis:'estimated',t:now,label:'Leuven · platform 4'});
    expect(departures(String(entity.props.stopId),now)).toMatchObject([{t:now+120000,minutes:2,basis:'estimated'}]);
    expect(departures(String(entity.props.stopId),now+301000)).toEqual([]);
  });
  it('drops skipped, no-data, elapsed, out-of-bounds, cancelled and stale updates',()=>{
    const departure={time:sec+60};
    const f=feed([{stopId,scheduleRelationship:1,departure},{stopId,scheduleRelationship:2,departure},
      {stopId,departure:{time:sec-60}},{stopId:'elsewhere',departure}]);
    expect(decodeBoards('nmbssncb',f,now)).toEqual([]);
    const g=feed([{stopId,departure}]);
    g.entity[0].tripUpdate!.trip.scheduleRelationship=3;
    expect(decodeBoards('nmbssncb',g,now)).toEqual([]);
    expect(()=>decodeBoards('nmbssncb',g,now+600000)).toThrow(/freshness/);
  });
  it('registers both local operators with independently attributed static and live feeds',()=>{
    for(const id of ['delijn','nmbssncb']){
      expect(loadRegistry().find(r=>r.id==='transit-'+id)).toMatchObject({status:'integrated',class:'live'});
      expect(loadRegistry().find(r=>r.id==='gtfs-'+id)).toMatchObject({status:'baked',class:'static'});
    }
  });
});
