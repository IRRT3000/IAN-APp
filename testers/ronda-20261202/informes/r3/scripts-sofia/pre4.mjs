import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,11,20,46);
await c(page,'Seguir'); await page.waitForTimeout(1500);
await inputs(page);
await page.mouse.click(36,64); await page.waitForTimeout(1200);
await c(page,'Descartar'); await page.waitForTimeout(1000); let t=await text(page); console.log(t.slice(0,600).replace(/\n/g,' | ')); console.log((await ls(page))['@fitness_tracker_progresion_pendiente_v1']); const e=JSON.parse((await ls(page))['@fitness_tracker_entrenamientos_v1']); console.log(e.filter(x=>x.fecha=='2026-12-11').length);
await page.screenshot({path:'/tmp/claude-0/pre4.png'});
await ctx.close();
