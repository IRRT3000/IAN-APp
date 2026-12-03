import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,10,18,0);
await c(page,'Registrar'); await c(page,'20 min'); await page.waitForTimeout(1200);
let t=await text(page); console.log(t.slice(-300).replace(/\n/g,' | '));
await page.keyboard.press('Escape'); await page.waitForTimeout(500);
t=await text(page); console.log(t.slice(0,800).replace(/\n/g,' | '));
const s=await ls(page); for(const k in s) if(/cardio|camin|pasos/i.test(k)) console.log(k,s[k].slice(0,400));
await ctx.close();
