import {T} from './lib.mjs';
export default async (page)=>{ await page.getByLabel('Abrir configuración').click(); await page.waitForTimeout(1200);
 const info=await page.evaluate(()=>[...document.querySelectorAll('[aria-label="Estudio"]')].map(b=>b.getAttribute('role')+' '+b.getAttribute('aria-checked'))); console.log(info);
 const sws=page.locator('[aria-label="Estudio"][aria-checked]');
 const n=await sws.count(); for(let k=n-1;k>=0;k--){ await sws.nth(k).click({timeout:3000}).catch(e=>console.log('fallo click',k)); await page.waitForTimeout(800); }
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-label="Estudio"]')].map(b=>b.getAttribute('role')+' '+b.getAttribute('aria-checked'))));
 await page.screenshot({path:'../Diego-r3-capturas/tmp-ajustes.png'});
}
