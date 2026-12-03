import {irEntrenos,T,ls,setVal} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 await page.getByText('Cardio',{exact:true}).first().click(); await page.waitForTimeout(1000);
 await page.getByText('Correr',{exact:true}).last().click(); await page.waitForTimeout(400);
 await setVal(page,'Minutos, obligatorio',38); await setVal(page,'Distancia en kilómetros, opcional','6,5');
 await page.waitForTimeout(400); let t=await T(page); let i=t.lastIndexOf('Registrar cardio'); console.log(t.slice(i,i+600).replace(/\n+/g,' '));
 await page.screenshot({path:'../Diego-r3-capturas/07-cardio-correr.png'});
 await page.getByText('Guardar',{exact:true}).last().click(); await page.waitForTimeout(1200);
 t=await T(page); i=t.indexOf('Ejercicios'); console.log(t.slice(i,i+800).replace(/\n+/g,' '));
 const L=await ls(page); for(const k in L) if(/cardio|entren|actividad/i.test(k)) console.log(k, L[k].slice(-500));
 await page.getByText('Inicio',{exact:true}).last().click(); await page.waitForTimeout(1000);
 t=await T(page); console.log(t.slice(0,500).replace(/\n+/g,' '));
}
