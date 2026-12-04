const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await page.getByText('Empezar',{exact:true}).click();
 await page.waitForTimeout(800);
 await shot(page,'02-onboarding-2');
 console.log((await page.innerText('body')).slice(-1200));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>e.placeholder+'/'+e.type+'/'+(e.getAttribute('aria-label')||'')).join(' | ')));
 await context.close();
})();
