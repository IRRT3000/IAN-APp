const {open,shot,dump,tick,ctl}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await tick(page,3000);
 if(await page.getByRole('button',{name:/Empezar/}).count()){await page.getByRole('button',{name:/Empezar/}).click(); await tick(page);}
 if(await page.getByPlaceholder(/Ej. Alex/).count()){await page.getByPlaceholder(/Ej. Alex/).click(); await page.keyboard.type('Lucía');await page.getByRole('button',{name:'Continuar'}).click(); await tick(page);}
 if(await page.getByRole('radio',{name:/Mujer/}).count()){await page.getByRole('radio',{name:/Mujer/}).click(); await page.getByRole('button',{name:'Continuar'}).click(); await tick(page);}
 const i=page.getByLabel('Año de nacimiento');await i.click();
 for(const c of '2008'){await page.keyboard.press(c);await tick(page,300);console.log(c,await i.inputValue());}
 await context.close();
})();
