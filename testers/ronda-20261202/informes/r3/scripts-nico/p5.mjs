import {tail} from './tail.mjs';
const r=async(page,L,lab)=>{await page.waitForTimeout(300); const t=await L.texto(page); const v=await page.getByLabel(lab).last().inputValue(); console.log('>>',lab,'=',JSON.stringify(v),'::',t.slice(t.lastIndexOf('Estatura\n')).replace(/\n+/g,' ').slice(0,200));};
export default async (page,L)=>{
  await L.clic(page,/^(Empezar|Seguir donde lo dejé)$/,{w:1200});
  for(const v of ['abc','-5','0','999','1e2','17😀5','175.5']){ await L.setVal(page,'Estatura en centímetros',v); await r(page,L,'Estatura en centímetros'); }
  for(const v of ['-70','0','70,5','70.5.5','5000']){ await L.setVal(page,'Peso en kilos',v); await r(page,L,'Peso en kilos'); }
  await L.clic(page,'Continuar',{w:800}); const t=await L.texto(page); console.log('tras continuar con 5000:', t.slice(-400).replace(/\n+/g,' '));
  await L.setVal(page,'Peso en kilos','72,4'); await L.setVal(page,'Peso objetivo en kilos, opcional','68'); await r(page,L,'Peso en kilos');
  await L.clic(page,'Continuar',{w:1000}); await tail(page,L);
};
