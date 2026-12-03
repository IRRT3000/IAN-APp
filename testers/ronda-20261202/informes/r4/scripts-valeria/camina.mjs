// node camina.mjs D H M "30 min"
import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number);
const {ctx,page}=await open(D,H,M,{ai:false});
await c(page,'Registrar',{w:1000}); await c(page,process.argv[5],{w:1500});
let t=await text(page); console.log(t.slice(-500).replace(/\n+/g,' | '));
await page.keyboard.press('Escape'); await page.waitForTimeout(800);
t=await text(page); console.log(t.slice(0,400).replace(/\n+/g,' | '));
const o=await ls(page); for(const k in o) if(/cardio|camin/i.test(k)) console.log(k,o[k].slice(-400));
await ctx.close();
