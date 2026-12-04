const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,18,45);
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(1200);
 await page.getByText('Terminar y guardar ejercicio').click(); await page.waitForTimeout(1500);
 await shot(page,'25-terminado');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(0,1200));
 await context.close();
})();
