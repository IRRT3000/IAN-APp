const {open,shot,dump}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await page.waitForTimeout(3000);
 await shot(page,'01-a');
 await page.clock.runFor(3000);
 await page.waitForTimeout(1000);
 await shot(page,'01-b');
 await context.close();
})();
