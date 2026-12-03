import {T} from './lib.mjs';
export default async (page)=>{ await page.getByLabel('Abrir configuración').click(); await page.waitForTimeout(1200);
 await page.locator('[role=radio][aria-label="Entreno"]').click(); await page.waitForTimeout(700);
 await page.locator('[role=switch][aria-label="Estudio"]').click({force:true}); await page.waitForTimeout(900);
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-label="Estudio"],[aria-label="Entreno"]')].map(b=>b.getAttribute('aria-label')+' '+b.getAttribute('role')+' '+b.getAttribute('aria-checked')+' '+(b.checked))));
 console.log(await page.evaluate(()=>localStorage.getItem('@fitness_tracker_preferencias_v1')));
}
