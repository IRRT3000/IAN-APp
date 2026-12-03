import {abrir,texto,ls,cola,clic,escribe,botones,hacerEjercicio,SHOTS} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,7,20,15));
const L=await ls(page); console.log(L['@fitness_tracker_progresion_pendiente_v1']);
await clic(page,'Entrenos',{w:1500});
await page.getByText('Ver progreso',{exact:true}).nth(2).click(); await page.waitForTimeout(2000);
let t=await texto(page); console.log(t.slice(t.lastIndexOf('Progreso\n')).slice(0,1800));
await context.close();
