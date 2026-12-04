const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,18,32);
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(1200);
 await shot(page,'21-entrenos-encurso');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(0,900));
 await context.close();
})();
