const {open,shot,dump,tick,ctl}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await tick(page,3000);
 if(await page.getByRole('button',{name:/Empezar/}).count()){await page.getByRole('button',{name:/Empezar/}).click(); await tick(page);}
 if(await page.getByPlaceholder(/Ej. Alex/).count()){await page.getByPlaceholder(/Ej. Alex/).click(); await page.keyboard.type('Lucía');await page.getByRole('button',{name:'Continuar'}).click(); await tick(page);}
 if(await page.getByRole('radio',{name:/Mujer/}).count()){await page.getByRole('radio',{name:/Mujer/}).click(); await page.getByRole('button',{name:'Continuar'}).click(); await tick(page);}
 for(const [l,v] of [['Día de nacimiento','14'],['Mes de nacimiento','3'],['Año de nacimiento','2008']]){await page.getByLabel(l).click();await page.keyboard.type(v,{delay:150});}
 await tick(page,500); await shot(page,'05-fecha-llena');
 await page.getByRole('button',{name:'Continuar'}).click(); await tick(page);
 await shot(page,'06-paso4'); console.log(await ctl(page).then(s=>s.split('\n').slice(19).join('\n')));
 await context.close();
})();
