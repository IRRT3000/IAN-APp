import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const {ctx,page}=await open(2026,11,11,20,40);
console.log((await ls(page))['@fitness_tracker_progresion_pendiente_v1']);
await c(page,'Entrenos'); await page.waitForTimeout(800);
await c(page,'Empezar ejercicio'); await page.waitForTimeout(1200);
await page.getByLabel('Ejercicio reciente: Sentadilla con peso corporal',{exact:true}).click(); await page.waitForTimeout(1500);
await inputs(page);
await c(page,'Usar lo de la última vez'); await page.waitForTimeout(800);
await inputs(page);
let t=await text(page); let i=t.lastIndexOf('Añadir nota'); console.log(t.slice(i,i+400).replace(/\n/g,' | '));
await page.screenshot({path:'/tmp/claude-0/pre3.png'});
const labs=await page.evaluate(()=>[...document.querySelectorAll('[aria-label]')].filter(e=>e.offsetParent).map(e=>e.getAttribute('aria-label'))); console.log(labs.slice(-30));
// cerrar sin guardar
const x=labs.find(l=>/^Salir|Cerrar entreno|Cerrar modo|Minimizar|Descartar/i.test(l)); console.log('X=',x); if(x){await page.getByLabel(x,{exact:true}).first().click(); await page.waitForTimeout(1000); t=await text(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8).slice(0,500));}
await page.screenshot({path:'/tmp/claude-0/pre3b.png'});
console.log((await ls(page))['@fitness_tracker_progresion_pendiente_v1']);
await ctx.close();
