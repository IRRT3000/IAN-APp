import {open,text,inputs,labels} from './h.mjs';
const {ctx,page}=await open(2026,11,14,7,30);
console.log(await text(page)); await inputs(page); console.log(await labels(page));
await page.screenshot({path:'/tmp/claude-0/r4s0.png'});
await ctx.close();
