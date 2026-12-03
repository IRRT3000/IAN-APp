import {seg,series} from './serie.mjs';
export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500}); await page.getByLabel('Semana anterior').click(); await page.waitForTimeout(800);
  await page.getByText('30',{exact:true}).first().click(); await page.waitForTimeout(900);
  if(!(await page.getByText('En curso',{exact:true}).count())){ await L.clic(page,'Añadir ejercicio',{w:1200}); await L.setVal(page,'Buscar ejercicio o implemento','banca'); await page.waitForTimeout(400); await page.getByText('Press de banca plano con barra',{exact:true}).first().click(); await page.waitForTimeout(1500);} 
  await series(page,L,[[57.5,10],[57.5,10],[57.5,9]],{descanso:0});
  await page.getByText('Terminar y guardar ejercicio',{exact:true}).last().click(); await page.waitForTimeout(2000);
  await seg(page,L,'Ejercicios\n',500);
  const s=await L.ls(page); console.log(s['@fitness_tracker_entrenamientos_v1'].slice(0,400));
};
