// node comida.mjs D H M query "Nombre exacto resultado" Momento
import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number); const [q,res,mom]=process.argv.slice(5);
const {ctx,page}=await open(2026,11,D,H,M);
await c(page,'Nutrición'); await page.waitForTimeout(800);
await c(page,'Buscar plato'); await page.waitForTimeout(600);
await typ(page,'Buscar plato',q); await page.waitForTimeout(800);
await c(page,res); await page.waitForTimeout(1000);
let t=await text(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8).slice(0,1200)); await inputs(page);
if(mom) await c(page,mom).catch(e=>console.log('no momento'));
await page.screenshot({path:'/tmp/claude-0/comida.png'});
await c(page,'Añadir'); await page.waitForTimeout(1200);
const s=await ls(page); const cs=JSON.parse(s['@fitness_tracker_comidas_v1']||'[]'); console.log(JSON.stringify(cs.filter(x=>x.fecha==`2026-12-${String(D).padStart(2,'0')}`)));
t=await text(page); console.log(t.slice(0,300).replace(/\n/g,' | '));
await ctx.close();
