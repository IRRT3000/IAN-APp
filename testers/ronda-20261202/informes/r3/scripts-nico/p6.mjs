import {tail} from './tail.mjs';
export default async (page,L)=>{
  await L.clic(page,/^(Empezar|Seguir donde lo dejé)$/,{w:1200});
  await tail(page,L);
  await L.setVal(page,'Estatura en centímetros','178'); await L.setVal(page,'Peso en kilos','72,4'); await L.setVal(page,'Peso objetivo en kilos, opcional','68');
  await L.clic(page,'Continuar',{w:1000}); await tail(page,L); console.log(await L.botones(page,15));
};
