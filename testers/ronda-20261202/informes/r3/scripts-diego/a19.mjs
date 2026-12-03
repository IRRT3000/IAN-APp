import {irEntrenos,T} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 let t=await T(page); console.log('en curso al abrir:', t.includes('En curso'));
 if(!t.includes('En curso')){ await page.getByText('Empezar ejercicio').last().click(); await page.waitForTimeout(900);
 await page.getByText('Press de banca plano con barra',{exact:true}).last().click(); await page.waitForTimeout(1200);}
 await page.getByText('Usar lo de la última vez').last().click(); await page.waitForTimeout(800);
 t=await T(page); let i=t.lastIndexOf('En curso'); console.log(t.slice(i,i+300).replace(/\n+/g,' '));
 console.log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input')].map(x=>[x.getAttribute('aria-label').replace('Peso en kilogramos','kg').replace('Repeticiones','reps'),x.value]))));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].map(b=>(b.getAttribute('aria-label')||b.innerText||'').replace(/\n/g,' ')).filter(Boolean).slice(-8)));
}
