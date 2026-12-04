const {open,shot,dump,tick,ctl,scroll}=require('./lib');const {full}=require('./onb');
(async()=>{
 let {context,page}=await open(1,8,0);
 await full(page);
 await page.getByRole('button',{name:'Entrar a IXN'}).click(); await tick(page,2500);
 await context.close();
 ({context,page}=await open(1,8,5));
 await tick(page,4000);
 console.log((await dump(page)).slice(0,60));
 await context.close();
})();
