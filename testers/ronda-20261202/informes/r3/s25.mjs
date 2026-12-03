import {abrir,texto,ls,clic,SHOTS} from './lib-andres.mjs';
let {context,page,errs}=await abrir(new Date(2026,11,11,19,8));
let t=await texto(page); console.log(t.includes('Salir de la rutina'), t.split('\n').filter(Boolean).slice(20,32).join(' | '));
if(await page.getByText('Seguir',{exact:true}).count()){ await clic(page,'Seguir',{w:1500}); t=await texto(page); console.log(t.slice(t.lastIndexOf('En curso')).replace(/\n+/g,' | ').slice(0,300)); await page.mouse.click(35,63); await page.waitForTimeout(800); await clic(page,'Salir',{w:1200}); }
t=await texto(page); console.log(t.split('\n').filter(Boolean).slice(20,32).join(' | '));
const E=JSON.parse((await ls(page))['@fitness_tracker_entrenamientos_v1']); console.log(E.filter(e=>e.fecha==='2026-12-11').length);
await context.close();
