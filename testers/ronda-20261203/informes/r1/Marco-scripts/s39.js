const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(2,7,58);
 await page.getByText('Registrar',{exact:true}).last().click(); await page.waitForTimeout(700);
 await page.getByText('Anota tu peso de hoy').click(); await page.waitForTimeout(800);
 const w=page.getByLabel('Peso en kilogramos'); await w.click(); await page.waitForTimeout(600);
 console.log('antes',await w.inputValue());
 await page.keyboard.type('84,1',{delay:60});
 console.log('tras tipear sin ctrl+A (tras espera 600ms):',await w.inputValue());
 await page.getByText('Guardar',{exact:true}).click(); await page.waitForTimeout(1200);
 await shot(page,'39-peso-guardado');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(0,500));
 await context.close();
})();
