const {open,shot,dump,tick,ctl}=require('./lib');
module.exports=async function onb(page){
 await tick(page,3000);
 const go=async()=>{await page.getByRole('button',{name:/^Continuar/}).click(); await tick(page);};
 if(await page.getByRole('button',{name:/Empezar/}).count()){await page.getByRole('button',{name:/Empezar/}).click(); await tick(page);}
 if(await page.getByPlaceholder(/Ej. Alex/).count()){await page.getByPlaceholder(/Ej. Alex/).click(); await page.keyboard.type('Lucía');await go();}
 if(await page.getByRole('radio',{name:/Mujer/}).count()){await page.getByRole('radio',{name:/Mujer/}).click();await go();}
 const i=page.getByLabel('Año de nacimiento');
 if(await i.count()){
  for(const [l,v] of [['Día de nacimiento','114'],['Mes de nacimiento','3'],['Año de nacimiento','22008']]){const e=page.getByLabel(l);await e.click();for(const c of v){await page.keyboard.press(c);await tick(page,200);}}
  await shot(page,'05c-fecha'); await go();
 }
};
module.exports.full=async function(page){
 await module.exports(page);
 for(const [l,v] of [['Estatura en centímetros','165'],['Peso en kilos','62'],['Peso objetivo en kilos, opcional','57']]){const e=page.getByLabel(l);await e.click();await page.keyboard.type(v[0]+v,{delay:100});}
 await page.getByRole('button',{name:/^Continuar/}).click(); await tick(page);
 await page.getByRole('radio',{name:/Bajar de peso/}).click(); await tick(page,400);
 await shot(page,'09-objetivo-sel');
 await page.getByRole('button',{name:/Guardar perfil/}).click(); await tick(page,2500);
};
