import {seg,abrirEj} from './serie.mjs';
export default async (page,L)=>{
  await abrirEj(page,L,'plancha','Plancha isométrica abdominal');
  await seg(page,L,'En curso',600);
  console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>i.getAttribute('aria-label')+'|'+i.value)));
  console.log(await L.botones(page,15));
};
