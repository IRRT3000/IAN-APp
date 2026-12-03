import {seg,abrirEj} from './serie.mjs';
export default async (page,L)=>{
  await abrirEj(page,L,'plancha','Plancha isométrica abdominal');
  await page.getByLabel('Segundos de la serie 3',{exact:true}).click(); await page.waitForTimeout(500);
  await seg(page,L,'Plancha isométrica abdominal',400); await L.shot(page,'06-plancha-rep');
  await page.getByText('Terminar y guardar ejercicio',{exact:true}).last().click(); await page.waitForTimeout(2000);
  await seg(page,L,'Hoy ·',700);
  const s=await L.ls(page); console.log(s['@fitness_tracker_entrenamientos_v1'].slice(-500));
};
