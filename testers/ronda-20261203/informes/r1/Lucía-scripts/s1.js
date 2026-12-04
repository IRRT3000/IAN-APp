const {open,shot,dump}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await shot(page,'01-inicio-onboarding');
 console.log(await dump(page));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],button,input,[role=tab]')].map(e=>e.getAttribute('role')+'|'+(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').slice(0,40)).join('\n')));
 await context.close();
})();
