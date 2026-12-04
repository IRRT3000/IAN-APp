const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,18,30);
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(900);
 await shot(page,'17-entrenos-1');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(0,1500));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button],input')].map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').slice(0,50)).filter(Boolean).join(' | ')));
 await page.mouse.move(200,500); await page.mouse.wheel(0,700); await page.waitForTimeout(500);
 await shot(page,'17-entrenos-2');
 await context.close();
})();
