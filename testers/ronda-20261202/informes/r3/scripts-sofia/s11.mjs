import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,8,21,1);
await c(page,'Físico'); await page.waitForTimeout(1000);
await page.getByLabel('Objetivo Bajar de peso').click(); await page.waitForTimeout(1500);
let t=await text(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8).slice(0,1500));
await page.screenshot({path:'/tmp/claude-0/s11.png'});
await ctx.close();
