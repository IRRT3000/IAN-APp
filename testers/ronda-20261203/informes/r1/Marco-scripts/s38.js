const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(2,7,55);
 await page.getByText('Registrar',{exact:true}).last().click(); await page.waitForTimeout(700);
 await page.getByText('500 ml',{exact:true}).click(); await page.waitForTimeout(700);
 await shot(page,'38-agua-sheet');
 await page.getByText('Anota tu peso de hoy').click(); await page.waitForTimeout(800);
 const w=page.getByLabel('Peso en kilogramos'); await w.click(); await page.keyboard.press('Control+A'); await page.keyboard.type('84,1',{delay:60});
 await page.getByText('Guardar',{exact:true}).click(); await page.waitForTimeout(1200);
 await shot(page,'38-peso-guardado');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(0,700));
 await context.close();
})();
