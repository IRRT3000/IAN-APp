const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(2,18,45);
 await page.getByRole('tab',{name:/Entrenos/}).click(); await page.waitForTimeout(900);
 await page.getByText('Empezar ejercicio').click(); await page.waitForTimeout(1000);
 await page.getByLabel(/Buscar ejercicio/).click(); await page.keyboard.type('press de banca plano con barra',{delay:30}); await page.waitForTimeout(500);
 await page.getByLabel(/Elegir Press de banca plano con barra/).click(); await page.waitForTimeout(1200);
 await shot(page,'40-banca');
 const w=page.getByLabel('Peso en kilogramos, serie 1'); await w.click(); await page.waitForTimeout(500); await page.keyboard.type('100',{delay:60});
 const r=page.getByLabel('Repeticiones, serie 1'); await r.click(); await page.waitForTimeout(500); await page.keyboard.type('5',{delay:60});
 await page.getByLabel('+2,5 kg: sumar a la serie 1').click();
 await shot(page,'40-banca-mas');
 console.log('peso',await w.inputValue());
 await page.mouse.click(38,300); await page.waitForTimeout(800);
 await page.getByLabel('Descartar sesión activa').click(); await page.waitForTimeout(800);
 await shot(page,'40-descartar');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-500));
 await context.close();
})();
