import {seg} from './serie.mjs';
export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500});
  await page.getByText('2',{exact:true}).last().click(); await page.waitForTimeout(300);
  await L.setVal(page,'Peso en kilogramos, serie 3','40'); await page.getByText('3',{exact:true}).last().click(); await page.waitForTimeout(300);
  await page.getByText('Guardar y seguir',{exact:true}).last().click(); await page.waitForTimeout(1500);
  await seg(page,L,'En curso',200);
  await page.getByText('Saltar ejercicio',{exact:true}).last().dblclick(); await page.waitForTimeout(1500);
  await seg(page,L,'En curso',200); await seg(page,L,'Saltar ejercicio',10);
  const t=await L.texto(page); console.log(t.slice(-500).replace(/\n+/g,' '));
};
