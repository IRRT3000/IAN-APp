const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,19,10);
 await page.getByRole('tab',{name:/Estudio/}).click(); await page.waitForTimeout(1000);
 await page.getByText('Nueva sesión',{exact:true}).click(); await page.waitForTimeout(1000);
 await page.getByLabel('Nueva materia').click(); await page.waitForTimeout(700);
 await shot(page,'29-materia');
 console.log((await page.innerText('body')).replace(/\n+/g,' / ').slice(-500));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>(e.getAttribute('aria-label')||'')+'/'+e.placeholder).join(' | ')));
 await context.close();
})();
