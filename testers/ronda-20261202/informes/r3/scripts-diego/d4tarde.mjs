import {irEntrenos,T,hacerEjercicio,ejercicio} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 console.log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input')].map(x=>x.value))));
 await hacerEjercicio(page,[[70,8],[70,8],[70,8]],{descanso:120000});
 await page.getByText('Terminar y guardar ejercicio').last().click(); await page.waitForTimeout(1200);
 await ejercicio(page,'Dominadas pronadas',[[null,8],[null,7],[null,6]]);
 await ejercicio(page,'Peso muerto rumano',[[70,10],[70,10],[70,10]]);
 let t=await T(page); let i=t.indexOf('Ejercicios'); console.log(t.slice(i,i+900).replace(/\n+/g,' '));
 console.log(await page.evaluate(()=>JSON.parse(localStorage.getItem('@fitness_tracker_entrenamientos_v1')).filter(e=>e.fecha==='2026-12-10').map(e=>e.ejercicio+' '+e.volumenTotal+' '+JSON.stringify(e.seriesDetalle)).join('\n')));
}
