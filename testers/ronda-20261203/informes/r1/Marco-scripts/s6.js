const {open,shot}=require('./lib');
(async()=>{
 const {context,page}=await open(1,8,0);
 await page.getByText('Seguir donde lo dejé').click();
 await page.waitForTimeout(700);
 const dump=async(n)=>{await shot(page,'06-onb-'+n);const t=await page.innerText('body');const k=t.indexOf('Primeros pasos');console.log('---',n,t.slice(k,k+1100).replace(/\n+/g,' / '));
  console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.placeholder+'/'+e.type+'/'+(e.getAttribute('aria-label')||'')).join(' | ')));};
 await page.getByLabel('Estatura en centímetros').click(); await page.keyboard.type('178');
 await page.getByLabel('Peso en kilos',{exact:true}).click(); await page.keyboard.type('84.5');
 await page.getByLabel(/Peso objetivo/).click(); await page.keyboard.type('88');
 await shot(page,'06-estatura-llena');
 await page.getByText('Continuar',{exact:true}).click();
 await page.waitForTimeout(600);
 await dump('p5');
 await context.close();
})();
