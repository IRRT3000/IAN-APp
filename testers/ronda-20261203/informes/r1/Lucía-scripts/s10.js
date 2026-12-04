const {open,shot,dump,tick,ctl}=require('./lib');const onb=require('./onb');
(async()=>{
 const {context,page}=await open(1,8,0);
 await onb(page);
 for(const [l,v] of [['Estatura en centímetros','165'],['Peso en kilos','62'],['Peso objetivo en kilos, opcional','57']]){const e=page.getByLabel(l);await e.click();await page.keyboard.type(v[0]+v,{delay:150});}
 await tick(page,300);
 await shot(page,'07-estatura');
 console.log(await page.getByLabel('Estatura en centímetros').inputValue(),await page.getByLabel('Peso en kilos').inputValue(),await page.getByLabel('Peso objetivo en kilos, opcional').inputValue());
 await page.getByRole('button',{name:/^Continuar/}).click(); await tick(page);
 await shot(page,'08-paso5'); console.log(await dump(page).then(s=>s.split('Paso 5')[0].length)); console.log(await ctl(page).then(s=>s.split('\n').slice(19).join('\n')));
 await context.close();
})();
