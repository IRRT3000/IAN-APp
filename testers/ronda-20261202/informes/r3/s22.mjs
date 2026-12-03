import {abrir,texto,ls,cola,clic,escribe,botones,hacerEjercicio,SHOTS} from './lib-andres.mjs';
let {context,page,errs}=await abrir(new Date(2026,11,11,17,50));
await clic(page,'Entrenos',{w:1500});
await page.getByLabel(/Semana anterior/i).click(); await page.waitForTimeout(800);
await page.getByLabel(/Semana siguiente/i).click().catch(()=>{}); await page.waitForTimeout(800);
await clic(page,/^M\s*8$/);
for(const ej of ['Dominadas pronadas','Remo con barra pronado']){
  await page.getByLabel('Ver progreso de '+ej).click(); await page.waitForTimeout(1500);
  let t=await texto(page); console.log(t.slice(t.lastIndexOf('Mi próxima sesión')).replace(/\n+/g,' | ').slice(0,250));
  if(await page.getByText(/Usar en mi próxima sesión/).count()) await clic(page,/Usar en mi próxima sesión/,{w:1000});
  await page.keyboard.press('Escape'); await page.waitForTimeout(800);
  const cerr=page.getByLabel(/Cerrar|Volver/); if(await page.getByRole('heading',{name:'Mi próxima sesión'}).count()){ console.log('sigue abierto'); await cerr.first().click().catch(()=>{}); await page.waitForTimeout(800);}
}
console.log((await ls(page))['@fitness_tracker_progresion_pendiente_v1']);
await context.close();
