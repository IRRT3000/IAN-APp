import {seg,abrirEj} from './serie.mjs';
const v=async page=>console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>i.getAttribute('aria-label')+'|'+i.value)));
export default async (page,L)=>{
  await abrirEj(page,L,'plancha','Plancha isométrica abdominal');
  await L.setVal(page,'Segundos de la serie 1','45'); await page.waitForTimeout(300);
  await page.getByText(/Agregar serie/).last().click(); await page.waitForTimeout(400); await L.setVal(page,'Segundos de la serie 2','60'); await page.getByText('2',{exact:true}).last().click(); await page.waitForTimeout(3000);
  await v(page); const s=await L.ls(page); console.log(s['@fitness_tracker_sesion_activa_draft_v1']);
};
