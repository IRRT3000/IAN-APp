import {irNutri,T} from './lib.mjs';
export default async (page)=>{ await irNutri(page);
 await page.getByText('Quesadillas de queso (3)',{exact:true}).last().click(); await page.waitForTimeout(900);
 await page.getByLabel('Guardar en Mis comidas, para añadirla otro día en dos toques').click(); await page.waitForTimeout(1000);
 let t=await T(page); console.log(t.slice(-400).replace(/\n+/g,' '));
 await page.getByText('Cancelar',{exact:true}).last().click().catch(()=>{}); await page.waitForTimeout(800);
 await page.getByText('Buscar plato').last().click(); await page.waitForTimeout(800);
 t=await T(page); let i=t.lastIndexOf('Buscar plato'); console.log(t.slice(i,i+400).replace(/\n+/g,' '));
 const f=page.getByRole('textbox',{name:'Buscar plato'}).last(); await f.click(); await f.fill('quesad'); await page.waitForTimeout(700);
 t=await T(page); i=t.lastIndexOf('Buscar plato'); console.log('BUSCA quesad:', t.slice(i,i+400).replace(/\n+/g,' '));
 console.log(await page.evaluate(()=>Object.keys(localStorage).join(' ')));
}
