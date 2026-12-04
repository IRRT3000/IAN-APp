const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,10);
 await page.getByRole('tab',{name:/Nutrición/}).click(); await page.waitForTimeout(800);
 await page.getByText('Anotar comida',{exact:true}).last().click(); await page.waitForTimeout(700);
 await page.getByText('Manual',{exact:true}).click(); await page.waitForTimeout(900);
 await page.getByLabel(/Nombre del plato/).click(); await page.keyboard.type('Avena con plátano y whey',{delay:30});
 for(const [l,v] of [['Calorías en','620'],['Proteínas','42'],['Carbohidratos','78'],['Grasas','14']]){ await page.getByLabel(new RegExp(l)).click(); await page.keyboard.type(v,{delay:60}); }
 await shot(page,'16-manual-lleno');
 await page.getByText('Guardar',{exact:true}).click(); await page.waitForTimeout(1200);
 await shot(page,'16-tras-guardar');
 // agua
 await page.getByText('+ 250 ml').first().click(); await page.waitForTimeout(500);
 await page.getByText('+ 500 ml').first().click(); await page.waitForTimeout(500);
 await shot(page,'16-agua');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(0,900));
 await page.mouse.move(200,500); await page.mouse.wheel(0,700); await page.waitForTimeout(500);
 await shot(page,'16-nutri-scroll');
 await context.close();
})();
