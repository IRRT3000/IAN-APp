import {open,tail,inputs,c,typ,ls,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,7,7,42);
await c(page,'Seguir donde lo dejé');
await c(page,'Mantener mi peso'); await c(page,'Guardar perfil'); await page.waitForTimeout(1000);
await tail(page,80); await inputs(page);
await page.screenshot({path:'/tmp/claude-0/s1.png'});
const s=await ls(page); for(const k in s) console.log(k, s[k].slice(0,400));
await ctx.close();
