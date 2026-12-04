const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,5);
 await page.getByRole('tab',{name:/Físico/}).click(); await page.waitForTimeout(800);
 await shot(page,'12-fisico-1');
 await page.mouse.move(200,500); await page.mouse.wheel(0,600); await page.waitForTimeout(500);
 await shot(page,'12-fisico-2');
 await page.mouse.wheel(0,900); await page.waitForTimeout(500);
 await shot(page,'12-fisico-3');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(0,1200));
 await context.close();
})();
