import {irEntrenos,T,hacerEjercicio} from './lib.mjs';
async function pasado(page,dia,nombre,series){
 await page.getByLabel('Semana anterior').click(); await page.waitForTimeout(800);
 await page.getByText(dia,{exact:true}).first().click(); await page.waitForTimeout(800);
 let t=await T(page); if(t.includes('En curso')) console.log('HAY SESION EN CURSO al entrar');
 if(!(await page.getByLabel('Peso en kilogramos, serie 1').count())){
  await page.getByText('Añadir ejercicio',{exact:true}).first().click(); await page.waitForTimeout(900);
  await page.getByText(nombre,{exact:true}).last().click(); await page.waitForTimeout(1200);
 }
 t=await T(page); console.log('registrando:', (t.match(/Registrando el [^\n]+/)||['?'])[0], '| ejercicio visible:', t.includes(nombre));
 await hacerEjercicio(page,series,{descanso:0});
 await page.getByText('Terminar y guardar ejercicio').last().click(); await page.waitForTimeout(1200);
 await page.getByText('Volver a hoy').first().click().catch(()=>{}); await page.waitForTimeout(800);
}
export default async (page)=>{ await irEntrenos(page);
 let t=await T(page); console.log('en curso al abrir hoy:', t.includes('En curso'));
 await pasado(page,'3','Press de banca plano con barra',[[70,8],[70,7],[70,6]]);
 await pasado(page,'30','Press de banca plano con barra',[[67.5,8],[67.5,8],[67.5,8]]);
 console.log(await page.evaluate(()=>JSON.parse(localStorage.getItem('@fitness_tracker_entrenamientos_v1')).map(e=>e.fecha+' '+e.ejercicio+' '+JSON.stringify(e.seriesDetalle.map(s=>s.peso+'x'+s.repeticiones))).join('\n')));
}
