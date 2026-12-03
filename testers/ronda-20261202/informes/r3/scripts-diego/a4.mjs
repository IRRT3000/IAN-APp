import {texto} from './lib.mjs';
export default async (page)=>{ const b=page.getByLabel('Dormir media hora más'); await b.click(); await page.waitForTimeout(500);
 let t=await texto(page); console.log('tras 1:', t.slice(t.indexOf('Dormiste'), t.indexOf('Dormiste')+30).replace(/\n/g,' '));
 await page.getByLabel('Dormir media hora menos').click(); await page.waitForTimeout(400);
 t=await texto(page); console.log('tras -1:', t.slice(t.indexOf('Dormiste'), t.indexOf('Dormiste')+30).replace(/\n/g,' '));
 await page.waitForTimeout(2500);
 console.log(await page.evaluate(()=>localStorage.getItem('@fitness_tracker_checkin_v1')));
 await page.screenshot({path:'../Diego-r3-capturas/08-resumen-dia.png'}); }
