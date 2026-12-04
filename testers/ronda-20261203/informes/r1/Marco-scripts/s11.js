const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,5);
 const reg=async()=>{await page.getByText('Registrar',{exact:true}).last().click();await page.waitForTimeout(700);};
 await reg();
 await page.getByText('Anota tu peso de hoy').click(); await page.waitForTimeout(800);
 await shot(page,'11-peso');
 console.log((await page.innerText('body')).slice(-700).replace(/\n+/g,' / '));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.placeholder+'/'+(e.getAttribute('aria-label')||'')).join(' | ')));
 await context.close();
})();
