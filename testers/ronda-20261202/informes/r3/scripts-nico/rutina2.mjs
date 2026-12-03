import {seg,series} from './serie.mjs';
export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500});
  await series(page,L,[[62.5,10],[62.5,10],[62.5,10]],{descanso:100000});
  await page.getByText('Guardar y seguir',{exact:true}).last().click(); await page.waitForTimeout(1500);
  await seg(page,L,'En curso',300);
  await L.setVal(page,'Peso en kilogramos, serie 1','40'); await L.setVal(page,'Repeticiones, serie 1','12'); await page.getByText('1',{exact:true}).last().click(); await page.waitForTimeout(300);
  // cierro la app sin más
};
