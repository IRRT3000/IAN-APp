import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,7,8,9);
await page.getByText('Sueño',{exact:true}).first().click(); await page.waitForTimeout(1000);
const b=page.getByLabel('Dormir media hora menos'); await b.click(); await page.waitForTimeout(300); await b.click(); await page.waitForTimeout(1500);
await c(page,'Listo');
console.log((await ls(page))['@fitness_tracker_checkin_v1']);
await ctx.close();
