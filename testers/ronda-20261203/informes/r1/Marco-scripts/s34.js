const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(2,7,30);
 await page.waitForTimeout(1000);
 await shot(page,'34-d2-inicio');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(0,700));
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(900);
 await page.getByText('Rutinas',{exact:true}).click(); await page.waitForTimeout(900);
 await shot(page,'34-rutinas');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-700));
 await context.close();
})();
