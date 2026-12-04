const {open,shot,dump,tick,ctl}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await tick(page,3000);
 if(await page.getByRole('button',{name:/Empezar/}).count()){await page.getByRole('button',{name:/Empezar/}).click(); await tick(page);}
 if(await page.getByPlaceholder(/Ej. Alex/).count()){await page.getByPlaceholder(/Ej. Alex/).click(); await page.keyboard.type('Lucía');await page.getByRole('button',{name:'Continuar'}).click(); await tick(page);}
 if(await page.getByRole('radio',{name:/Mujer/}).count()){await page.getByRole('radio',{name:/Mujer/}).click(); await page.getByRole('button',{name:'Continuar'}).click(); await tick(page);}
 for(const [l,v] of [['Día de nacimiento','14'],['Mes de nacimiento','3'],['Año de nacimiento','2008']]){const i=page.getByLabel(l);await i.click();await page.keyboard.press('Control+A');await page.keyboard.type(v,{delay:200});await tick(page,300);console.log(l,await i.inputValue());}
 await shot(page,'05b-fecha-llena');
 await page.getByRole('button',{name:'Continuar'}).click(); await tick(page);
 await shot(page,'06-paso4'); console.log(await dump(page).then(s=>s.split('Paso 3')[0].slice(-300)));
 await context.close();
})();
