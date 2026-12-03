import {irNutri,plato,comidaManual,T,ls} from './lib.mjs';
export default async (page)=>{ await irNutri(page);
 await comidaManual(page,'Pechuga con arroz y verduras','Cena',[520,45,55,10]);
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(400);
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(400);
 await page.getByText('+ 250 ml',{exact:true}).first().click(); await page.waitForTimeout(800);
 let t=await T(page); console.log(t.slice(t.indexOf('Calorías'), t.indexOf('Calorías')+400).replace(/\n+/g,' '));
 const L=await ls(page); console.log(L['@fitness_tracker_agua_v1']); const c=JSON.parse(L['@fitness_tracker_comidas_v1']); console.log(c.length, c.reduce((a,b)=>a+b.calorias,0), c.reduce((a,b)=>a+b.proteinas,0));
 await page.getByText('Inicio',{exact:true}).last().click(); await page.waitForTimeout(1000);
 t=await T(page); console.log(t.slice(0,400).replace(/\n+/g,' '));
 await page.screenshot({path:'../Diego-r3-capturas/tmp-d1noche.png'});
}
