const {open,shot,dump,tick,ctl,scroll}=require('./lib');
(async()=>{
 let {context,page}=await open(1,8,10);
 await tick(page,3000);
 await page.getByRole('button',{name:'Anotar ánimo',exact:true}).click(); await tick(page,1200);
 await page.getByText('Bien',{exact:true}).first().click(); await tick(page,800);
 await shot(page,'31-animo-sel');
 console.log((await ctl(page)).split('\n').slice(0,12).join('\n'));
 await context.close();
})();
