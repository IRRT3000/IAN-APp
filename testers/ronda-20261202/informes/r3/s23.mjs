import {abrir,texto,ls,cola,clic,escribe,botones,hacerEjercicio,SHOTS} from './lib-andres.mjs';
let {context,page,errs}=await abrir(new Date(2026,11,11,18,0));
await clic(page,'Entrenos',{w:1500});
await clic(page,/Rutinas$/,{w:1200});
await page.getByText('Empezar',{exact:true}).nth(1).click(); await page.waitForTimeout(1500);
let t=await texto(page); console.log(t.slice(t.lastIndexOf('En curso')).replace(/\n+/g,' | ').slice(0,400));
console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>[i.getAttribute('aria-label'),i.value,i.placeholder])));
await hacerEjercicio(page,[[null,9],[null,9],[null,8]]); await clic(page,/Guardar y seguir/,{w:1500});
t=await texto(page); console.log(t.slice(t.lastIndexOf('En curso')).replace(/\n+/g,' | ').slice(0,400));
console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>[i.getAttribute('aria-label'),i.value,i.placeholder])));
const plan=[[[60,8],[60,8],[60,8]],[[55,10],[55,10],[55,10]],[[20,15],[20,15],[20,15]],[[14,12],[14,12],[14,11]]];
for(let i=0;i<plan.length;i++){ await hacerEjercicio(page,plan[i]); await clic(page,i<plan.length-1?/Guardar y seguir/:/Terminar y guardar ejercicio/,{w:1500}); }
t=await texto(page); console.log(t.slice(t.indexOf('Rutina terminada')).replace(/\n+/g,' | ').slice(0,350));
const E=JSON.parse((await ls(page))['@fitness_tracker_entrenamientos_v1']); console.log(E.filter(e=>e.fecha==='2026-12-11').map(e=>e.ejercicio+' '+JSON.stringify(e.seriesDetalle.map(s=>s.peso+'x'+s.repeticiones))));
console.log((await ls(page))['@fitness_tracker_progresion_pendiente_v1']);
console.log(errs);
await context.close();
