const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,19,0);
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(1200);
 await page.getByText('Ver 2 series').click(); await page.waitForTimeout(600);
 await shot(page,'26-series');
 await page.getByText('Ver progreso').click(); await page.waitForTimeout(1000);
 await shot(page,'26-progreso');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-800));
 await context.close();
})();
