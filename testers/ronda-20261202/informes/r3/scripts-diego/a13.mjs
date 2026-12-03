import {irEntrenos,T} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 await page.getByText('Ver progreso').first().click(); await page.waitForTimeout(1500);
 await page.getByText('Usar en mi próxima sesión').last().click(); await page.waitForTimeout(1200);
 let t=await T(page); let i=t.lastIndexOf('Mi próxima sesión'); console.log(t.slice(i, i+500)); console.log('---cola---\n'+t.slice(-400));
 await page.screenshot({path:'../Diego-r3-capturas/tmp-usar.png'});
 console.log(await page.evaluate(()=>Object.keys(localStorage).filter(k=>/sugeren|proxim|plan|precarg/i.test(k)).map(k=>k+' '+localStorage.getItem(k).slice(0,600)).join('\n')));
}
