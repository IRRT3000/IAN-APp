import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,11,20,35);
await c(page,'Entrenos'); await page.waitForTimeout(800);
await c(page,'Empezar ejercicio'); await page.waitForTimeout(1200);
await page.getByLabel('Ejercicio reciente: Sentadilla con peso corporal',{exact:true}).first().click(); await page.waitForTimeout(2000);
let t=await text(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8).slice(0,1500)); await inputs(page);
await page.screenshot({path:SHOT+'/09-precarga-en-vivo.png'});
await ctx.close();
