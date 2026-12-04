const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,10);
 await page.getByRole('tab',{name:/Nutrición/}).click(); await page.waitForTimeout(800);
 await shot(page,'13-nutri-1');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(0,1500));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button]')].map(e=>(e.getAttribute('aria-label')||e.innerText||'').slice(0,30)).filter(Boolean).join(' | ')));
 await context.close();
})();
