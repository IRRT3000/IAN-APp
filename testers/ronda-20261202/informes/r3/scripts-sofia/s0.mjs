import {open,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,7,7,30);
console.log(await text(page));
await page.screenshot({path:'/tmp/claude-0/s0.png'});
await ctx.close();
