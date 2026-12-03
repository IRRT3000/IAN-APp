// node est.mjs D H M materia(nueva:Nombre o existente) tema min comp
import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const [D,H,M]=process.argv.slice(2,5).map(Number); const [mat,tema,min,comp]=process.argv.slice(5);
const {ctx,page}=await open(2026,11,D,H,M);
await c(page,'Estudio'); await page.waitForTimeout(800);
await c(page,'Nueva sesión'); await page.waitForTimeout(1000);
if(mat.startsWith('nueva:')){ await c(page,'Nueva materia'); await typ(page,'Nombre de la nueva materia',mat.slice(6)); await c(page,'Escuela'); await c(page,'Añadir'); }
else await c(page,mat);
await typ(page,'Tema estudiado',tema); if(comp) await c(page,comp);
if(['15','30','45','60','90'].includes(min)) await c(page,min+'m'); else await typ(page,'Minutos, otro valor',min);
await c(page,'Guardar sesión'); await page.waitForTimeout(1200);
let t=await text(page); console.log(t.slice(0,1800).replace(/\n/g,' | '));
const s=await ls(page); console.log(s['@fitness_tracker_sesiones_estudio_v1:2026-12'].slice(0,300));
await page.screenshot({path:'/tmp/claude-0/est.png'});
await ctx.close();
