const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,10);
 await page.getByRole('tab',{name:/Nutrición/}).click(); await page.waitForTimeout(800);
 await page.getByText('Anotar comida',{exact:true}).last().click(); await page.waitForTimeout(900);
 await shot(page,'14-anotar');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-1000));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button],input,textarea')].map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').slice(0,40)).filter(Boolean).join(' | ')));
 await context.close();
})();
