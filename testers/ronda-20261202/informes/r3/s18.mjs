import {abrir,texto,ls,cola,clic,escribe,botones,hacerEjercicio,SHOTS} from './lib-andres.mjs';
let {context,page,errs}=await abrir(new Date(2026,11,10,18,10));
if(await page.getByText('Seguir',{exact:true}).count()) await clic(page,'Seguir',{w:1500});
const plan=[[[70,8],[70,8],[70,8]],[[26,10],[26,10],[26,10]],[[42.5,8],[42.5,8],[42.5,7]],[[10,15],[10,15],[10,13]],[[27.5,12],[27.5,11],[27.5,10]]];
for(let i=0;i<plan.length;i++){ await hacerEjercicio(page,plan[i]); await clic(page,i<plan.length-1?/Guardar y seguir/:/Terminar y guardar ejercicio/,{w:1500}); }
let t=await texto(page); console.log(t.slice(t.indexOf('Rutina terminada')).replace(/\n+/g,' | ').slice(0,300));
await clic(page,'Cerrar');
await page.getByLabel('Ver progreso de Press de banca plano con barra').click(); await page.waitForTimeout(1500);
t=await texto(page); console.log(t.slice(t.lastIndexOf('Progreso\n')).replace(/\n+/g,' | ').slice(0,1500));
await page.getByRole('heading',{name:'Mi próxima sesión'}).scrollIntoViewIfNeeded();
await page.screenshot({path:SHOTS+'/08-sube-peso-banca.png'});
const L=await ls(page); console.log(L['@fitness_tracker_progresion_pendiente_v1']);
console.log(errs);
await context.close();
