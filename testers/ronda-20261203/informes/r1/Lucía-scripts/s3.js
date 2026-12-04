const {open,shot,dump,tick}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await tick(page,3000);
 await page.getByRole('button',{name:/Empezar/}).click(); await tick(page);
 await shot(page,'02-onb2'); console.log(await dump(page));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],button,input,textarea,[role=radio],[role=tab]')].map(e=>e.getAttribute('role')+'|'+(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').slice(0,40)).join('\n')));
 await context.close();
})();
