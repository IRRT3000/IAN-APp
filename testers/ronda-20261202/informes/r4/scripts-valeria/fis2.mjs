import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(15,7,20,{ai:false});
if(await page.getByText('Guardar y volver',{exact:true}).count()) await c(page,'Guardar y volver',{w:1500});
await page.getByLabel('Físico',{exact:true}).last().click(); await page.waitForTimeout(2000);
let t=await text(page); console.log(t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | ').slice(0,700));
await shot(page,'07-fisico-peso-revertido');
const o=await ls(page); console.log(o['@fitness_tracker_cambios_fisicos_v1'].match(/"fecha":"[^"]*"|"pesoKg":[\d.]+|"alturaCm":[\d.]+/g).join(' ')); console.log(o['@fitness_tracker_perfil_v1'].slice(0,160));
t=await text(page); 
await ctx.close();
