import {T} from './lib.mjs';
export default async (page)=>{ await page.getByLabel('Abrir configuración').click(); await page.waitForTimeout(1200);
 let t=await T(page); let i=t.lastIndexOf('Configuración'); console.log(t.slice(i,i+3000).replace(/\n+/g,' | '));
}
