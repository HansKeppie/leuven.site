import {recordUpdates} from './_schedule.ts';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { Entity } from '../../../../shared/model.ts';

export const operators = {delijn:'De Lijn', nmbssncb:'NMBS-SNCB'} as const;
export type Operator = keyof typeof operators;
type Epoch = number | {low:number; high:number};
type StopUpdate = {
  stopId:string; scheduleRelationship?:number;
  arrival?:{time?:Epoch; delay?:number};
  departure?:{time?:Epoch; delay?:number};
};
export type Feed = {
  header:{timestamp:Epoch; incrementality?:number};
  entity:{isDeleted?:boolean;tripUpdate?:{
    timestamp?:Epoch; delay?:number; trip:{tripId:string; startDate?:string; scheduleRelationship?:number}; stopTimeUpdate?:StopUpdate[];
  }}[];
};
type Lookup = {version:string;stops:Record<string,[string,number,number,string]>;trips:Record<string,[string,string]>};
const lookup:Record<Operator,Lookup> = JSON.parse(gunzipSync(readFileSync(new URL('./stops.json.gz',import.meta.url))).toString());
type Departure = {route:string; headsign:string; t:number; basis:'estimated'; color:string};
type Board = {expires:number; departures:Departure[]};
const boards:Record<Operator,Map<string,Board>> = {delijn:new Map(),nmbssncb:new Map()};
export const feedUrl=(op:Operator)=>`https://api-management-discovery-production.azure-api.net/api/gtfs/feed/${op}/rt/trip-update`;
const epoch=(time?:Epoch)=>typeof time==='number'?time*1000:time?(time.high*4294967296+(time.low>>>0))*1000:NaN;
const maxAge=5*60000;

export function decodeBoards(op:Operator, feed:Feed, now:number) {
  const updated=epoch(feed.header.timestamp);
  if(!Number.isFinite(updated)||now-updated>maxAge||updated-now>60000)
    throw new Error('Trip update timestamp outside the freshness window');
  if(feed.header.incrementality===1)throw new Error('Expected a full GTFS-RT dataset');
  const {stops,trips}=lookup[op];
  const next=new Map<string,Board>();
  const entities:Entity[]=[];
  for(const entry of feed.entity) {
    const update=entry.tripUpdate;
    if(entry.isDeleted||!update||[3,7].includes(update.trip.scheduleRelationship??0))continue;
    const observed=update.timestamp===undefined?updated:epoch(update.timestamp);
    if(!Number.isFinite(observed)||now-observed>maxAge||observed-now>60000)continue;
    const trip=update.trip.tripId;
    // SNCB appends a live journey instance suffix to its static trip ID.
    const [route, destination]=trips[trip]??trips[trip.replace(/:T\d+$/,'')]??['',''];
    for(const s of update.stopTimeUpdate??[]) {
      const stop=stops[s.stopId];
      const t=epoch(s.departure?.time);
      if(!stop||(s.scheduleRelationship??0)!==0||!Number.isFinite(t)||t<now||t>now+3600000)continue;
      const key=s.stopId.replace('gs:'+op+':',op+'.');
      const board=next.get(key)??{expires:updated+maxAge,departures:[]};
      const name=[route,destination].filter(Boolean).join(' · ')||operators[op]+' departure';
      board.departures.push({route,headsign:name,t,basis:'estimated',color:op==='delijn'?'#dca800':'#2378b5'});
      next.set(key,board);
    }
  }
  for(const [key,board] of next) {
    board.departures.sort((a,b)=>a.t-b.t);
    board.departures=board.departures.slice(0,9);
    const [name,lat,lon,platform]=stops[key.replace(op+'.','gs:'+op+':')];
    const label=name==='Louvain'?'Leuven':name;
    entities.push({id:`transit-${op}:${key}`,source:'transit-'+op,kind:'station',basis:'estimated',
      label:platform&&!label.toLowerCase().includes('perron '+platform)?`${label} · platform ${platform}`:label,lat,lon,t:updated,expires:board.expires,
      props:{stopId:key,names:[...new Set(board.departures.map(d=>d.route||operators[op]))],
        attribution:`Source: ${operators[op]} – Open Data – ${new Date(updated).toISOString().slice(0,10)}`,
        url:'https://data.belgianmobility.io/en/data.html'}});
  }
  recordUpdates(op,feed,now);
  boards[op]=next;
  return entities;
}

export function departures(stop:string,now=Date.now()) {
  const op=stop.split('.')[0];
  if(op!=='delijn'&&op!=='nmbssncb')return [];
  const board=boards[op].get(stop);
  if(!board||now>=board.expires)return [];
  return board.departures.filter(d=>d.t>=now).map(d=>({...d,minutes:Math.ceil((d.t-now)/60000)}));
}
