const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,18,40);
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(1200);
 await page.getByLabel('Más opciones de la serie 2').click(); await page.waitForTimeout(700);
 await shot(page,'24-opciones-serie');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-500));
 await page.keyboard.press('Escape'); await page.waitForTimeout(500);
 await page.mouse.click(38,360); await page.waitForTimeout(800);
 await shot(page,'24-serie2-hecha');
 await page.getByLabel(/calculadora/).click(); await page.waitForTimeout(700);
 await shot(page,'24-calculadora');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-600));
 await context.close();
})();
