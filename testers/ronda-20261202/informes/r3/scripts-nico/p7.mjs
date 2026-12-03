import {tail} from './tail.mjs';
export default async (page,L)=>{
  await L.clic(page,/^(Empezar|Seguir donde lo dejé)$/,{w:1200});
  await L.clic(page,'Perder grasa y ganar músculo',{w:300});
  await page.getByText('Guardar perfil',{exact:true}).last().dblclick(); await page.waitForTimeout(2000);
  const t=await L.texto(page); console.log(t.slice(-2500));
  await L.shot(page,'01-tras-perfil');
  const s=await L.ls(page); for(const k in s) console.log(k, s[k].slice(0,400));
};
