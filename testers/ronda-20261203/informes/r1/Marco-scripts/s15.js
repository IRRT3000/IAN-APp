const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,10);
 await page.getByRole('tab',{name:/Nutrición/}).click(); await page.waitForTimeout(800);
 await page.getByText('Anotar comida',{exact:true}).last().click(); await page.waitForTimeout(700);
 await page.getByText('Manual',{exact:true}).click(); await page.waitForTimeout(900);
 await shot(page,'15-manual');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-1200));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>(e.getAttribute('aria-label')||'')+'/'+e.placeholder).join(' | ')));
 await context.close();
})();
