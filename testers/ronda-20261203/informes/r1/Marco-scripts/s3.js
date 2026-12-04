const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await page.getByText('Seguir donde lo dejé').click();
 await page.waitForTimeout(700);
 await page.getByPlaceholder(/Ej. Alex/).click(); await page.keyboard.type('Marco');
 await page.getByText('Continuar',{exact:true}).click();
 await page.waitForTimeout(700);
 const t=await page.innerText('body');const k=t.indexOf('Primeros pasos');console.log(t.slice(k,k+900).replace(/\n+/g,' / '));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.placeholder+'/'+e.type+'/'+(e.getAttribute('aria-label')||'')).join(' | ')));
 await shot(page,'03-onb-paso2');
 await context.close();
})();
