const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await shot(page,'01-inicio-vacio');
 console.log((await page.innerText('body')).slice(0,1500));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('button,[role=button],[role=tab],input')].map(e=>(e.getAttribute('role')||e.tagName)+':'+(e.innerText||e.getAttribute('aria-label')||e.placeholder||'').slice(0,40)).join(' | ')));
 await context.close();
})();
