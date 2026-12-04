const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,19,10);
 await page.getByRole('tab',{name:/Estudio/}).click(); await page.waitForTimeout(1000);
 await page.getByText('Nueva sesión',{exact:true}).click(); await page.waitForTimeout(1000);
 await page.getByLabel('Nueva materia').click(); await page.waitForTimeout(500);
 await page.getByLabel('Nombre de la nueva materia').click(); await page.keyboard.type('Inglés',{delay:50});
 await page.getByText('Añadir',{exact:true}).click(); await page.waitForTimeout(800);
 await shot(page,'30-materia-creada');
 await page.getByLabel('Tema estudiado').click(); await page.keyboard.type('Phrasal verbs',{delay:30});
 await page.getByText('Bien',{exact:true}).click();
 await page.getByText('45m',{exact:true}).click();
 await shot(page,'30-lleno');
 await page.getByText('Guardar sesión').click(); await page.waitForTimeout(1500);
 await shot(page,'30-guardada');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(0,900));
 await context.close();
})();
