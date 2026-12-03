import {irNutri,T} from './lib.mjs';
export default async (page)=>{ await irNutri(page);
 await page.getByText('Buscar plato').last().click(); await page.waitForTimeout(800);
 await page.getByText('Quesadillas de queso (3)',{exact:true}).last().click(); await page.waitForTimeout(900);
 let t=await T(page); let i=t.lastIndexOf('Quesadillas de queso (3)'); console.log('MIS:', t.slice(i-60,i+300).replace(/\n+/g,' '));
 const sel=await page.evaluate(()=>[...document.querySelectorAll('[aria-checked=true],[aria-selected=true]')].map(e=>e.innerText).join(','));console.log('sel',sel);
 await page.getByText('Añadir',{exact:true}).last().click().catch(()=>console.log('sin botón Añadir')); await page.waitForTimeout(900);
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(300);
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(300);
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(600);
 t=await T(page); console.log(t.slice(t.indexOf('Calorías'), t.indexOf('Calorías')+330).replace(/\n+/g,' '));
 i=t.lastIndexOf('Hoy ·'); console.log(t.slice(i,i+800).replace(/\n+/g,' '));
}
