import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number); const ej=process.argv[5]; const dia=process.argv[6]; const shot=process.argv[7];
const {ctx,page}=await open(2026,11,D,H,M);
await c(page,'Entrenos'); await page.waitForTimeout(800);
if(dia){await page.getByLabel(new RegExp(dia)).first().click(); await page.waitForTimeout(800);}
await page.getByLabel('Ver progreso de '+ej,{exact:true}).click(); await page.waitForTimeout(1500);
const t=await text(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8).slice(0,2500));
console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-label]')].filter(e=>e.offsetParent).map(e=>e.getAttribute('aria-label')).slice(-20)));
await page.screenshot({path:shot||'/tmp/claude-0/prog.png'});
await ctx.close();
