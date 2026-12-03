// node peso.mjs D H M kg
import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number);
const {ctx,page}=await open(D,H,M,{ai:false});
await c(page,'Registrar',{w:1000}); await page.getByText(/^Peso/).last().click(); await page.waitForTimeout(1500);
let t=await text(page); console.log(t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | ').slice(0,1500)); await inputs(page);
await typ(page,'Peso en kilogramos',process.argv[5]);
const ay=page.getByText('En ayunas',{exact:true}); if(await ay.count()) await ay.last().click();
await page.getByText('Guardar',{exact:true}).last().click(); await page.waitForTimeout(2000);
t=await text(page); console.log('TRAS:',t.slice(0,300).replace(/\n+/g,' | '), '...', t.slice(-300).replace(/\n+/g,' | '));
const o=await ls(page); console.log(o['@fitness_tracker_cambios_fisicos_v1'].slice(-400)); console.log(o['@fitness_tracker_perfil_v1'].slice(0,200));
await ctx.close();
