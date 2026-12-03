import {tail} from './tail.mjs';
const fecha=async(page,L,d,m,y)=>{ await L.setVal(page,'Día de nacimiento',d); await L.setVal(page,'Mes de nacimiento',m); await L.setVal(page,'Año de nacimiento',y); await page.waitForTimeout(500); const t=await L.texto(page); console.log('>>',d,m,y,'::',t.slice(t.lastIndexOf('Fecha elegida')).replace(/\n+/g,' ').slice(0,300)); };
export default async (page,L)=>{
  await L.clic(page,/^(Empezar|Seguir donde lo dejé)$/,{w:1200});
  await fecha(page,L,'31','02','2006');
  await fecha(page,L,'-5','13','1800');
  await fecha(page,L,'1','1','2030');
  await fecha(page,L,'1','1','2026');
  await fecha(page,L,'29','02','2006');
  await fecha(page,L,'08','12','2006');
  await L.clic(page,'Continuar',{w:1000}); await tail(page,L);
};
