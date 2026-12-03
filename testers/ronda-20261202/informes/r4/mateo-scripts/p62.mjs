export default async (page,L)=>{
 await L.abrirEjercicio(page,'Fondos','Fondos en paralelas para pecho');
 let t=await L.texto(page); console.log(t.slice(t.indexOf('La última vez'), t.indexOf('La última vez')+250));
 await L.series(page,[11,10,9],{descanso:90000});
 await page.getByText(/Terminar y guardar ejercicio/).last().click(); await page.waitForTimeout(2000);
 await page.getByText('Empezar ejercicio').last().click(); await page.waitForTimeout(1500);
 const f=page.getByPlaceholder('Buscar por ejercicio o implemento...'); await f.click(); await f.fill('Plancha'); await page.waitForTimeout(800);
 await page.getByText('Plancha isométrica abdominal',{exact:true}).last().click(); await page.waitForTimeout(2000);
 t=await L.texto(page); console.log('PLANCHA:', t.slice(t.indexOf('La última vez'), t.indexOf('La última vez')+250));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.getAttribute('aria-label')+'='+e.value+'|'+e.placeholder)));
 await L.shot(page,'tmp-plancha-objetivo');
}
