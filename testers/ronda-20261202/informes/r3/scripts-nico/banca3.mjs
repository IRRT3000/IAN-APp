import {seg,series,abrirEj} from './serie.mjs';
export default async (page,L)=>{
  const W=JSON.parse(process.env.W);
  await abrirEj(page,L,'banca','Press de banca plano con barra');
  await seg(page,L,'En curso',500);
  console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>i.getAttribute('aria-label')+'|'+i.value+'|ph='+i.placeholder)));
  await series(page,L,W);
  await page.getByText('Terminar y guardar ejercicio',{exact:true}).last().click(); await page.waitForTimeout(2000);
  await seg(page,L,'Hoy ·',400);
};
