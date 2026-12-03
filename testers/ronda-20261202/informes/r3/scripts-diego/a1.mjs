import {texto,botones,cola} from './lib.mjs';
export default async (page)=>{ await page.getByText('Empezar',{exact:false}).last().click(); await page.waitForTimeout(1200);
 console.log(await cola(page,'Bienvenida')); console.log(await botones(page,30)); 
 const inputs=await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>i.getAttribute('aria-label')+' | '+i.placeholder)); console.log(inputs);
 await page.screenshot({path:'../Diego-r3-capturas/02-onboarding.png'});}
