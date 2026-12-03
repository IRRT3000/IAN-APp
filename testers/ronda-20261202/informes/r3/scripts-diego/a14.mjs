import {T} from './lib.mjs';
export default async (page)=>{ let t=await T(page); let i=t.indexOf('Resumen del día'); console.log(t.slice(i,i+700));
 await page.getByText('Tu semana pasada').scrollIntoViewIfNeeded(); await page.mouse.wheel(0,200); await page.waitForTimeout(500);
 await page.screenshot({path:'../Diego-r3-capturas/06-semana-pasada.png'}); }
