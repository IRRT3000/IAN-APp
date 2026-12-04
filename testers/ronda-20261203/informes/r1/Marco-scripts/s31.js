const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,22,30);
 await page.getByText('Anotar',{exact:true}).first().click(); await page.waitForTimeout(900);
 await shot(page,'31-animo');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-1100));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button],input,textarea')].map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').slice(0,60)).filter(Boolean).slice(-25).join(' | ')));
 await context.close();
})();
