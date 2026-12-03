import {T} from './lib.mjs';
export default async (page)=>{ await page.getByLabel('Abrir configuración').click(); await page.waitForTimeout(1200);
 const sw=await page.evaluate(()=>[...document.querySelectorAll('[role=switch],[role=checkbox],input[type=checkbox]')].map(b=>(b.getAttribute('aria-label')||b.innerText||'')+' = '+(b.getAttribute('aria-checked')??b.checked)));
 console.log(sw);
}
