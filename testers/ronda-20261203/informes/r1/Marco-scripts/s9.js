const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 const b=page.getByText('Entrar a IXN'); if(await b.count()) await b.click();
 await page.waitForTimeout(1000);
 await shot(page,'09-inicio-1');
 // scroll container
 const sc=await page.evaluate(()=>{const els=[...document.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+50&&getComputedStyle(e).overflowY!='visible');return els.map(e=>e.className.slice(0,30)+':'+e.scrollHeight+'/'+e.clientHeight)});
 console.log(sc);
 await page.mouse.move(200,500);
 await page.mouse.wheel(0,700); await page.waitForTimeout(500); await shot(page,'09-inicio-2');
 await page.mouse.wheel(0,700); await page.waitForTimeout(500); await shot(page,'09-inicio-3');
 await page.mouse.wheel(0,700); await page.waitForTimeout(500); await shot(page,'09-inicio-4');
 await context.close();
})();
