const {open,shot,dump,tick,ctl}=require('./lib');const onb=require('./onb');
(async()=>{
 const {context,page}=await open(1,8,0);
 await onb(page);
 await shot(page,'06-paso4'); console.log(await ctl(page).then(s=>s.split('\n').slice(19).join('\n')));
 await context.close();
})();
