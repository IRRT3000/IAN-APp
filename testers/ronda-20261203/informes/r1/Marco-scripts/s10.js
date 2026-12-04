const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,5);
 await page.getByText('Registrar',{exact:true}).last().click();
 await page.waitForTimeout(800);
 await shot(page,'10-registrar');
 console.log((await page.innerText('body')).slice(-900).replace(/\n+/g,' / '));
 await page.keyboard.press('Escape'); await page.waitForTimeout(500);
 await shot(page,'10-registrar-tras-esc');
 // gear
 await page.getByRole('button',{name:/Ajustes|Configuraci/i}).first().click().catch(async e=>{console.log('gear fail');});
 await page.waitForTimeout(800);
 await shot(page,'10-ajustes');
 console.log((await page.innerText('body')).slice(-1800).replace(/\n+/g,' / '));
 await context.close();
})();
