import {seg,abrirEj} from './serie.mjs';
const inp=async page=>console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>i.getAttribute('aria-label').replace('Peso en kilogramos','kg').replace('Repeticiones','reps')+'|'+i.value+'|ph='+i.placeholder)));
export default async (page,L)=>{
  await abrirEj(page,L,'banca','Press de banca plano con barra');
  await seg(page,L,'En curso',900); await inp(page); await L.shot(page,'09-precarga-sugerencia');
  console.log(await L.botones(page,14));
};
