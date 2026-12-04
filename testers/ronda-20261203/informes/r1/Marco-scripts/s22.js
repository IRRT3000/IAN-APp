const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,18,32);
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(1200);
 const w=page.getByLabel('Peso en kilogramos, serie 1');
 await w.click(); await page.keyboard.press('Control+A'); await page.keyboard.type('140',{delay:80});
 console.log('peso',await w.inputValue());
 await page.mouse.click(38,300); await page.waitForTimeout(1500);
 await shot(page,'22-serie1-hecha');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-700));
 await page.getByText('Agregar serie').click(); await page.waitForTimeout(800);
 await shot(page,'22-serie2');
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button],input')].map(e=>(e.getAttribute('aria-label')||e.innerText||'').slice(0,60)).filter(Boolean).slice(-22).join(' | ')));
 await context.close();
})();
