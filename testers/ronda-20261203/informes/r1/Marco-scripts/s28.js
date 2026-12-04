const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,19,10);
 await page.getByRole('tab',{name:/Estudio/}).click(); await page.waitForTimeout(1000);
 await page.getByText('Nueva sesión',{exact:true}).click(); await page.waitForTimeout(1000);
 await shot(page,'28-nueva-sesion');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-900));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button],input,textarea')].map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').slice(0,60)).filter(Boolean).slice(-25).join(' | ')));
 await context.close();
})();
