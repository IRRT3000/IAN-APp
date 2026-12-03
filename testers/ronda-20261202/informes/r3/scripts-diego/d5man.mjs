import {peso,irNutri,plato,T} from './lib.mjs';
export default async (page,context)=>{
 await peso(page,'84,1');
 let t=await T(page); console.log('toast:', (t.match(/Tu meta se ajustó[^\n]*/)||['(sin aviso)'])[0]);
 await context.setOffline(true); await page.waitForTimeout(500);
 await page.getByText('Inicio',{exact:true}).last().click(); await page.waitForTimeout(800);
 await page.getByLabel('Ánimo: 4 de 5, Bien').click(); await page.waitForTimeout(300);
 await page.getByLabel('Dormir media hora más').click(); await page.waitForTimeout(300);
 await page.getByLabel('Dormir media hora menos').click(); await page.waitForTimeout(1800);
 await irNutri(page); await plato(page,'avena','Avena con leche');
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(500);
 await page.getByText('Inicio',{exact:true}).last().click(); await page.waitForTimeout(1200);
 t=await T(page); let i=t.indexOf('Entrenaste'); console.log(t.slice(i,i+500).replace(/\n+/g,' '));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].map(b=>(b.getAttribute('aria-label')||'')).filter(s=>/onsejo|semana/.test(s))));
 const c=page.getByText('Consejo del día',{exact:true}); if(await c.count()){ await c.scrollIntoViewIfNeeded(); await page.mouse.wheel(0,150); await page.waitForTimeout(400);}
 await page.screenshot({path:'../Diego-r3-capturas/12-sin-conexion.png'});
 console.log(await page.evaluate(()=>localStorage.getItem('@fitness_tracker_checkin_v1').slice(-60)));
}
