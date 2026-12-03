import {seg,abrirEj} from './serie.mjs';
const inp=async page=>console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>i.getAttribute('aria-label').replace('Peso en kilogramos','kg').replace('Repeticiones','reps')+'|'+i.value+'|ph='+i.placeholder)));
export default async (page,L)=>{
  await abrirEj(page,L,'banca','Press de banca plano con barra');
  await L.setVal(page,'Peso en kilogramos, serie 1','65');
  await page.getByText('Usar lo de la última vez',{exact:true}).last().dblclick(); await page.waitForTimeout(1000);
  await seg(page,L,'En curso',600); await inp(page);
};
