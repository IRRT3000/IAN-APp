import {irEntrenos,T} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 await page.getByText('Empezar ejercicio').last().click(); await page.waitForTimeout(900);
 let t=await T(page); let i=t.lastIndexOf('Catálogo de Ejercicios'); console.log('CATALOGO TOP:', t.slice(i,i+300).replace(/\n+/g,' '));
 await page.getByText('Press de banca plano con barra',{exact:true}).last().click(); await page.waitForTimeout(1200);
 t=await T(page); i=t.lastIndexOf('En curso'); console.log(t.slice(i,i+900));
 console.log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input')].map(x=>[x.getAttribute('aria-label'),x.value,x.placeholder]))));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].map(b=>(b.getAttribute('aria-label')||b.innerText||'').replace(/\n/g,' ')).filter(Boolean).slice(-14)));
 await page.screenshot({path:'../Diego-r3-capturas/10-precarga-sugerencia.png'});
}
