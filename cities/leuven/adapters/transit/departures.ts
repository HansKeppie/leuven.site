import { defineAdapter, type Adapter } from '../../../../server/src/core/adapter.ts';
import { decodeBoards, feedUrl, type Feed, type Operator } from './_boards.ts';

export default defineAdapter((['delijn','nmbssncb'] as Operator[]).map((op):Adapter=>({
  id:'transit-'+op,
  intervalMs:60000,
  staleAfterMs:300000,
  async poll(ctx) {
    const feed=await ctx.json<Feed>(feedUrl(op));
    ctx.setEntities(decodeBoards(op,feed,Date.now()));
  }
})));
