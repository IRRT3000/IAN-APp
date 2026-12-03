// node comida.mjs D H M "Nombre" "descripcion" Momento shot [noai] [guardar=1]
import {open,text,inputs,shot,c,typ,ls,gate} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number); const [nom,desc,mom,sh,ai,guardar]=process.argv.slice(5);
const {ctx,page}=await open(D,H,M,{ai:ai==='noai'?false:'gated'});
await c(page,'Registrar',{w:1000}); await c(page,'Comida',{w:1500});
await typ(page,'Nombre del plato, obligatorio',nom);
await typ(page,'Qué comiste, para calcular con IA',desc);
gate.open=true; await page.getByLabel('Calcular calorías y macros con IA').last().click(); await page.waitForTimeout(15000);
await c(page,mom,{w:600});
let t=await text(page); console.log(t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | ').slice(0,2500));
await inputs(page);
if(sh) await shot(page,sh);
if(guardar!=='0'){
gate.open=false; await page.getByLabel('Guardar en mi día').last().click(); await page.waitForTimeout(2500);
t=await text(page); console.log('TRAS GUARDAR:',t.slice(0,1500).replace(/\n+/g,' | '));
const o=await ls(page); const cs=JSON.parse(o['@fitness_tracker_comidas_v1']||'[]'); console.log(JSON.stringify(cs.filter(x=>x.fecha==`2026-12-${D}`).map(x=>({n:x.nombre,m:x.momento,k:x.calorias??x.kcal,p:x.proteinas,c:x.carbohidratos,g:x.grasas}))));
if(!o['@fitness_tracker_comidas_v1']) console.log(Object.keys(o));
}
await ctx.close();
