import {irNutri,plato,comidaManual,T,ls} from './lib.mjs';
export default async (page)=>{ await irNutri(page);
 await plato(page,'chilaquiles','Chilaquiles verdes',{momento:'Comida'});
 await page.getByText('Buscar plato').last().click(); await page.waitForTimeout(800);
 await page.getByText('Quesadillas de queso (3)',{exact:true}).last().click(); await page.waitForTimeout(800);
 await page.getByText('Añadir',{exact:true}).last().click(); await page.waitForTimeout(900);
 for(let k=0;k<3;k++){ await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(300);}
 let t=await T(page); console.log(t.slice(t.indexOf('Calorías'), t.indexOf('Calorías')+330).replace(/\n+/g,' '));
 const L=await ls(page); const c=JSON.parse(L['@fitness_tracker_comidas_v1']).filter(x=>x.fecha==='2026-12-11'); console.log('LS hoy', c.length, c.reduce((a,b)=>a+b.calorias,0), L['@fitness_tracker_agua_v1']);
 await page.getByText('Inicio',{exact:true}).last().click(); await page.waitForTimeout(1000);
 t=await T(page); console.log(t.slice(0,520).replace(/\n+/g,' '));
 await page.screenshot({path:'../Diego-r3-capturas/14-inicio-viernes.png'});
}
