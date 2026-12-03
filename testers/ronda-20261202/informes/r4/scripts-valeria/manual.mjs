// node manual.mjs D H M nombre momento kcal p c g
import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number); const [nom,mom,k,p,cc,g]=process.argv.slice(5);
const {ctx,page}=await open(D,H,M,{ai:false});
await c(page,'Registrar',{w:1000}); await c(page,'Comida',{w:1500});
await typ(page,'Nombre del plato, obligatorio',nom);
await c(page,mom,{w:500});
await typ(page,'Calorías en kilocalorías',k); if(p) await typ(page,'Proteínas en gramos',p); if(cc) await typ(page,'Carbohidratos en gramos',cc); if(g) await typ(page,'Grasas en gramos',g);
await page.waitForTimeout(600);
let t=await text(page); console.log(t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | ').slice(0,1500));
await page.getByLabel('Guardar en mi día').last().click(); await page.waitForTimeout(2000);
await c(page,'Inicio',{w:4000});
t=await text(page); const i=t.indexOf('Tu constancia'); console.log(t.slice(0,i+700).replace(/\n+/g,' | '));
await ctx.close();
