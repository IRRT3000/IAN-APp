const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,18,30);
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(900);
 await page.getByText('Empezar ejercicio').click(); await page.waitForTimeout(1000);
 await page.getByLabel(/Buscar ejercicio/).click(); await page.keyboard.type('sentadilla libre',{delay:40}); await page.waitForTimeout(500);
 await shot(page,'19-busca');
 await page.getByLabel(/Elegir Sentadilla libre con barra/).click(); await page.waitForTimeout(1200);
 await shot(page,'19-elegido');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-1200));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button],input')].map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').slice(0,50)).filter(Boolean).join(' | ')));
 await context.close();
})();
