import {expect,it,vi} from 'vitest';
import {soundscape} from '../../../web/src/game/livingSound.ts';
import type {GameAudio} from '../../../web/src/game/audio.ts';

it('gates ambience, chooses the closest visible activity and rings once at the half hour',()=>{
  const sound=soundscape(()=>12);
  const streetSound=vi.fn();
  const audio={streetSound,audible:false};
  const tick=(time:number,hour:number)=>sound.update(audio as unknown as GameAudio,400,155,time,hour,0,()=>true);
  sound.cafe(410,155);
  sound.cafe(402,156);
  sound.add(['river',300,155,0,14]);
  tick(0,12.5);
  expect(streetSound).not.toHaveBeenCalled();
  audio.audible=true;
  tick(1,12.5);tick(2,12.5);
  expect(streetSound.mock.calls.filter(([k])=>k==='carillon')).toEqual([['carillon',402,56,155,false,true]]);
  expect(streetSound).toHaveBeenCalledWith('music',402,13.3,156,true);
  expect(streetSound.mock.calls.some(([k])=>k==='water'||k==='rain')).toBe(false);
  streetSound.mockClear();
  tick(100,4);
  expect(streetSound).not.toHaveBeenCalled();
});
