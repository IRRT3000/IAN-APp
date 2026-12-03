// node rec.mjs D H M "Nombre, NNN" Momento
import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number);
const {ctx,page}=await open(D,H,M,{ai:false});
await page.getByLabel('Nutrición',{exact:true}).last().click(); await page.waitForTimeout(2000);
await page.getByLabel('Añadir '+process.argv[5]+' kilocalorías').first().click(); await page.waitForTimeout(1200);
await c(page,process.argv[6],{w:400}); const bb=await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].filter(e=>e.offsetParent).map(b=>(b.getAttribute('aria-label')||b.innerText||'').trim()).filter(x=>/^Añadir como/.test(x))); console.log(bb); await page.getByLabel(/^Añadir como/).last().click(); await page.waitForTimeout(1500);
let t=await text(page); const i=t.indexOf('Hoy ·'); console.log(t.slice(i,i+600).replace(/\n+/g,' | '));
await ctx.close();
