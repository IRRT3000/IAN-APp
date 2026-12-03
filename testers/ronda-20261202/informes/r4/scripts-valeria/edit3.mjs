import {open,text,inputs,shot,c,typ,ls,gate} from './h.mjs';
const {ctx,page}=await open(15,8,25,{ai:false});
const vals=async(l)=>{const v=await page.evaluate(()=>[...document.querySelectorAll('input')].filter(e=>e.offsetParent&&/Calor|Prote|Carbo|Grasa/.test(e.getAttribute('aria-label'))).map(e=>e.getAttribute('aria-label').split(' ')[0]+'='+e.value).join(' ')); console.log(l+': '+v);};
await page.getByLabel('Nutrición',{exact:true}).last().click(); await page.waitForTimeout(2000);
await page.getByText('Desayuno avena',{exact:true}).last().click(); await page.waitForTimeout(1500);
await vals('inicial');
await typ(page,'Proteínas en gramos','21'); await typ(page,'Calorías en kilocalorías','400'); await vals('P21 kcal400');
await c(page,'½',{w:800}); await vals('½'); await c(page,'1',{w:800}); await vals('1');
await typ(page,'Calorías en kilocalorías','46'); await vals('typo 46 kcal');
await page.getByLabel('Guardar cambios').last().click(); await page.waitForTimeout(1500);
let t=await text(page); console.log('ALERTA?',t.slice(-500).replace(/\n+/g,' | '));
await shot(page,'10-aviso-kcal');
const u=page.getByText(/^Usar \d+ kcal/); if(await u.count()){ await u.last().click(); await page.waitForTimeout(1500);} 
const o=await ls(page); const cs=JSON.parse(o['@fitness_tracker_comidas_v1']); console.log(JSON.stringify(cs.filter(x=>x.fecha=='2026-12-15').map(x=>[x.nombre,x.calorias,x.proteinas,x.carbohidratos,x.grasas,x.porcion])));
await ctx.close();
