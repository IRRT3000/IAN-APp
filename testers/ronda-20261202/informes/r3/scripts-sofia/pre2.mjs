import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,11,20,34);
await c(page,'Entrenos'); await page.waitForTimeout(800);
await c(page,'Empezar ejercicio'); await page.waitForTimeout(1200);
console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-label]')].filter(e=>e.offsetParent).map(e=>e.getAttribute('aria-label')).filter(l=>/Sentadilla/.test(l))));
await page.screenshot({path:'/tmp/claude-0/pre.png'});
await ctx.close();
