import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,11,21,40);
await page.getByLabel('Abrir configuración').first().click(); await page.waitForTimeout(1500);
let t=await text(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8).slice(0,2500).replace(/\n+/g,' | '));
console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=switch],input[type=checkbox]')].map(e=>(e.getAttribute('aria-label')||'?')+'='+(e.getAttribute('aria-checked')??e.checked))));
await page.screenshot({path:'/tmp/claude-0/cfg.png'});
await ctx.close();
