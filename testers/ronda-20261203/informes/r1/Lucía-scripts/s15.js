const {open,shot,dump,tick,ctl,scroll}=require('./lib');const {full}=require('./onb');
(async()=>{
 const {context,page}=await open(1,8,0);
 await full(page);
 await page.getByRole('button',{name:'Entrar a IXN'}).click(); await tick(page,2500);
 await page.getByRole('button',{name:'Registrar algo'}).click(); await tick(page,1000);
 const b=await page.getByRole('button',{name:/Ánimo y sueño/}).boundingBox(); console.log(JSON.stringify(b));
 await page.getByRole('button',{name:/250 ml/}).click(); await tick(page,1200);
 await shot(page,'15-agua-sumada'); console.log((await dump(page)).slice(-400));
 await context.close();
})();
