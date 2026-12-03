import {irNutri,plato,comidaManual,T} from './lib.mjs';
export default async (page)=>{ await irNutri(page);
 await plato(page,'pechuga','Pechuga de pollo a la plancha',{momento:'Comida'});
 await plato(page,'ensalada','Ensalada mixta',{momento:'Comida'});
 await comidaManual(page,'Batido de proteína','Snack',[160,30,5,2]);
 await plato(page,'tacos','Tacos al pastor',{momento:'Cena'});
 for(let k=0;k<4;k++){ await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(300);}
 let t=await T(page); console.log(t.slice(t.indexOf('Calorías'), t.indexOf('Calorías')+420).replace(/\n+/g,' '));
 await page.getByText('Inicio',{exact:true}).last().click(); await page.waitForTimeout(900);
 await page.getByLabel('Ánimo: 4 de 5, Bien').click(); await page.waitForTimeout(300);
 await page.getByLabel('Dormir media hora más').click(); await page.waitForTimeout(1500);
 t=await T(page); console.log(t.slice(0,700).replace(/\n+/g,' '));
 let i=t.indexOf('Resumen del día'); console.log('TARJ:', t.slice(i,i+400).replace(/\n+/g,' '));
}
