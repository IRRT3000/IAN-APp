import {abrirEj} from './serie.mjs';
export default async (page,L)=>{
  await abrirEj(page,L,'plancha','Plancha isométrica abdominal');
  await page.getByText(/Agregar serie/).last().click(); await page.waitForTimeout(400); await L.setVal(page,'Segundos de la serie 3','30'); await page.getByText('3',{exact:true}).last().click(); await page.waitForTimeout(150);
  const s=await L.ls(page); console.log('LS a los 150ms:',s['@fitness_tracker_sesion_activa_draft_v1'].slice(150,420));
};
