import {abrir,texto,ls,cola,clic,escribe,botones,hacerEjercicio,peso,SHOTS} from './lib-andres.mjs';
let {context,page,errs}=await abrir(new Date(2026,11,9,7,10));
await page.waitForTimeout(500);
await page.getByText('Registrar',{exact:true}).last().click(); await page.waitForTimeout(1000);
await page.getByText(/^Ánimo y sueño/).last().click(); await page.waitForTimeout(1000);
const mas=page.getByLabel('Dormir media hora más'); for(let i=0;i<20;i++){ const t=await texto(page); const s=t.slice(t.indexOf('Dormiste'),t.indexOf('Dormiste')+30); if(/6,5/.test(s)) break; await mas.click(); await page.waitForTimeout(250);} 
await page.getByText('Normal',{exact:true}).click(); await page.waitForTimeout(600);
let t=await texto(page); console.log(t.split('\n').filter(Boolean).slice(0,30).join(' | '));
console.log(t.split('\n').filter(Boolean).slice(-3).join(' | '));
await context.close();
({context,page,errs}=await abrir(new Date(2026,11,9,18,30)));
await clic(page,'Entrenos',{w:1500});
await clic(page,/Rutinas$/,{w:1200});
await page.getByText('Empezar',{exact:true}).nth(0).click(); await page.waitForTimeout(1500);
const plan=[[[90,8],[90,8],[90,8]],[[160,12],[160,12],[160,10]],[[80,10],[80,10],[80,10]],[[40,12],[40,12],[40,12]],[[40,15],[40,15],[40,15]]];
for(let i=0;i<plan.length;i++){ await hacerEjercicio(page,plan[i]); await clic(page,i<plan.length-1?/Guardar y seguir/:/Terminar y guardar ejercicio/,{w:1500}); }
t=await texto(page); console.log(t.slice(t.indexOf('Rutina terminada')).replace(/\n+/g,' | ').slice(0,500));
console.log(errs);
await context.close();
