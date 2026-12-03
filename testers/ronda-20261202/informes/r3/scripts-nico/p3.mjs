import {tail} from './tail.mjs';
export default async (page,L)=>{
  await L.clic(page,/^(Empezar|Seguir donde lo dejé)$/,{w:1200}); await tail(page,L);
  await L.clic(page,'Hombre'); await L.clic(page,'Continuar',{w:1000}); await tail(page,L);
};
