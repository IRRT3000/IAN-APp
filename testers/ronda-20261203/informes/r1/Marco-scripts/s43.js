const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(3,8,0);
 await page.waitForTimeout(800);
 await page.getByText('Terminar mis metas').click(); await page.waitForTimeout(1000);
 await shot(page,'43-metas');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-700));
 await context.close();
})();
