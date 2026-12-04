const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await page.getByText('Seguir donde lo dejé').click();
 await page.waitForTimeout(700);
 const dump=async(n)=>{await shot(page,'05-onb-'+n);const t=await page.innerText('body');const k=t.indexOf('Primeros pasos');console.log('---',n,t.slice(k,k+900).replace(/\n+/g,' / '));
  console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.placeholder+'/'+e.type+'/'+(e.getAttribute('aria-label')||'')).join(' | ')));};
 await dump('now');
 await page.getByPlaceholder('dd').click(); await page.keyboard.type('14');
 await page.getByPlaceholder('mm').click(); await page.keyboard.type('03');
 await page.getByPlaceholder('aaaa').click(); await page.keyboard.type('2000');
 await shot(page,'05-fecha');
 await page.getByText('Continuar',{exact:true}).click();
 await page.waitForTimeout(600);
 await dump('p4');
 await context.close();
})();
