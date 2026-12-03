import {peso,irNutri,plato,T} from './lib.mjs';
export default async (page)=>{ let t=await T(page); let i=t.indexOf('Resumen del día'); console.log('TARJETA:', t.slice(i-200,i+200).replace(/\n+/g,' '));
 await peso(page,'84,3');
 await irNutri(page); await plato(page,'huevos','Huevos revueltos'); await plato(page,'café','Café con leche');
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(500);
 await page.getByText('Físico',{exact:true}).last().click(); await page.waitForTimeout(1200);
 t=await T(page); i=t.indexOf('Físico'); console.log('FISICO:', t.slice(i,i+1500).replace(/\n+/g,' '));
 await page.screenshot({path:'../Diego-r3-capturas/tmp-fisico.png'});
}
