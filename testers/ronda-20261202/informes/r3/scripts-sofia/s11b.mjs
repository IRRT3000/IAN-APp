import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,8,21,3);
let t=await text(page); console.log(t.slice(0,1200).replace(/\n/g,' | '));
await c(page,'Nutrición'); await page.waitForTimeout(1000);
t=await text(page); console.log(t.slice(0,900).replace(/\n/g,' | '));
await page.screenshot({path:'/tmp/claude-0/s11.png'});
await ctx.close();
