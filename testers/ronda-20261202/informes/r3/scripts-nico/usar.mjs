import {seg} from './serie.mjs';
const inp=async page=>console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>i.getAttribute('aria-label').replace('Peso en kilogramos','kg').replace('Repeticiones','reps')+'|'+i.value+'|ph='+i.placeholder)));
export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500});
  await page.getByText('8',{exact:true}).first().click(); await page.waitForTimeout(1000);
  await page.getByText('Ver progreso',{exact:true}).first().click(); await page.waitForTimeout(1500);
  await page.getByText('Usar en mi próxima sesión',{exact:true}).last().dblclick(); await page.waitForTimeout(2000);
  let t=await L.texto(page); console.log('TRAS USAR:', t.slice(-1500).replace(/\n+/g,' '));
  await inp(page); await L.shot(page,'tmp');
  const s=await L.ls(page); for(const k in s) if(/sugeren|proxim|draft|precarg/i.test(k)) console.log(k,s[k].slice(0,500));
};
