import {abrir,texto,ls,cola,clic,escribe,botones,hacerEjercicio,SHOTS} from './lib-andres.mjs';
let {context,page,errs}=await abrir(new Date(2026,11,10,19,5));
await clic(page,'Entrenos',{w:1500});
await page.getByText('Empezar ejercicio',{exact:true}).first().click(); await page.waitForTimeout(1000);
await page.getByLabel('Elegir Press de banca plano con barra').first().click(); await page.waitForTimeout(1200);
let t=await texto(page); console.log(t.slice(t.lastIndexOf('En curso')).replace(/\n+/g,' | ').slice(0,600));
console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>[i.getAttribute('aria-label'),i.value,i.placeholder])));
await page.getByText('Usar objetivo').scrollIntoViewIfNeeded(); await page.screenshot({path:SHOTS+'/09-dos-sugerencias-distintas.png'}); await page.getByLabel(/Cerrar|Salir/).first().click().catch(e=>console.log('sin X')); await page.waitForTimeout(800); console.log((await texto(page)).split('\n').filter(Boolean).slice(-12).join(' | '));
await context.close();
