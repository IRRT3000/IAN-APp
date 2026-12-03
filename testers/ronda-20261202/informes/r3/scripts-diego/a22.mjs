import {irEntrenos,T} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 console.log('pendiente:', await page.evaluate(()=>localStorage.getItem('@fitness_tracker_progresion_pendiente_v1')));
 await page.getByText('Ver progreso').first().click(); await page.waitForTimeout(1500);
 let t=await T(page); let i=t.lastIndexOf('Mi próxima sesión'); console.log('BANCA:', t.slice(i,i+250).replace(/\n+/g,' '));
 await page.getByText('Mi próxima sesión').last().scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
 await page.screenshot({path:'../Diego-r3-capturas/11-sugerencia-subir.png'});
 await page.goBack().catch(()=>{}); await page.keyboard.press('Escape'); await page.waitForTimeout(800);
 const cerrar=page.getByLabel(/Cerrar|Volver/).last(); if(await cerrar.count()) { await cerrar.click().catch(()=>{}); await page.waitForTimeout(800);}
 await page.getByText('Ver progreso').nth(1).click(); await page.waitForTimeout(1500);
 t=await T(page); i=t.lastIndexOf('Progreso'); console.log('DOMINADAS:', t.slice(i,i+900).replace(/\n+/g,' '));
}
