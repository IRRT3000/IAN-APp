import {open,text,inputs,shot,c,typ,ls,gate} from './h.mjs';
const {ctx,page}=await open(15,14,30,{ai:false});
await page.getByLabel('Nutrición',{exact:true}).last().click(); await page.waitForTimeout(2000);
await page.getByText('Desayuno avena',{exact:true}).last().click(); await page.waitForTimeout(1500);
await typ(page,'Calorías en kilocalorías','460'); await page.getByLabel('Guardar cambios').last().click(); await page.waitForTimeout(1500);
await page.getByLabel('Manual: registrar comida a mano, sin foto').first().click(); await page.waitForTimeout(1200);
await typ(page,'Nombre del plato, obligatorio','Torta de milanesa (mitad)'); await c(page,'Comida',{w:400});
await typ(page,'Calorías en kilocalorías','50'); await typ(page,'Proteínas en gramos','25'); await typ(page,'Carbohidratos en gramos','55'); await typ(page,'Grasas en gramos','20');
await page.getByLabel('Guardar en mi día').last().click(); await page.waitForTimeout(1500);
let t=await text(page); console.log('ALERTA?',t.slice(-400).replace(/\n+/g,' | '));
await shot(page,'10-aviso-kcal');
const u=page.getByText(/^Usar \d+ kcal/); if(await u.count()){ await u.last().click(); await page.waitForTimeout(1500);} 
const o=await ls(page); const cs=JSON.parse(o['@fitness_tracker_comidas_v1']); console.log(JSON.stringify(cs.filter(x=>x.fecha=='2026-12-15').map(x=>[x.nombre,x.tipo,x.calorias,x.proteinas,x.carbohidratos,x.grasas])));
await ctx.close();
