const {open,shot,dump,tick,ctl,scroll}=require('./lib');const {full}=require('./onb');
(async()=>{
 const {context,page}=await open(1,8,0);
 await full(page);
 await page.getByRole('button',{name:'Entrar a IXN'}).click(); await tick(page,2500);
 for(const t of ['Entrenos','Nutrición','Físico','Estudio']){
  await page.getByRole('tab',{name:new RegExp(t)}).click(); await tick(page,1500);
  await shot(page,'20-'+t+'-0'); console.log('=====',t); console.log(await ctl(page));
  const h=await scroll(page,600); console.log(h); await shot(page,'20-'+t+'-1');
  await scroll(page,1200); await shot(page,'20-'+t+'-2'); await scroll(page,0);
 }
 await context.close();
})();
