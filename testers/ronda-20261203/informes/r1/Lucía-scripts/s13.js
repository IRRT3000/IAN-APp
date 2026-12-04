const {open,shot,dump,tick,ctl,scroll}=require('./lib');const {full}=require('./onb');
(async()=>{
 const {context,page}=await open(1,8,0);
 await full(page);
 await page.getByRole('button',{name:'Entrar a IXN'}).click(); await tick(page,2500);
 for(const y of [450,900,1350]){console.log(await scroll(page,y)); await shot(page,'12-inicio-s'+y);}
 await context.close();
})();
