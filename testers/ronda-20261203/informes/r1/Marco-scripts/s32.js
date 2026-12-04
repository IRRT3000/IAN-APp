const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,22,30);
 await page.getByText('Anotar',{exact:true}).first().click(); await page.waitForTimeout(900);
 await page.getByText('Bien',{exact:true}).click(); await page.waitForTimeout(600);
 await shot(page,'32-animo-4');
 const plus=page.getByRole('button',{name:/Más|\+/}).last();
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button]')].map(e=>(e.getAttribute('aria-label')||e.innerText||'').slice(0,40)).filter(Boolean).filter(x=>/hora|sue|dorm|\+|−|Más|Menos/i.test(x)).join(' | ')));
 await context.close();
})();
