const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(2,7,50);
 await page.getByLabel('Abrir configuración').first().click(); await page.waitForTimeout(900);
 await page.getByText('Más opciones').click(); await page.waitForTimeout(600);
 await page.mouse.move(200,500); await page.mouse.wheel(0,2500); await page.waitForTimeout(600);
 await shot(page,'37-mas-opciones');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-1200));
 await context.close();
})();
