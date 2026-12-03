import {irEntrenos,T,setVal} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 await page.getByText('Cardio',{exact:true}).first().click(); await page.waitForTimeout(900);
 await page.getByText('Correr',{exact:true}).last().click(); await page.waitForTimeout(300);
 await setVal(page,'Minutos, obligatorio',42); await setVal(page,'Distancia en kilómetros, opcional','7,2');
 await page.getByText('Guardar',{exact:true}).last().click(); await page.waitForTimeout(1200);
 let t=await T(page); let i=t.indexOf('Ejercicios'); console.log(t.slice(i,i+330).replace(/\n+/g,' '));
 // ¿precarga obsoleta?
 await page.getByText('Empezar ejercicio').last().click(); await page.waitForTimeout(900);
 await page.getByText('Press de banca plano con barra',{exact:true}).first().click(); await page.waitForTimeout(1200);
 t=await T(page); i=t.lastIndexOf('En curso'); console.log('PRECARGA:', t.slice(i,i+250).replace(/\n+/g,' '));
 console.log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input')].map(x=>x.value))));
 await page.screenshot({path:'../Diego-r3-capturas/tmp-precarga2.png'});
 await page.getByLabel('Descartar sesión activa').click(); await page.waitForTimeout(800);
 t=await T(page); console.log('DESCARTAR:', t.slice(-300).replace(/\n+/g,' '));
 const conf=page.getByText(/^Descartar$/).last(); if(await conf.count()){ await conf.click(); await page.waitForTimeout(800);} 
 t=await T(page); console.log('en curso tras descartar:', t.includes('En curso'));
}
