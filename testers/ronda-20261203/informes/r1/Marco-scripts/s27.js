const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,19,10);
 await page.getByRole('tab',{name:/Estudio/}).click(); await page.waitForTimeout(1000);
 await shot(page,'27-estudio-1');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(0,1200));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button],input')].map(e=>(e.getAttribute('aria-label')||e.innerText||'').slice(0,60)).filter(Boolean).join(' | ')));
 await context.close();
})();
