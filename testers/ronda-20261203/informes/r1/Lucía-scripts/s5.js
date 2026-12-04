const {open,shot,dump,tick,ctl}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await tick(page,3000);
 const st=await page.evaluate(()=>document.body.innerText.includes('Bienvenida')||document.body.innerText.includes('Paso'));
 console.log('onboarding?',st);
 if(await page.getByRole('button',{name:/Empezar/}).count()){await page.getByRole('button',{name:/Empezar/}).click(); await tick(page);}
 if(await page.getByPlaceholder(/Ej. Alex/).count()){await page.getByPlaceholder(/Ej. Alex/).click(); await page.keyboard.type('Lucía');await page.getByRole('button',{name:'Continuar'}).click(); await tick(page);}
 await page.getByRole('radio',{name:/Mujer/}).click(); await tick(page,500);
 await shot(page,'03b-mujer-sel');
 await page.getByRole('button',{name:'Continuar'}).click(); await tick(page);
 await shot(page,'04-paso3'); console.log(await ctl(page));
 await context.close();
})();
