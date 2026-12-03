import {irEntrenos,T} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 await page.getByLabel('Semana anterior').click(); await page.waitForTimeout(800);
 await page.getByText('3',{exact:true}).first().click(); await page.waitForTimeout(800);
 let t=await T(page); let i=t.indexOf('Entrenos'); console.log(t.slice(i, i+700));
 await page.screenshot({path:'../Diego-r3-capturas/tmp-pasado.png'});
}
