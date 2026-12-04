const {open,shot,dump,tick,ctl,scroll}=require('./lib');
(async()=>{
 let {context,page}=await open(1,8,15);
 await tick(page,3000);
 await shot(page,'31b-inicio-con-animo');
 await page.getByRole('button',{name:'Anotar sueño',exact:true}).click(); await tick(page,1200);
 await shot(page,'32-sueno-card');
 console.log((await ctl(page)).split('\n').filter(l=>/Dorm|sueño|horas|Aument|Dismin|Guard|tarjeta/i.test(l)).join('\n'));
 await context.close();
})();
