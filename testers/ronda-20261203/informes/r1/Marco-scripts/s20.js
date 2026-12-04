const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,18,30);
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(900);
 await page.getByText('Empezar ejercicio').click(); await page.waitForTimeout(1000);
 await page.getByLabel(/Buscar ejercicio/).click(); await page.keyboard.type('sentadilla libre',{delay:40}); await page.waitForTimeout(500);
 await page.getByLabel(/Elegir Sentadilla libre con barra/).click(); await page.waitForTimeout(1200);
 await page.getByLabel('Peso en kilogramos, serie 1').click(); await page.keyboard.type('140',{delay:80});
 await page.getByLabel('Repeticiones, serie 1').click(); await page.keyboard.type('5',{delay:80});
 await shot(page,'20-serie1-llena');
 await page.getByRole('button',{name:/serie 1/i}).first().count();
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button],input')].map(e=>(e.getAttribute('aria-label')||e.innerText||'').slice(0,60)).filter(Boolean).join(' | ')));
 // tap the circle 1
 await page.screenshot({path:'/tmp/x.png'}); await page.mouse.click(38,300); await page.waitForTimeout(1500);
 await shot(page,'20-serie1-hecha');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-900));
 await context.close();
})();
