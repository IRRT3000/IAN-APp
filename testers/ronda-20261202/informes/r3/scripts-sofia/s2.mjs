import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,7,7,45);
const t=await text(page); console.log(t.slice(0,2500));
const s=await ls(page); console.log(s['@fitness_tracker_perfil_v1']);
await page.screenshot({path:SHOT+'/01-inicio-lunes.png',fullPage:false});
await ctx.close();
