import {irEntrenos,ejercicio,T} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 await ejercicio(page,'Press de banca plano con barra',[[70,8],[70,8],[70,7]]);
 let t=await T(page); console.log(t.slice(t.lastIndexOf('Hoy ·')-400, t.lastIndexOf('Hoy ·')+800));
 await ejercicio(page,'Remo con barra pronado',[[60,10],[60,10],[60,9]]);
 await ejercicio(page,'Sentadilla libre con barra',[[80,8],[80,8],[80,8]]);
 t=await T(page); console.log(t.slice(t.lastIndexOf('Ejercicios')-10, t.lastIndexOf('Ejercicios')+1500));
 await page.screenshot({path:'../Diego-r3-capturas/tmp-d1.png'});
 console.log(await page.evaluate(()=>Object.keys(localStorage).filter(k=>/entren|ejerc|sesion/i.test(k)).map(k=>k+' '+localStorage.getItem(k).slice(0,1200)).join('\n')));
}
