const {open,shot,dump,tick,ctl,scroll}=require('./lib');const {full}=require('./onb');
(async()=>{
 const {context,page}=await open(1,8,0);
 await full(page);
 await page.getByRole('button',{name:'Entrar a IXN'}).click(); await tick(page,2500);
 await page.getByRole('button',{name:'Registrar algo'}).click(); await tick(page,1000);
 await shot(page,'14-registrar'); console.log(await ctl(page));
 await context.close();
})();
