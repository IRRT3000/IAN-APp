import {irEntrenos,T} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 await page.getByText('Ver progreso').first().click(); await page.waitForTimeout(1500);
 let t=await T(page); let i=t.lastIndexOf('Estudio'); console.log(t.slice(i, i+2500));
 await page.screenshot({path:'../Diego-r3-capturas/tmp-prog1.png'});
}
