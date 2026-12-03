import {open,text,btns,inputs,shot} from './h.mjs';
const {ctx,page}=await open(14,7,30,{ai:false});
console.log(await text(page)); await btns(page); await inputs(page);
await page.screenshot({path:'/tmp/claude-0/v0.png'});
await ctx.close();
