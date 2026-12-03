import {irNutri,plato,T} from './lib.mjs';
export default async (page)=>{ await irNutri(page);
 await plato(page,'tacos','Tacos de carne asada');
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(500);
 let t=await T(page); console.log(t.slice(t.indexOf('Calorías'), t.indexOf('Calorías')+200).replace(/\n+/g,' '));
}
