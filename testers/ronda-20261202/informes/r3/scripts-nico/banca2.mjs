import {seg,series,abrirEj} from './serie.mjs';
export default async (page,L)=>{
  await abrirEj(page,L,'banca','Press de banca plano con barra');
  await series(page,L,[[60,10],[60,9],[60,8]]);
  await seg(page,L,'En curso',700);
  await page.getByText('Terminar y guardar ejercicio',{exact:true}).last().dblclick(); await page.waitForTimeout(2000);
  await seg(page,L,'Ejercicios\n',900);
  const s=await L.ls(page); for(const k in s) if(/entren|sesion|ejerc/i.test(k)) console.log(k,s[k].slice(0,900));
  await L.shot(page,'tmp');
};
