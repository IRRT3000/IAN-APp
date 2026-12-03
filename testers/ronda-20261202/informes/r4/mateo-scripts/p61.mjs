export default async (page,L)=>{
 await L.abrirEjercicio(page,'Dominadas','Dominadas pronadas');
 await page.getByText('Usar objetivo').last().click(); await page.waitForTimeout(800);
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.getAttribute('aria-label')+'='+e.value)));
 // hago 7, 6 y solo 4 en la última
 for(const n of [1,2,3]){ if(n===3) await L.setVal(page,'Repeticiones, serie 3',4); await page.getByText(String(n),{exact:true}).last().click(); await page.waitForTimeout(400); await page.clock.fastForward(120000); await page.waitForTimeout(300);} 
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.getAttribute('aria-label')+'='+e.value)));
 let t=await L.texto(page); console.log(t.slice(t.indexOf('En curso'), t.indexOf('En curso')+700));
 await page.getByText(/Terminar y guardar ejercicio/).last().click(); await page.waitForTimeout(2000);
 t=await L.texto(page); console.log(t.slice(t.indexOf('Hoy ·'), t.indexOf('Hoy ·')+300));
}
