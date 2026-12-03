import {irEntrenos,T,setVal} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 await page.getByText('Empezar ejercicio').last().click(); await page.waitForTimeout(900);
 await page.getByText('Press de banca plano con barra',{exact:true}).last().click(); await page.waitForTimeout(1200);
 for(const n of [1,2]){ await page.getByText(String(n),{exact:true}).last().click(); await page.waitForTimeout(500); }
 let t=await T(page); let i=t.lastIndexOf('En curso'); console.log(t.slice(i,i+400).replace(/\n+/g,' '));
 await page.waitForTimeout(2000);
 console.log(await page.evaluate(()=>Object.keys(localStorage).filter(k=>/activa|curso|borrador|live|sesion/i.test(k)).map(k=>k+' '+localStorage.getItem(k).slice(0,300)).join('\n')||'sin clave de sesion activa'));
}
