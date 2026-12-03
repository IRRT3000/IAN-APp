import {seg,series} from './serie.mjs';
export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500}); await L.clic(page,'Rutinas',{w:1500});
  await page.getByText('Empezar',{exact:true}).nth(2).click(); await page.waitForTimeout(1500);
  let t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8).slice(0,1200));
  console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>i.getAttribute('aria-label')+'|'+i.value+'|ph='+i.placeholder)));
};
