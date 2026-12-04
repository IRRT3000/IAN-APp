const {open,shot,dump,tick,ctl,scroll}=require('./lib');const {full}=require('./onb');
(async()=>{
 let {context,page}=await open(1,8,0);
 await full(page);
 await page.getByRole('button',{name:'Entrar a IXN'}).click(); await tick(page,2500);
 await page.getByRole('button',{name:'Registrar algo'}).click(); await tick(page,1000);
 await page.getByRole('button',{name:/250 ml/}).click(); await tick(page,5000); await page.waitForTimeout(4000);
 console.log(await page.evaluate(()=>Object.keys(localStorage).join(',')));
 await context.close();
 ({context,page}=await open(1,8,5));
 await tick(page,4000);
 console.log((await dump(page)).slice(0,300));
 console.log(await page.evaluate(()=>Object.keys(localStorage).join(',')));
 await context.close();
})();
