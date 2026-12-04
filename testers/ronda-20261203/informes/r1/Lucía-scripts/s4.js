const {open,shot,dump,tick,ctl}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await tick(page,3000);
 await page.getByRole('button',{name:/Empezar/}).click(); await tick(page);
 await page.getByPlaceholder(/Ej. Alex/).click(); await page.keyboard.type('Lucía'); 
 await page.getByRole('button',{name:'Continuar'}).click(); await tick(page);
 await shot(page,'03-paso2'); console.log(await ctl(page));
 await context.close();
})();
