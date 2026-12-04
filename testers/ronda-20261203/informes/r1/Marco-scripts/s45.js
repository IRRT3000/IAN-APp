const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(3,21,0);
 await page.waitForTimeout(800);
 await page.getByText('Ver año').click(); await page.waitForTimeout(1000);
 await shot(page,'45-ver-ano');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-500));
 await page.keyboard.press('Escape'); await page.waitForTimeout(400);
 await context.close();
 const c2=await open(3,21,5); const p=c2.page;
 await p.getByRole('tab',{name:/Nutrición/}).click(); await p.waitForTimeout(800);
 await p.getByLabel(/Buscar plato/).click(); await p.waitForTimeout(900);
 await shot(p,'45-buscar-plato');
 console.log((await p.innerText('body')).replace(/\n+/g,' / ').slice(-700));
 await c2.context.close();
})();
