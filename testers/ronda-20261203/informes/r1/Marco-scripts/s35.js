const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(2,7,40);
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(900);
 await page.getByText('Cardio',{exact:true}).click(); await page.waitForTimeout(900);
 await shot(page,'35-cardio');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-700));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button],input,textarea')].map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').slice(0,60)).filter(Boolean).slice(-18).join(' | ')));
 await context.close();
})();
