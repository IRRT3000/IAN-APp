import {irEntrenos,T} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 await page.getByLabel('Semana anterior').click(); await page.waitForTimeout(800);
 await page.getByText('3',{exact:true}).first().click(); await page.waitForTimeout(800);
 await page.getByText('Añadir ejercicio',{exact:true}).first().click(); await page.waitForTimeout(900);
 await page.getByText('Press de banca plano con barra',{exact:true}).last().click(); await page.waitForTimeout(1200);
 let t=await T(page); let i=t.lastIndexOf('Press de banca plano'); console.log(t.slice(i-100, i+900));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input,[role=button],button')].map(b=>(b.getAttribute('aria-label')||b.innerText||'').replace(/\n/g,' ')).filter(Boolean).slice(-14)));
}
