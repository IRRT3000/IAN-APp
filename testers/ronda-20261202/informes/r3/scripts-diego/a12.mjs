import {irEntrenos,T} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 await page.getByText('Ver progreso').first().click(); await page.waitForTimeout(1500);
 let t=await T(page); let i=t.lastIndexOf('Progreso'); console.log(t.slice(i, i+1800));
 await page.getByText('Mi próxima sesión').last().scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
 await page.screenshot({path:'../Diego-r3-capturas/05-mi-proxima-sesion.png'});
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],button,[role=radio]')].map(b=>(b.getAttribute('aria-label')||b.innerText||'').replace(/\n/g,' ')).filter(Boolean).slice(-12)));
}
