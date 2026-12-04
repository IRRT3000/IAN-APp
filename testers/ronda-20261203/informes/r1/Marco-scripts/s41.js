const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(2,18,50);
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(1000);
 await page.getByText('Agregar serie').click(); await page.waitForTimeout(500);
 await page.mouse.click(38,360); await page.waitForTimeout(600);
 await page.getByText('Terminar y guardar ejercicio').click(); await page.waitForTimeout(1500);
 await shot(page,'41-banca-guardada');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(300,1100));
 await context.close();
})();
