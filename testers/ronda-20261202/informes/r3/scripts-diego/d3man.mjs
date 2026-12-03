import {peso,irNutri,plato,T,ls} from './lib.mjs';
export default async (page)=>{ let t=await T(page); console.log('INICIO:', t.slice(0,420).replace(/\n+/g,' '));
 await peso(page,'84,9');
 t=await T(page); console.log('TRAS PESO:', t.slice(-160).replace(/\n+/g,' '));
 await irNutri(page);
 await plato(page,'avena','Avena con leche'); await plato(page,'','Plátano');
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(500);
 const L=await ls(page); console.log(L['@fitness_tracker_meta_nutricion_v1'], L['@fitness_tracker_perfil_v1'].match(/pesoKgActual[^,]+/)[0]);
 t=await T(page); console.log(t.slice(t.indexOf('Calorías'), t.indexOf('Calorías')+60).replace(/\n+/g,' '));
}
