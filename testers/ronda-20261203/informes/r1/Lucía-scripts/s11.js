const {open,shot,dump,tick,ctl}=require('./lib');const {full}=require('./onb');
(async()=>{
 const {context,page}=await open(1,8,0);
 await full(page);
 await shot(page,'10-inicio-d1');
 console.log(await dump(page));
 console.log(await ctl(page));
 await context.close();
})();
