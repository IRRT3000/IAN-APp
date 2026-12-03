import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number);
const {ctx,page}=await open(2026,11,D,H,M);
await c(page,'Entrenos'); await page.waitForTimeout(800);
const dia=process.argv[5]; if(dia){await page.getByLabel(new RegExp(dia)).first().click(); await page.waitForTimeout(800);}
await page.getByLabel('Ver progreso de Sentadilla con peso corporal',{exact:true}).click(); await page.waitForTimeout(1200);
await c(page,'Usar en mi próxima sesión'); await page.waitForTimeout(2000);
let t=await text(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8).slice(0,1500)); await inputs(page);
console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-label]')].filter(e=>e.offsetParent).map(e=>e.getAttribute('aria-label')).slice(-30)));
await page.screenshot({path:'/tmp/claude-0/usar.png'});
await ctx.close();
