const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(3,8,0);
 await page.waitForTimeout(800);
 await shot(page,'42-d3-inicio');
 await page.getByText('Consejo del día con IA').click(); await page.waitForTimeout(1500);
 await shot(page,'42-consejo');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-500));
 await context.close();
})();
