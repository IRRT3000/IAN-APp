import {peso,irNutri,plato,T,ls} from './lib.mjs';
export default async (page)=>{ let t=await T(page); console.log('INICIO:', t.slice(0,300).replace(/\n+/g,' ')); let i=t.indexOf('Resumen del día'); console.log('TARJETA:', t.slice(i,i+300).replace(/\n+/g,' '));
 await peso(page,'84,4');
 t=await T(page); console.log('TRAS PESO:', t.slice(-500).replace(/\n+/g,' '));
 await irNutri(page);
 await plato(page,'huevos','Huevos revueltos');
 await plato(page,'','Café con leche');
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(500);
 const L=await ls(page); console.log(JSON.parse(L['@fitness_tracker_cambios_fisicos_v1']).map(e=>e.fecha+' '+e.pesoKg+' '+e.momentoDia).join(' | '));
 console.log(L['@fitness_tracker_perfil_v1'].match(/pesoKgActual[^,]+/)[0]);
}
