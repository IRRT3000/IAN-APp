import {seg,abrirEj} from './serie.mjs';
const v=async page=>console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>i.getAttribute('aria-label')+'|'+i.value)));
export default async (page,L)=>{
  await abrirEj(page,L,'plancha','Plancha isométrica abdominal');
  for(const s of ['1:30','0','99999']){ await L.setVal(page,'Segundos de la serie 1',s); await v(page); await page.getByText('1',{exact:true}).last().click(); await page.waitForTimeout(500); await seg(page,L,'Plancha isométrica abdominal',160); }
  await L.setVal(page,'Segundos de la serie 1','45'); await page.getByText('1',{exact:true}).last().click(); await page.waitForTimeout(500); await page.clock.fastForward(60000);
  await page.getByText(/Agregar serie/).last().click(); await page.waitForTimeout(400); await L.setVal(page,'Segundos de la serie 2','60'); await page.getByText('2',{exact:true}).last().click(); await page.waitForTimeout(500);
  await L.clic(page,'Añadir nota'); console.log(await L.botones(page,8)); await v(page);
};
