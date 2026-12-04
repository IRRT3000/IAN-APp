const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(2,7,45);
 await page.getByLabel('Abrir configuración').first().click(); await page.waitForTimeout(900);
 for(let i=1;i<=6;i++){ await page.mouse.move(200,500); await page.mouse.wheel(0,750); await page.waitForTimeout(500); await shot(page,'36-ajustes-'+i);}
 await context.close();
})();
