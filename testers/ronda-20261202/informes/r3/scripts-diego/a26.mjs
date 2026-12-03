import {T} from './lib.mjs';
export default async (page)=>{ await page.getByLabel('Abrir configuración').click(); await page.waitForTimeout(1200);
 const s=page.locator('[role=switch][aria-label="Estudio"]'); console.log(await s.evaluate(e=>e.outerHTML.slice(0,300)));
 await s.click({timeout:3000}).catch(e=>console.log('fallo', e.message.split('\n').slice(0,4).join(' / '))); await page.waitForTimeout(900);
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-label="Estudio"]')].map(b=>b.getAttribute('role')+' '+b.getAttribute('aria-checked')+' '+(b.checked))));
 console.log(await page.evaluate(()=>localStorage.getItem('@fitness_tracker_preferencias_v1')));
}
