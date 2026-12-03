import {irEntrenos,irNutri,plato,T,setVal,comidaManual} from './lib.mjs';
export default async (page)=>{ await irNutri(page);
 await comidaManual(page,'Torta de milanesa','Comida',[700,35,75,28]);
 await irEntrenos(page);
 await page.getByText('Cardio',{exact:true}).first().click(); await page.waitForTimeout(900);
 await page.getByText('Bici',{exact:true}).last().click(); await page.waitForTimeout(300);
 await setVal(page,'Minutos, obligatorio',50); await setVal(page,'Distancia en kilómetros, opcional','21,3');
 await page.getByText('Guardar',{exact:true}).last().click(); await page.waitForTimeout(1200);
 let t=await T(page); let i=t.indexOf('Ejercicios'); console.log(t.slice(i,i+500).replace(/\n+/g,' '));
}
