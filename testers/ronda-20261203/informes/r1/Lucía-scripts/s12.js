const {open,shot,dump,tick,ctl}=require('./lib');const {full}=require('./onb');
(async()=>{
 const {context,page}=await open(1,8,0);
 await full(page);
 await page.getByRole('button',{name:'Entrar a IXN'}).click(); await tick(page,2500);
 await shot(page,'11-inicio'); 
 await page.mouse.wheel(0,500); await tick(page,500); await shot(page,'12-inicio-scroll');
 await page.mouse.wheel(0,900); await tick(page,500); await shot(page,'13-inicio-scroll2');
 await context.close();
})();
